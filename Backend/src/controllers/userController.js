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
//  cookie config
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  domain: process.env.COOKIE_DOMAIN || 'localhost',
  path: '/',
};
// Helper function to generate tokens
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

    // Store refresh token
    await Token.findOneAndUpdate(
      { userId },
      { refreshToken },
      { upsert: true, new: true }
    );

    res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);

    return { accessToken, refreshToken };
  } catch (error) {
    throw new Error('Error generating tokens');
  }
};

export const userController = {
  // Register new user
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

      // Generate tokens
      const { accessToken, refreshToken } = await generateTokens(
        savedUser._id,
        savedUser.role,
        res
      );

      // Store refresh token in database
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
  // Login user
  login: async (req, res) => {
    try {
      const { email, password } = req.body;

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
        // Delete existing tokens
        await Token.deleteMany({ userId: user._id });

        // Generate new tokens
        const { accessToken, refreshToken } = await generateTokens(
          user._id,
          user.role,
          res
        );

        // Create new token
        await Token.create({
          userId: user._id,
          refreshToken,
          userAgent: req.headers['user-agent'],
          ipAddress: req.ip,
        });

        // Update last login
        await User.findByIdAndUpdate(user._id, {
          lastLogin: new Date(),
        });

        // Set refresh token in HTTP-only cookie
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

  // Refresh token
  refreshToken: async (req, res) => {
    try {
      // Get refresh token from cookie
      const refreshToken = req.cookies.refreshToken;

      if (!refreshToken) {
        return res.status(401).json({
          success: false,
          message: 'Refresh token required',
        });
      }

      // Verify token
      const decoded = jwt.verify(refreshToken, JWT_CONFIG.refreshToken.secret);

      // Get token from database and check if it's revoked
      const tokenDoc = await Token.findOne({
        userId: decoded.userId,
        refreshToken: refreshToken,
      });

      if (!tokenDoc || tokenDoc.isRevoked) {
        // Clear the cookie if token is revoked or not found
        res.clearCookie('refreshToken', COOKIE_OPTIONS);

        return res.status(401).json({
          success: false,
          message: 'Invalid or revoked refresh token',
          code: 'TOKEN_REVOKED',
        });
      }

      // Get user and validate
      const user = await User.findById(decoded.userId);
      if (!user) {
        res.clearCookie('refreshToken', COOKIE_OPTIONS);
        return res.status(401).json({
          success: false,
          message: 'User not found',
        });
      }

      // Generate new tokens - PASS RES HERE
      const { accessToken, refreshToken: newRefreshToken } =
        await generateTokens(user._id, user.role, res); // Pass res here

      // Update token in database
      await Token.findOneAndUpdate(
        { userId: user._id, refreshToken },
        {
          refreshToken: newRefreshToken,
          userAgent: req.headers['user-agent'],
          ipAddress: req.ip,
          isRevoked: false, // Ensure new token is not revoked
          createdAt: new Date(),
        },
        { new: true }
      );

      // Set new refresh token in cookie is now handled by generateTokens
      // res.cookie('refreshToken', newRefreshToken, COOKIE_OPTIONS);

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
      // Clear cookie if refresh failed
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

  // Logout user
  logout: async (req, res) => {
    try {
      // Get refresh token from body or cookie
      const refreshToken = req.body.refreshToken || req.cookies.refreshToken;
      const userId = req.user.id;

      if (!refreshToken) {
        return res.status(400).json({
          success: false,
          message: 'No refresh token provided',
        });
      }

      // Find and update the token record using just userId and refreshToken
      const token = await Token.findOneAndUpdate(
        {
          userId,
          refreshToken,
          isRevoked: false, // Only update if not already revoked
        },
        {
          isRevoked: true,
          revokedAt: new Date(),
          revokedBy: userId,
        },
        { new: true } // Return updated document
      );

      // Clear cookies
      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
      };

      res.clearCookie('refreshToken', cookieOptions);
      res.clearCookie('accessToken', cookieOptions);

      // If token wasn't found, user might be already logged out
      if (!token) {
        console.log('Token not found or already revoked');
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

  //logout from all devices
  logoutAll: async (req, res) => {
    try {
      const userId = req.user.id;

      // Update all active tokens for this user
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
  // Get user profile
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

  // Update user profile
  updateProfile: async (req, res) => {
    try {
      const { firstName, lastName, company, email } = req.body;
      const userId = req.userId;

      // Find user and ensure they exist
      const user = await User.findById(userId);
      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: 'User not found' });
      }

      // If email is being updated, check for uniqueness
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
      // Handle different types of errors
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

  // Forgot Password
  forgotPassword: async (req, res) => {
    try {
      const { email } = req.body;

      // Find user by email
      const user = await User.findOne({ email });

      // For security, don't reveal if email exists or not
      if (!user) {
        console.log(
          `Password reset requested for non-existent email: ${email}`
        );
        return res.status(200).json({
          success: true,
          message: 'Password reset instructions have been sent to your email',
        });
      }

      // Generate a random token
      const tokenBuffer = await crypto.randomBytes(32);
      const token = tokenBuffer.toString('hex');

      // Store the token in the PasswordReset collection
      await PasswordReset.create({
        email: user.email,
        token: token,
        expires: new Date(Date.now() + 3600000), // 1 hour expiration
      });

      // Create password reset URL
      const resetUrl = `${
        process.env.FRONTEND_URL || 'http://localhost:5173'
      }/reset-password/${token}`;

      try {
        // Send the password reset email
        console.log(
          `Attempting to send password reset email to: ${user.email} with URL: ${resetUrl}`
        );
        const emailResult = await sendPasswordResetEmail(user.email, resetUrl);

        console.log(`Password reset email sent to ${user.email}.`);
        console.log(`Email result:`, JSON.stringify(emailResult, null, 2));

        return res.status(200).json({
          success: true,
          message: 'Password reset instructions have been sent to your email',
          // Include the preview URL only in development for testing
          previewUrl:
            process.env.NODE_ENV !== 'production'
              ? emailResult.previewUrl
              : undefined,
          realEmail: emailResult.realEmail || false,
        });
      } catch (emailError) {
        console.error('Error sending password reset email:', emailError);
        console.error('Error details:', JSON.stringify(emailError, null, 2));

        // Don't expose the error to the client, but log it server-side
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

  // Reset Password
  resetPassword: async (req, res) => {
    try {
      const { token, password } = req.body;

      // Find the token in the database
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

      // Find the user by email
      const user = await User.findOne({ email: passwordReset.email });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      // Hash the new password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      // Update user's password
      user.password = hashedPassword;
      await user.save();

      // Mark the token as used
      passwordReset.used = true;
      await passwordReset.save();

      // Invalidate all existing tokens for this user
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
