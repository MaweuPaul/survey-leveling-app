/**
 * Height of Collimation method
 * HoC = benchmark + backsight, then RL = HoC - foresight/IS for each point.
 * Cross-section points (left/right) get their RL derived from the center point at the same station.
 *
 * @param {Array} points - raw survey points with BS/IS/FS readings
 * @param {number} startBenchMark - known elevation of the first benchmark point
 * @returns {{ points: Array, summary: Object }} calculated points with reduced levels, and arithmetic check summary
 */
export const calculateHeightOfCollimation = (points, startBenchMark) => {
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

  let backSightSum = 0;
  let foreSightSum = 0;
  let intermediateSightSum = 0;
  let totalDistance = 0;
  let currentHoC = null;

  // Normalize all point data into a clean working copy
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
    crossSectionType: point.crossSectionType || 'center',
    offset: point.offset || 0,
    reducedLevel: null,
    heightOfCollimation: null,
    movementType: null,
  }));

  // Group points by station name — used later to find center points for cross-sections
  const stationGroups = {};
  calculatedPoints.forEach((point) => {
    if (!stationGroups[point.stationName]) {
      stationGroups[point.stationName] = [];
    }
    stationGroups[point.stationName].push(point);
  });

  // Only centerline points contribute to the arithmetic check sums
  const centerlinePoints = calculatedPoints.filter(
    (p) => p.crossSectionType === 'center' || !p.crossSectionType,
  );

  centerlinePoints.forEach((point) => {
    if (point.backSight !== null) backSightSum += point.backSight;
    if (point.foreSight !== null) foreSightSum += point.foreSight;
    if (point.intermediateSight !== null)
      intermediateSightSum += point.intermediateSight;
    totalDistance += point.interval;
  });

  // First point is always the benchmark — its RL is known
  calculatedPoints[0].reducedLevel = startBenchMark;
  calculatedPoints[0].movementType = 'benchmark';

  // Initial HoC = benchmark elevation + first backsight reading
  if (calculatedPoints[0].backSight !== null) {
    currentHoC = startBenchMark + calculatedPoints[0].backSight;
    calculatedPoints[0].heightOfCollimation = Number(currentHoC.toFixed(3));
  }

  // Main calculation loop — process each centerline point.
  // Tracks the RL of the last resolved *centerline* point (rather than just
  // calculatedPoints[i - 1]) for the fallback below — the immediate array
  // predecessor can be an unresolved left/right cross-section point, since
  // those are only resolved in the second pass after this loop finishes.
  let lastCenterlineRL = calculatedPoints[0].reducedLevel;

  for (let i = 1; i < calculatedPoints.length; i++) {
    const current = calculatedPoints[i];

    // Left/right cross-section points are handled in a separate pass below
    if (
      current.crossSectionType === 'left' ||
      current.crossSectionType === 'right'
    ) {
      continue;
    }

    if (
      current.backSight !== null &&
      current.foreSight !== null &&
      currentHoC !== null
    ) {
      // Change point (has both BS and FS):
      // Close the old setup: RL = previous HoC - current FS
      // Open new setup: new HoC = this RL + current BS
      current.reducedLevel = Number(
        (currentHoC - current.foreSight).toFixed(3),
      );
      currentHoC = current.reducedLevel + current.backSight;
      current.heightOfCollimation = Number(currentHoC.toFixed(3));
    }
    else if (
      currentHoC !== null &&
      (current.foreSight !== null || current.intermediateSight !== null)
    ) {
      // Standard point: RL = current HoC minus whichever sight reading exists
      if (current.foreSight !== null) {
        current.reducedLevel = Number(
          (currentHoC - current.foreSight).toFixed(3),
        );
      } else {
        current.reducedLevel = Number(
          (currentHoC - current.intermediateSight).toFixed(3),
        );
      }
    }

    // Fallback: inherit the last resolved centerline RL if nothing else worked
    if (current.reducedLevel === null && lastCenterlineRL !== null) {
      current.reducedLevel = lastCenterlineRL;
    }

    // A backsight-only row (no matching foresight) opens a new instrument
    // setup once its RL is known — including via the fallback just above.
    // Without this, a mid-survey setup change with only a lone backsight
    // (no foresight reading) would leave currentHoC stale, silently
    // corrupting every point reduced after it.
    if (
      current.backSight !== null &&
      current.foreSight === null &&
      current.reducedLevel !== null
    ) {
      currentHoC = current.reducedLevel + current.backSight;
      current.heightOfCollimation = Number(currentHoC.toFixed(3));
    }

    if (current.reducedLevel !== null) {
      lastCenterlineRL = current.reducedLevel;
    }
  }

  // Second pass: derive cross-section point RLs from their station's center point.
  // The height difference between center IS and offset IS gives the elevation offset.
  calculatedPoints.forEach((current) => {
    if (current.crossSectionType === 'center' || !current.crossSectionType) {
      return;
    }

    if (
      current.crossSectionType === 'left' ||
      current.crossSectionType === 'right'
    ) {
      const centerPoints =
        stationGroups[current.stationName]?.filter(
          (p) => p.crossSectionType === 'center' || !p.crossSectionType,
        ) || [];

      // Prefer a center point that has an IS reading for height-diff calculation
      let centerPoint = centerPoints.find((p) => p.intermediateSight !== null);
      if (!centerPoint) centerPoint = centerPoints[0];

      if (centerPoint && centerPoint.reducedLevel !== null) {
        if (
          current.intermediateSight !== null &&
          centerPoint.intermediateSight !== null
        ) {
          // Height difference = center IS - offset IS (positive = offset is higher)
          const heightDifference =
            centerPoint.intermediateSight - current.intermediateSight;
          current.reducedLevel = Number(
            (centerPoint.reducedLevel + heightDifference).toFixed(3),
          );
        } else {
          // No IS values to compare — just use center's RL
          current.reducedLevel = centerPoint.reducedLevel;
        }
      }
    }
  });

  backSightSum = Number(backSightSum.toFixed(3));
  foreSightSum = Number(foreSightSum.toFixed(3));
  intermediateSightSum = Number(intermediateSightSum.toFixed(3));

  // Arithmetic check: ΣBS - ΣFS should equal last RL - first RL (within tolerance).
  // Uses the last *centerline* point, not the raw last array element — the
  // survey commonly ends with a left/right cross-section row (a station's
  // center point followed by its offsets), which isn't a valid endpoint
  // for this check.
  const sumDifference = Number((backSightSum - foreSightSum).toFixed(3));
  const lastCenterlinePoint = centerlinePoints[centerlinePoints.length - 1];
  const lastRL = lastCenterlinePoint ? lastCenterlinePoint.reducedLevel : null;
  const firstRL = calculatedPoints[0].reducedLevel;
  const levelDifference =
    lastRL !== null && firstRL !== null
      ? Number((lastRL - firstRL).toFixed(3))
      : null;
  const closingError = levelDifference;

  const arithmeticCheck = {
    bsMinusFs: sumDifference,
    lastMinusFirstRL: levelDifference,
    isValid:
      levelDifference !== null &&
      Math.abs(sumDifference - levelDifference) < 0.01,
  };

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
