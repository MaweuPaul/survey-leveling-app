export const calculateSurveyData = (points, startBenchMark) => {
  let backSightSum = 0;
  let foreSightSum = 0;
  let totalDistance = 0;
  let riseSum = 0;
  let fallSum = 0;

  // First pass: Calculate reduced levels
  const calculatedPoints = [];

  points.forEach((point, index) => {
    // Create calculated point with all original data
    const calculatedPoint = {
      pointId: point.pointId,
      stationName: point.stationName,
      backSight: point.backSight,
      foreSight: point.foreSight,
      interval: point.interval,
      remarks: point.remarks,
      _id: point._id,
    };

    // Add to BS/FS sums if values exist
    if (point.backSight) backSightSum += point.backSight;
    if (point.foreSight) foreSightSum += point.foreSight;

    // Add to distance sum
    totalDistance += point.interval || 0;

    if (index === 0) {
      // First point (Benchmark)
      calculatedPoint.movementType = 'benchmark';
      calculatedPoint.reducedLevel = startBenchMark;
      calculatedPoint.rise = null;
      calculatedPoint.fall = null;
    } else {
      const prevPoint = calculatedPoints[index - 1];

      // Calculate reduced level using previous point's data
      if (point.backSight !== null && point.foreSight !== null) {
        // Standard change point calculation (this is the CP to CP case)
        calculatedPoint.reducedLevel = Number(
          (
            prevPoint.reducedLevel +
            prevPoint.backSight -
            point.foreSight
          ).toFixed(3)
        );
      } else if (point.backSight === null && point.foreSight !== null) {
        // Last point with only foresight (typical closing point)
        calculatedPoint.reducedLevel = Number(
          (prevPoint.reducedLevel - point.foreSight).toFixed(3)
        );
      } else if (point.backSight !== null && point.foreSight === null) {
        // Point with only backsight
        calculatedPoint.reducedLevel = Number(
          (prevPoint.reducedLevel + point.backSight).toFixed(3)
        );
      } else {
        // Neither backsight nor foresight (unusual case)
        calculatedPoint.reducedLevel = prevPoint.reducedLevel;
      }

      // Calculate rise or fall based on difference from previous point
      const difference = Number(
        (calculatedPoint.reducedLevel - prevPoint.reducedLevel).toFixed(3)
      );

      if (difference > 0) {
        calculatedPoint.movementType = 'rise';
        calculatedPoint.rise = difference;
        calculatedPoint.fall = null;
        riseSum += difference;
      } else if (difference < 0) {
        calculatedPoint.movementType = 'fall';
        calculatedPoint.fall = Math.abs(difference);
        calculatedPoint.rise = null;
        fallSum += Math.abs(difference);
      } else {
        calculatedPoint.movementType = 'level';
        calculatedPoint.rise = null;
        calculatedPoint.fall = null;
      }
    }

    calculatedPoints.push(calculatedPoint);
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

export const calculateHeightOfCollimation = (points, startBenchMark) => {
  let backSightSum = 0;
  let foreSightSum = 0;
  let totalDistance = 0;
  let currentInstrumentSetup = null;
  let heightOfCollimations = [];

  const calculatedPoints = [];

  points.forEach((point, index) => {
    // Create calculated point with all original data
    const calculatedPoint = {
      pointId: point.pointId,
      stationName: point.stationName,
      backSight: point.backSight,
      foreSight: point.foreSight,
      interval: point.interval,
      remarks: point.remarks,
      _id: point._id,
    };

    // Add to BS/FS sums if values exist
    if (point.backSight) backSightSum += point.backSight;
    if (point.foreSight) foreSightSum += point.foreSight;

    // Add to distance sum
    totalDistance += point.interval || 0;

    // Determine if this is a new instrument setup
    if (
      point.backSight &&
      (index === 0 ||
        (points[index - 1].foreSight && !points[index - 1].backSight))
    ) {
      // This is a new instrument setup (first point or after a foresight-only point)
      let referenceRL =
        index === 0 ? startBenchMark : calculatedPoints[index - 1].reducedLevel;
      currentInstrumentSetup = {
        setupIndex: heightOfCollimations.length,
        heightOfCollimation: Number((referenceRL + point.backSight).toFixed(3)),
        pointIndices: [index],
      };
      heightOfCollimations.push(currentInstrumentSetup);
    } else if (point.backSight) {
      // Additional backsight at existing setup
      currentInstrumentSetup.pointIndices.push(index);
    }

    // Calculate reduced level
    if (index === 0) {
      // First point (Benchmark)
      calculatedPoint.movementType = 'benchmark';
      calculatedPoint.reducedLevel = startBenchMark;
      calculatedPoint.heightOfInstrument =
        currentInstrumentSetup.heightOfCollimation;
      calculatedPoint.heightOfCollimationIndex =
        currentInstrumentSetup.setupIndex;
    } else if (point.foreSight) {
      // Calculate RL using height of collimation
      const associatedHOC =
        currentInstrumentSetup?.heightOfCollimation ||
        heightOfCollimations[heightOfCollimations.length - 1]
          .heightOfCollimation;

      calculatedPoint.reducedLevel = Number(
        (associatedHOC - point.foreSight).toFixed(3)
      );
      calculatedPoint.heightOfInstrument = associatedHOC;
      calculatedPoint.heightOfCollimationIndex =
        currentInstrumentSetup?.setupIndex || heightOfCollimations.length - 1;

      // Determine if rise or fall compared to previous point
      const prevPoint = calculatedPoints[index - 1];
      const difference = Number(
        (calculatedPoint.reducedLevel - prevPoint.reducedLevel).toFixed(3)
      );

      if (difference > 0) {
        calculatedPoint.movementType = 'rise';
        calculatedPoint.rise = difference;
        calculatedPoint.fall = null;
      } else if (difference < 0) {
        calculatedPoint.movementType = 'fall';
        calculatedPoint.fall = Math.abs(difference);
        calculatedPoint.rise = null;
      } else {
        calculatedPoint.movementType = 'level';
        calculatedPoint.rise = null;
        calculatedPoint.fall = null;
      }
    } else if (point.backSight) {
      // This is a backsight without foresight (e.g., midpoint of a traverse)
      calculatedPoint.reducedLevel = Number(
        (currentInstrumentSetup.heightOfCollimation - point.backSight).toFixed(
          3
        )
      );
      calculatedPoint.heightOfInstrument =
        currentInstrumentSetup.heightOfCollimation;
      calculatedPoint.heightOfCollimationIndex =
        currentInstrumentSetup.setupIndex;

      // Determine if rise or fall compared to previous point
      const prevPoint = calculatedPoints[index - 1];
      const difference = Number(
        (calculatedPoint.reducedLevel - prevPoint.reducedLevel).toFixed(3)
      );

      if (difference > 0) {
        calculatedPoint.movementType = 'rise';
        calculatedPoint.rise = difference;
        calculatedPoint.fall = null;
      } else if (difference < 0) {
        calculatedPoint.movementType = 'fall';
        calculatedPoint.fall = Math.abs(difference);
        calculatedPoint.rise = null;
      } else {
        calculatedPoint.movementType = 'level';
        calculatedPoint.rise = null;
        calculatedPoint.fall = null;
      }
    }

    calculatedPoints.push(calculatedPoint);
  });

  // Calculate sums of rises and falls
  let riseSum = 0;
  let fallSum = 0;
  calculatedPoints.forEach((point) => {
    if (point.rise) riseSum += point.rise;
    if (point.fall) fallSum += point.fall;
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
    heightOfCollimations: heightOfCollimations,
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
        heightOfCollimations: heightOfCollimations.map(
          (hoc) => hoc.heightOfCollimation
        ),
      },
    },
  };
};
