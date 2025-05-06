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
  console.log('validateCalculationType - Input type:', type);

  // If type is not provided, return null
  if (!type) return null;

  // Normalize the type (trim whitespace and lowercase)
  const normalizedType = type.trim().toLowerCase();
  console.log('validateCalculationType - Normalized type:', normalizedType);

  // Handle shorthand notation
  if (normalizedType === 'hoc') return 'heightOfCollimation';
  if (normalizedType === 'raf') return 'riseAndFall';

  // Case-insensitive matching against valid types
  if (normalizedType === 'heightofcollimation') return 'heightOfCollimation';
  if (normalizedType === 'riseandfall') return 'riseAndFall';

  // Check if the original type matches any valid type exactly (for backward compatibility)
  if (VALID_CALCULATION_TYPES.includes(type)) {
    console.log('validateCalculationType - Exact match found:', type);
    return type;
  }

  console.log('validateCalculationType - No match found, returning null');
  return null;
};

/**
 * Sanitize survey response to remove duplicated and unnecessary data
 * @param {Object} survey - The survey object to sanitize
 * @param {Object} calculatedData - The calculated data for the survey
 * @param {String} calculationType - The calculation type used
 * @returns {Object} - Sanitized survey data
 */
/**
 * Sanitize survey response to remove duplicated and unnecessary data
 * @param {Object} survey - The survey object to sanitize
 * @param {Object} calculatedData - The calculated data for the survey
 * @param {String} calculationType - The calculation type used
 * @returns {Object} - Sanitized survey data
 */
