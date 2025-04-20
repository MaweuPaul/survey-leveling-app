/**
 * Leveling Survey Controller
 * Handles CRUD operations for leveling surveys with support for multiple calculation methods
 */

import { LevelingSurvey } from '../models/LevelingSurvey.js';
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
  // Create a clean response object with essential project info
  const cleanResponse = {
    _id: survey._id,
    surveyId: survey._id.toString().slice(-6).toUpperCase(),
    projectName: survey.projectName,
    projectLocation: survey.projectLocation,
    company: survey.company,
    surveyor: survey.surveyor,
    benchmarkElevation: survey.benchmarkElevation,
    status: survey.status,
    weather: survey.weather,
    date: survey.date,
    createdAt: survey.createdAt,
    updatedAt: survey.updatedAt,
    calculationType: calculationType,
  };

  // If no calculated data is available, include minimal point data
  if (!calculatedData || !calculatedData.points) {
    cleanResponse.points = survey.points.map((point) => ({
      pointId: point.pointId,
      stationName: point.stationName,
      backSight: point.backSight,
      intermediateSight: point.intermediateSight,
      foreSight: point.foreSight,
      interval: point.interval,
      remarks: point.remarks,
      movementType: point.movementType,
      pointType: point.pointType,
      isIntermediate: point.isIntermediate,
    }));
    return cleanResponse;
  }

  // Format the calculated points to include only necessary fields
  cleanResponse.points = calculatedData.points.map((point) => {
    // Determine if this is a change point (has both BS and FS)
    const isChangePoint = point.backSight !== null && point.foreSight !== null;

    // For calculated points, only include essential fields
    const formattedPoint = {
      pointId: point.pointId,
      stationName: point.stationName,
      backSight: point.backSight,
      intermediateSight: point.intermediateSight,
      foreSight: point.foreSight,
      reducedLevel: point.reducedLevel,
      interval: point.interval,
      remarks: point.remarks,
      movementType: point.movementType,
      isChangePoint,
    };

    // Include calculation method-specific values
    if (calculationType === 'heightOfCollimation') {
      if (point.heightOfCollimation !== null)
        formattedPoint.heightOfCollimation = point.heightOfCollimation;
      if (
        point.heightDifference !== null &&
        point.heightDifference !== undefined
      )
        formattedPoint.heightDifference = point.heightDifference;
    } else if (calculationType === 'riseAndFall') {
      if (point.rise !== null && point.rise !== undefined)
        formattedPoint.rise = point.rise;
      if (point.fall !== null && point.fall !== undefined)
        formattedPoint.fall = point.fall;
    }

    return formattedPoint;
  });

  // Include only necessary summary data
  if (calculatedData.summary) {
    cleanResponse.summary = {
      totalPoints: calculatedData.summary.totalPoints,
      closingError: calculatedData.summary.closingError,
      isLoop: calculatedData.summary.isLoop || false,
      totalDistance: calculatedData.summary.totalDistance,
      allowableError: calculatedData.summary.allowableError,
      isWithinTolerance: calculatedData.summary.isWithinTolerance,
    };

    // Add arithmetic check if available
    if (calculatedData.summary.arithmeticCheck) {
      cleanResponse.summary.arithmeticCheck = {
        bsMinusFs: calculatedData.summary.arithmeticCheck.bsMinusFs,
        lastMinusFirstRL:
          calculatedData.summary.arithmeticCheck.lastMinusFirstRL,
        isValid: calculatedData.summary.arithmeticCheck.isValid,
      };
    }

    // Add calculation sums
    if (calculatedData.summary.calculations) {
      cleanResponse.summary.calculations = {
        backSightSum: calculatedData.summary.calculations.backSightSum,
        foreSightSum: calculatedData.summary.calculations.foreSightSum,
        intermediateSightSum:
          calculatedData.summary.calculations.intermediateSightSum,
        sumDifference: calculatedData.summary.calculations.sumDifference,
        levelDifference: calculatedData.summary.calculations.levelDifference,
      };
    }
  }

  return cleanResponse;
};

/**
 * Get all surveys
 * @route GET /api/surveys/list
 * @param {string} calculationType - Type of calculation to use (query parameter)
 * @param {boolean} calculate - Whether to calculate (query parameter)
 * @access Private
 */
