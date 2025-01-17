import { ApiKeyUtils } from '../utils/apiKeyUtils.js';
import { ApiKey } from '../models/modelsIndex.js';
import mongoose from 'mongoose';

export const apiKeyController = {
  generateLimited: async (req, res) => {
    try {
      const existingKey = await ApiKey.findOne({
        createdBy: req.userId,
        isActive: true,
      });

      if (existingKey) {
        return res.status(400).json({
          success: false,
          message: 'You already have an active API key',
        });
      }

      const plainKey = ApiKeyUtils.generateKey('LIMITED');
      const { encrypted, iv, authTag } = ApiKeyUtils.encryptKey(plainKey);

      const apiKey = await ApiKey.create({
        key: encrypted,
        iv,
        authTag,
        name: `User API Key`,
        type: 'LIMITED',
        allowedRoutes: ['/api/public'],
        dailyLimit: 1000,
        createdBy: req.userId,
      });

      res.status(201).json({
        success: true,
        message: 'API key generated successfully',
        data: {
          key: plainKey,
          type: apiKey.type,
          dailyLimit: apiKey.dailyLimit,
        },
      });
    } catch (error) {
      console.error('Generate API key error:', error);
      res.status(500).json({
        success: false,
        message: 'Error generating API key',
      });
    }
  },

  // Upgrade to unlimited
  upgradeToUnlimited: async (req, res) => {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      // Start a transaction
      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        // Find and validate API key
        const apiKey = await ApiKey.findById(id).session(session);

        if (!apiKey) {
          throw new Error('API key not found');
        }

        if (apiKey.type === 'UNLIMITED') {
          throw new Error('API key is already unlimited');
        }

        // Record the previous state
        const previousType = apiKey.type;

        // Update the API key
        const updatedKey = await ApiKey.findByIdAndUpdate(
          id,
          {
            type: 'UNLIMITED',
            dailyLimit: null,
            updatedAt: new Date(),
            updatedBy: req.userId,
            $push: {
              upgradeHistory: {
                fromType: previousType,
                toType: 'UNLIMITED',
                updatedBy: req.userId,
                reason: reason || 'Admin upgrade',
              },
            },
          },
          { new: true, session }
        )
          .populate('createdBy', 'name email')
          .populate('updatedBy', 'name email');

        // Commit the transaction
        await session.commitTransaction();

        res.json({
          success: true,
          message: 'API key upgraded successfully',
          data: {
            _id: updatedKey._id,
            type: updatedKey.type,
            name: updatedKey.name,
            createdBy: {
              name: updatedKey.createdBy.name,
              email: updatedKey.createdBy.email,
            },
            updatedBy: {
              name: updatedKey.updatedBy.name,
              email: updatedKey.updatedBy.email,
            },
            updatedAt: updatedKey.updatedAt,
            upgradeHistory: updatedKey.upgradeHistory,
          },
        });
      } catch (error) {
        // Rollback the transaction on error
        await session.abortTransaction();
        throw error;
      } finally {
        session.endSession();
      }
    } catch (error) {
      console.error('Upgrade API key error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Error upgrading API key',
      });
    }
  },

  // Get current user's API key details
  getCurrentUserKey: async (req, res) => {
    try {
      const apiKey = await ApiKey.findOne({
        createdBy: req.userId,
        isActive: true,
      });

      if (!apiKey) {
        return res.status(404).json({
          success: false,
          message: 'No active API key found',
        });
      }

      res.json({
        success: true,
        data: {
          id: apiKey._id,
          apiKey: apiKey.key,
          type: apiKey.type,
          name: apiKey.name,
          dailyLimit: apiKey.dailyLimit,
          createdAt: apiKey.createdAt,
        },
      });
    } catch (error) {
      console.error('Get current key error:', error);
      res.status(500).json({
        success: false,
        message: 'Error retrieving API key details',
      });
    }
  },

  // Get current user's usage statistics
  getCurrentUserUsage: async (req, res) => {
    try {
      const apiKey = await ApiKey.findOne({
        createdBy: req.userId,
        isActive: true,
      });

      if (!apiKey) {
        return res.status(404).json({
          success: false,
          message: 'No active API key found',
        });
      }

      res.json({
        success: true,
        data: {
          type: apiKey.type,
          totalUsage: apiKey.usageCount,
          dailyUsage: apiKey.dailyUsage,
          dailyLimit: apiKey.dailyLimit,
          lastUsed: apiKey.lastUsed,
        },
      });
    } catch (error) {
      console.error('Get usage stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Error retrieving usage statistics',
      });
    }
  },

  // Admin: List all API keys
  list: async (req, res) => {
    try {
      const apiKeys = await ApiKey.find({})
        .select('-key -iv -authTag')
        .populate('createdBy', 'name email')
        .sort({ createdAt: -1 });

      res.json({
        success: true,
        data: apiKeys,
      });
    } catch (error) {
      console.error('List API keys error:', error);
      res.status(500).json({
        success: false,
        message: 'Error retrieving API keys',
      });
    }
  },

  // Admin: Reset usage for a specific key
  resetDailyUsage: async (req, res) => {
    try {
      const { id } = req.params;

      const apiKey = await ApiKey.findByIdAndUpdate(
        id,
        {
          dailyUsage: 0,
          lastResetDate: new Date(),
        },
        { new: true }
      );

      if (!apiKey) {
        return res.status(404).json({
          success: false,
          message: 'API key not found',
        });
      }

      res.json({
        success: true,
        message: 'Daily usage reset successfully',
        data: {
          dailyUsage: apiKey.dailyUsage,
          lastResetDate: apiKey.lastResetDate,
        },
      });
    } catch (error) {
      console.error('Reset daily usage error:', error);
      res.status(500).json({
        success: false,
        message: 'Error resetting daily usage',
      });
    }
  },
};
