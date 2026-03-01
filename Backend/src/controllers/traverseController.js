import { TraverseSurvey } from '../models/modelsIndex.js';
import { calculateTraverse } from '../utils/traverseCalculations.js';

export const traverseController = {
  // Create a new traverse survey
  create: async (req, res) => {
    try {
      const {
        name,
        date,
        location,
        surveyor,
        instrumentId,
        traverseType,
        angleUnit,
        distanceUnit,
        stations,
        observations,
        adjustmentMethod,
        coordinateSystem,
      } = req.body;

      // Validation
      if (!name || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Traverse name is required',
        });
      }

      if (!stations || stations.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'At least 2 stations are required',
        });
      }

      if (!observations || observations.length < 1) {
        return res.status(400).json({
          success: false,
          message: 'At least 1 observation is required',
        });
      }

      // Calculate traverse if observations exist
      let closure = {};
      let isAdjusted = false;

      if (observations.length > 0) {
        const calcResult = calculateTraverse({
          stations,
          observations,
          traverseType: traverseType || 'open',
          angleUnit: angleUnit || 'degree',
          adjustmentMethod: adjustmentMethod || 'none',
        });

        if (calcResult.success) {
          closure = calcResult.closure;
          isAdjusted = adjustmentMethod !== 'none';

          // Update station coordinates from calculation
          if (calcResult.calculatedCoordinates) {
            for (const calc of calcResult.calculatedCoordinates) {
              const station = stations.find(
                (s) => s.stationName === calc.stationName
              );
              if (station && !station.isKnownPoint) {
                station.easting = calc.easting;
                station.northing = calc.northing;
              }
            }
          }
        }
      }

      const traverseSurvey = new TraverseSurvey({
        name: name.trim(),
        date: date || Date.now(),
        location: location?.trim(),
        surveyor: surveyor?.trim(),
        instrumentId,
        traverseType: traverseType || 'open',
        angleUnit: angleUnit || 'degree',
        distanceUnit: distanceUnit || 'meter',
        stations,
        observations,
        closure,
        adjustmentMethod: adjustmentMethod || 'none',
        coordinateSystem: coordinateSystem || 'local',
        isAdjusted,
        createdBy: req.user.id,
      });

      await traverseSurvey.save();

      res.status(201).json({
        success: true,
        message: 'Traverse survey created successfully',
        data: traverseSurvey,
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        const errors = Object.values(error.errors).map((e) => e.message);
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors,
        });
      }
      res.status(500).json({
        success: false,
        message: 'Error creating traverse survey',
        error: error.message,
      });
    }
  },

  // Update an existing traverse survey
  update: async (req, res) => {
    try {
      const traverseSurvey = await TraverseSurvey.findById(req.params.id);

      if (!traverseSurvey) {
        return res.status(404).json({
          success: false,
          message: 'Traverse survey not found',
        });
      }

      if (traverseSurvey.createdBy.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this survey',
        });
      }

      const {
        name,
        date,
        location,
        surveyor,
        instrumentId,
        traverseType,
        angleUnit,
        distanceUnit,
        stations,
        observations,
        adjustmentMethod,
        coordinateSystem,
      } = req.body;

      // Recalculate if stations/observations changed
      let closure = traverseSurvey.closure;
      let isAdjusted = traverseSurvey.isAdjusted;

      if (observations && observations.length > 0 && stations && stations.length >= 2) {
        const calcResult = calculateTraverse({
          stations,
          observations,
          traverseType: traverseType || traverseSurvey.traverseType,
          angleUnit: angleUnit || traverseSurvey.angleUnit,
          adjustmentMethod: adjustmentMethod || traverseSurvey.adjustmentMethod,
        });

        if (calcResult.success) {
          closure = calcResult.closure;
          isAdjusted = (adjustmentMethod || traverseSurvey.adjustmentMethod) !== 'none';

          if (calcResult.calculatedCoordinates) {
            for (const calc of calcResult.calculatedCoordinates) {
              const station = stations.find(
                (s) => s.stationName === calc.stationName
              );
              if (station && !station.isKnownPoint) {
                station.easting = calc.easting;
                station.northing = calc.northing;
              }
            }
          }
        }
      }

      // Update fields
      if (name) traverseSurvey.name = name.trim();
      if (date) traverseSurvey.date = date;
      if (location !== undefined) traverseSurvey.location = location?.trim();
      if (surveyor !== undefined) traverseSurvey.surveyor = surveyor?.trim();
      if (instrumentId !== undefined) traverseSurvey.instrumentId = instrumentId;
      if (traverseType) traverseSurvey.traverseType = traverseType;
      if (angleUnit) traverseSurvey.angleUnit = angleUnit;
      if (distanceUnit) traverseSurvey.distanceUnit = distanceUnit;
      if (stations) traverseSurvey.stations = stations;
      if (observations) traverseSurvey.observations = observations;
      if (adjustmentMethod) traverseSurvey.adjustmentMethod = adjustmentMethod;
      if (coordinateSystem) traverseSurvey.coordinateSystem = coordinateSystem;
      traverseSurvey.closure = closure;
      traverseSurvey.isAdjusted = isAdjusted;

      await traverseSurvey.save();

      res.status(200).json({
        success: true,
        message: 'Traverse survey updated successfully',
        data: traverseSurvey,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error updating traverse survey',
        error: error.message,
      });
    }
  },

  // Calculate traverse without saving
  calculate: async (req, res) => {
    try {
      const result = calculateTraverse(req.body);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error calculating traverse',
        error: error.message,
      });
    }
  },

  // Get all traverse surveys
  getAll: async (req, res) => {
    try {
      const traverseSurveys = await TraverseSurvey.find({
        createdBy: req.user.id,
        isArchived: false,
      }).sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        count: traverseSurveys.length,
        data: traverseSurveys,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error retrieving traverse surveys',
        error: error.message,
      });
    }
  },

  // Get a single traverse by id
  getOne: async (req, res) => {
    try {
      const traverseSurvey = await TraverseSurvey.findById(req.params.id);
      if (!traverseSurvey) {
        return res.status(404).json({
          success: false,
          message: 'Traverse survey not found',
        });
      }

      if (traverseSurvey.createdBy.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to access this survey',
        });
      }

      res.status(200).json({
        success: true,
        data: traverseSurvey,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error retrieving traverse survey',
        error: error.message,
      });
    }
  },

  // Soft delete a survey
  deleteOne: async (req, res) => {
    try {
      const traverseSurvey = await TraverseSurvey.findById(req.params.id);

      if (!traverseSurvey) {
        return res.status(404).json({
          success: false,
          message: 'Traverse not found',
        });
      }

      if (traverseSurvey.createdBy.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to delete this survey',
        });
      }

      traverseSurvey.isArchived = true;
      await traverseSurvey.save();

      res.status(200).json({
        success: true,
        message: 'Traverse survey deleted successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error deleting traverse survey',
        error: error.message,
      });
    }
  },
};
