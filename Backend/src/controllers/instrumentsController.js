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

      // Debug request
      console.log('GET /instruments query params:', req.query);

      // Build filter object
      const filter = {};

      // Debug user info
      console.log('User making request:', {
        id: req.user.id,
        role: req.user.role,
        company: req.user.company,
      });

      if (req.user.role !== 'admin') {
        if (req.user.role === 'surveyor') {
          if (req.user.company) {
            filter.company = new RegExp('^' + req.user.company + '$', 'i');
            console.log(
              'Applying surveyor filter by company (case-insensitive):',
              req.user.company
            );
          }
        } else {
          try {
            filter.createdBy = mongoose.Types.ObjectId(req.user.id);
            console.log(
              'Applying filter by creator ID (as ObjectId):',
              req.user.id
            );
          } catch (e) {
            // If conversion fails, use the string as is
            filter.createdBy = req.user.id;
            console.log(
              'Applying filter by creator ID (as string):',
              req.user.id
            );
          }
        }
      } else {
        console.log('Admin user - no filters applied');
      }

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

      // Check if there are any instruments in the collection at all
      const totalInDb = await InstrumentDetails.countDocuments({});
      console.log('Total instruments in DB (no filters):', totalInDb);

      // Calculate pagination
      const skip = (page - 1) * limit;

      // Execute query with pagination
      const instruments = await InstrumentDetails.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('createdBy', 'firstName lastName email');

      console.log('Found instruments count:', instruments.length);

      // If no instruments found, let's check the first few instruments to see why they don't match
      if (instruments.length === 0 && totalInDb > 0) {
        const sampleInstruments = await InstrumentDetails.find({})
          .limit(3)
          .lean();
        console.log(
          'Sample instruments in DB:',
          JSON.stringify(sampleInstruments, null, 2)
        );

        // Try a more lenient query just to see what's available for this user
        console.log('Attempting more lenient query...');
        let lenientFilter = {};

        if (req.user.role === 'surveyor' && req.user.company) {
          // Try partial company name match
          lenientFilter.company = new RegExp(req.user.company, 'i');
          const lenientResults = await InstrumentDetails.find(lenientFilter)
            .limit(3)
            .lean();
          console.log(
            'Lenient company results:',
            lenientResults.length,
            lenientResults
          );
        }

        if (req.user.role !== 'admin' && req.user.role !== 'surveyor') {
          // Try string comparison instead of ObjectId
          lenientFilter = { createdBy: req.user.id };
          const lenientResults = await InstrumentDetails.find(lenientFilter)
            .limit(3)
            .lean();
          console.log(
            'Lenient createdBy results:',
            lenientResults.length,
            lenientResults
          );
        }
      }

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

      // Debug
      console.log('Found instrument:', {
        id: instrument._id,
        createdBy: instrument.createdBy,
        company: instrument.company,
      });
      console.log('User requesting access:', {
        id: req.user.id,
        role: req.user.role,
        company: req.user.company,
      });

      // Check if user has permission to view this instrument
      if (req.user.role !== 'admin' && req.user.role !== 'surveyor') {
        const instrumentCreatorId =
          instrument.createdBy._id || instrument.createdBy;
        const userIdStr = req.user.id.toString();
        const creatorIdStr = instrumentCreatorId.toString();

        console.log('Comparing IDs:', {
          userIdStr,
          creatorIdStr,
          match: userIdStr === creatorIdStr,
        });

        if (userIdStr !== creatorIdStr) {
          return next(
            createError(
              403,
              'You do not have permission to view this instrument'
            )
          );
        }
      }

      // For surveyors, also check if company matches
      if (req.user.role === 'surveyor') {
        const userCompany = (req.user.company || '').toLowerCase();
        const instrumentCompany = (instrument.company || '').toLowerCase();

        console.log('Comparing companies for surveyor:', {
          userCompany,
          instrumentCompany,
          match: userCompany === instrumentCompany,
        });

        if (userCompany !== instrumentCompany) {
          return next(
            createError(
              403,
              'You do not have permission to view instruments from other companies'
            )
          );
        }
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

      // Debug
      console.log('Updating instrument:', {
        id: instrument._id,
        createdBy: instrument.createdBy,
        company: instrument.company,
      });
      console.log('User performing update:', {
        id: req.user.id,
        role: req.user.role,
        company: req.user.company,
      });

      // Check if user has permission to update this instrument
      if (req.user.role !== 'admin') {
        // Compare IDs carefully - MongoDB ObjectId requires special comparison
        const instrumentCreatorId =
          instrument.createdBy._id || instrument.createdBy;
        const userIdStr = req.user.id.toString();
        const creatorIdStr = instrumentCreatorId.toString();

        console.log('Comparing IDs:', {
          userIdStr,
          creatorIdStr,
          match: userIdStr === creatorIdStr,
        });

        if (userIdStr !== creatorIdStr) {
          return next(
            createError(
              403,
              'You do not have permission to update this instrument'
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

      // Debug
      console.log('Deleting instrument:', {
        id: instrument._id,
        createdBy: instrument.createdBy,
        company: instrument.company,
      });
      console.log('User performing delete:', {
        id: req.user.id,
        role: req.user.role,
        company: req.user.company,
      });

      // Check if user has permission to delete this instrument
      if (req.user.role !== 'admin') {
        // Compare IDs carefully - MongoDB ObjectId requires special comparison
        const instrumentCreatorId =
          instrument.createdBy._id || instrument.createdBy;
        const userIdStr = req.user.id.toString();
        const creatorIdStr = instrumentCreatorId.toString();

        console.log('Comparing IDs:', {
          userIdStr,
          creatorIdStr,
          match: userIdStr === creatorIdStr,
        });

        if (userIdStr !== creatorIdStr) {
          return next(
            createError(
              403,
              'You do not have permission to delete this instrument'
            )
          );
        }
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
