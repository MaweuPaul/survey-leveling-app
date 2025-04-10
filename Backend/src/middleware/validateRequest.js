import { body, cookie, validationResult } from 'express-validator';
import { User } from '../models/user.js';

// Validation rules for different requests
export const validationRules = {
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
    body('refreshToken')
      .notEmpty()
      .withMessage('Refresh token is required')
      .isString()
      .withMessage('Refresh token must be a string'),
  ],
  logoutAll: [],
  createLevel: [
    body('projectName')
      .trim()
      .notEmpty()
      .withMessage('Project name is required'),

    body('projectLocation')
      .trim()
      .notEmpty()
      .withMessage('Project location is required'),

    body('surveyor').trim().notEmpty().withMessage('Surveyor name is required'),

    body('company').trim().notEmpty().withMessage('Company name is required'),

    body('startBenchMark')
      .notEmpty()
      .withMessage('Start bench mark is required')
      .isFloat()
      .withMessage('Start bench mark must be a number'),

    body('surveyPoints')
      .isArray()
      .withMessage('Survey points must be an array')
      .notEmpty()
      .withMessage('At least one survey point is required'),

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
      .withMessage('Back sight must be a number'),

    body('surveyPoints.*.foreSight')
      .optional({ nullable: true })
      .isFloat()
      .withMessage('Fore sight must be a number'),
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

  // Custom error formatter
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

// validation middleware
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
