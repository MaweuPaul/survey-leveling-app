import mongoose from 'mongoose';
import createError from 'http-errors';
import { InstrumentDetails } from '../models/instrumentDetails.js';
import {
  hasInstrumentAccess,
  buildInstrumentAccessFilter,
  isValidObjectId,
} from '../utils/accessControl.js';

export const instrumentController = {
  /**
   * Create a new instrument.
   * Surveyors can only create instruments for their own company.
   *
   * @route POST /api/instruments
   * @param {Object} req - Express request with instrument fields in body
   * @param {Object} res - Express response
   * @param {Function} next - Express next (for error middleware)
   * @returns {Object} JSON with { success, message, data }
   */
  createInstrument: async (req, res, next) => {
    try {
      const {
        type,
        manufacturer,
        model,
        serialNumber,
        lastCalibrationDate,
        nextCalibrationDate,
        calibrationCertificate,
        status,
        company,
        notes,
      } = req.body;

      const createdBy = req.user.id;

      if (!type || !serialNumber || !company) {
        return next(
          createError(
            400,
            'Type, serial number, and company are required fields'
          )
        );
      }

      // Prevent duplicate serial numbers
      const existingInstrument = await InstrumentDetails.findOne({
        serialNumber,
      });
      if (existingInstrument) {
        return next(
          createError(
            409,
            'An instrument with this serial number already exists'
          )
        );
      }

      // Surveyors can only register instruments under their own company
      if (req.user.role === 'surveyor' && req.user.company) {
        if (company.toLowerCase() !== req.user.company.toLowerCase()) {
          return next(
            createError(
              403,
              'You can only create instruments for your own company'
            )
          );
        }
      }

      const newInstrument = new InstrumentDetails({
        type,
        manufacturer,
        model,
        serialNumber,
        lastCalibrationDate,
        nextCalibrationDate,
        calibrationCertificate,
        status: status || 'ACTIVE',
        company,
        notes,
        createdBy,
      });

      const savedInstrument = await newInstrument.save();

      res.status(201).json({
        success: true,
        message: 'Instrument created successfully',
        data: savedInstrument,
      });
    } catch (err) {
      console.error('Error creating instrument:', err);

      if (err.name === 'ValidationError') {
        const errors = Object.values(err.errors).map((error) => error.message);
        return next(createError(400, 'Validation failed', { errors }));
      }

      next(createError(500, 'Failed to create instrument'));
    }
  },

  /**
   * List all instruments the user has access to (filtered by role/company).
   * Supports filtering by type, status, company, and free-text search.
   *
   * @route GET /api/instruments
   * @param {Object} req - Express request with optional query params (type, status, company, search, page, limit)
   * @param {Object} res - Express response
   * @param {Function} next - Express next
   * @returns {Object} JSON with { success, data: { instruments, pagination } }
   */
  getAllInstruments: async (req, res, next) => {
    try {
      const { type, status, company, search, page = 1, limit = 10 } = req.query;

      // Access filter ensures users only see instruments they're allowed to
      const filter = buildInstrumentAccessFilter(req.user);

      if (type) filter.type = type;
      if (status) filter.status = status;
      if (company) {
        filter.company = new RegExp('^' + company + '$', 'i');
      }

      // Search across serial number, manufacturer, model, and company
      if (search) {
        const searchRegex = new RegExp(search, 'i');
        filter.$or = [
          { serialNumber: searchRegex },
          { manufacturer: searchRegex },
          { model: searchRegex },
          { company: searchRegex },
        ];
      }

      const skip = (page - 1) * limit;

      const instruments = await InstrumentDetails.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('createdBy', 'firstName lastName email');

      const total = await InstrumentDetails.countDocuments(filter);

      res.status(200).json({
        success: true,
        data: {
          instruments,
          pagination: {
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            pages: Math.ceil(total / limit),
          },
        },
      });
    } catch (err) {
      console.error('Error fetching instruments:', err);
      next(createError(500, 'Failed to fetch instruments'));
    }
  },

  /**
   * Get a single instrument by ID. Checks access permissions.
   *
   * @route GET /api/instruments/:id
   * @param {Object} req - Express request (req.params.id)
   * @param {Object} res - Express response
   * @param {Function} next - Express next
   * @returns {Object} JSON with { success, data }
   */
  getInstrumentById: async (req, res, next) => {
    try {
      const { id } = req.params;

      if (!isValidObjectId(id)) {
        return next(createError(400, 'Invalid instrument ID'));
      }

      const instrument = await InstrumentDetails.findById(id).populate(
        'createdBy',
        'firstName lastName email'
      );

      if (!instrument) {
        return next(createError(404, 'Instrument not found'));
      }

      if (!hasInstrumentAccess(req.user, instrument)) {
        return next(
          createError(403, 'You do not have permission to view this instrument')
        );
      }

      res.status(200).json({
        success: true,
        data: instrument,
      });
    } catch (err) {
      console.error('Error fetching instrument:', err);
      next(createError(500, 'Failed to fetch instrument details'));
    }
  },

  /**
   * Update an instrument. Surveyors cannot change the company field.
   *
   * @route PUT /api/instruments/:id
   * @param {Object} req - Express request with update data in body
   * @param {Object} res - Express response
   * @param {Function} next - Express next
   * @returns {Object} JSON with { success, message, data }
   */
  updateInstrument: async (req, res, next) => {
    try {
      const { id } = req.params;
      const updateData = req.body;

      if (!isValidObjectId(id)) {
        return next(createError(400, 'Invalid instrument ID'));
      }

      const instrument = await InstrumentDetails.findById(id);

      if (!instrument) {
        return next(createError(404, 'Instrument not found'));
      }

      if (!hasInstrumentAccess(req.user, instrument)) {
        return next(
          createError(
            403,
            'You do not have permission to update this instrument'
          )
        );
      }

      // Prevent surveyors from reassigning instruments to a different company
      if (req.user.role === 'surveyor' && updateData.company) {
        if (
          updateData.company.toLowerCase() !== req.user.company.toLowerCase()
        ) {
          return next(
            createError(
              403,
              'You cannot change the company for this instrument'
            )
          );
        }
      }

      // Never allow changing the original creator
      delete updateData.createdBy;

      const updatedInstrument = await InstrumentDetails.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
      );

      res.status(200).json({
        success: true,
        message: 'Instrument updated successfully',
        data: updatedInstrument,
      });
    } catch (err) {
      console.error('Error updating instrument:', err);

      if (err.name === 'ValidationError') {
        const errors = Object.values(err.errors).map((error) => error.message);
        return next(createError(400, 'Validation failed', { errors }));
      }

      next(createError(500, 'Failed to update instrument'));
    }
  },

  /**
   * Delete an instrument permanently. Checks access permissions.
   *
   * @route DELETE /api/instruments/:id
   * @param {Object} req - Express request (req.params.id)
   * @param {Object} res - Express response
   * @param {Function} next - Express next
   * @returns {Object} JSON with { success, message }
   */
  deleteInstrument: async (req, res, next) => {
    try {
      const { id } = req.params;

      if (!isValidObjectId(id)) {
        return next(createError(400, 'Invalid instrument ID'));
      }

      const instrument = await InstrumentDetails.findById(id);

      if (!instrument) {
        return next(createError(404, 'Instrument not found'));
      }

      if (!hasInstrumentAccess(req.user, instrument)) {
        return next(
          createError(
            403,
            'You do not have permission to delete this instrument'
          )
        );
      }

      await InstrumentDetails.findByIdAndDelete(id);

      res.status(200).json({
        success: true,
        message: 'Instrument deleted successfully',
      });
    } catch (err) {
      console.error('Error deleting instrument:', err);
      next(createError(500, 'Failed to delete instrument'));
    }
  },

  /**
   * Get calibration status summary: how many instruments are
   * calibrated, upcoming (next 30 days), or overdue.
   *
   * @route GET /api/instruments/calibration-status
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   * @param {Function} next - Express next
   * @returns {Object} JSON with { success, data: { total, upcoming, overdue, calibrated } }
   */
  getCalibrationStatus: async (req, res, next) => {
    try {
      const accessFilter = buildInstrumentAccessFilter(req.user);
      const now = new Date();

      // Instruments due for calibration within the next 30 days
      const upcomingFilter = {
        ...accessFilter,
        nextCalibrationDate: {
          $gt: now,
          $lt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        },
      };
      const upcomingCount = await InstrumentDetails.countDocuments(
        upcomingFilter
      );

      // Instruments past their calibration date
      const overdueFilter = {
        ...accessFilter,
        nextCalibrationDate: { $lt: now },
      };
      const overdueCount = await InstrumentDetails.countDocuments(
        overdueFilter
      );

      const totalCount = await InstrumentDetails.countDocuments(accessFilter);

      res.status(200).json({
        success: true,
        data: {
          total: totalCount,
          upcoming: upcomingCount,
          overdue: overdueCount,
          calibrated: totalCount - (upcomingCount + overdueCount),
        },
      });
    } catch (err) {
      console.error('Error getting calibration status:', err);
      next(createError(500, 'Failed to get calibration status'));
    }
  },
};

export default instrumentController;
