/**
 * Leveling Survey Controller
 * Handles CRUD operations for leveling surveys with support for multiple calculation methods
 */

import LevelingSurvey from '../models/LevelingSurvey.js';
import { calculateHeightOfCollimation } from '../utils/heightOfCollimation.js';
import { calculateRiseAndFall } from '../utils/riseAndFall.js';

// Valid calculation methods
const VALID_CALCULATION_TYPES = ['heightOfCollimation', 'riseAndFall'];

/**
 * Validate the calculation type provided in the request
 * @param {string} type - The calculation type to validate
 * @returns {string} - The validated calculation type
 */
const validateCalculationType = (type) => {
  if (!type) return 'riseAndFall'; // Default to Rise and Fall method

  const validatedType = type.trim().toLowerCase();

  if (validatedType === 'hoc') return 'heightOfCollimation';
  if (validatedType === 'raf') return 'riseAndFall';

  return VALID_CALCULATION_TYPES.includes(validatedType)
    ? validatedType
    : 'riseAndFall'; // Use riseAndFall as fallback
};

/**
 * Sanitize survey response to remove duplicated and unnecessary data
 * @param {Object} survey - The survey object to sanitize
 * @param {Object} calculatedData - The calculated data for the survey
 * @param {String} calculationType - The calculation type used
 * @returns {Object} - Sanitized survey data
 */
const sanitizeSurveyResponse = (survey, calculatedData, calculationType) => {
  // Create a clean response object with project info
  const cleanResponse = {
    _id: survey._id,
    projectName: survey.projectName,
    projectLocation: survey.projectLocation,
    company: survey.company,
    surveyor: survey.surveyor,
    benchmarkElevation: survey.benchmarkElevation,
    weather: survey.weather,
    date: survey.date,
    calculations: survey.calculations,
  };

  // If no calculated data is available, just return the raw points
  if (!calculatedData || !calculatedData.points) {
    cleanResponse.points = survey.points;
    return cleanResponse;
  }

  // Format the calculated points to include only necessary fields
  const formattedPoints = calculatedData.points.map((point) => {
    // Determine if this is a change point (has both BS and FS)
    const isChangePoint = point.backSight !== null && point.foreSight !== null;

    // For calculated points, only include essential fields
    const formattedPoint = {
      pointId: point.pointId,
      stationName: point.stationName,
      backSight: point.backSight,
      intermediateSight: point.intermediateSight,
      foreSight: point.foreSight,
      interval: point.interval,
      remarks: point.remarks,
      movementType: point.movementType,
      reducedLevel: point.reducedLevel,
      isChangePoint: isChangePoint,
    };

    // Include rise and fall only for Rise and Fall method
    if (calculationType === 'riseAndFall') {
      if (point.rise !== null) formattedPoint.rise = point.rise;
      if (point.fall !== null) formattedPoint.fall = point.fall;
    }

    // Include Height of Collimation values for HoC method
    if (calculationType === 'heightOfCollimation') {
      if (point.heightOfCollimation !== null)
        formattedPoint.heightOfCollimation = point.heightOfCollimation;
      if (
        point.heightDifference !== null &&
        point.heightDifference !== undefined
      )
        formattedPoint.heightDifference = point.heightDifference;
    }

    return formattedPoint;
  });

  // Add the calculated points to the response
  cleanResponse.points = formattedPoints;

  // Include all summary data
  cleanResponse.summary = calculatedData.summary;

  return cleanResponse;
};

/**
 * Get all surveys
 * @route GET /api/surveys/list
 * @access Private
 */
