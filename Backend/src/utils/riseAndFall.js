/**
 * Calculate survey data using the Rise and Fall method with these exact formulas:
 * - BS-FS
 * - PREVIOUS BS-CURRENT IS
 * - PREVIOUS IS-CURRENT IS
 * - PREVIOUS IS-CURRENT FS
 * - LAST BS-CURRENT FS (for consecutive foresights)
 *
 * @param {Array} points - Array of survey points
 * @param {Number} startBenchMark - Starting benchmark elevation
 * @returns {Object} - Calculated survey data with points and summary
 */
export const calculateRiseAndFall = (points, startBenchMark) => {
  // Validation
  if (!points || !Array.isArray(points) || points.length === 0) {
    throw new Error('Points array is required and must not be empty');
  }

  if (
    startBenchMark === undefined ||
    startBenchMark === null ||
    isNaN(startBenchMark)
  ) {
    throw new Error('Valid startBenchMark elevation is required');
  }

  // Track totals
  let backSightSum = 0;
  let foreSightSum = 0;
  let intermediateSightSum = 0;
  let totalDistance = 0;
  let riseSum = 0;
  let fallSum = 0;

  // Prepare calculated points array
  const calculatedPoints = points.map((point) => ({
    pointId: point.pointId,
    stationName: point.stationName,
    backSight:
      point.backSight !== null && point.backSight !== undefined
        ? Number(point.backSight)
        : null,
    intermediateSight:
      point.intermediateSight !== null && point.intermediateSight !== undefined
        ? Number(point.intermediateSight)
        : null,
    foreSight:
      point.foreSight !== null && point.foreSight !== undefined
        ? Number(point.foreSight)
        : null,
    interval: point.interval || 0,
    remarks: point.remarks,
    _id: point._id,
    rise: null,
    fall: null,
    heightDifference: null,
    reducedLevel: null,
    movementType: null,
  }));

  // Add readings to sums
  calculatedPoints.forEach((point) => {
    if (point.backSight !== null) backSightSum += point.backSight;
    if (point.foreSight !== null) foreSightSum += point.foreSight;
    if (point.intermediateSight !== null)
      intermediateSightSum += point.intermediateSight;
    totalDistance += point.interval;
  });

  // First point is always the benchmark
  if (calculatedPoints.length > 0) {
    calculatedPoints[0].reducedLevel = startBenchMark;
    calculatedPoints[0].movementType = 'benchmark';
  }

  // Process remaining points with Rise and Fall method
  for (let i = 1; i < calculatedPoints.length; i++) {
    const current = calculatedPoints[i];
    const prev = calculatedPoints[i - 1];
    let heightDiff = null;

    // FORMULA 1: BS-FS (for point A)
    if (i === 1 && prev.backSight !== null && current.foreSight !== null) {
      // For first change point: BS-FS = prev.BS - current.FS
      heightDiff = prev.backSight - current.foreSight;
    }

    // FORMULA 2: PREVIOUS BS-CURRENT IS (for points A-I1, B-I1, C-I1)
    else if (current.intermediateSight !== null && prev.backSight !== null) {
      // When IS follows BS: prev.BS - current.IS
      heightDiff = prev.backSight - current.intermediateSight;
    }

    // FORMULA 3: PREVIOUS IS-CURRENT IS (for points A-I2, A-I3)
    else if (
      current.intermediateSight !== null &&
      prev.intermediateSight !== null
    ) {
      // When IS follows IS: prev.IS - current.IS
      heightDiff = prev.intermediateSight - current.intermediateSight;
    }

    // FORMULA 4: PREVIOUS IS-CURRENT FS (for points B, C, D)
    else if (current.foreSight !== null && prev.intermediateSight !== null) {
      // When FS follows IS: prev.IS - current.FS
      heightDiff = prev.intermediateSight - current.foreSight;
    }

    // FORMULA 5: LAST BS-CURRENT FS (for consecutive foresights)
    else if (current.foreSight !== null) {
      // Find the last backSight to use for consecutive foresights
      let lastBsIndex = i - 1;
      while (
        lastBsIndex >= 0 &&
        calculatedPoints[lastBsIndex].backSight === null
      ) {
        lastBsIndex--;
      }

      if (lastBsIndex >= 0) {
        const lastBsPoint = calculatedPoints[lastBsIndex];
        heightDiff = lastBsPoint.backSight - current.foreSight;
      }
    }

    // Store height difference
    current.heightDifference =
      heightDiff !== null ? Number(heightDiff.toFixed(3)) : null;

    // Determine rise or fall based on height difference
    if (heightDiff !== null) {
      if (heightDiff > 0) {
        current.rise = Number(heightDiff.toFixed(3));
        current.fall = null;
        current.movementType = 'rise';
        riseSum += current.rise;
      } else if (heightDiff < 0) {
        current.rise = null;
        current.fall = Number(Math.abs(heightDiff).toFixed(3));
        current.movementType = 'fall';
        fallSum += current.fall;
      } else {
        current.rise = null;
        current.fall = null;
        current.movementType = 'level';
      }

      // Calculate reduced level
      current.reducedLevel = Number(
        (prev.reducedLevel + heightDiff).toFixed(3)
      );
    } else {
      console.warn(
        `Unable to calculate height difference for point ${current.pointId}`
      );
      current.movementType = 'unknown';
      current.reducedLevel = prev.reducedLevel;
    }
  }

  // Round sums to 3 decimal places
  riseSum = Number(riseSum.toFixed(3));
  fallSum = Number(fallSum.toFixed(3));
  backSightSum = Number(backSightSum.toFixed(3));
  foreSightSum = Number(foreSightSum.toFixed(3));
  intermediateSightSum = Number(intermediateSightSum.toFixed(3));

  // Calculate closing errors
  const sumDifference = Number((backSightSum - foreSightSum).toFixed(3));
  const riseFallDifference = Number((riseSum - fallSum).toFixed(3));

  // Use first and last points for level difference
  const pointsSorted = [...calculatedPoints].sort(
    (a, b) => a.interval - b.interval
  );

  const lastRL =
    pointsSorted.length > 0
      ? pointsSorted[pointsSorted.length - 1].reducedLevel
      : null;

  const firstRL = pointsSorted.length > 0 ? pointsSorted[0].reducedLevel : null;

  const levelDifference =
    lastRL !== null && firstRL !== null
      ? Number((lastRL - firstRL).toFixed(3))
      : null;

  // Calculate closing error
  const closingError = levelDifference;

  // Arithmetic check
  const arithmeticCheck = {
    bsMinusFs: sumDifference,
    riseMinusFall: riseFallDifference,
    lastMinusFirstRL: levelDifference,
    isValid:
      Math.abs(sumDifference - riseFallDifference) < 0.01 &&
      Math.abs(riseFallDifference - levelDifference) < 0.01,
  };

  return {
    points: calculatedPoints,
    summary: {
      totalPoints: points.length,
      totalRise: riseSum,
      totalFall: fallSum,
      totalDistance,
      closingError,
      arithmeticCheck,
      calculations: {
        backSightSum,
        foreSightSum,
        intermediateSightSum,
        sumDifference,
        riseFallDifference,
        levelDifference,
        riseSum,
        fallSum,
      },
    },
  };
};