const sanitizeSurveyResponse = (survey, calculatedData, calculationType) => {
  // For draft surveys, prioritize the survey's stored calculation type
  // This ensures calculation type is preserved for surveys that haven't been calculated yet
  let finalCalculationType = calculationType;

  if (survey.status === 'draft') {
    // If survey name contains "Height of Collimation" or "HOC", use that calculation type
    if (
      survey.projectName &&
      (survey.projectName.toLowerCase().includes('height of collimation') ||
        survey.projectName.toLowerCase().includes('hoc'))
    ) {
      finalCalculationType = 'heightOfCollimation';
    }
    // If the survey has a stored calculation type in its calculations object, use that
    else if (survey.calculations && survey.calculations.calculationType) {
      finalCalculationType = survey.calculations.calculationType;
    }
  }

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
    calculationType: finalCalculationType,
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
      // Add cross-section fields
      crossSectionType: point.crossSectionType || 'center',
      offset: point.offset || 0,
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
      isChangePoint,
      // Add cross-section fields
      crossSectionType: point.crossSectionType || 'center',
      offset: point.offset || 0,
    };

    // For Height of Collimation, only keep movement type for benchmark points
    if (finalCalculationType === 'heightOfCollimation') {
      if (point.movementType === 'benchmark') {
        formattedPoint.movementType = 'benchmark';
      }
      if (point.heightOfCollimation !== null)
        formattedPoint.heightOfCollimation = point.heightOfCollimation;
    } else if (finalCalculationType === 'riseAndFall') {
      // For Rise and Fall, keep all movement types
      formattedPoint.movementType = point.movementType;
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
    };

    // Add cross-section summary if available
    if (calculatedData.summary.crossSections) {
      cleanResponse.summary.crossSections = {
        stations: calculatedData.summary.crossSections.stations,
        leftPoints: calculatedData.summary.crossSections.leftPoints,
        rightPoints: calculatedData.summary.crossSections.rightPoints,
      };
    }

    // Add riseSum and fallSum if they exist (for Rise and Fall method)
    if (finalCalculationType === 'riseAndFall') {
      if (calculatedData.summary.totalRise !== undefined) {
        cleanResponse.summary.riseSum = calculatedData.summary.totalRise;
      }
      if (calculatedData.summary.totalFall !== undefined) {
        cleanResponse.summary.fallSum = calculatedData.summary.totalFall;
      }
    }

    // Add arithmetic check if available
    if (calculatedData.summary.arithmeticCheck) {
      cleanResponse.summary.arithmeticCheck = {
        bsMinusFs: calculatedData.summary.arithmeticCheck.bsMinusFs,
        lastMinusFirstRL:
          calculatedData.summary.arithmeticCheck.lastMinusFirstRL,
        isValid: calculatedData.summary.arithmeticCheck.isValid,
      };

      // Add rise-fall difference for Rise and Fall method
      if (
        finalCalculationType === 'riseAndFall' &&
        calculatedData.summary.arithmeticCheck.riseMinusFall !== undefined
      ) {
        cleanResponse.summary.arithmeticCheck.riseMinusFall =
          calculatedData.summary.arithmeticCheck.riseMinusFall;
      }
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

      // Add rise and fall sums for the Rise and Fall method
      if (finalCalculationType === 'riseAndFall') {
        if (calculatedData.summary.calculations.riseSum !== undefined) {
          cleanResponse.summary.calculations.riseSum =
            calculatedData.summary.calculations.riseSum;
        }
        if (calculatedData.summary.calculations.fallSum !== undefined) {
          cleanResponse.summary.calculations.fallSum =
            calculatedData.summary.calculations.fallSum;
        }
        if (
          calculatedData.summary.calculations.riseFallDifference !== undefined
        ) {
          cleanResponse.summary.calculations.riseFallDifference =
            calculatedData.summary.calculations.riseFallDifference;
        }
      }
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
        survey.calculations && survey.calculations.closingError !== undefined;

      // Count cross-section points
      const leftPoints = survey.points
        ? survey.points.filter((p) => p.crossSectionType === 'left').length
        : 0;
      const rightPoints = survey.points
        ? survey.points.filter((p) => p.crossSectionType === 'right').length
        : 0;
      const centerlinePoints = survey.points
        ? survey.points.filter(
            (p) => p.crossSectionType === 'center' || !p.crossSectionType
          ).length
        : 0;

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
        crossSections: {
          hasCrossSections: leftPoints > 0 || rightPoints > 0,
          leftPoints,
          rightPoints,
          centerlinePoints,
        },
        calculations: survey.calculations
          ? {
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
    // Get query calculation type as a fallback only
    let requestedCalcType = validateCalculationType(req.query.calculationType);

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

    // Determine the actual calculation type to use
    // Priority: 1. Stored survey calculation type, 2. Project name indication, 3. Query parameter
    let calculationType;

    // First check if survey has a stored calculation type
    if (survey.calculations && survey.calculations.calculationType) {
      calculationType = survey.calculations.calculationType;
      console.log(`Using survey's stored calculation type: ${calculationType}`);
    }
    // Then check if project name indicates HOC
    else if (
      survey.projectName &&
      (survey.projectName.toLowerCase().includes('height of collimation') ||
        survey.projectName.toLowerCase().includes('hoc'))
    ) {
      calculationType = 'heightOfCollimation';
      console.log(
        `Detected HOC calculation type from project name: ${survey.projectName}`
      );
    }
    // Finally use the query parameter as fallback
    else {
      calculationType = requestedCalcType;
      console.log(`Using requested calculation type: ${calculationType}`);
    }

    // Always process survey data with calculation for completed surveys or if calculate=true
    if (
      (shouldCalculate || survey.status === 'completed') &&
      survey.points &&
      survey.points.length > 0
    ) {
      try {
        let calculatedData;

        // Choose calculation method based on determined calculation type
        if (calculationType === 'riseAndFall') {
          calculatedData = calculateRiseAndFall(
            survey.points,
            survey.benchmarkElevation
          );
        } else {
          // Use height of collimation method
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
 * Create a new survey
 * @route POST /api/surveys
 * @param {string} calculationType - Type of calculation to use (query parameter)
 * @param {boolean} calculate - Whether to calculate (query parameter)
 * @access Private
 */
export const createSurvey = async (req, res) => {
  try {
    // Extract calculation options from query parameters
    const shouldCalculate = req.query.calculate !== 'false'; // Default to true if not specified
    const queryCalculationType = req.query.calculationType;

    // Log incoming data
    console.log(
      'createSurvey - Request body calculationType:',
      req.body.calculationType
    );
    console.log(
      'createSurvey - Request body calculations:',
      req.body.calculations
    );
    console.log('createSurvey - Query calculationType:', queryCalculationType);

    // Create a copy of the request body
    const surveyData = { ...req.body };

    // Ensure the calculations object exists
    surveyData.calculations = surveyData.calculations || {};

    // Initialize calculation parameters
    surveyData.calculations.adjustmentMethod =
      surveyData.calculations.adjustmentMethod || 'none';

    // Determine calculation type with priority:
    // 1. Body's direct calculationType (added by frontend)
    // 2. Body's calculations.calculationType
    // 3. Query parameter calculationType
    // 4. Let the database use its default

    // First track what we have
    let bodyDirectType = surveyData.calculationType;
    let bodyCalculationsType = surveyData.calculations?.calculationType;
    let queryType = validateCalculationType(queryCalculationType);

    console.log('createSurvey - Priority order sources:');
    console.log('1. Body direct calculationType:', bodyDirectType);
    console.log('2. Body calculations.calculationType:', bodyCalculationsType);
    console.log('3. Query calculationType:', queryType);

    // Now determine the final type to use
    let finalCalculationType;

    if (bodyDirectType) {
      finalCalculationType = validateCalculationType(bodyDirectType);
      console.log('Using direct body calculationType:', finalCalculationType);
    } else if (bodyCalculationsType) {
      finalCalculationType = validateCalculationType(bodyCalculationsType);
      console.log(
        'Using body calculations.calculationType:',
        finalCalculationType
      );
    } else if (queryType) {
      finalCalculationType = queryType;
      console.log('Using query calculationType:', finalCalculationType);
    } else {
      // Let the model schema use its default
      finalCalculationType = null;
      console.log('No calculation type specified, using model default');
    }

    // Only set calculation type if we have a valid value
    if (finalCalculationType) {
      // Set at both locations for consistency
      surveyData.calculationType = finalCalculationType;
      surveyData.calculations.calculationType = finalCalculationType;
      console.log('Final calculation type being saved:', finalCalculationType);
    } else {
      // Log that we're allowing the model default
      console.log('Using model default for calculation type');
    }

    // Set user ID
    surveyData.userId = req.user.id;

    // Validate survey points (if any)
    if (surveyData.points && surveyData.points.length > 0) {
      // Process and perform basic validation on survey points
      surveyData.points = surveyData.points.map((point) => {
        // Ensure reduced level and interval are set
        return {
          ...point,
          reducedLevel: point.reducedLevel || 0,
          interval: point.interval || 0,
        };
      });
    }

    const survey = await LevelingSurvey.create(surveyData);
    console.log(
      'Survey created with calculation type:',
      survey.calculations.calculationType
    );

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

    // Extract options from query parameters
    const calculationType = req.query.calculationType;
    const skipCalculations = req.query.skipCalculations === 'true';
    const shouldCalculate = req.query.calculate !== 'false'; // Default to true if not specified
    const forceComplete = req.query.forceComplete === 'true';

    // Log incoming data
    console.log('updateSurvey - Request parameters:');
    console.log('ID:', id);
    console.log('Skip calculations:', skipCalculations);
    console.log('Should calculate:', shouldCalculate);
    console.log('Force complete:', forceComplete);
    console.log('Request body calculationType:', req.body.calculationType);
    console.log('Request body calculations:', req.body.calculations);
    console.log('Query calculationType:', calculationType);

    // Verify ownership
    const existingSurvey = await LevelingSurvey.findById(id);
    if (!existingSurvey) {
      return res.status(404).json({
        success: false,
        message: 'Survey not found',
      });
    }

    if (existingSurvey.userId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this survey',
      });
    }

    // Create update data from request body
    const updateData = { ...req.body };

    // Do not update user ID
    delete updateData.userId;

    // Handle points data from either surveyPoints or points field
    let pointsData = [];
    if (updateData.surveyPoints && updateData.surveyPoints.length > 0) {
      pointsData = updateData.surveyPoints;
      delete updateData.surveyPoints;
    } else if (updateData.points && updateData.points.length > 0) {
      pointsData = updateData.points;
    }

    // If there's points data, process it
    if (pointsData.length > 0) {
      // Process and clean up the points data
      updateData.points = pointsData.map((point) => {
        // Create a clean point object
        return {
          ...point,
          reducedLevel: point.reducedLevel || null, // Will be calculated
          interval: point.interval || 0,
        };
      });
    }

    // Determine calculation type with priority:
    // 1. Body's direct calculationType (added by frontend)
    // 2. Body's calculations.calculationType
    // 3. Query parameter calculationType
    // 4. Existing survey's calculation type

    // Ensure calculations object exists
    updateData.calculations = updateData.calculations || {};

    // First track what we have
    let bodyDirectType = updateData.calculationType;
    let bodyCalculationsType = updateData.calculations?.calculationType;
    let queryType = validateCalculationType(calculationType);
    let existingType = existingSurvey.calculations?.calculationType;

    console.log('updateSurvey - Priority order sources:');
    console.log('1. Body direct calculationType:', bodyDirectType);
    console.log('2. Body calculations.calculationType:', bodyCalculationsType);
    console.log('3. Query calculationType:', queryType);
    console.log('4. Existing survey calculationType:', existingType);

    // Now determine the final type to use
    let finalCalculationType;

    if (bodyDirectType) {
      finalCalculationType = validateCalculationType(bodyDirectType);
      console.log('Using direct body calculationType:', finalCalculationType);
    } else if (bodyCalculationsType) {
      finalCalculationType = validateCalculationType(bodyCalculationsType);
      console.log(
        'Using body calculations.calculationType:',
        finalCalculationType
      );
    } else if (queryType) {
      finalCalculationType = queryType;
      console.log('Using query calculationType:', finalCalculationType);
    } else if (existingType) {
      finalCalculationType = existingType;
      console.log(
        'Using existing survey calculationType:',
        finalCalculationType
      );
    } else {
      // Use Rise and Fall if nothing else is specified
      finalCalculationType = 'riseAndFall';
      console.log('No calculation type specified, defaulting to Rise and Fall');
    }

    // Set the calculation type in both places
    if (finalCalculationType) {
      updateData.calculationType = finalCalculationType;
      updateData.calculations.calculationType = finalCalculationType;
      console.log('Final calculation type for update:', finalCalculationType);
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

    console.log(
      'Survey updated with calculation type:',
      updatedSurvey.calculations.calculationType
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
