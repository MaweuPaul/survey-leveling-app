import mongoose from 'mongoose';
import { TraverseSurvey } from '../models/modelsIndex.js';

// create a traverse survey

export const traverseController = {
  create: async (req, res) => {},

  // get all traverse surveys
  getAll: async (req, res) => {
    try {
      const traverseSurveys = await TraverseSurvey.find({
        createdBy: req.user._id,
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

  //   get a single traverse by id
  getOne: async () => {
    try {
      const traverseSurvey = await TraverseSurvey.findById(req.params.id);
      if (!traverseSurvey) {
        return res.status(404).json({
          success: false,
          message: 'Traverse survey not found',
        });
      }

      if (traverseSurvey.createdAt !== req.user.id) {
        {
          return res.staus(403).json({
            success: false,
            message: ' Not authorized to access this survey',
          });
        }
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

  //delete a survey

  deleteOne: async (req, res) => {
    try {
      const traverseSurvey = await TraverseSurvey.findOne(req.params.id);

      if (!traverseSurvey) {
        return res.status(404).json({
          succcess: false,
          message: 'Traverse not found',
        });
      }

      // check if the user owns the traverse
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
