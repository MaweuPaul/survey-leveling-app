import mongoose from 'mongoose';
import { LevelingSurvey } from '../models/LevelingSurvey.js';
import Project from '../models/projectModel.js';
import { calculateHeightOfCollimation } from '../utils/heightOfCollimation.js';
import { calculateRiseAndFall } from '../utils/riseAndFall.js';
import { broadcast } from '../utils/broadcast.js';

const VALID_CALCULATION_TYPES = ['heightOfCollimation', 'riseAndFall'];

/**
 * Checks a survey's closing error against its configured tolerance
 * (allowableErrorPerKm × total distance surveyed, in km). The setting is
 * captured from the user's preferences and saved on every survey, but
 * nothing previously compared it against anything — isWithinTolerance was
 * always undefined regardless of what the survey actually closed at.
 *
 * @param {number|null} closingError
 * @param {number} totalDistance - total distance in meters
 * @param {number} [allowableErrorPerKm=0.024] - standard is 24mm/km
 * @returns {{ allowableError: number|null, isWithinTolerance: boolean|null }}
 */
const checkTolerance = (closingError, totalDistance, allowableErrorPerKm = 0.024) => {
  if (closingError === null || closingError === undefined || !totalDistance) {
    return { allowableError: null, isWithinTolerance: null };
  }

  const allowableError = Number(
    (allowableErrorPerKm * (totalDistance / 1000)).toFixed(4)
  );

  return {
    allowableError,
    isWithinTolerance: Math.abs(closingError) <= allowableError,
  };
};

/**
 * Normalize calculation type from various input formats.
 * Accepts shorthands like 'hoc', 'raf', and case-insensitive full names.
 *
 * @param {string} type - raw calculation type string from request
 * @returns {string|null} normalized type ('heightOfCollimation' or 'riseAndFall'), or null if invalid
 */
const validateCalculationType = (type) => {
  if (!type) return null;

  const normalizedType = type.trim().toLowerCase();

  if (normalizedType === 'hoc') return 'heightOfCollimation';
  if (normalizedType === 'raf') return 'riseAndFall';
  if (normalizedType === 'heightofcollimation') return 'heightOfCollimation';
  if (normalizedType === 'riseandfall') return 'riseAndFall';
  if (VALID_CALCULATION_TYPES.includes(type)) return type;

  return null;
};

/**
 * Strip the survey response down to only what the frontend needs.
 * Removes raw DB fields, duplicated data, and method-irrelevant fields.
 * For HoC: includes heightOfCollimation values, omits rise/fall.
 * For R&F: includes rise/fall values, omits HoC.
 *
 * @param {Object} survey - mongoose survey document
 * @param {Object|null} calculatedData - result from the calculation engine, or null for uncalculated surveys
 * @param {string} calculationType - 'heightOfCollimation' or 'riseAndFall'
 * @returns {Object} cleaned response object ready to send to the client
 */