export const getAllSurveys = async (req, res) => {
  try {
    // Get query parameters
    const calculationType = validateCalculationType(req.query.calculationType);
    const shouldCalculate = req.query.calculate !== 'false'; // Default to true if not specified

    const surveys = await LevelingSurvey.find({
      userId: req.user.id,
    }).sort({ createdAt: -1 });

    // Transform surveys to include only necessary fields
    const simplifiedSurveys = surveys.map((survey) => {
      // Check if calculations exist and have complete data
      const hasCompleteCalculations =
        survey.calculations &&
        (survey.calculations.isWithinTolerance !== undefined ||
          survey.calculations.closingError !== undefined);

      return {
        _id: survey._id,
        surveyId: survey._id.toString().slice(-6).toUpperCase(),
        projectName: survey.projectName,
        projectLocation: survey.projectLocation,
        company: survey.company,
        surveyor: survey.surveyor,
        status: survey.status,
        surveyDate: survey.date,
        createdAt: survey.createdAt,
        updatedAt: survey.updatedAt,
        pointCount: survey.points ? survey.points.length : 0,
        calculations: survey.calculations
          ? {
              isWithinTolerance: survey.calculations.isWithinTolerance,
              closingError: survey.calculations.closingError,
              calculationType: survey.calculations.calculationType,
              isCalculated: hasCompleteCalculations,
            }
          : {
              calculationType: 'riseAndFall',
              isCalculated: false,
            },
      };
    });

    return res.status(200).json({
      success: true,
      count: simplifiedSurveys.length,
      surveys: simplifiedSurveys,
      meta: {
        shouldCalculate: shouldCalculate,
        calculationType: calculationType,
      },
    });
  } catch (error) {
    console.error('Error getting surveys:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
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
    // If survey is completed, always calculate regardless of the query parameter
    // This ensures completed surveys always have calculated data
    const shouldCalculate = req.query.calculate === 'true'; // Only true if explicitly set to 'true'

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

    // Always process survey data with calculation for completed surveys or if calculate=true
    if (
      (shouldCalculate || survey.status === 'completed') &&
      survey.points &&
      survey.points.length > 0
    ) {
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
    } else {
      // Return the survey without performing calculations
      return res.status(200).json({
        success: true,
        data: sanitizeSurveyResponse(survey, null, calculationType),
      });
    }
  } catch (error) {
    console.error('Error getting survey:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve survey',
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

    // Check if calculations should be performed
    const shouldCalculate = req.query.calculate !== 'false'; // Default to true if not specified

    // Add user ID from authenticated request
    surveyData.userId = req.user.id;

    // Set initial status to draft if not specified or if calculations are skipped
    if (!surveyData.status || !shouldCalculate) {
      surveyData.status = 'draft';
    }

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
    if (shouldCalculate && survey.points && survey.points.length > 0) {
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

        // If calculations were successful, update status to completed
        if (calculatedData && calculatedData.summary) {
          survey.status = 'completed';
          survey.calculations.isWithinTolerance =
            calculatedData.summary.isWithinTolerance;
          survey.calculations.closingError =
            calculatedData.summary.closingError;
          survey.calculations.lastCalculated = new Date();
          await survey.save();
        }

        // Update the response format
        if (calculatedData) {
          return res.status(201).json({
            success: true,
            message: 'Survey created and calculated successfully',
            data: sanitizeSurveyResponse(
              survey,
              calculatedData,
              calculationType
            ),
          });
        } else {
          return res.status(201).json({
            success: true,
            message: 'Survey created successfully',
            data: sanitizeSurveyResponse(survey, null, calculationType),
          });
        }
      } catch (calcError) {
        // Return survey without calculations if they fail
        console.error('Error calculating survey data on creation:', calcError);
      }
    }

    return res.status(201).json({
      success: true,
      message: shouldCalculate
        ? 'Survey created but calculation was skipped'
        : 'Survey created as draft',
      data: sanitizeSurveyResponse(
        survey,
        null,
        survey.calculations?.calculationType
      ),
    });
  } catch (error) {
    console.error('Error creating survey:', error);

    return res.status(error.name === 'ValidationError' ? 400 : 500).json({
      success: false,
      message:
        error.name === 'ValidationError'
          ? 'Invalid survey data provided'
          : 'Failed to create survey',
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
    const shouldCalculate = req.query.calculate !== 'false'; // Default to true if not specified
    const skipCalculations = req.query.skipCalculations === 'true';
    const forceComplete = req.query.forceComplete === 'true'; // New parameter to force completed status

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

      // If points data has changed and calculations won't be performed, set status to draft
      if (!shouldCalculate || skipCalculations) {
        updateData.status = 'draft';
      }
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

    // Force completed status if requested
    if (forceComplete) {
      updateData.status = 'completed';
    }

    // Update the survey
    const updatedSurvey = await LevelingSurvey.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    // Skip calculations if specified
    if (skipCalculations) {
      return res.status(200).json({
        success: true,
        data: sanitizeSurveyResponse(
          updatedSurvey,
          null,
          updatedSurvey.calculations?.calculationType
        ),
        message:
          'Survey updated successfully as draft. Calculations skipped as requested.',
      });
    }

    // Perform calculations if the survey has points and calculations are requested
    if (
      shouldCalculate &&
      updatedSurvey.points &&
      updatedSurvey.points.length > 0
    ) {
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

        // If calculations were successful, update status and save calculation details
        if (calculatedData && calculatedData.summary) {
          // Save calculation parameters in the survey
          updatedSurvey.calculations = updatedSurvey.calculations || {};
          updatedSurvey.calculations.calculationType = calculationType;
          updatedSurvey.calculations.lastCalculated = new Date();
          updatedSurvey.calculations.isWithinTolerance =
            calculatedData.summary.isWithinTolerance;
          updatedSurvey.calculations.closingError =
            calculatedData.summary.closingError;

          // Set status to completed if forceComplete or calculation was requested
          if (forceComplete || shouldCalculate) {
            updatedSurvey.status = 'completed';
          }

          // Save calculated values to points
          await updatedSurvey.save();
        }

        // Update the response at the end
        if (calculatedData) {
          return res.status(200).json({
            success: true,
            message: 'Survey updated and calculated successfully',
            data: sanitizeSurveyResponse(
              updatedSurvey,
              calculatedData,
              calculationType
            ),
          });
        } else {
          return res.status(200).json({
            success: true,
            message: 'Survey updated but calculation failed',
            data: sanitizeSurveyResponse(updatedSurvey, null, calculationType),
          });
        }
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
      message: 'Survey updated without recalculation',
      data: sanitizeSurveyResponse(
        updatedSurvey,
        null,
        updatedSurvey.calculations?.calculationType
      ),
    });
  } catch (error) {
    console.error('Error updating survey:', error);

    return res.status(error.name === 'ValidationError' ? 400 : 500).json({
      success: false,
      message:
        error.name === 'ValidationError'
          ? 'Invalid survey data provided'
          : 'Failed to update survey',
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
    const survey = await LevelingSurvey.findById(id);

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
        message: 'Not authorized to delete this survey',
      });
    }

    await LevelingSurvey.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Survey deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting survey:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete survey',
    });
  }
};
