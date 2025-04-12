import mongoose from 'mongoose';
import createError from 'http-errors';
import { InstrumentDetails } from '../models/instrumentDetails.js';

// Helper function to check if an ObjectId is valid
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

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

      // Build filter object
      const filter = {};

      // Only show instruments created by the current user or users from the same company
      if (req.user.role !== 'admin') {
        if (req.user.role === 'surveyor') {
          filter.company = req.user.company;
        } else {
          filter.createdBy = req.user.id;
        }
      }

      // Add filters if provided
      if (type) filter.type = type;
      if (status) filter.status = status;
      if (company) filter.company = company;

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

      // Calculate pagination
      const skip = (page - 1) * limit;

      // Execute query with pagination
      const instruments = await InstrumentDetails.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('createdBy', 'firstName lastName email');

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
      if (
        req.user.role !== 'admin' &&
        req.user.role !== 'surveyor' &&
        instrument.createdBy.toString() !== req.user.id
      ) {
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
      if (
        req.user.role !== 'admin' &&
        instrument.createdBy.toString() !== req.user.id
      ) {
        return next(
          createError(
            403,
            'You do not have permission to update this instrument'
          )
        );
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
      if (
        req.user.role !== 'admin' &&
        instrument.createdBy.toString() !== req.user.id
      ) {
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
      // Build filter based on user role
      const filter = {};
      if (req.user.role !== 'admin') {
        if (req.user.role === 'surveyor') {
          filter.company = req.user.company;
        } else {
          filter.createdBy = req.user.id;
        }
      }

      // Get current date
      const now = new Date();

      // Calculate dates for different timeframes
      const oneMonthFromNow = new Date();
      oneMonthFromNow.setMonth(now.getMonth() + 1);

      const threeMonthsFromNow = new Date();
      threeMonthsFromNow.setMonth(now.getMonth() + 3);

      // Get calibration counts
      const expired = await InstrumentDetails.countDocuments({
        ...filter,
        nextCalibrationDate: { $lt: now },
        status: { $ne: 'RETIRED' },
      });

      const dueWithinOneMonth = await InstrumentDetails.countDocuments({
        ...filter,
        nextCalibrationDate: { $gte: now, $lte: oneMonthFromNow },
        status: { $ne: 'RETIRED' },
      });

      const dueWithinThreeMonths = await InstrumentDetails.countDocuments({
        ...filter,
        nextCalibrationDate: { $gt: oneMonthFromNow, $lte: threeMonthsFromNow },
        status: { $ne: 'RETIRED' },
      });

      const total = await InstrumentDetails.countDocuments(filter);

      res.status(200).json({
        success: true,
        data: {
          expired,
          dueWithinOneMonth,
          dueWithinThreeMonths,
          upToDate: total - expired - dueWithinOneMonth - dueWithinThreeMonths,
          total,
        },
      });
    } catch (err) {
      console.error('Error fetching calibration status:', err);
      next(createError(500, 'Failed to fetch calibration status'));
    }
  },
};

export default instrumentController;
