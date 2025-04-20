/**
 * Instrument Controller - Primary controller for managing instrument operations
 * This controller is imported in instrumentRoutes.js and handles all instrument-related operations:
 * - Creating, reading, updating, and deleting instruments
 * - Access control based on user role (admin, surveyor, or creator-only)
 * - Calibration status tracking and reporting
 */

import mongoose from 'mongoose';
import createError from 'http-errors';
import { InstrumentDetails } from '../models/instrumentDetails.js';
import {
  hasInstrumentAccess,
  buildInstrumentAccessFilter,
  isValidObjectId,
} from '../utils/accessControl.js';

export const instrumentController = {
  // Create a new instrument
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

      // Get user ID from authenticated user
      const createdBy = req.user.id;

      // Basic validation
      if (!type || !serialNumber || !company) {
        return next(
          createError(
            400,
            'Type, serial number, and company are required fields'
          )
        );
      }

      // Check if instrument with the same serial number already exists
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

      // For surveyors, ensure company matches their own company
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

      // Create new instrument
      const newInstrument = new InstrumentDetails({
        type,
        manufacturer,
        model,
        serialNumber,
        lastCalibrationDate,
        nextCalibrationDate,
        calibrationCertificate,
        status: status || 'ACTIVE', // Default to ACTIVE if not provided
        company,
        notes,
        createdBy,
      });

      // Save to database
      const savedInstrument = await newInstrument.save();

      res.status(201).json({
        success: true,
        message: 'Instrument created successfully',
        data: savedInstrument,
      });
    } catch (err) {
      console.error('Error creating instrument:', err);

      if (err.name === 'ValidationError') {
        // Mongoose validation error
        const errors = Object.values(err.errors).map((error) => error.message);
        return next(createError(400, 'Validation failed', { errors }));
      }

      next(createError(500, 'Failed to create instrument'));
    }
  },

  // Get all instruments (with filtering options)
  getAllInstruments: async (req, res, next) => {
    try {
      const { type, status, company, search, page = 1, limit = 10 } = req.query;

      // Debug request
      console.log('GET /instruments query params:', req.query);

      // Build access filter based on user role
      const filter = buildInstrumentAccessFilter(req.user);

      // Debug user info
      console.log('User making request:', {
        id: req.user.id,
        role: req.user.role,
        company: req.user.company,
      });

      // Add filters if provided
      if (type) filter.type = type;
      if (status) filter.status = status;
      if (company) {
        // Use case-insensitive matching for company filter parameter
        filter.company = new RegExp('^' + company + '$', 'i');
      }

      // Search functionality
      if (search) {
        const searchRegex = new RegExp(search, 'i');
        filter.$or = [
          { serialNumber: searchRegex },
          { manufacturer: searchRegex },
          { model: searchRegex },
          { company: searchRegex },
        ];
      }

      console.log('Final filter:', JSON.stringify(filter, null, 2));

      // Calculate pagination
      const skip = (page - 1) * limit;

      // Execute query with pagination
      const instruments = await InstrumentDetails.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('createdBy', 'firstName lastName email');

      console.log('Found instruments count:', instruments.length);

      // Get total count for pagination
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

  // Get instrument by ID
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

      // Check if user has permission to view this instrument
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

  // Update instrument
  updateInstrument: async (req, res, next) => {
    try {
      const { id } = req.params;
      const updateData = req.body;

      if (!isValidObjectId(id)) {
        return next(createError(400, 'Invalid instrument ID'));
      }

      // Find the instrument
      const instrument = await InstrumentDetails.findById(id);

      if (!instrument) {
        return next(createError(404, 'Instrument not found'));
      }

      // Check if user has permission to update this instrument
      if (!hasInstrumentAccess(req.user, instrument)) {
        return next(
          createError(
            403,
            'You do not have permission to update this instrument'
          )
        );
      }

      // For surveyors, ensure they can't change company to something else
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

      // Don't allow changing the createdBy field
      delete updateData.createdBy;

      // Update the instrument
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
        // Mongoose validation error
        const errors = Object.values(err.errors).map((error) => error.message);
        return next(createError(400, 'Validation failed', { errors }));
      }

      next(createError(500, 'Failed to update instrument'));
    }
  },

  // Delete instrument
  deleteInstrument: async (req, res, next) => {
    try {
      const { id } = req.params;

      if (!isValidObjectId(id)) {
        return next(createError(400, 'Invalid instrument ID'));
      }

      // Find the instrument
      const instrument = await InstrumentDetails.findById(id);

      if (!instrument) {
        return next(createError(404, 'Instrument not found'));
      }

      // Check if user has permission to delete this instrument
      if (!hasInstrumentAccess(req.user, instrument)) {
        return next(
          createError(
            403,
            'You do not have permission to delete this instrument'
          )
        );
      }

      // Delete the instrument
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

  // Get calibration status summary
  getCalibrationStatus: async (req, res, next) => {
    try {
      // Build access filter based on user role
      const accessFilter = buildInstrumentAccessFilter(req.user);

      // Count instruments by calibration status
      const now = new Date();

      // Get upcoming calibrations (next 30 days)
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

      // Get overdue calibrations
      const overdueFilter = {
        ...accessFilter,
        nextCalibrationDate: { $lt: now },
      };
      const overdueCount = await InstrumentDetails.countDocuments(
        overdueFilter
      );

      // Get total count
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
