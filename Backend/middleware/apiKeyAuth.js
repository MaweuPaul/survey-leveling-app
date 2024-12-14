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

    // Decrypt and validate key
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

    // Check and reset daily usage if needed
    const wasReset = keyDoc.checkAndResetDaily();
    if (wasReset) {
      await keyDoc.save();
    }

    // Check daily limit
    if (keyDoc.isDailyLimitExceeded()) {
      return res.status(429).json({
        success: false,
        message: 'Daily API limit exceeded',
      });
    }

    // Update usage statistics
    await ApiKey.findByIdAndUpdate(keyDoc._id, {
      $inc: {
        usageCount: 1,
        ...(keyDoc.type === 'LIMITED' && { dailyUsage: 1 }),
      },
      lastUsed: new Date(),
    });

    // Add API key info to request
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
