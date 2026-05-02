import { Token } from '../models/modelsIndex.js';

export const tokenController = {
  /**
   * List all active (non-revoked) tokens for a user.
   * Admins can view any user's tokens; regular users can only view their own.
   *
   * @route GET /api/token/:userId
   * @param {Object} req - Express request (req.params.userId, req.user)
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, data } — array of token summaries
   */
  getActiveTokens: async (req, res) => {
    try {
      const userId = req.params.userId;

      if (req.user.role !== 'admin' && req.user.id !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to view these tokens',
        });
      }

      const tokens = await Token.find({
        userId,
        isRevoked: false,
      })
        .select('-refreshToken')
        .sort({ createdAt: -1 });

      return res.json({
        success: true,
        data: tokens.map((token) => ({
          id: token._id,
          userAgent: token.userAgent,
          ipAddress: token.ipAddress,
          createdAt: token.createdAt,
          lastUsed: token.lastUsed,
        })),
      });
    } catch (error) {
      console.error('Token listing error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error listing tokens',
      });
    }
  },

  /**
   * Revoke a specific token (end a single session).
   *
   * @route PUT /api/token/:userId/:tokenId/revoke
   * @param {Object} req - Express request (req.params.userId, req.params.tokenId)
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, message }
   */
  revokeToken: async (req, res) => {
    try {
      const { userId, tokenId } = req.params;

      if (req.user.role !== 'admin' && req.user.id !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to revoke this token',
        });
      }

      const token = await Token.findOneAndUpdate(
        { _id: tokenId, userId },
        {
          isRevoked: true,
          revokedAt: new Date(),
          revokedBy: req.user.id,
        },
        { new: true }
      );

      if (!token) {
        return res.status(404).json({
          success: false,
          message: 'Token not found',
        });
      }

      return res.json({
        success: true,
        message: 'Token revoked successfully',
      });
    } catch (error) {
      console.error('Token revocation error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error revoking token',
      });
    }
  },

  /**
   * Revoke all active tokens for a user (end all sessions).
   *
   * @route PUT /api/token/:userId/revoke-all
   * @param {Object} req - Express request (req.params.userId)
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, message }
   */
  revokeAllTokens: async (req, res) => {
    try {
      const { userId } = req.params;

      if (req.user.role !== 'admin' && req.user.id !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to revoke tokens',
        });
      }

      await Token.updateMany(
        {
          userId,
          isRevoked: false,
        },
        {
          isRevoked: true,
          revokedAt: new Date(),
          revokedBy: req.user.id,
        }
      );

      return res.json({
        success: true,
        message: 'All tokens revoked successfully',
      });
    } catch (error) {
      console.error('Token revocation error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error revoking tokens',
      });
    }
  },

  /**
   * Get paginated token history for a user (includes revoked tokens).
   *
   * @route GET /api/token/:userId/history
   * @param {Object} req - Express request (req.params.userId, req.query.page, req.query.limit)
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, data: { tokens, pagination } }
   */
  getTokenHistory: async (req, res) => {
    try {
      const { userId } = req.params;
      const { page = 1, limit = 100 } = req.query;

      if (req.user.role !== 'admin' && req.user.id !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to view token history',
        });
      }

      const tokens = await Token.find({ userId })
        .select('-refreshToken')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('revokedBy', 'firstName lastName');

      const total = await Token.countDocuments({ userId });

      return res.json({
        success: true,
        data: {
          tokens: tokens.map((token) => ({
            id: token._id,
            userAgent: token.userAgent,
            ipAddress: token.ipAddress,
            createdAt: token.createdAt,
            isRevoked: token.isRevoked,
            revokedAt: token.revokedAt,
            revokedBy: token.revokedBy,
            lastUsed: token.lastUsed,
          })),
          pagination: {
            total,
            pages: Math.ceil(total / limit),
            page: parseInt(page),
            limit: parseInt(limit),
          },
        },
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching token history',
      });
    }
  },
};
