/**
 * Calculate survey data using the Height of Collimation method
 *
 * @param {Array} points - Array of survey points
 * @param {Number} startBenchMark - Starting benchmark elevation
 * @returns {Object} - Calculated survey data with points and summary
 */
export const calculateHeightOfCollimation = (points, startBenchMark) => {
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
  let currentHoC = null; // Current Height of Collimation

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
    heightDifference: null,
    reducedLevel: null,
    heightOfCollimation: null,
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
  calculatedPoints[0].reducedLevel = startBenchMark;
  calculatedPoints[0].movementType = 'benchmark';

  // If first point has backsight, calculate initial Height of Collimation
  if (calculatedPoints[0].backSight !== null) {
    currentHoC = startBenchMark + calculatedPoints[0].backSight;
    calculatedPoints[0].heightOfCollimation = Number(currentHoC.toFixed(3));
  }

  // Process remaining points
  for (let i = 1; i < calculatedPoints.length; i++) {
    const current = calculatedPoints[i];
    const prev = calculatedPoints[i - 1];
    let heightDiff = null;

    // Special case for change points with both BS and FS
    if (
      current.backSight !== null &&
      current.foreSight !== null &&
      currentHoC !== null
    ) {
      // At change points:
      // 1. First calculate RL using previous HoC and current FS
      current.reducedLevel = Number(
        (currentHoC - current.foreSight).toFixed(3)
      );

      // 2. Then calculate new HoC using this RL and current BS
      currentHoC = current.reducedLevel + current.backSight;
      current.heightOfCollimation = Number(currentHoC.toFixed(3));

      // Calculate height difference but don't categorize as rise/fall
      heightDiff = Number(
        (current.reducedLevel - prev.reducedLevel).toFixed(3)
      );
      current.heightDifference = heightDiff;
      current.movementType = 'level';
    }
    // If point has only backsight, start a new setup
    else if (current.backSight !== null && current.reducedLevel !== null) {
      // Only calculate new HoC if we already know this point's reduced level
      // This happens at change points where we already calculated RL from previous setup
      currentHoC = current.reducedLevel + current.backSight;
      current.heightOfCollimation = Number(currentHoC.toFixed(3));
    }
    // If point has foresight or intermediate sight, calculate RL using current HoC
    else if (currentHoC !== null) {
      if (current.foreSight !== null) {
        current.reducedLevel = Number(
          (currentHoC - current.foreSight).toFixed(3)
        );
      } else if (current.intermediateSight !== null) {
        current.reducedLevel = Number(
          (currentHoC - current.intermediateSight).toFixed(3)
        );
      }

      // Calculate height difference from previous point but don't categorize as rise/fall
      if (prev.reducedLevel !== null && current.reducedLevel !== null) {
        heightDiff = Number(
          (current.reducedLevel - prev.reducedLevel).toFixed(3)
        );
        current.heightDifference = heightDiff;
        current.movementType = 'level';
      }
    }

    // If we couldn't calculate a reduced level
    if (current.reducedLevel === null) {
      console.warn(
        `Unable to calculate reduced level for point ${current.pointId}`
      );
      current.movementType = 'unknown';
      if (prev.reducedLevel !== null) {
        current.reducedLevel = prev.reducedLevel;
      }
    }
  }

  // Round sums to 3 decimal places
  backSightSum = Number(backSightSum.toFixed(3));
  foreSightSum = Number(foreSightSum.toFixed(3));
  intermediateSightSum = Number(intermediateSightSum.toFixed(3));

  // Calculate closing errors
  const sumDifference = Number((backSightSum - foreSightSum).toFixed(3));
  const lastRL = calculatedPoints[calculatedPoints.length - 1].reducedLevel;
  const firstRL = calculatedPoints[0].reducedLevel;
  const levelDifference = Number((lastRL - firstRL).toFixed(3));

  // Arithmetic check - for HoC method we only check BS-FS = LRL-FRL
  const arithmeticCheck = {
    bsMinusFs: sumDifference,
    lastMinusFirstRL: levelDifference,
    isValid: Math.abs(sumDifference - levelDifference) < 0.01,
  };

  // const isLoop =
  //   points[0]?.stationName === points[points.length - 1]?.stationName;
  // const closingError = backSightSum - foreSightSum;
  // const allowableError = Number(
  //   (0.024 * Math.sqrt(totalDistance / 1000)).toFixed(3)
  // );
  // const isWithinTolerance = Math.abs(closingError) <= allowableError;

  return {
    points: calculatedPoints,
    summary: {
      totalPoints: points.length,
      // closingError,
      // isLoop,
      // allowableError,
      // isWithinTolerance,
      totalDistance,
      arithmeticCheck,
      calculations: {
        backSightSum,
        foreSightSum,
        intermediateSightSum,
        sumDifference,
        levelDifference,
      },
    },
  };
};