const sanitizeSurveyResponse = (survey, calculatedData, calculationType) => {
  let finalCalculationType = calculationType;

  // For drafts, try to infer calculation type from project name or stored calculations
  if (survey.status === 'draft') {
    if (
      survey.projectName &&
      (survey.projectName.toLowerCase().includes('height of collimation') ||
        survey.projectName.toLowerCase().includes('hoc'))
    ) {
      finalCalculationType = 'heightOfCollimation';
    } else if (survey.calculations && survey.calculations.calculationType) {
      finalCalculationType = survey.calculations.calculationType;
    }
  }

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

  // No calculated data available — return raw points without computed fields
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
      crossSectionType: point.crossSectionType || 'center',
      offset: point.offset || 0,
    }));
    return cleanResponse;
  }

  // Format calculated points — include only fields relevant to the chosen method
  cleanResponse.points = calculatedData.points.map((point) => {
    const isChangePoint = point.backSight !== null && point.foreSight !== null;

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
      crossSectionType: point.crossSectionType || 'center',
      offset: point.offset || 0,
    };

    if (finalCalculationType === 'heightOfCollimation') {
      // HoC method: only mark benchmark, include HoC value where it changes
      if (point.movementType === 'benchmark') {
        formattedPoint.movementType = 'benchmark';
      }
      if (point.heightOfCollimation !== null)
        formattedPoint.heightOfCollimation = point.heightOfCollimation;
    } else if (finalCalculationType === 'riseAndFall') {
      // R&F method: include movement type and rise/fall values
      formattedPoint.movementType = point.movementType;
      if (point.rise !== null && point.rise !== undefined)
        formattedPoint.rise = point.rise;
      if (point.fall !== null && point.fall !== undefined)
        formattedPoint.fall = point.fall;
    }

    return formattedPoint;
  });

  // Attach summary with arithmetic check
  if (calculatedData.summary) {
    cleanResponse.summary = {
      totalPoints: calculatedData.summary.totalPoints,
      closingError: calculatedData.summary.closingError,
      isLoop: calculatedData.summary.isLoop || false,
      totalDistance: calculatedData.summary.totalDistance,
    };

    if (calculatedData.summary.crossSections) {
      cleanResponse.summary.crossSections = {
        stations: calculatedData.summary.crossSections.stations,
        leftPoints: calculatedData.summary.crossSections.leftPoints,
        rightPoints: calculatedData.summary.crossSections.rightPoints,
      };
    }

    // R&F-specific totals
    if (finalCalculationType === 'riseAndFall') {
      if (calculatedData.summary.totalRise !== undefined) {
        cleanResponse.summary.riseSum = calculatedData.summary.totalRise;
      }
      if (calculatedData.summary.totalFall !== undefined) {
        cleanResponse.summary.fallSum = calculatedData.summary.totalFall;
      }
    }

    if (calculatedData.summary.arithmeticCheck) {
      cleanResponse.summary.arithmeticCheck = {
        bsMinusFs: calculatedData.summary.arithmeticCheck.bsMinusFs,
        lastMinusFirstRL:
          calculatedData.summary.arithmeticCheck.lastMinusFirstRL,
        isValid: calculatedData.summary.arithmeticCheck.isValid,
      };

      if (
        finalCalculationType === 'riseAndFall' &&
        calculatedData.summary.arithmeticCheck.riseMinusFall !== undefined
      ) {
        cleanResponse.summary.arithmeticCheck.riseMinusFall =
          calculatedData.summary.arithmeticCheck.riseMinusFall;
      }
    }

    if (calculatedData.summary.calculations) {
      cleanResponse.summary.calculations = {
        backSightSum: calculatedData.summary.calculations.backSightSum,
        foreSightSum: calculatedData.summary.calculations.foreSightSum,
        intermediateSightSum:
          calculatedData.summary.calculations.intermediateSightSum,
        sumDifference: calculatedData.summary.calculations.sumDifference,
        levelDifference: calculatedData.summary.calculations.levelDifference,
      };

      // R&F-specific calculation sums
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
 * List all surveys for the authenticated user.
 * Returns simplified summaries without full point data.
 *
 * @route GET /api/surveys/list
 * @param {Object} req - Express request (req.user.id, req.query.calculationType, req.query.calculate)
 * @param {Object} res - Express response
 * @returns {Object} JSON with { success, count, surveys, meta }
 */
export const getAllSurveys = async (req, res) => {
  try {
    const calculationType = validateCalculationType(req.query.calculationType);
    const shouldCalculate = req.query.calculate !== 'false';
    const projectId = req.query.projectId;

    const query = { userId: req.user.id };
    if (projectId) {
      query.projectId = projectId;
    }

    const surveys = await LevelingSurvey.find(query).sort({ createdAt: -1 });

    const simplifiedSurveys = surveys.map((survey) => {
      const hasCompleteCalculations =
        survey.calculations && survey.calculations.closingError !== undefined;

      // Count cross-section points by type
      const leftPoints = survey.points
        ? survey.points.filter((p) => p.crossSectionType === 'left').length
        : 0;
      const rightPoints = survey.points
        ? survey.points.filter((p) => p.crossSectionType === 'right').length
        : 0;
      const centerlinePoints = survey.points
        ? survey.points.filter(
            (p) => p.crossSectionType === 'center' || !p.crossSectionType,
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
              allowableError: survey.calculations.allowableError,
              isWithinTolerance: survey.calculations.isWithinTolerance,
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
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Get a single survey by ID with calculated results.
 * Completed surveys always get recalculated; drafts only if calculate=true.
 *
 * Calculation type priority: stored value → project name hint → query param.
 *
 * @route GET /api/surveys/:id
 * @param {Object} req - Express request (req.params.id, req.query.calculationType, req.query.calculate)
 * @param {Object} res - Express response
 * @returns {Object} JSON with { success, data } where data is the sanitized survey
 */
export const getSurveyById = async (req, res) => {
  try {
    const { id } = req.params;
    let requestedCalcType = validateCalculationType(req.query.calculationType);
    const shouldCalculate = req.query.calculate === 'true';

    const survey = await LevelingSurvey.findById(id).populate('points');

    if (!survey) {
      return res.status(404).json({
        success: false,
        message: 'Survey not found',
      });
    }

    if (survey.userId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this survey',
      });
    }

    // Determine calculation type — stored value takes priority over everything
    let calculationType;

    if (survey.calculations && survey.calculations.calculationType) {
      calculationType = survey.calculations.calculationType;
    } else if (
      survey.projectName &&
      (survey.projectName.toLowerCase().includes('height of collimation') ||
        survey.projectName.toLowerCase().includes('hoc'))
    ) {
      calculationType = 'heightOfCollimation';
    } else {
      // Match the schema default (and createSurvey/updateSurvey's default)
      // so the same survey doesn't get reduced by a different method
      // depending on which endpoint last touched it.
      calculationType = requestedCalcType || 'riseAndFall';
    }

    // Always calculate for completed surveys, or if explicitly requested
    if (
      (shouldCalculate || survey.status === 'completed') &&
      survey.points &&
      survey.points.length > 0
    ) {
      try {
        let calculatedData;

        if (calculationType === 'riseAndFall') {
          calculatedData = calculateRiseAndFall(
            survey.points,
            survey.benchmarkElevation,
          );
        } else {
          calculatedData = calculateHeightOfCollimation(
            survey.points,
            survey.benchmarkElevation,
          );
        }

        return res.status(200).json({
          success: true,
          data: sanitizeSurveyResponse(survey, calculatedData, calculationType),
        });
      } catch (calcError) {
        // Return the survey even if calculation fails
        return res.status(200).json({
          success: true,
          data: sanitizeSurveyResponse(survey, null, calculationType),
          calculationError: calcError.message,
        });
      }
    } else {
      return res.status(200).json({
        success: true,
        data: sanitizeSurveyResponse(survey, null, calculationType),
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Create a new leveling survey.
 * Optionally runs calculation on creation if calculate != 'false'.
 *
 * Calculation type priority: body.calculationType → body.calculations.calculationType → query param → model default.
 *
 * @route POST /api/surveys
 * @param {Object} req - Express request with survey data in body
 * @param {Object} res - Express response
 * @returns {Object} JSON with { success, message, data }
 */
export const createSurvey = async (req, res) => {
  try {
    const shouldCalculate = req.query.calculate !== 'false';
    const queryCalculationType = req.query.calculationType;

    const surveyData = { ...req.body };
    const { projectId } = surveyData;

    if (!projectId) {
      return res
        .status(400)
        .json({ success: false, message: 'projectId is required' });
    }

    // Verify the project exists
    const project = await Project.findById(projectId);
    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: 'Project not found' });
    }

    // Check if user is owner
    const isOwner = project.owner.toString() === req.user.id;

    // Check if user is a member in the members collection
    let isMember = false;
    if (!isOwner) {
      const member = await mongoose.connection.db
        .collection('members')
        .findOne({
          projectId: new mongoose.Types.ObjectId(projectId),
          userId: new mongoose.Types.ObjectId(req.user.id),
        });
      isMember = !!member;
    }

    if (!isOwner && !isMember) {
      return res
        .status(403)
        .json({
          success: false,
          message: 'Not authorized to add surveys to this project',
        });
    }
    surveyData.calculations = surveyData.calculations || {};
    surveyData.calculations.adjustmentMethod =
      surveyData.calculations.adjustmentMethod || 'none';

    // Resolve calculation type from multiple possible sources
    let bodyDirectType = surveyData.calculationType;
    let bodyCalculationsType = surveyData.calculations?.calculationType;
    let queryType = validateCalculationType(queryCalculationType);

    let finalCalculationType;
    if (bodyDirectType) {
      finalCalculationType = validateCalculationType(bodyDirectType);
    } else if (bodyCalculationsType) {
      finalCalculationType = validateCalculationType(bodyCalculationsType);
    } else if (queryType) {
      finalCalculationType = queryType;
    } else {
      finalCalculationType = null; // let the model schema use its default
    }

    if (finalCalculationType) {
      surveyData.calculationType = finalCalculationType;
      surveyData.calculations.calculationType = finalCalculationType;
    }

    surveyData.userId = req.user.id;

    // Ensure points have default values for reducedLevel and interval
    if (surveyData.points && surveyData.points.length > 0) {
      surveyData.points = surveyData.points.map((point) => ({
        ...point,
        reducedLevel: point.reducedLevel || 0,
        interval: point.interval || 0,
      }));
    }

    const survey = await LevelingSurvey.create(surveyData);

    // Run calculation immediately if requested
    if (shouldCalculate && survey.points && survey.points.length > 0) {
      try {
        const calculationType =
          survey.calculations?.calculationType || 'riseAndFall';

        let calculatedData;
        if (calculationType === 'riseAndFall') {
          calculatedData = calculateRiseAndFall(
            survey.points,
            survey.benchmarkElevation,
          );
        } else {
          calculatedData = calculateHeightOfCollimation(
            survey.points,
            survey.benchmarkElevation,
          );
        }

        // Mark as completed if calculation succeeded
        if (calculatedData && calculatedData.summary) {
          survey.status = 'completed';
          survey.calculations.closingError =
            calculatedData.summary.closingError;
          survey.calculations.lastCalculated = new Date();

          const { allowableError, isWithinTolerance } = checkTolerance(
            calculatedData.summary.closingError,
            calculatedData.summary.totalDistance,
            survey.configuration?.allowableErrorPerKm
          );
          survey.calculations.allowableError = allowableError;
          survey.calculations.isWithinTolerance = isWithinTolerance;

          await survey.save();
        }

        if (calculatedData) {
          broadcast(survey.projectId, 'survey.created', {
            _id: survey._id,
            projectName: survey.projectName,
            status: survey.status,
            createdAt: survey.createdAt,
          });
          return res.status(201).json({
            success: true,
            message: 'Survey created and calculated successfully',
            data: sanitizeSurveyResponse(
              survey,
              calculatedData,
              calculationType,
            ),
          });
        } else {
          broadcast(survey.projectId, 'survey.created', {
            _id: survey._id,
            projectName: survey.projectName,
            status: survey.status,
            createdAt: survey.createdAt,
          });
          return res.status(201).json({
            success: true,
            message: 'Survey created successfully',
            data: sanitizeSurveyResponse(survey, null, calculationType),
          });
        }
      } catch (calcError) {}
    }

    broadcast(survey.projectId, 'survey.created', {
      _id: survey._id,
      projectName: survey.projectName,
      status: survey.status,
      createdAt: survey.createdAt,
    });
    return res.status(201).json({
      success: true,
      message: shouldCalculate
        ? 'Survey created but calculation was skipped'
        : 'Survey created as draft',
      data: sanitizeSurveyResponse(
        survey,
        null,
        survey.calculations?.calculationType,
      ),
    });
  } catch (error) {
    return res.status(error.name === 'ValidationError' ? 400 : 500).json({
      success: false,
      message:
        error.name === 'ValidationError'
          ? 'Invalid survey data provided'
          : `failed to create survey ${error.message}`,
    });
  }
};

/**
 * Update an existing leveling survey.
 * Accepts points from either 'points' or 'surveyPoints' field (frontend uses both).
 * Recalculates unless skipCalculations=true.
 *
 * Calculation type priority: body → body.calculations → query → existing survey → default 'riseAndFall'.
 *
 * @route PUT /api/surveys/:id
 * @param {Object} req - Express request (req.params.id, body with survey data, query options)
 * @param {Object} res - Express response
 * @returns {Object} JSON with { success, message, data }
 */
export const updateSurvey = async (req, res) => {
  try {
    const { id } = req.params;

    const calculationType = req.query.calculationType;
    const skipCalculations = req.query.skipCalculations === 'true';
    const shouldCalculate = req.query.calculate !== 'false';
    const forceComplete = req.query.forceComplete === 'true';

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

    const updateData = { ...req.body };
    delete updateData.userId; // never allow userId override
    delete updateData.projectId; // never allow projectId override

    // Accept points from either 'surveyPoints' or 'points' field
    let pointsData = [];
    if (updateData.surveyPoints && updateData.surveyPoints.length > 0) {
      pointsData = updateData.surveyPoints;
      delete updateData.surveyPoints;
    } else if (updateData.points && updateData.points.length > 0) {
      pointsData = updateData.points;
    }

    if (pointsData.length > 0) {
      updateData.points = pointsData.map((point) => ({
        ...point,
        reducedLevel: point.reducedLevel || null, // will be recalculated
        interval: point.interval || 0,
      }));
    }

    // Resolve calculation type from all possible sources
    updateData.calculations = updateData.calculations || {};

    let bodyDirectType = updateData.calculationType;
    let bodyCalculationsType = updateData.calculations?.calculationType;
    let queryType = validateCalculationType(calculationType);
    let existingType = existingSurvey.calculations?.calculationType;

    let finalCalculationType;
    if (bodyDirectType) {
      finalCalculationType = validateCalculationType(bodyDirectType);
    } else if (bodyCalculationsType) {
      finalCalculationType = validateCalculationType(bodyCalculationsType);
    } else if (queryType) {
      finalCalculationType = queryType;
    } else if (existingType) {
      finalCalculationType = existingType;
    } else {
      finalCalculationType = 'riseAndFall';
    }

    if (finalCalculationType) {
      updateData.calculationType = finalCalculationType;
      updateData.calculations.calculationType = finalCalculationType;
    }

    if (forceComplete) {
      updateData.status = 'completed';
    }

    const updatedSurvey = await LevelingSurvey.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true },
    );

    // Return early if calculations were explicitly skipped
    if (skipCalculations) {
      broadcast(updatedSurvey.projectId, 'survey.updated', {
        _id: updatedSurvey._id,
        projectName: updatedSurvey.projectName,
        status: updatedSurvey.status,
        updatedAt: updatedSurvey.updatedAt,
      });
      return res.status(200).json({
        success: true,
        data: sanitizeSurveyResponse(
          updatedSurvey,
          null,
          updatedSurvey.calculations?.calculationType,
        ),
        message:
          'Survey updated successfully as draft. Calculations skipped as requested.',
      });
    }

    // Recalculate if survey has points and calculations are requested
    if (
      shouldCalculate &&
      updatedSurvey.points &&
      updatedSurvey.points.length > 0
    ) {
      try {
        const calculationType =
          updatedSurvey.calculations?.calculationType || 'riseAndFall';

        let calculatedData;
        if (calculationType === 'riseAndFall') {
          calculatedData = calculateRiseAndFall(
            updatedSurvey.points,
            updatedSurvey.benchmarkElevation,
          );
        } else {
          calculatedData = calculateHeightOfCollimation(
            updatedSurvey.points,
            updatedSurvey.benchmarkElevation,
          );
        }

        // Persist calculation results back to the survey
        if (calculatedData && calculatedData.summary) {
          updatedSurvey.calculations = updatedSurvey.calculations || {};
          updatedSurvey.calculations.calculationType = calculationType;
          updatedSurvey.calculations.lastCalculated = new Date();
          updatedSurvey.calculations.closingError =
            calculatedData.summary.closingError;

          const { allowableError, isWithinTolerance } = checkTolerance(
            calculatedData.summary.closingError,
            calculatedData.summary.totalDistance,
            updatedSurvey.configuration?.allowableErrorPerKm
          );
          updatedSurvey.calculations.allowableError = allowableError;
          updatedSurvey.calculations.isWithinTolerance = isWithinTolerance;

          if (forceComplete || shouldCalculate) {
            updatedSurvey.status = 'completed';
          }

          await updatedSurvey.save();
        }

        if (calculatedData) {
          broadcast(updatedSurvey.projectId, 'survey.updated', {
            _id: updatedSurvey._id,
            projectName: updatedSurvey.projectName,
            status: updatedSurvey.status,
            updatedAt: updatedSurvey.updatedAt,
          });
          return res.status(200).json({
            success: true,
            message: 'Survey updated and calculated successfully',
            data: sanitizeSurveyResponse(
              updatedSurvey,
              calculatedData,
              calculationType,
            ),
          });
        } else {
          broadcast(updatedSurvey.projectId, 'survey.updated', {
            _id: updatedSurvey._id,
            projectName: updatedSurvey.projectName,
            status: updatedSurvey.status,
            updatedAt: updatedSurvey.updatedAt,
          });
          return res.status(200).json({
            success: true,
            message: 'Survey updated but calculation failed',
            data: sanitizeSurveyResponse(updatedSurvey, null, calculationType),
          });
        }
      } catch (calcError) {
        broadcast(updatedSurvey.projectId, 'survey.updated', {
          _id: updatedSurvey._id,
          projectName: updatedSurvey.projectName,
          status: updatedSurvey.status,
          updatedAt: updatedSurvey.updatedAt,
        });
        return res.status(200).json({
          success: true,
          data: sanitizeSurveyResponse(
            updatedSurvey,
            null,
            updatedSurvey.calculations?.calculationType,
          ),
          calculationError: calcError.message,
        });
      }
    }

    broadcast(updatedSurvey.projectId, 'survey.updated', {
      _id: updatedSurvey._id,
      projectName: updatedSurvey.projectName,
      status: updatedSurvey.status,
      updatedAt: updatedSurvey.updatedAt,
    });
    return res.status(200).json({
      success: true,
      message: 'Survey updated without recalculation',
      data: sanitizeSurveyResponse(
        updatedSurvey,
        null,
        updatedSurvey.calculations?.calculationType,
      ),
    });
  } catch (error) {
    return res.status(error.name === 'ValidationError' ? 400 : 500).json({
      success: false,
      message:
        error.name === 'ValidationError'
          ? 'Invalid survey data provided'
          : `failed to create survey ${error.message}`,
    });
  }
};

/**
 * Delete a leveling survey. Verifies ownership before deletion.
 *
 * @route DELETE /api/surveys/:id
 * @param {Object} req - Express request (req.params.id, req.user.id)
 * @param {Object} res - Express response
 * @returns {Object} JSON with { success, message }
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

    if (survey.userId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this survey',
      });
    }

    await LevelingSurvey.findByIdAndDelete(id);

    broadcast(survey.projectId, 'survey.deleted', {
      _id: id,
      projectId: survey.projectId,
    });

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
