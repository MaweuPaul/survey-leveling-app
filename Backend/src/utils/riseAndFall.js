/**
 * Calculate survey data using the Rise and Fall method with these exact formulas:
 * - BS-FS
 * - PREVIOUS BS-CURRENT IS
 * - PREVIOUS IS-CURRENT IS
 * - PREVIOUS IS-CURRENT FS
 * - LAST BS-CURRENT FS (for consecutive foresights)
 * Also handles cross-section points (left and right)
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
    // Add cross-section properties
    crossSectionType: point.crossSectionType || 'center',
    offset: point.offset || 0,
    rise: null,
    fall: null,
    heightDifference: null,
    reducedLevel: null,
    movementType: null,
  }));

  // Group points by station for cross-section processing
  const stationGroups = {};
  calculatedPoints.forEach((point) => {
    if (!stationGroups[point.stationName]) {
      stationGroups[point.stationName] = [];
    }
    stationGroups[point.stationName].push(point);
  });

  // Add readings to sums (only include centerline points)
  calculatedPoints.forEach((point) => {
    if (point.crossSectionType === 'center' || !point.crossSectionType) {
      if (point.backSight !== null) backSightSum += point.backSight;
      if (point.foreSight !== null) foreSightSum += point.foreSight;
      if (point.intermediateSight !== null)
        intermediateSightSum += point.intermediateSight;
      totalDistance += point.interval;
    }
  });

  // Get centerline points in order
  const centerlinePoints = calculatedPoints.filter(
    (p) => p.crossSectionType === 'center' || !p.crossSectionType
  );

  // First point is always the benchmark
  if (centerlinePoints.length > 0) {
    centerlinePoints[0].reducedLevel = startBenchMark;
    centerlinePoints[0].movementType = 'benchmark';
  }

  // Process remaining centerline points with Rise and Fall method
  for (let i = 1; i < centerlinePoints.length; i++) {
    const current = centerlinePoints[i];
    const prev = centerlinePoints[i - 1];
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
        centerlinePoints[lastBsIndex].backSight === null
      ) {
        lastBsIndex--;
      }

      if (lastBsIndex >= 0) {
        const lastBsPoint = centerlinePoints[lastBsIndex];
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

  // Process cross-section points
  calculatedPoints.forEach((current) => {
    // Skip centerline points that are already calculated
    if (current.crossSectionType === 'center' || !current.crossSectionType) {
      return;
    }

    // For left/right cross-section points, find their parent centerline point
    if (
      current.crossSectionType === 'left' ||
      current.crossSectionType === 'right'
    ) {
      // Find the centerline point at the same station
      const centerPoints =
        stationGroups[current.stationName]?.filter(
          (p) => p.crossSectionType === 'center' || !p.crossSectionType
        ) || [];

      // First try to find a center point with IS
      let centerPoint = centerPoints.find((p) => p.intermediateSight !== null);
      // Fallback to any center point
      if (!centerPoint) centerPoint = centerPoints[0];

      // Only proceed if we have a center point with a reduced level
      if (centerPoint && centerPoint.reducedLevel !== null) {
        // Find a center IS to use
        let centerIS = centerPoint.intermediateSight;

        // If no IS on our centerPoint, check other center points at this station
        if (centerIS === null) {
          for (const cp of centerPoints) {
            if (cp.intermediateSight !== null) {
              centerIS = cp.intermediateSight;
              break;
            }
          }
        }

        // Only calculate height difference if we have both values
        if (current.intermediateSight !== null && centerIS !== null) {
          const heightDiff = centerIS - current.intermediateSight;

          // Store height difference
          current.heightDifference = Number(heightDiff.toFixed(3));

          // Determine rise or fall based on height difference
          if (heightDiff > 0) {
            current.rise = Number(heightDiff.toFixed(3));
            current.fall = null;
            current.movementType = 'rise';
          } else if (heightDiff < 0) {
            current.rise = null;
            current.fall = Number(Math.abs(heightDiff).toFixed(3));
            current.movementType = 'fall';
          } else {
            current.rise = null;
            current.fall = null;
            current.movementType = 'level';
          }

          // Calculate reduced level
          current.reducedLevel = Number(
            (centerPoint.reducedLevel + heightDiff).toFixed(3)
          );
        } else if (centerIS !== null && current.intermediateSight === null) {
          // Center point has IS but cross-section doesn't
          current.reducedLevel = null;
          current.movementType = 'intermediate';
        } else if (centerIS === null) {
          // No IS found, use centerline elevation (flat cross-section)
          current.reducedLevel = centerPoint.reducedLevel;
          current.movementType = 'intermediate';
        }
      } else {
        // If no center point exists or has no elevation, mark as uncalculated
        current.reducedLevel = null;
        current.movementType = 'unknown';
      }
    }
  });

  // Round sums to 3 decimal places
  riseSum = Number(riseSum.toFixed(3));
  fallSum = Number(fallSum.toFixed(3));
  backSightSum = Number(backSightSum.toFixed(3));
  foreSightSum = Number(foreSightSum.toFixed(3));
  intermediateSightSum = Number(intermediateSightSum.toFixed(3));

  // Calculate closing errors (only for centerline points)
  const sumDifference = Number((backSightSum - foreSightSum).toFixed(3));
  const riseFallDifference = Number((riseSum - fallSum).toFixed(3));

  // Use first and last centerline points for level difference
  const centerlinePointsSorted = calculatedPoints
    .filter((p) => p.crossSectionType === 'center' || !p.crossSectionType)
    .sort((a, b) => a.interval - b.interval);

  const lastRL =
    centerlinePointsSorted.length > 0
      ? centerlinePointsSorted[centerlinePointsSorted.length - 1].reducedLevel
      : null;

  const firstRL =
    centerlinePointsSorted.length > 0
      ? centerlinePointsSorted[0].reducedLevel
      : null;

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
      crossSections: {
        stations: Object.keys(stationGroups).length,
        leftPoints: calculatedPoints.filter(
          (p) => p.crossSectionType === 'left'
        ).length,
        rightPoints: calculatedPoints.filter(
          (p) => p.crossSectionType === 'right'
        ).length,
      },
    },
  };
};
