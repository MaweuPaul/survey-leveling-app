import { calculateSurveyData } from './surveyService.js';

export const surveyPreSave = async function (next) {
  try {
    const { points, summary } = calculateSurveyData(
      this.surveyPoints,
      this.startBenchMark
    );

    // Update survey points while preserving all original data
    this.surveyPoints = points.map((point) => ({
      pointId: point.pointId,
      stationName: point.stationName,
      backSight: point.backSight,
      foreSight: point.foreSight,
      reducedLevel: point.reducedLevel,
      interval: point.interval,
      remarks: point.remarks,
      movementType: point.movementType,
      rise: point.rise,
      fall: point.fall,
      _id: point._id,
    }));

    // Set calculations
    this.calculations = {
      backSightSum: summary.calculations.backSightSum,
      foreSightSum: summary.calculations.foreSightSum,
      sumDifference: summary.calculations.sumDifference,
      levelDifference: summary.calculations.levelDifference,
      allowableError: summary.allowableError,
      isWithinTolerance: summary.isWithinTolerance,
      rise: summary.totalRise,
      fall: summary.totalFall,
    };

    // Set survey metrics
    this.totalDistance = summary.totalDistance;
    this.closingError = summary.closingError;

    // Update status if all points have reduced levels
    if (
      this.status === 'in_progress' &&
      points.every((p) => p.reducedLevel !== undefined)
    ) {
      this.status = 'completed';
    }

    next();
  } catch (error) {
    next(error);
  }
};
