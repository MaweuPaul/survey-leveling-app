/**
 * Rise & Fall method
 * Height difference between consecutive points determines rise (positive) or fall (negative).
 * RL of each point = previous RL + height difference.
 *
 * Formula priority for computing height difference:
 *   1. prev BS - current FS   (first change point)
 *   2. prev BS - current IS   (IS follows a BS)
 *   3. prev IS - current IS   (consecutive intermediates)
 *   4. prev IS - current FS   (FS follows an IS)
 *   5. last BS - current FS   (consecutive foresights — walks back to find last BS)
 *
 * Unlike heightOfCollimation.js, this method has no cross-section
 * awareness: left/right points are folded straight into the same
 * sequential chain as centerline points, rather than being derived
 * from their station's center point in a separate pass. For a simple
 * center-then-its-offsets layout this often still lands on the right
 * elevation by coincidence (an IS-to-IS height difference is offset-
 * agnostic), but it isn't isolated from the centerline chain the way
 * heightOfCollimation.js's second pass is, so it shouldn't be relied on
 * for cross-section surveys — use Height of Collimation for those.
 *
 * @param {Array} points - raw survey points with BS/IS/FS readings
 * @param {number} startBenchMark - known elevation of the first benchmark point
 * @returns {{ points: Array, summary: Object }} calculated points with rise/fall values and arithmetic check
 */
export const calculateRiseAndFall = (points, startBenchMark) => {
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
  let riseSum = 0;
  let fallSum = 0;

  // Normalize all readings to numbers, initialize calculated fields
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
    // Preserved so the response still tells left/center/right points apart
    // even though this method doesn't derive offset elevations specially
    // (see the module doc comment) — without these, every point round-
    // tripped through here as an indistinguishable 'center' point at
    // offset 0, which collapses a cross-section chart to a single stack.
    crossSectionType: point.crossSectionType || 'center',
    offset: point.offset || 0,
    rise: null,
    fall: null,
    heightDifference: null,
    reducedLevel: null,
    movementType: null,
  }));

  // Accumulate sums for the arithmetic check
  calculatedPoints.forEach((point) => {
    if (point.backSight !== null) backSightSum += point.backSight;
    if (point.foreSight !== null) foreSightSum += point.foreSight;
    if (point.intermediateSight !== null)
      intermediateSightSum += point.intermediateSight;
    totalDistance += point.interval;
  });

  // First point is always the benchmark — its RL is known
  if (calculatedPoints.length > 0) {
    calculatedPoints[0].reducedLevel = startBenchMark;
    calculatedPoints[0].movementType = 'benchmark';
  }

  // Main loop — apply the 5 formulas in priority order to find height difference
  for (let i = 1; i < calculatedPoints.length; i++) {
    const current = calculatedPoints[i];
    const prev = calculatedPoints[i - 1];
    let heightDiff = null;

    if (i === 1 && prev.backSight !== null && current.foreSight !== null) {
      // Formula 1: first change point — prev BS minus current FS
      heightDiff = prev.backSight - current.foreSight;
    }
    else if (current.intermediateSight !== null && prev.backSight !== null) {
      // Formula 2: IS immediately after a BS — prev BS minus current IS
      heightDiff = prev.backSight - current.intermediateSight;
    }
    else if (
      current.intermediateSight !== null &&
      prev.intermediateSight !== null
    ) {
      // Formula 3: consecutive intermediates — prev IS minus current IS
      heightDiff = prev.intermediateSight - current.intermediateSight;
    }
    else if (current.foreSight !== null && prev.intermediateSight !== null) {
      // Formula 4: FS after an IS — prev IS minus current FS
      heightDiff = prev.intermediateSight - current.foreSight;
    }
    else if (current.foreSight !== null) {
      // Formula 5: consecutive foresights — walk backwards to find the last BS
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

    current.heightDifference =
      heightDiff !== null ? Number(heightDiff.toFixed(3)) : null;

    // Classify as rise, fall, or level based on sign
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

      // RL = previous RL + height difference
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

  riseSum = Number(riseSum.toFixed(3));
  fallSum = Number(fallSum.toFixed(3));
  backSightSum = Number(backSightSum.toFixed(3));
  foreSightSum = Number(foreSightSum.toFixed(3));
  intermediateSightSum = Number(intermediateSightSum.toFixed(3));

  const sumDifference = Number((backSightSum - foreSightSum).toFixed(3));
  const riseFallDifference = Number((riseSum - fallSum).toFixed(3));

  // Use survey entry order, not a re-sort by interval — interval is each
  // point's own spacing, not a chainage, so sorting by it reorders the
  // survey whenever spacings differ and silently disagrees with
  // heightOfCollimation.js (which uses entry order) on identical input.
  const lastRL =
    calculatedPoints.length > 0
      ? calculatedPoints[calculatedPoints.length - 1].reducedLevel
      : null;

  const firstRL =
    calculatedPoints.length > 0 ? calculatedPoints[0].reducedLevel : null;

  const levelDifference =
    lastRL !== null && firstRL !== null
      ? Number((lastRL - firstRL).toFixed(3))
      : null;

  const closingError = levelDifference;

  // Arithmetic check: all three must agree within tolerance
  // ΣBS - ΣFS = ΣRise - ΣFall = last RL - first RL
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
