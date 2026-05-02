import { ApiKeyUtils } from '../utils/apiKeyUtils.js';
import { ApiKey } from '../models/modelsIndex.js';
import mongoose from 'mongoose';

export const apiKeyController = {
  /**
   * Generate a new LIMITED API key for the current user.
   * Each user can only have one active key at a time.
   *
   * @route POST /api/api-keys/generate
   * @param {Object} req - Express request (req.userId)
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, data: { key, type, dailyLimit } }
   */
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

      // Generate plaintext key, then encrypt for storage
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

      // Return the plaintext key — this is the only time it's visible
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

  /**
   * Upgrade an API key from LIMITED to UNLIMITED (admin only).
   * Uses a MongoDB transaction to ensure atomicity.
   *
   * @route PUT /api/api-keys/:id/upgrade
   * @param {Object} req - Express request (req.params.id, req.body.reason)
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, message, data }
   */
  upgradeToUnlimited: async (req, res) => {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        const apiKey = await ApiKey.findById(id).session(session);

        if (!apiKey) {
          throw new Error('API key not found');
        }

        if (apiKey.type === 'UNLIMITED') {
          throw new Error('API key is already unlimited');
        }

        const previousType = apiKey.type;

        const updatedKey = await ApiKey.findByIdAndUpdate(
          id,
          {
            type: 'UNLIMITED',
            dailyLimit: null, // unlimited has no daily cap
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

  /**
   * Get the current user's active API key details.
   *
   * @route GET /api/api-keys/me
   * @param {Object} req - Express request (req.userId)
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, data: { id, apiKey, type, name, dailyLimit, createdAt } }
   */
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

  /**
   * Get the current user's API key usage statistics.
   *
   * @route GET /api/api-keys/me/usage
   * @param {Object} req - Express request (req.userId)
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, data: { type, totalUsage, dailyUsage, dailyLimit, lastUsed } }
   */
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

  /**
   * List all API keys (admin only). Excludes encrypted key data.
   *
   * @route GET /api/api-keys
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, data }
   */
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

  /**
   * Reset the daily usage counter for a specific key (admin only).
   *
   * @route PUT /api/api-keys/:id/reset-usage
   * @param {Object} req - Express request (req.params.id)
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, message, data: { dailyUsage, lastResetDate } }
   */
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
