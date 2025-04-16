import LevelingSurvey from '../models/LevelingSurvey.js';
import { calculateRiseAndFall } from '../utils/riseAndFall.js';
import { calculateHeightOfCollimation } from '../utils/heightOfCollimation.js';

// Create new survey
export const createSurvey = async (req, res) => {
  try {
    const { surveyPoints, startBenchMark, ...surveyData } = req.body;

    // Use the new utility functions
    const calculationMethod =
      req.query.calculationType === 'riseAndFall'
        ? calculateRiseAndFall
        : calculateHeightOfCollimation;

    const calculatedData = calculationMethod(surveyPoints, startBenchMark);

    const survey = new LevelingSurvey({
      ...surveyData,
      userId: req.user.id,
      benchmarkElevation: startBenchMark, // Use the standardized field name
      points: surveyPoints, // Store original points, not calculated ones
      calculations: {
        backSightSum: calculatedData.summary.calculations.backSightSum,
        foreSightSum: calculatedData.summary.calculations.foreSightSum,
        intermediateSightSum:
          calculatedData.summary.calculations.intermediateSightSum || 0,
        sumDifference: calculatedData.summary.calculations.sumDifference,
        levelDifference: calculatedData.summary.calculations.levelDifference,
        allowableError: calculatedData.summary.allowableError,
        isWithinTolerance: calculatedData.summary.isWithinTolerance,
        totalRise: calculatedData.summary.totalRise,
        totalFall: calculatedData.summary.totalFall,
      },
      status: 'draft',
    });

    await survey.save();

    return res.status(201).json({
      success: true,
      message: 'Survey created successfully',
      data: {
        survey,
        calculatedData,
      },
    });
  } catch (error) {
    console.error('Error creating survey:', error);
    return res.status(500).json({
      success: false,
      message: `Error creating survey: ${error.message}`,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

// Get all surveys with pagination
export const getSurveys = async (req, res) => {
  try {
    const { page = 1, limit = 50, sort = '-createdAt' } = req.query;

    const surveys = await LevelingSurvey.find({ userId: req.user.id })
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('instrumentId', 'type manufacturer model');

    const total = await LevelingSurvey.countDocuments({ userId: req.user.id });

    return res.status(200).json({
      success: true,
      data: {
        surveys,
        totalPages: Math.ceil(total / limit),
        currentPage: Number(page),
        total,
      },
    });
  } catch (error) {
    console.error('Error fetching surveys:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching surveys',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

// Get single survey by ID
export const getSurveyById = async (req, res) => {
  try {
    const survey = await LevelingSurvey.findOne({
      _id: req.params.id,
      userId: req.user.id,
    }).populate('instrumentId', 'type manufacturer model');

    if (!survey) {
      return res.status(404).json({
        success: false,
        message: 'Survey not found',
      });
    }

    // Calculate survey data on demand
    const calculationMethod =
      req.query.calculationType === 'riseAndFall'
        ? calculateRiseAndFall
        : calculateHeightOfCollimation;

    try {
      const calculatedData = calculationMethod(
        survey.points,
        survey.benchmarkElevation
      );

      return res.status(200).json({
        success: true,
        data: {
          ...survey.toObject(),
          calculatedData,
          calculationType: req.query.calculationType || 'heightOfCollimation',
        },
      });
    } catch (calcError) {
      console.error('Error calculating survey data:', calcError);
      // Return survey without calculations if they fail
      return res.status(200).json({
        success: true,
        data: survey,
        calculationError: calcError.message,
      });
    }
  } catch (error) {
    console.error('Error fetching survey:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching survey',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

// Update survey
export const updateSurvey = async (req, res) => {
  try {
    const { surveyPoints, startBenchMark, ...surveyData } = req.body;
    const calculationType = req.query.calculationType || 'heightOfCollimation';

    // Prepare update data
    const updateData = {
      ...surveyData,
      updatedAt: new Date(),
    };

    // Update benchmark elevation if provided
    if (startBenchMark !== undefined) {
      updateData.benchmarkElevation = startBenchMark;
    }

    // Update points if provided
    if (surveyPoints) {
      updateData.points = surveyPoints;

      // Calculate updated survey data
      const calculationMethod =
        calculationType === 'riseAndFall'
          ? calculateRiseAndFall
          : calculateHeightOfCollimation;

      try {
        const calculatedData = calculationMethod(
          surveyPoints,
          startBenchMark ||
            (await LevelingSurvey.findById(req.params.id)).benchmarkElevation
        );

        // Update calculation fields
        updateData.calculations = {
          backSightSum: calculatedData.summary.calculations.backSightSum,
          foreSightSum: calculatedData.summary.calculations.foreSightSum,
          intermediateSightSum:
            calculatedData.summary.calculations.intermediateSightSum || 0,
          sumDifference: calculatedData.summary.calculations.sumDifference,
          levelDifference: calculatedData.summary.calculations.levelDifference,
          allowableError: calculatedData.summary.allowableError,
          isWithinTolerance: calculatedData.summary.isWithinTolerance,
          totalRise: calculatedData.summary.totalRise,
          totalFall: calculatedData.summary.totalFall,
        };
      } catch (calcError) {
        console.error(
          'Error calculating survey data during update:',
          calcError
        );
      }
    }

    const survey = await LevelingSurvey.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      updateData,
      { new: true }
    ).populate('instrumentId', 'type manufacturer model');

    if (!survey) {
      return res.status(404).json({
        success: false,
        message: 'Survey not found',
      });
    }

    // Calculate fresh survey data for the response
    if (!req.query.skipCalculations) {
      try {
        const calculationMethod =
          calculationType === 'riseAndFall'
            ? calculateRiseAndFall
            : calculateHeightOfCollimation;

        const calculatedData = calculationMethod(
          survey.points,
          survey.benchmarkElevation
        );

        return res.status(200).json({
          success: true,
          message: 'Survey updated successfully',
          data: {
            ...survey.toObject(),
            calculatedData,
            calculationType,
          },
        });
      } catch (calcError) {
        console.error('Error calculating final survey data:', calcError);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Survey updated successfully',
      data: survey,
    });
  } catch (error) {
    console.error('Error updating survey:', error);
    return res.status(500).json({
      success: false,
      message: 'Error updating survey',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

// Delete survey
export const deleteSurvey = async (req, res) => {
  try {
    const survey = await LevelingSurvey.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!survey) {
      return res.status(404).json({
        success: false,
        message: 'Survey not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Survey deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting survey:', error);
    return res.status(500).json({
      success: false,
      message: 'Error deleting survey',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};
