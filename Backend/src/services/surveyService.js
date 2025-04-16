export const calculateSurveyData = (points, startBenchMark) => {
  let backSightSum = 0;
  let foreSightSum = 0;
  let totalDistance = 0;
  let riseSum = 0;
  let fallSum = 0;
  let currentHOC = null; // Height of Collimation / Height of Instrument

  const calculatedPoints = [];

  points.forEach((point, index) => {
    // Create calculated point with all original data + intermediateSight
    const calculatedPoint = {
      pointId: point.pointId,
      stationName: point.stationName,
      backSight: point.backSight,
      intermediateSight: point.intermediateSight, // Added IS field
      foreSight: point.foreSight,
      interval: point.interval,
      remarks: point.remarks,
      _id: point._id,
      reducedLevel: null,
      rise: null,
      fall: null,
      movementType: null,
      hoc: null, // Store HOC for reference if needed
    };

    // Add to distance sum
    totalDistance += point.interval || 0;

    // --- RL Calculation using HOC Method ---

    if (point.backSight !== null && point.backSight !== undefined) {
      // Backsight reading: Establishes a new HOC
      backSightSum += point.backSight;

      if (index === 0) {
        // First point (Benchmark)
        calculatedPoint.reducedLevel = startBenchMark;
        calculatedPoint.movementType = 'benchmark';
      } else {
        // Must be a Change Point (BS reading after an FS)
        // Its RL should have been determined by the previous FS reading
        const prevCalculatedPoint = calculatedPoints[index - 1];
        if (prevCalculatedPoint?.reducedLevel === null) {
          console.error(
            "Error: Backsight found but previous point's RL is unknown.",
            point
          );
          // Handle error appropriately - throw, or set error state
          calculatedPoint.reducedLevel = NaN; // Indicate error
        } else {
          calculatedPoint.reducedLevel = prevCalculatedPoint.reducedLevel;
        }
        // Rise/Fall for the BS row itself is typically zero or null
      }

      if (!isNaN(calculatedPoint.reducedLevel)) {
        currentHOC = Number(
          (calculatedPoint.reducedLevel + point.backSight).toFixed(3)
        );
        calculatedPoint.hoc = currentHOC;
      } else {
        currentHOC = null; // Cannot calculate HOC if RL is unknown
      }
      calculatedPoint.rise = null;
      calculatedPoint.fall = null;
    } else if (
      point.intermediateSight !== null &&
      point.intermediateSight !== undefined
    ) {
      // Intermediate Sight reading
      if (currentHOC === null) {
        console.error(
          'Error: Intermediate sight found without a preceding backsight/HOC.',
          point
        );
        calculatedPoint.reducedLevel = NaN; // Indicate error
      } else {
        calculatedPoint.reducedLevel = Number(
          (currentHOC - point.intermediateSight).toFixed(3)
        );
      }
      calculatedPoint.movementType = 'intermediate';
    } else if (point.foreSight !== null && point.foreSight !== undefined) {
      // Foresight reading: Closes the current instrument setup
      foreSightSum += point.foreSight;
      if (currentHOC === null) {
        console.error(
          'Error: Foresight found without a preceding backsight/HOC.',
          point
        );
        calculatedPoint.reducedLevel = NaN; // Indicate error
      } else {
        calculatedPoint.reducedLevel = Number(
          (currentHOC - point.foreSight).toFixed(3)
        );
        calculatedPoint.hoc = currentHOC; // Store the HOC used for this FS calc
        // After an FS, the HOC is no longer valid for subsequent points until a new BS
        // We don't strictly need to set currentHOC = null here,
        // as the logic relies on finding a BS to set it again.
      }
      calculatedPoint.movementType = 'foresight';
    } else {
      // Point with no reading (e.g., just distance/remarks)
      // Inherit RL from previous point? Or treat as error?
      // Inheriting might be problematic if it's meant to be a CP setup.
      // For now, let's assume points without readings don't change RL.
      if (index > 0) {
        calculatedPoint.reducedLevel = calculatedPoints[index - 1].reducedLevel;
      } else {
        calculatedPoint.reducedLevel = startBenchMark; // Should not happen if first point is BM
      }
      calculatedPoint.movementType = 'no_reading';
    }

    // --- Rise/Fall Calculation (as a check, based on consecutive RLs) ---
    if (
      index > 0 &&
      calculatedPoints[index - 1].reducedLevel !== null &&
      calculatedPoint.reducedLevel !== null &&
      !isNaN(calculatedPoint.reducedLevel) &&
      !isNaN(calculatedPoints[index - 1].reducedLevel)
    ) {
      const prevRL = calculatedPoints[index - 1].reducedLevel;
      const currentRL = calculatedPoint.reducedLevel;
      const difference = Number((currentRL - prevRL).toFixed(3));

      // Assign rise/fall unless it's the BS row of a CP (which has no rise/fall itself)
      if (
        !(
          point.backSight !== null &&
          point.backSight !== undefined &&
          index > 0
        )
      ) {
        if (difference > 0) {
          calculatedPoint.rise = difference;
          calculatedPoint.fall = null;
          if (calculatedPoint.movementType !== 'benchmark')
            riseSum += difference; // Don't add rise/fall relative to benchmark row itself if using HOC? Check convention. Let's add for now.
          if (!calculatedPoint.movementType)
            calculatedPoint.movementType = 'rise'; // Overwrite if not set
        } else if (difference < 0) {
          calculatedPoint.fall = Math.abs(difference);
          calculatedPoint.rise = null;
          if (calculatedPoint.movementType !== 'benchmark')
            fallSum += Math.abs(difference);
          if (!calculatedPoint.movementType)
            calculatedPoint.movementType = 'fall'; // Overwrite if not set
        } else {
          calculatedPoint.rise = null;
          calculatedPoint.fall = null;
          if (!calculatedPoint.movementType)
            calculatedPoint.movementType = 'level';
        }
      }
    } else if (index === 0) {
      // First point has no rise/fall relative to anything before it
      calculatedPoint.rise = null;
      calculatedPoint.fall = null;
    }

    calculatedPoints.push(calculatedPoint);
  });

  // Final Checks and Summary
  riseSum = Number(riseSum.toFixed(3));
  fallSum = Number(fallSum.toFixed(3));
  backSightSum = Number(backSightSum.toFixed(3));
  foreSightSum = Number(foreSightSum.toFixed(3));

  // Check 1: ΣBS - ΣFS = ΣRise - ΣFall
  const check1_LHS = Number((backSightSum - foreSightSum).toFixed(3));
  const check1_RHS = Number((riseSum - fallSum).toFixed(3));
  const arithmeticCheckOk = Math.abs(check1_LHS - check1_RHS) < 0.0001; // Allow for minor float precision issues

  // Check 2: ΣBS - ΣFS = Last RL - First RL
  const firstRL = calculatedPoints[0]?.reducedLevel ?? NaN;
  const lastRL =
    calculatedPoints[calculatedPoints.length - 1]?.reducedLevel ?? NaN;
  const check2_RHS = Number((lastRL - firstRL).toFixed(3));
  const levelDifferenceCheckOk = Math.abs(check1_LHS - check2_RHS) < 0.0001;

  // Closing Error Calculation (similar logic, but ensure lastRL is valid)
  const isLoop =
    points.length > 1 &&
    points[0]?.stationName === points[points.length - 1]?.stationName;
  const closingError =
    isNaN(lastRL) || isNaN(firstRL)
      ? NaN
      : Number((lastRL - firstRL).toFixed(3));

  const allowableError = isNaN(totalDistance)
    ? NaN
    : Number(
        (0.024 * Math.sqrt(Math.max(0, totalDistance) / 1000)).toFixed(3) // Use Math.max to prevent sqrt of negative
      );
  const isWithinTolerance =
    !isNaN(closingError) &&
    !isNaN(allowableError) &&
    Math.abs(closingError) <= allowableError;

  return {
    points: calculatedPoints,
    summary: {
      totalPoints: points.length,
      totalRise: riseSum,
      totalFall: fallSum,
      closingError: closingError, // Can be positive or negative
      isLoop,
      totalDistance,
      allowableError,
      isWithinTolerance,
      arithmeticCheckOk, // Added check result
      levelDifferenceCheckOk, // Added check result
      calculations: {
        backSightSum,
        foreSightSum,
        sumDifference: check1_LHS, // ΣBS - ΣFS
        levelDifference: check2_RHS, // Last RL - First RL
      },
    },
  };
};
