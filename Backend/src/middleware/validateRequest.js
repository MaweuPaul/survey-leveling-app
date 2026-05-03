/**
 * Request validation middleware.
 * Contains express-validator rule sets for all API endpoints,
 * input sanitizers, and a generic validation runner.
 */
import {
  body,
  cookie,
  param,
  query,
  validationResult,
} from 'express-validator';
import { User } from '../models/user.js';

import mongoose from 'mongoose';
import { InstrumentDetails } from '../models/instrumentDetails.js';

/** @param {string} id @returns {boolean} */
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Validation rule sets grouped by endpoint.
 * Each key maps to an array of express-validator chains.
 * Use with the `validate()` middleware: `validate(validationRules.register)`
 */
export const validationRules = {
  // ── User Endpoints ──────────────────────────────────────────────
  register: [
    body('firstName')
      .trim()
      .notEmpty()
      .withMessage('First name is required')
      .isLength({ min: 2, max: 50 })
      .withMessage('First name must be between 2 and 50 characters'),

    body('lastName')
      .trim()
      .notEmpty()
      .withMessage('Last name is required')
      .isLength({ min: 2, max: 50 })
      .withMessage('Last name must be between 2 and 50 characters'),

    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required')
      .isEmail()
      .withMessage('Invalid email format')
      .normalizeEmail(),

    body('password')
      .trim()
      .notEmpty()
      .withMessage('Password is required')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long')
      .matches(/\d/)
      .withMessage('Password must contain at least one number'),

    body('company')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Company name must not exceed 100 characters'),

    body('role')
      .optional()
      .trim()
      .custom((value) => {
        if (value === 'admin') {
          throw new Error('Role admin is not allowed through this endpoint');
        }
        return true;
      }),
  ],

  login: [
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required')
      .isEmail()
      .withMessage('Invalid email format')
      .normalizeEmail(),

    body('password').trim().notEmpty().withMessage('Password is required'),
  ],

  updateProfile: [
    body('firstName')
      .optional()
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('First name must be between 2 and 50 characters')
      .matches(/^[a-zA-Z\s]*$/)
      .withMessage('First name can only contain letters and spaces'),

    body('lastName')
      .optional()
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('Last name must be between 2 and 50 characters')
      .matches(/^[a-zA-Z\s]*$/)
      .withMessage('Last name can only contain letters and spaces'),

    body('email')
      .optional()
      .trim()
      .isEmail()
      .withMessage('Invalid email format')
      .normalizeEmail()
      .custom(async (email, { req }) => {
        const user = await User.findOne({
          email,
          _id: { $ne: req.userId },
        });
        if (user) {
          throw new Error('Email already in use');
        }
        return true;
      }),

    body('company')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Company name must not exceed 100 characters')
      .matches(/^[a-zA-Z0-9\s\-&.]+$/)
      .withMessage('Company name contains invalid characters'),

    // Prevent role updates through this endpoint
    body('role')
      .not()
      .exists()
      .withMessage('Role cannot be updated through this endpoint'),
  ],

  refreshToken: [
    cookie('refreshToken')
      .notEmpty()
      .withMessage('No refresh token found in cookies')
      .isString()
      .withMessage('Invalid refresh token format'),
  ],

  logout: [
    cookie('refreshToken')
      .notEmpty()
      .withMessage('No refresh token found in cookies')
      .isString()
      .withMessage('Invalid refresh token format'),
  ],

  logoutAll: [],

  // Password reset validation rules
  forgotPassword: [
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required')
      .isEmail()
      .withMessage('Invalid email format')
      .normalizeEmail(),
  ],

  resetPassword: [
    body('token')
      .notEmpty()
      .withMessage('Reset token is required')
      .isString()
      .withMessage('Reset token must be a string'),

    body('password')
      .trim()
      .notEmpty()
      .withMessage('Password is required')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long')
      .matches(/\d/)
      .withMessage('Password must contain at least one number'),
  ],

  // ── Levelling Survey Endpoints ─────────────────────────────────
  createLevel: [
    body('projectId')
      .trim()
      .notEmpty()
      .withMessage('Project ID is required')
      .isMongoId()
      .withMessage('Invalid Project ID format'),

    body('projectName')
      .trim()
      .notEmpty()
      .withMessage('Project name is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Project name must be between 2 and 100 characters'),

    body('projectLocation')
      .trim()
      .notEmpty()
      .withMessage('Project location is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Project location must be between 2 and 100 characters'),

    body('surveyor')
      .trim()
      .notEmpty()
      .withMessage('Surveyor name is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Surveyor name must be between 2 and 100 characters'),

    body('company')
      .trim()
      .optional()
      .isLength({ max: 100 })
      .withMessage('Company name must not exceed 100 characters'),

    body('benchmarkElevation')
      .optional()
      .isFloat()
      .withMessage('Benchmark elevation must be a number'),

    // For backward compatibility
    body('startBenchMark')
      .optional()
      .isFloat()
      .withMessage('Start bench mark must be a number')
      .custom((value, { req }) => {
        // Ensure either benchmarkElevation or startBenchMark is provided
        if (!value && !req.body.benchmarkElevation) {
          throw new Error(
            'Either benchmarkElevation or startBenchMark must be provided'
          );
        }
        return true;
      }),

    body('weather')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Weather description must not exceed 100 characters'),

    body('instrumentId')
      .optional()
      .custom((value) => {
        if (value && !isValidObjectId(value)) {
          throw new Error('Invalid instrument ID format');
        }
        return true;
      }),

    // For backward compatibility - instrument field
    body('instrument')
      .optional()
      .custom((value) => {
        if (value && !isValidObjectId(value)) {
          throw new Error('Invalid instrument ID format');
        }
        return true;
      }),

    // Points validation with support for both fields
    body(['points', 'surveyPoints']).custom((points, { req }) => {
      // Get points from either field
      const surveyPoints = points || req.body.points || req.body.surveyPoints;

      if (
        !surveyPoints ||
        !Array.isArray(surveyPoints) ||
        surveyPoints.length === 0
      ) {
        throw new Error('At least one survey point is required');
      }

      // Check for first point with backSight
      const hasFirstBS =
        surveyPoints[0] &&
        surveyPoints[0].backSight !== undefined &&
        surveyPoints[0].backSight !== null;

      if (!hasFirstBS) {
        throw new Error('First point must have a back sight reading');
      }

      // Check for at least one reading of any type on other points
      for (let i = 1; i < surveyPoints.length; i++) {
        const point = surveyPoints[i];
        if (!point.backSight && !point.intermediateSight && !point.foreSight) {
          throw new Error(
            `Point ${
              point.pointId || i + 1
            } must have at least one sight reading`
          );
        }
      }

      // Ensure point IDs are unique
      const pointIds = surveyPoints.map((p) => p.pointId);
      const uniquePointIds = new Set(pointIds);
      if (pointIds.length !== uniquePointIds.size) {
        throw new Error('Point IDs must be unique within a survey');
      }

      return true;
    }),

    // Validate each point in the array for both fields
    body(['points.*.pointId', 'surveyPoints.*.pointId'])
      .optional()
      .notEmpty()
      .withMessage('Point ID is required')
      .trim(),

    body(['points.*.stationName', 'surveyPoints.*.stationName'])
      .optional()
      .notEmpty()
      .withMessage('Station name is required')
      .trim(),

    body(['points.*.backSight', 'surveyPoints.*.backSight'])
      .optional({ nullable: true })
      .isFloat({ min: 0 })
      .withMessage('Back sight must be a positive number'),

    body(['points.*.intermediateSight', 'surveyPoints.*.intermediateSight'])
      .optional({ nullable: true })
      .isFloat({ min: 0 })
      .withMessage('Intermediate sight must be a positive number'),

    body(['points.*.foreSight', 'surveyPoints.*.foreSight'])
      .optional({ nullable: true })
      .isFloat({ min: 0 })
      .withMessage('Fore sight must be a positive number'),

    body(['points.*.interval', 'surveyPoints.*.interval'])
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Interval must be a positive number')
      .default(0),

    // Configuration validation
    body('configuration.units')
      .optional()
      .isIn(['meters', 'feet', 'yards'])
      .withMessage('Units must be one of: meters, feet, yards'),

    body('configuration.precision')
      .optional()
      .isInt({ min: 0, max: 6 })
      .withMessage('Precision must be between 0 and 6 decimal places'),

    body('configuration.allowableErrorPerKm')
      .optional()
      .isFloat({ min: 0.001 })
      .withMessage('Allowable error must be a positive number'),

    body('configuration.autoCalculate')
      .optional()
      .isBoolean()
      .withMessage('Auto calculate must be true or false'),

    // Project info validation
    body('projectInfo.clientName')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Client name must not exceed 100 characters'),

    body('projectInfo.projectNumber')
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage('Project number must not exceed 50 characters'),

    body('projectInfo.projectDescription')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Project description must not exceed 500 characters'),

    // Date validation
    body('date').optional().isISO8601().withMessage('Invalid date format'),

    body('surveyDate')
      .optional()
      .isISO8601()
      .withMessage('Invalid survey date format'),
  ],

  updateSurvey: [
    body('projectName')
      .optional()
      .notEmpty()
      .withMessage('Project name cannot be empty'),

    body('projectLocation')
      .optional()
      .notEmpty()
      .withMessage('Project location cannot be empty'),

    body('surveyor')
      .optional()
      .notEmpty()
      .withMessage('Surveyor name cannot be empty'),

    body('company')
      .optional()
      .notEmpty()
      .withMessage('Company name cannot be empty'),

    body('startBenchMark')
      .optional()
      .isNumeric()
      .withMessage('Start bench mark must be a number'),

    body('weather')
      .optional()
      .notEmpty()
      .withMessage('Weather cannot be empty'),

    body('instrument')
      .optional()
      .isMongoId()
      .withMessage('Invalid instrument ID'),

    body('surveyPoints.*').custom((point, { req }) => {
      const points = req.body.surveyPoints;
      const index = points.indexOf(point);

      // First point can have only backSight
      if (index === 0) {
        if (!point.backSight || point.foreSight) {
          throw new Error(
            `Point ${point.pointId}: First point must have only BS`
          );
        }
        return true;
      }

      // Last point can have only foreSight
      if (index === points.length - 1) {
        if (!point.foreSight || point.backSight) {
          throw new Error(
            `Point ${point.pointId}: Last point must have only FS`
          );
        }
        return true;
      }

      // Middle points must have both BS and FS
      if (!point.backSight || !point.foreSight) {
        throw new Error(
          `Point ${point.pointId}: Change points must have both BS and FS`
        );
      }

      return true;
    }),

    body('surveyPoints.*.pointId')
      .trim()
      .notEmpty()
      .withMessage('Point ID is required'),

    body('surveyPoints.*.stationName')
      .trim()
      .notEmpty()
      .withMessage('Station name is required'),

    body('surveyPoints.*.backSight')
      .optional({ nullable: true })
      .isFloat()
      .withMessage('Back sight must be a number')
      .custom((value) => {
        if (value && value <= 0) {
          throw new Error('Back sight must be greater than 0');
        }
        return true;
      }),

    body('surveyPoints.*.intermediateSight')
      .optional({ nullable: true })
      .isFloat()
      .withMessage('Intermediate sight must be a number')
      .custom((value) => {
        if (value && value <= 0) {
          throw new Error('Intermediate sight must be greater than 0');
        }
        return true;
      }),

    body('surveyPoints.*.foreSight')
      .optional({ nullable: true })
      .isFloat()
      .withMessage('Fore sight must be a number')
      .custom((value) => {
        if (value && value <= 0) {
          throw new Error('Fore sight must be greater than 0');
        }
        return true;
      }),
  ],

  // ── Instrument Endpoints ───────────────────────────────────────
  createInstrument: [
    body('type')
      .trim()
      .notEmpty()
      .withMessage('Instrument type is required')
      .isIn(['DIGITAL_LEVEL', 'AUTO_LEVEL', 'LASER_LEVEL', 'OTHER'])
      .withMessage('Invalid instrument type'),

    body('manufacturer')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Manufacturer name must not exceed 100 characters'),

    body('model')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Model must not exceed 100 characters'),

    body('serialNumber')
      .trim()
      .notEmpty()
      .withMessage('Serial number is required')
      .isLength({ max: 50 })
      .withMessage('Serial number must not exceed 50 characters')
      .custom(async (value) => {
        const existingInstrument = await InstrumentDetails.findOne({
          serialNumber: value,
        });
        if (existingInstrument) {
          throw new Error(
            'An instrument with this serial number already exists'
          );
        }
        return true;
      }),

    body('lastCalibrationDate')
      .optional()
      .isISO8601()
      .withMessage('Last calibration date must be a valid date')
      .toDate(),

    body('nextCalibrationDate')
      .optional()
      .isISO8601()
      .withMessage('Next calibration date must be a valid date')
      .toDate()
      .custom((value, { req }) => {
        const lastCalDate = req.body.lastCalibrationDate;
        if (lastCalDate && value && new Date(value) < new Date(lastCalDate)) {
          throw new Error(
            'Next calibration date must be after the last calibration date'
          );
        }
        return true;
      }),

    body('calibrationCertificate.number')
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage('Certificate number must not exceed 50 characters'),

    body('calibrationCertificate.issuedBy')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Certificate issuer must not exceed 100 characters'),

    body('calibrationCertificate.document')
      .optional()
      .trim()
      .isString()
      .withMessage('Document must be a string'),

    body('status')
      .optional()
      .isIn(['ACTIVE', 'MAINTENANCE', 'RETIRED'])
      .withMessage('Invalid status. Must be ACTIVE, MAINTENANCE, or RETIRED'),

    body('company')
      .trim()
      .notEmpty()
      .withMessage('Company name is required')
      .isLength({ max: 100 })
      .withMessage('Company name must not exceed 100 characters'),

    body('notes')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Notes must not exceed 1000 characters'),
  ],

  updateInstrument: [
    // Parameter validation
    param('id')
      .notEmpty()
      .withMessage('Instrument ID is required')
      .custom((value) => {
        if (!isValidObjectId(value)) {
          throw new Error('Invalid instrument ID format');
        }
        return true;
      }),

    body('type')
      .optional()
      .trim()
      .isIn(['DIGITAL_LEVEL', 'AUTO_LEVEL', 'LASER_LEVEL', 'OTHER'])
      .withMessage('Invalid instrument type'),

    body('manufacturer')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Manufacturer name must not exceed 100 characters'),

    body('model')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Model must not exceed 100 characters'),

    body('serialNumber')
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage('Serial number must not exceed 50 characters')
      .custom(async (value, { req }) => {
        const existingInstrument = await InstrumentDetails.findOne({
          serialNumber: value,
          _id: { $ne: req.params.id }, // Exclude current instrument
        });
        if (existingInstrument) {
          throw new Error(
            'An instrument with this serial number already exists'
          );
        }
        return true;
      }),

    body('lastCalibrationDate')
      .optional()
      .isISO8601()
      .withMessage('Last calibration date must be a valid date')
      .toDate(),

    body('nextCalibrationDate')
      .optional()
      .isISO8601()
      .withMessage('Next calibration date must be a valid date')
      .toDate()
      .custom(async (value, { req }) => {
        // Get the last calibration date from body or from database
        let lastCalDate = req.body.lastCalibrationDate;

        if (!lastCalDate) {
          const instrument = await InstrumentDetails.findById(req.params.id);
          if (instrument && instrument.lastCalibrationDate) {
            lastCalDate = instrument.lastCalibrationDate;
          }
        }

        if (lastCalDate && value && new Date(value) < new Date(lastCalDate)) {
          throw new Error(
            'Next calibration date must be after the last calibration date'
          );
        }
        return true;
      }),

    body('calibrationCertificate.number')
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage('Certificate number must not exceed 50 characters'),

    body('calibrationCertificate.issuedBy')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Certificate issuer must not exceed 100 characters'),

    body('calibrationCertificate.document')
      .optional()
      .trim()
      .isString()
      .withMessage('Document must be a string'),

    body('status')
      .optional()
      .isIn(['ACTIVE', 'MAINTENANCE', 'RETIRED'])
      .withMessage('Invalid status. Must be ACTIVE, MAINTENANCE, or RETIRED'),

    body('company')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Company name must not exceed 100 characters'),

    body('notes')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Notes must not exceed 1000 characters'),

    // Prevent modification of createdBy field
    body('createdBy')
      .not()
      .exists()
      .withMessage('Created by field cannot be modified'),
  ],

  getInstrument: [
    param('id')
      .notEmpty()
      .withMessage('Instrument ID is required')
      .custom((value) => {
        if (!isValidObjectId(value)) {
          throw new Error('Invalid instrument ID format');
        }
        return true;
      }),
  ],

  deleteInstrument: [
    param('id')
      .notEmpty()
      .withMessage('Instrument ID is required')
      .custom((value) => {
        if (!isValidObjectId(value)) {
          throw new Error('Invalid instrument ID format');
        }
        return true;
      }),
  ],

  getAllInstruments: [
    query('type')
      .optional()
      .isIn(['DIGITAL_LEVEL', 'AUTO_LEVEL', 'LASER_LEVEL', 'OTHER'])
      .withMessage('Invalid instrument type filter'),

    query('status')
      .optional()
      .isIn(['ACTIVE', 'MAINTENANCE', 'RETIRED'])
      .withMessage('Invalid status filter'),

    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),

    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
  ],

  // ── Input Sanitizers ──────────────────────────────────────────

  /**
   * Sanitize user profile fields — strip special chars from names,
   * normalize email, clean company name.
   *
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   * @param {Function} next - Express next
   */
  sanitizeUser: (req, res, next) => {
    if (req.body.firstName) {
      req.body.firstName = req.body.firstName
        .trim()
        .replace(/\s+/g, ' ') // Replace multiple spaces with single space
        .replace(/[^a-zA-Z\s]/g, ''); // Remove non-letter characters
    }

    if (req.body.lastName) {
      req.body.lastName = req.body.lastName
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[^a-zA-Z\s]/g, '');
    }

    if (req.body.email) {
      req.body.email = req.body.email.toLowerCase().trim();
    }

    if (req.body.company) {
      req.body.company = req.body.company
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[^a-zA-Z0-9\s\-&.]/g, '');
    }

    next();
  },

  /**
   * Sanitize instrument fields — trim whitespace, uppercase serial numbers.
   *
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   * @param {Function} next - Express next
   */
  sanitizeInstrument: (req, res, next) => {
    if (req.body.manufacturer) {
      req.body.manufacturer = req.body.manufacturer.trim().replace(/\s+/g, ' ');
    }

    if (req.body.model) {
      req.body.model = req.body.model.trim().replace(/\s+/g, ' ');
    }

    if (req.body.serialNumber) {
      req.body.serialNumber = req.body.serialNumber
        .trim()
        .replace(/\s+/g, '')
        .toUpperCase(); // Common practice for serial numbers
    }

    if (req.body.company) {
      req.body.company = req.body.company.trim().replace(/\s+/g, ' ');
    }

    if (req.body.notes) {
      req.body.notes = req.body.notes.trim().replace(/\s+/g, ' ');
    }

    if (req.body.calibrationCertificate) {
      if (req.body.calibrationCertificate.number) {
        req.body.calibrationCertificate.number =
          req.body.calibrationCertificate.number
            .trim()
            .replace(/\s+/g, '')
            .toUpperCase();
      }

      if (req.body.calibrationCertificate.issuedBy) {
        req.body.calibrationCertificate.issuedBy =
          req.body.calibrationCertificate.issuedBy.trim().replace(/\s+/g, ' ');
      }
    }

    next();
  },

  /**
   * Check for validation errors and return 400 with formatted error array.
   *
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   * @param {Function} next - Express next
   */
  formatErrors: (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array().map((err) => ({
          field: err.path,
          message: err.msg,
        })),
      });
    }
    next();
  },
};

/**
 * Generic validation middleware runner.
 * Runs all provided validation chains, then returns 400 if any fail.
 *
 * Usage: `router.post('/endpoint', validate(validationRules.register), handler)`
 *
 * @param {Array} validations - array of express-validator validation chains
 * @returns {Function} Express middleware function
 */
export const validate = (validations) => {
  return async (req, res, next) => {
    try {
      // Run all validations
      await Promise.all(validations.map((validation) => validation.run(req)));

      // Check for errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: 'Validation failed',
          errors: errors.array().map((err) => ({
            field: err.path,
            message: err.msg,
            value: err.value,
          })),
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
