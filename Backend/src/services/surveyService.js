export const calculateSurveyData = (points, startBenchMark) => {
  let currentRL = startBenchMark;
  let riseSum = 0;
  let fallSum = 0;
  let totalDistance = 0;
  let backSightSum = 0;
  let foreSightSum = 0;

  const calculatedPoints = points.map((point, index) => {
    // Preserve ALL original point data
    const calculatedPoint = {
      pointId: point.pointId,
      stationName: point.stationName,
      backSight: point.backSight,
      foreSight: point.foreSight,
      interval: point.interval,
      remarks: point.remarks,
      _id: point._id,
    };

    // Add to BS/FS sums
    if (point.backSight) backSightSum += point.backSight;
    if (point.foreSight) foreSightSum += point.foreSight;

    if (index === 0) {
      // First point (Benchmark)
      calculatedPoint.movementType = 'benchmark';
      calculatedPoint.reducedLevel = startBenchMark;
      calculatedPoint.rise = null;
      calculatedPoint.fall = null;
      currentRL = startBenchMark;
    } else if (index === points.length - 1) {
      // Last point
      calculatedPoint.movementType = 'fall';
      calculatedPoint.fall = Number(point.foreSight.toFixed(3));
      calculatedPoint.rise = null;
      fallSum += calculatedPoint.fall;
      currentRL = Number((currentRL - calculatedPoint.fall).toFixed(3));
    } else {
      // Change points
      const sightDifference = point.backSight - point.foreSight;
      calculatedPoint.movementType = 'rise';
      calculatedPoint.rise = Number(sightDifference.toFixed(3));
      calculatedPoint.fall = null;
      riseSum += calculatedPoint.rise;
      currentRL = Number((currentRL + calculatedPoint.rise).toFixed(3));
    }

    calculatedPoint.reducedLevel = currentRL;
    totalDistance += point.interval || 0;

    return calculatedPoint;
  });

  // Round sums to 3 decimal places
  riseSum = Number(riseSum.toFixed(3));
  fallSum = Number(fallSum.toFixed(3));
  backSightSum = Number(backSightSum.toFixed(3));
  foreSightSum = Number(foreSightSum.toFixed(3));

  const sumDifference = Number((backSightSum - foreSightSum).toFixed(3));
  const isLoop =
    points[0]?.stationName === points[points.length - 1]?.stationName;

  const levelDifference = Number(
    (
      calculatedPoints[calculatedPoints.length - 1].reducedLevel -
      startBenchMark
    ).toFixed(3)
  );

  const closingError = isLoop
    ? Math.abs(levelDifference)
    : Math.abs(sumDifference);
  const allowableError = Number(
    (0.024 * Math.sqrt(totalDistance / 1000)).toFixed(3)
  );
  const isWithinTolerance = closingError <= allowableError;

  return {
    points: calculatedPoints,
    summary: {
      totalPoints: points.length,
      totalRise: riseSum,
      totalFall: fallSum,
      closingError,
      isLoop,
      totalDistance,
      allowableError,
      isWithinTolerance,
      calculations: {
        backSightSum,
        foreSightSum,
        sumDifference,
        levelDifference,
      },
    },
  };
};
