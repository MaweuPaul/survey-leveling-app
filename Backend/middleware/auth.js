import jwt from 'jsonwebtoken';
import { Token } from '../models/Schema.js';

const JWT_CONFIG = {
  accessToken: {
    secret: process.env.JWT_ACCESS_SECRET || 'access-secret-key',
  },
  refreshToken: {
    secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret-key',
  },
};

export const auth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');

    if (!authHeader) {
      return res.status(401).json({
        message: 'Authorization header missing',
      });
    }

    const token = authHeader.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({
        message: 'Access token missing',
      });
    }

    // Verify the token
    const decoded = jwt.verify(token, JWT_CONFIG.accessToken.secret);

    // Add user info to request
    req.userId = decoded.userId;
    req.userRole = decoded.role;

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        message: 'Access token expired',
        code: 'TOKEN_EXPIRED',
      });
    }

    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        message: 'Invalid access token',
        code: 'INVALID_TOKEN',
      });
    }

    res.status(500).json({
      message: 'Authentication error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
export const refreshTokenAuth = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    console.log('Received refresh token request:', {
      tokenExists: !!refreshToken,
      tokenLength: refreshToken?.length,
    });

    if (!refreshToken) {
      return res.status(401).json({ message: 'Refresh token required' });
    }

    // Verify JWT
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, JWT_CONFIG.refreshToken.secret);
      console.log('Decoded token:', decoded);
    } catch (jwtError) {
      console.error('JWT verification failed:', jwtError);
      return res.status(401).json({
        message: 'Invalid refresh token format',
        error:
          process.env.NODE_ENV === 'development' ? jwtError.message : undefined,
      });
    }

    // Find token in database
    const tokenDoc = await Token.findOne({
      userId: decoded.userId,
      refreshToken,
      isRevoked: false,
    });

    console.log('Database token search result:', {
      found: !!tokenDoc,
      userId: decoded.userId,
      tokenId: tokenDoc?._id,
      isRevoked: tokenDoc?.isRevoked,
    });

    if (!tokenDoc) {
      // Check if token exists but is revoked
      const revokedToken = await Token.findOne({
        userId: decoded.userId,
        refreshToken,
      });

      console.log('Revoked token check:', {
        exists: !!revokedToken,
        isRevoked: revokedToken?.isRevoked,
      });

      return res.status(401).json({
        message: revokedToken
          ? 'Token has been revoked'
          : 'Invalid refresh token',
      });
    }

    // Token is valid, attach to request
    req.userId = decoded.userId;
    req.refreshToken = refreshToken;
    req.tokenDoc = tokenDoc;

    next();
  } catch (error) {
    console.error('Refresh token auth error:', error);
    res.status(401).json({
      message: 'Refresh token validation failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
