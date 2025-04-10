import { Survey } from '../models/survey.js';
import { calculateSurveyData } from '../services/surveyService.js';

// Create new survey
export const createSurvey = async (req, res) => {
  try {
    const { surveyPoints, startBenchMark, ...surveyData } = req.body;

    const calculatedData = calculateSurveyData(surveyPoints, startBenchMark);

    const survey = new Survey({
      ...surveyData,
      user: req.user.id,
      startBenchMark,
      surveyPoints: calculatedData.points,
      closingError: calculatedData.summary.closingError,
      totalDistance: calculatedData.summary.totalPoints - 1,
    });

    await survey.save();

    return res.status(201).json({
      success: true,
      message: 'Survey created successfully',
      data: {
        survey,
        summary: calculatedData.summary,
      },
    });
  } catch (error) {
    console.error('Survey creation error:', error);
    return res.status(500).json({
      success: false,
      message: `Error creating survey ${error.message}`,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get all surveys with pagination
export const getSurveys = async (req, res) => {
  try {
    const { page = 1, limit = 50, sort = '-createdAt' } = req.query;

    const surveys = await Survey.find({ user: req.user.id })
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('instrument', 'type manufacturer model');

    const total = await Survey.countDocuments({ user: req.user.id });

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
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get single survey by ID
export const getSurveyById = async (req, res) => {
  try {
    const survey = await Survey.findOne({
      _id: req.params.id,
      user: req.user.id,
    }).populate('instrument', 'type manufacturer model');

    if (!survey) {
      return res.status(404).json({
        success: false,
        message: 'Survey not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: survey,
    });
  } catch (error) {
    console.error('Error fetching survey:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching survey',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Update survey
export const updateSurvey = async (req, res) => {
  try {
    const { surveyPoints, startBenchMark, ...surveyData } = req.body;

    if (surveyPoints) {
      const calculatedData = calculateSurveyData(surveyPoints, startBenchMark);
      surveyData.surveyPoints = calculatedData.points;
      surveyData.closingError = calculatedData.summary.closingError;
      surveyData.totalDistance = calculatedData.summary.totalPoints - 1;
    }

    const survey = await Survey.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      {
        ...surveyData,
        startBenchMark,
        updatedAt: new Date(),
      },
      { new: true }
    );

    if (!survey) {
      return res.status(404).json({
        success: false,
        message: 'Survey not found',
      });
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
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Delete survey
export const deleteSurvey = async (req, res) => {
  try {
    const survey = await Survey.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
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
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
