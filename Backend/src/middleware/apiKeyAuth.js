/**
 * API key authentication middleware.
 * Validates the X-API-Key header against encrypted keys in the database.
 * Tracks daily usage and enforces limits for LIMITED keys.
 * Attaches `req.apiKey` with key metadata for downstream handlers.
 *
 * @param {Object} req - Express request (reads X-API-Key header)
 * @param {Object} res - Express response
 * @param {Function} next - Express next middleware
 */
export const apiKeyAuth = async (req, res, next) => {
  try {
    const providedKey = req.header('X-API-Key');

    if (!providedKey) {
      return res.status(401).json({
        success: false,
        message: 'API key is required',
      });
    }

    const keyDoc = await ApiKey.findOne({ isActive: true });

    if (!keyDoc) {
      return res.status(401).json({
        success: false,
        message: 'Invalid API key',
      });
    }

    // Decrypt the stored key and compare against the provided one
    const decryptedKey = ApiKeyUtils.decryptKey(
      keyDoc.key,
      keyDoc.iv,
      keyDoc.authTag
    );

    if (!decryptedKey || providedKey !== decryptedKey) {
      return res.status(401).json({
        success: false,
        message: 'Invalid API key',
      });
    }

    // Reset daily counter if a new day has started
    const wasReset = keyDoc.checkAndResetDaily();
    if (wasReset) {
      await keyDoc.save();
    }

    // Enforce daily rate limit for LIMITED keys
    if (keyDoc.isDailyLimitExceeded()) {
      return res.status(429).json({
        success: false,
        message: 'Daily API limit exceeded',
      });
    }

    // Increment usage counters
    await ApiKey.findByIdAndUpdate(keyDoc._id, {
      $inc: {
        usageCount: 1,
        ...(keyDoc.type === 'LIMITED' && { dailyUsage: 1 }),
      },
      lastUsed: new Date(),
    });

    // Attach key metadata for downstream handlers
    req.apiKey = {
      id: keyDoc._id,
      type: keyDoc.type,
      name: keyDoc.name,
      dailyUsage: keyDoc.dailyUsage,
      dailyLimit: keyDoc.dailyLimit,
    };

    next();
  } catch (error) {
    console.error('API key auth error:', error);
    res.status(500).json({
      success: false,
      message: 'Error validating API key',
    });
  }
};