export const getAllSurveys = async (req, res) => {
  try {
    const surveys = await LevelingSurvey.find({
      userId: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: surveys.length,
      data: surveys,
    });
  } catch (error) {
    console.error('Error getting surveys:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

/**
 * Get survey by ID with calculations
 * @route GET /api/surveys/:id
 * @param {string} id - Survey ID
 * @param {string} calculationType - Type of calculation to use (query parameter)
 * @access Private
 */
export const getSurveyById = async (req, res) => {
  try {
    const { id } = req.params;
    const calculationType = validateCalculationType(req.query.calculationType);

    const survey = await LevelingSurvey.findById(id).populate('points');

    if (!survey) {
      return res.status(404).json({
        success: false,
        message: 'Survey not found',
      });
    }

    // Verify ownership
    if (survey.userId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this survey',
      });
    }

    // Process survey data with selected calculation method
    try {
      let calculatedData;

      // Choose calculation method based on validated calculation type
      if (calculationType === 'riseAndFall') {
        calculatedData = calculateRiseAndFall(
          survey.points,
          survey.benchmarkElevation
        );
      } else {
        // Default to height of collimation method
        calculatedData = calculateHeightOfCollimation(
          survey.points,
          survey.benchmarkElevation
        );
      }

      // Return the sanitized survey with calculated data
      return res.status(200).json({
        success: true,
        data: sanitizeSurveyResponse(survey, calculatedData, calculationType),
      });
    } catch (calcError) {
      console.error('Error calculating survey data:', calcError);
      // Still return the survey, but with an error message about calculations
      return res.status(200).json({
        success: true,
        data: sanitizeSurveyResponse(survey, null, calculationType),
        calculationError: calcError.message,
      });
    }
  } catch (error) {
    console.error('Error getting survey:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

/**
 * Create new survey
 * @route POST /api/surveys/create
 * @access Private
 */
export const createSurvey = async (req, res) => {
  try {
    const surveyData = { ...req.body };

    // Add user ID from authenticated request
    surveyData.userId = req.user.id;

    // Handle points data from either surveyPoints or points field
    const pointsData = surveyData.surveyPoints || surveyData.points || [];

    // Remove both fields to avoid duplication in the database
    delete surveyData.surveyPoints;
    delete surveyData.points;

    // Process points to add required fields
    const processedPoints = pointsData.map((point, index) => {
      const hasBS = point.backSight !== null && point.backSight !== undefined;
      const hasFS = point.foreSight !== null && point.foreSight !== undefined;
      const hasIS =
        point.intermediateSight !== null &&
        point.intermediateSight !== undefined;

      // Create a processed point with all fields
      const processedPoint = {
        ...point,
        interval: point.interval || 0, // Default interval to 0 if missing
      };

      // Add movementType based on point type
      if (!processedPoint.movementType) {
        if (index === 0) {
          processedPoint.movementType = 'benchmark';
        } else if (hasIS && !hasBS && !hasFS) {
          processedPoint.movementType = 'intermediate';
        } else if (hasBS && !hasFS) {
          processedPoint.movementType = 'level'; // Change point with backSight
        } else if (hasFS && !hasBS) {
          processedPoint.movementType = 'level'; // Final point with foreSight
        } else if (hasBS && hasFS) {
          processedPoint.movementType = 'level'; // Change point with both sights
        } else {
          processedPoint.movementType = 'level'; // Default
        }
      }

      return processedPoint;
    });

    // Add the processed points to the survey data
    surveyData.points = processedPoints;

    // Handle calculation type - preserve from body if present, otherwise use query parameter
    surveyData.calculations = surveyData.calculations || {};

    if (req.query.calculationType) {
      // If query parameter is provided, it takes priority
      surveyData.calculations.calculationType = validateCalculationType(
        req.query.calculationType
      );
    } else if (surveyData.calculations.calculationType) {
      // Otherwise preserve the calculation type from the request body
      surveyData.calculations.calculationType = validateCalculationType(
        surveyData.calculations.calculationType
      );
    } else {
      // Set default if neither is present
      surveyData.calculations.calculationType = 'riseAndFall';
    }

    const survey = await LevelingSurvey.create(surveyData);

    // If calculation is requested on creation, perform it
    if (
      req.query.calculate === 'true' &&
      survey.points &&
      survey.points.length > 0
    ) {
      try {
        // Use the calculation type saved in the survey
        const calculationType =
          survey.calculations?.calculationType || 'riseAndFall';

        // Calculate survey data using the specified method
        let calculatedData;
        if (calculationType === 'riseAndFall') {
          calculatedData = calculateRiseAndFall(
            survey.points,
            survey.benchmarkElevation
          );
        } else {
          calculatedData = calculateHeightOfCollimation(
            survey.points,
            survey.benchmarkElevation
          );
        }

        return res.status(201).json({
          success: true,
          data: sanitizeSurveyResponse(survey, calculatedData, calculationType),
        });
      } catch (calcError) {
        // Return survey without calculations if they fail
        console.error('Error calculating survey data on creation:', calcError);
      }
    }

    return res.status(201).json({
      success: true,
      data: sanitizeSurveyResponse(
        survey,
        null,
        survey.calculations?.calculationType
      ),
    });
  } catch (error) {
    console.error('Error creating survey:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: messages,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

/**
 * Update existing survey
 * @route PUT /api/surveys/:id
 * @param {string} id - Survey ID
 * @param {string} calculationType - Type of calculation to use (query parameter)
 * @access Private
 */
export const updateSurvey = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    const calculationType = validateCalculationType(req.query.calculationType);

    // Find survey and check ownership
    const survey = await LevelingSurvey.findById(id);

    if (!survey) {
      return res.status(404).json({
        success: false,
        message: 'Survey not found',
      });
    }

    // Check if user owns this survey
    if (survey.userId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this survey',
      });
    }

    // Handle points data from either surveyPoints or points field
    if (updateData.surveyPoints || updateData.points) {
      const pointsData = updateData.surveyPoints || updateData.points || [];

      // Remove both fields to avoid duplication in the database
      delete updateData.surveyPoints;
      delete updateData.points;

      // Process points to add required fields
      const processedPoints = pointsData.map((point, index) => {
        const hasBS = point.backSight !== null && point.backSight !== undefined;
        const hasFS = point.foreSight !== null && point.foreSight !== undefined;
        const hasIS =
          point.intermediateSight !== null &&
          point.intermediateSight !== undefined;

        // Create a processed point with all fields
        const processedPoint = {
          ...point,
          interval: point.interval || 0, // Default interval to 0 if missing
        };

        // Add movementType based on point type if missing
        if (!processedPoint.movementType) {
          if (index === 0) {
            processedPoint.movementType = 'benchmark';
          } else if (hasIS && !hasBS && !hasFS) {
            processedPoint.movementType = 'intermediate';
          } else if (hasBS && !hasFS) {
            processedPoint.movementType = 'level'; // Change point with backSight
          } else if (hasFS && !hasBS) {
            processedPoint.movementType = 'level'; // Final point with foreSight
          } else if (hasBS && hasFS) {
            processedPoint.movementType = 'level'; // Change point with both sights
          } else {
            processedPoint.movementType = 'level'; // Default
          }
        }

        return processedPoint;
      });

      // Add the processed points to the update data
      updateData.points = processedPoints;
    }

    // Handle calculation type - preserve from body if present, otherwise use query parameter
    updateData.calculations = updateData.calculations || {};

    if (req.query.calculationType) {
      // If query parameter is provided, it takes priority
      updateData.calculations.calculationType = calculationType;
    } else if (updateData.calculations.calculationType) {
      // Otherwise preserve the calculation type from the request body
      updateData.calculations.calculationType = validateCalculationType(
        updateData.calculations.calculationType
      );
    } else {
      // Set default if neither is present
      updateData.calculations.calculationType = 'riseAndFall';
    }

    // Update the survey
    const updatedSurvey = await LevelingSurvey.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    // Skip calculations if specified
    if (req.query.skipCalculations === 'true') {
      return res.status(200).json({
        success: true,
        data: sanitizeSurveyResponse(
          updatedSurvey,
          null,
          updatedSurvey.calculations?.calculationType
        ),
        message:
          'Survey updated successfully. Calculations skipped as requested.',
      });
    }

    // Perform calculations if the survey has points
    if (updatedSurvey.points && updatedSurvey.points.length > 0) {
      try {
        // Use the calculation type saved in the survey
        const calculationType =
          updatedSurvey.calculations?.calculationType || 'riseAndFall';

        // Calculate survey data using the specified method
        let calculatedData;
        if (calculationType === 'riseAndFall') {
          calculatedData = calculateRiseAndFall(
            updatedSurvey.points,
            updatedSurvey.benchmarkElevation
          );
        } else {
          calculatedData = calculateHeightOfCollimation(
            updatedSurvey.points,
            updatedSurvey.benchmarkElevation
          );
        }

        // Save calculation parameters in the survey
        updatedSurvey.calculations = updatedSurvey.calculations || {};
        updatedSurvey.calculations.calculationType = calculationType;
        updatedSurvey.calculations.lastCalculated = new Date();

        // Save calculated values to points
        await updatedSurvey.save();

        return res.status(200).json({
          success: true,
          data: sanitizeSurveyResponse(
            updatedSurvey,
            calculatedData,
            calculationType
          ),
        });
      } catch (calcError) {
        console.error('Error calculating survey data on update:', calcError);
        return res.status(200).json({
          success: true,
          data: sanitizeSurveyResponse(
            updatedSurvey,
            null,
            updatedSurvey.calculations?.calculationType
          ),
          calculationError: calcError.message,
        });
      }
    }

    return res.status(200).json({
      success: true,
      data: sanitizeSurveyResponse(
        updatedSurvey,
        null,
        updatedSurvey.calculations?.calculationType
      ),
    });
  } catch (error) {
    console.error('Error updating survey:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: messages,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

/**
 * Delete survey
 * @route DELETE /api/surveys/:id
 * @param {string} id - Survey ID
 * @access Private
 */
export const deleteSurvey = async (req, res) => {
  try {
    const { id } = req.params;

    // Find survey and check ownership
    const survey = await LevelingSurvey.findById(id);

    if (!survey) {
      return res.status(404).json({
        success: false,
        message: 'Survey not found',
      });
    }

    // Check if user owns this survey
    if (survey.userId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this survey',
      });
    }

    // Delete the survey
    await LevelingSurvey.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Survey deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting survey:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};
