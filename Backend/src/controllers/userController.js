import { Token, User, PasswordReset } from '../models/modelsIndex.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { sendPasswordResetEmail } from '../services/emailService.js';

const JWT_CONFIG = {
  accessToken: {
    secret: process.env.JWT_ACCESS_SECRET || 'access-secret-key',
    expiresIn: process.env.NODE_ENV === 'production' ? '1h' : '7d',
  },
  refreshToken: {
    secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret-key',
    expiresIn: '7d',
  },
};

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  domain: process.env.COOKIE_DOMAIN || 'localhost',
  path: '/',
};

/**
 * Generate access + refresh tokens for a user.
 * Sets the refresh token as an HTTP-only cookie on the response.
 *
 * @param {string} userId - MongoDB user ID
 * @param {string} role - user role ('surveyor', 'admin')
 * @param {Object} res - Express response object (used to set cookie)
 * @returns {Promise<{ accessToken: string, refreshToken: string }>}
 */
const generateTokens = async (userId, role, res) => {
  try {
    const accessToken = jwt.sign(
      { userId, role },
      JWT_CONFIG.accessToken.secret,
      { expiresIn: JWT_CONFIG.accessToken.expiresIn }
    );

    const refreshToken = jwt.sign(
      { userId, role },
      JWT_CONFIG.refreshToken.secret,
      {
        expiresIn: JWT_CONFIG.refreshToken.expiresIn,
      }
    );

    res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);

    return { accessToken, refreshToken };
  } catch (error) {
    throw new Error('Error generating tokens');
  }
};

