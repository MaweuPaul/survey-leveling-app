/**
 * Calculate survey data using the Height of Collimation method
 *
 * Calculates reduced levels based on height of collimation principles,
 * handles centerline and cross-section points (left/right).
 *
 * @param {Array} points - Array of survey points
 * @param {Number} startBenchMark - Starting benchmark elevation
 * @returns {Object} - Calculated survey data with points and summary
 */
export const calculateHeightOfCollimation = (points, startBenchMark) => {
  // Input validation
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

  // Initialize calculation variables
  let backSightSum = 0;
  let foreSightSum = 0;
  let intermediateSightSum = 0;
  let totalDistance = 0;
  let currentHoC = null; // Current Height of Collimation

  // Copy and normalize all point data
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
    // Cross-section properties
    crossSectionType: point.crossSectionType || 'center',
    offset: point.offset || 0,
    reducedLevel: null,
    heightOfCollimation: null,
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

  // Filter centerline points for main calculations
  const centerlinePoints = calculatedPoints.filter(
    (p) => p.crossSectionType === 'center' || !p.crossSectionType,
  );

  // Calculate sums (only include centerline points in totals)
  centerlinePoints.forEach((point) => {
    if (point.backSight !== null) backSightSum += point.backSight;
    if (point.foreSight !== null) foreSightSum += point.foreSight;
    if (point.intermediateSight !== null)
      intermediateSightSum += point.intermediateSight;
    totalDistance += point.interval;
  });

  // First point is always the benchmark
  calculatedPoints[0].reducedLevel = startBenchMark;
  calculatedPoints[0].movementType = 'benchmark';

  // Calculate initial Height of Collimation if first point has backsight
  if (calculatedPoints[0].backSight !== null) {
    currentHoC = startBenchMark + calculatedPoints[0].backSight;
    calculatedPoints[0].heightOfCollimation = Number(currentHoC.toFixed(3));
  }

  // Process centerline points
  for (let i = 1; i < calculatedPoints.length; i++) {
    const current = calculatedPoints[i];
    const prev = calculatedPoints[i - 1];

    // Skip cross-section points in the main calculation loop
    if (
      current.crossSectionType === 'left' ||
      current.crossSectionType === 'right'
    ) {
      continue;
    }

    // Calculate for change points (points with both BS and FS)
    if (
      current.backSight !== null &&
      current.foreSight !== null &&
      currentHoC !== null
    ) {
      // Calculate RL using previous HoC and current FS
      current.reducedLevel = Number(
        (currentHoC - current.foreSight).toFixed(3),
      );

      // Calculate new HoC using this RL and current BS
      currentHoC = current.reducedLevel + current.backSight;
      current.heightOfCollimation = Number(currentHoC.toFixed(3));
    }
    // Start new setup if point has only backsight and already has reducedLevel
    else if (current.backSight !== null && current.reducedLevel !== null) {
      currentHoC = current.reducedLevel + current.backSight;
      current.heightOfCollimation = Number(currentHoC.toFixed(3));
    }
    // Calculate RL for points with FS or IS using current HoC
    else if (currentHoC !== null) {
      if (current.foreSight !== null) {
        current.reducedLevel = Number(
          (currentHoC - current.foreSight).toFixed(3),
        );
      } else if (current.intermediateSight !== null) {
        current.reducedLevel = Number(
          (currentHoC - current.intermediateSight).toFixed(3),
        );
      }
    }

    // Fallback for points without calculated reducedLevel
    if (current.reducedLevel === null && prev.reducedLevel !== null) {
      current.reducedLevel = prev.reducedLevel;
    }
  }

  // Process cross-section points after main calculation
  calculatedPoints.forEach((current) => {
    // Skip centerline points that are already calculated
    if (current.crossSectionType === 'center' || !current.crossSectionType) {
      return;
    }

    // Process left/right cross-section points
    if (
      current.crossSectionType === 'left' ||
      current.crossSectionType === 'right'
    ) {
      // Find centerline points at the same station
      const centerPoints =
        stationGroups[current.stationName]?.filter(
          (p) => p.crossSectionType === 'center' || !p.crossSectionType,
        ) || [];

      // First try to find a center point with IS value
      let centerPoint = centerPoints.find((p) => p.intermediateSight !== null);

      // Fallback to any center point if none has IS value
      if (!centerPoint) centerPoint = centerPoints[0];

      // Calculate cross-section point elevation
      if (centerPoint && centerPoint.reducedLevel !== null) {
        if (
          current.intermediateSight !== null &&
          centerPoint.intermediateSight !== null
        ) {
          // Calculate height difference using intermediate sights
          const heightDifference =
            centerPoint.intermediateSight - current.intermediateSight;
          current.reducedLevel = Number(
            (centerPoint.reducedLevel + heightDifference).toFixed(3),
          );
        } else {
          // If IS values aren't available, use center's RL
          current.reducedLevel = centerPoint.reducedLevel;
        }
      }
    }
  });

  // Round calculation sums to 3 decimal places
  backSightSum = Number(backSightSum.toFixed(3));
  foreSightSum = Number(foreSightSum.toFixed(3));
  intermediateSightSum = Number(intermediateSightSum.toFixed(3));

  // Calculate verification values
  const sumDifference = Number((backSightSum - foreSightSum).toFixed(3));
  const lastRL = calculatedPoints[calculatedPoints.length - 1].reducedLevel;
  const firstRL = calculatedPoints[0].reducedLevel;
  const levelDifference = Number((lastRL - firstRL).toFixed(3));
  const closingError = levelDifference;

  // Arithmetic check
  const arithmeticCheck = {
    bsMinusFs: sumDifference,
    lastMinusFirstRL: levelDifference,
    isValid: Math.abs(sumDifference - levelDifference) < 0.01,
  };

  // Return calculated data with summary
  return {
    points: calculatedPoints,
    summary: {
      totalPoints: points.length,
      totalDistance,
      closingError,
      arithmeticCheck,
      calculations: {
        backSightSum,
        foreSightSum,
        intermediateSightSum,
        sumDifference,
        levelDifference,
      },
      crossSections: {
        stations: Object.keys(stationGroups).length,
        leftPoints: calculatedPoints.filter(
          (p) => p.crossSectionType === 'left',
        ).length,
        rightPoints: calculatedPoints.filter(
          (p) => p.crossSectionType === 'right',
        ).length,
      },
    },
  };
};