export const userController = {
  /**
   * Register a new user. Only 'surveyor' role is allowed through this endpoint.
   * Hashes password, creates user, generates tokens, stores refresh token in DB.
   *
   * @route POST /api/users/register
   * @param {Object} req - Express request with { firstName, lastName, email, password, company, role }
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, data: { user, _token } }
   */
  register: async (req, res) => {
    const { firstName, lastName, email, password, company, role } = req.body;

    try {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res
          .status(400)
          .json({ success: false, message: 'User already exists' });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      const transformedRole = role.toLowerCase();

      // Only surveyor role can register through this endpoint
      if (transformedRole !== 'surveyor')
        return res.status(403).json({
          success: false,
          message: 'Error creating user',
          error: `Role ${role} not allowed through this endpoint`,
        });

      const newUser = new User({
        firstName: firstName,
        lastName: lastName,
        email,
        password: hashedPassword,
        company,
        role: transformedRole,
        lastLogin: new Date(),
      });

      const savedUser = await newUser.save();

      const { accessToken, refreshToken } = await generateTokens(
        savedUser._id,
        savedUser.role,
        res
      );

      await Token.create({
        userId: savedUser._id,
        refreshToken,
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
      });

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: {
          user: {
            id: savedUser._id,
            firstName: savedUser.firstName,
            lastName: savedUser.lastName,
            email: savedUser.email,
            company: savedUser.company,
            role: savedUser.role,
          },
          _token: accessToken,
        },
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating user',
        error:
          process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  },

  /**
   * Authenticate a user with email and password.
   * Deletes all existing tokens for the user before issuing new ones (single-session).
   *
   * @route POST /api/users/login
   * @param {Object} req - Express request with { email, password }
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, data: { user, _token } }
   */
  login: async (req, res) => {
    try {
      const { email, password } = req.body;

      // Case-insensitive email lookup
      const user = await User.findOne({
        email: { $regex: new RegExp(`^${email}$`, 'i') },
      }).select('+password');

      if (!user || !user.password) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      try {
        // Revoke all previous sessions
        await Token.deleteMany({ userId: user._id });

        const { accessToken, refreshToken } = await generateTokens(
          user._id,
          user.role,
          res
        );

        await Token.create({
          userId: user._id,
          refreshToken,
          userAgent: req.headers['user-agent'],
          ipAddress: req.ip,
        });

        await User.findByIdAndUpdate(user._id, {
          lastLogin: new Date(),
        });

        res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);

        return res.status(200).json({
          success: true,
          message: 'Login successful',
          data: {
            user: {
              id: user._id,
              firstName: user.firstName,
              lastName: user.lastName,
              email: user.email,
              company: user.company,
              role: user.role,
            },
            _token: accessToken,
          },
        });
      } catch (error) {
        console.error('Token error:', error);
        throw new Error('Authentication failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      return res.status(500).json({
        success: false,
        message: 'An error occurred during login',
        error:
          process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  },

  /**
   * Issue a new access token using the refresh token from cookies.
   * Rotates the refresh token (old one is replaced with a new one).
   *
   * @route POST /api/users/refresh-token
   * @param {Object} req - Express request (refresh token read from cookies)
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, data: { _token, user } }
   */
  refreshToken: async (req, res) => {
    try {
      const refreshToken = req.cookies.refreshToken;

      if (!refreshToken) {
        return res.status(401).json({
          success: false,
          message: 'Refresh token required',
        });
      }

      const decoded = jwt.verify(refreshToken, JWT_CONFIG.refreshToken.secret);

      // Validate token exists in DB and isn't revoked
      const tokenDoc = await Token.findOne({
        userId: decoded.userId,
        refreshToken: refreshToken,
      });

      if (!tokenDoc || tokenDoc.isRevoked) {
        res.clearCookie('refreshToken', COOKIE_OPTIONS);

        return res.status(401).json({
          success: false,
          message: 'Invalid or revoked refresh token',
          code: 'TOKEN_REVOKED',
        });
      }

      const user = await User.findById(decoded.userId);
      if (!user) {
        res.clearCookie('refreshToken', COOKIE_OPTIONS);
        return res.status(401).json({
          success: false,
          message: 'User not found',
        });
      }

      // Rotate tokens — generate new pair and replace the old refresh token
      const { accessToken, refreshToken: newRefreshToken } =
        await generateTokens(user._id, user.role, res);

      await Token.findOneAndUpdate(
        { userId: user._id, refreshToken },
        {
          refreshToken: newRefreshToken,
          userAgent: req.headers['user-agent'],
          ipAddress: req.ip,
          isRevoked: false,
          createdAt: new Date(),
        },
        { new: true }
      );

      return res.json({
        success: true,
        data: {
          _token: accessToken,
          user: {
            id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
          },
        },
      });
    } catch (error) {
      res.clearCookie('refreshToken', COOKIE_OPTIONS);

      let message = 'Invalid refresh token';
      let statusCode = 401;

      if (error.name === 'TokenExpiredError') {
        message = 'Refresh token has expired';
      } else if (error.name === 'JsonWebTokenError') {
        message = 'Invalid refresh token format';
      }

      return res.status(statusCode).json({
        success: false,
        message,
        code: error.name,
      });
    }
  },

  /**
   * Logout the current session by revoking the refresh token.
   *
   * @route POST /api/users/logout
   * @param {Object} req - Express request (req.user.id, req.body.refreshToken or cookie)
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, message }
   */
  logout: async (req, res) => {
    try {
      const refreshToken = req.body.refreshToken || req.cookies.refreshToken;
      const userId = req.user.id;

      if (!refreshToken) {
        return res.status(400).json({
          success: false,
          message: 'No refresh token provided',
        });
      }

      // Mark the specific token as revoked
      const token = await Token.findOneAndUpdate(
        {
          userId,
          refreshToken,
          isRevoked: false,
        },
        {
          isRevoked: true,
          revokedAt: new Date(),
          revokedBy: userId,
        },
        { new: true }
      );

      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
      };

      res.clearCookie('refreshToken', cookieOptions);
      res.clearCookie('accessToken', cookieOptions);

      if (!token) {
        return res.status(200).json({
          success: true,
          message: 'Already logged out',
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Logged out successfully',
      });
    } catch (error) {
      console.error('Logout error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error during logout',
        error:
          process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  },

  /**
   * Revoke all active tokens for the current user (logout everywhere).
   *
   * @route POST /api/users/logout-all
   * @param {Object} req - Express request (req.user.id)
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, message, devicesLoggedOut }
   */
  logoutAll: async (req, res) => {
    try {
      const userId = req.user.id;

      const result = await Token.updateMany(
        {
          userId,
          isRevoked: false,
        },
        {
          isRevoked: true,
          revokedAt: new Date(),
          revokedBy: userId,
        }
      );

      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
      };

      res.clearCookie('refreshToken', cookieOptions);
      res.clearCookie('accessToken', cookieOptions);

      return res.status(200).json({
        success: true,
        message: 'Logged out from all devices successfully',
        devicesLoggedOut: result.modifiedCount,
      });
    } catch (error) {
      console.error('Logout all error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error during logout from all devices',
        error:
          process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  },

  /**
   * Get the authenticated user's profile (excludes password).
   *
   * @route GET /api/users/profile
   * @param {Object} req - Express request (req.userId)
   * @param {Object} res - Express response
   * @returns {Object} user profile JSON
   */
  getProfile: async (req, res) => {
    try {
      const user = await User.findById(req.userId).select('-password');
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      res.status(200).json(user);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching profile',
        error: error.message,
      });
    }
  },

  /**
   * Update the authenticated user's profile.
   * Checks email uniqueness if email is being changed.
   *
   * @route PUT /api/users/profile
   * @param {Object} req - Express request with { firstName, lastName, company, email } in body
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, message, user }
   */
  updateProfile: async (req, res) => {
    try {
      const { firstName, lastName, company, email } = req.body;
      const userId = req.userId;

      const user = await User.findById(userId);
      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: 'User not found' });
      }

      // Check email uniqueness if it's being changed
      if (email && email !== user.email) {
        const emailExists = await User.findOne({
          email: email.toLowerCase(),
          _id: { $ne: userId },
        });

        if (emailExists) {
          return res
            .status(400)
            .json({ success: false, message: 'Email already in use' });
        }
        user.email = email.toLowerCase();
      }
      const updates = {
        ...(firstName && { name: firstName.trim() }),
        ...(lastName && { name: lastName.trim() }),
        ...(company && { company: company.trim() }),
        ...(email && { email: email.trim() }),
        updatedAt: new Date(),
      };
      const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $set: updates },
        {
          new: true,
          runValidators: true,
          select: '-password',
        }
      );

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        user: {
          id: updatedUser._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: updatedUser.email,
          company: updatedUser.company,
          role: updatedUser.role,
          updatedAt: updatedUser.updatedAt,
        },
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: Object.values(error.errors).map((err) => ({
            field: err.path,
            message: err.message,
          })),
        });
      }

      res.status(500).json({
        success: false,
        message: 'Error updating profile',
        error:
          process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  },

  /**
   * Initiate a password reset. Generates a random token, stores it in DB, and emails a reset link.
   * Always returns 200 regardless of whether the email exists (security best practice).
   *
   * @route POST /api/users/forgot-password
   * @param {Object} req - Express request with { email }
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, message }
   */
  forgotPassword: async (req, res) => {
    try {
      const { email } = req.body;

      const user = await User.findOne({ email });

      // Don't reveal whether the email exists
      if (!user) {
        return res.status(200).json({
          success: true,
          message: 'Password reset instructions have been sent to your email',
        });
      }

      const tokenBuffer = await crypto.randomBytes(32);
      const token = tokenBuffer.toString('hex');

      // Token expires in 1 hour
      await PasswordReset.create({
        email: user.email,
        token: token,
        expires: new Date(Date.now() + 3600000),
      });

      const resetUrl = `${
        process.env.FRONTEND_URL || 'http://localhost:5173'
      }/reset-password/${token}`;

      try {
        const emailResult = await sendPasswordResetEmail(user.email, resetUrl);

        return res.status(200).json({
          success: true,
          message: 'Password reset instructions have been sent to your email',
          previewUrl:
            process.env.NODE_ENV !== 'production'
              ? emailResult.previewUrl
              : undefined,
          realEmail: emailResult.realEmail || false,
        });
      } catch (emailError) {
        console.error('Error sending password reset email:', emailError);

        // Don't expose email failures to the client
        return res.status(200).json({
          success: true,
          message: 'Password reset instructions have been sent to your email',
        });
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      return res.status(500).json({
        success: false,
        message: 'An error occurred during password reset request',
        error:
          process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  },

  /**
   * Complete the password reset using a valid token.
   * Hashes the new password, marks the token as used, and invalidates all existing sessions.
   *
   * @route POST /api/users/reset-password
   * @param {Object} req - Express request with { token, password }
   * @param {Object} res - Express response
   * @returns {Object} JSON with { success, message }
   */
  resetPassword: async (req, res) => {
    try {
      const { token, password } = req.body;

      // Find an unexpired, unused token
      const passwordReset = await PasswordReset.findOne({
        token,
        expires: { $gt: new Date() },
        used: false,
      });

      if (!passwordReset) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired password reset token',
        });
      }

      const user = await User.findOne({ email: passwordReset.email });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      user.password = hashedPassword;
      await user.save();

      // Mark token as used so it can't be reused
      passwordReset.used = true;
      await passwordReset.save();

      // Invalidate all existing sessions — forces re-login with new password
      await Token.deleteMany({ userId: user._id });

      return res.status(200).json({
        success: true,
        message:
          'Your password has been reset successfully. You can now log in with your new password.',
      });
    } catch (error) {
      console.error('Reset password error:', error);
      return res.status(500).json({
        success: false,
        message: 'An error occurred during password reset. Please try again.',
        error:
          process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  },
};
