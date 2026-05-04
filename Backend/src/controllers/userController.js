import { Token, User, PasswordReset } from '../models/modelsIndex.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { sendPasswordResetEmail } from '../services/emailService.js';

const JWT_CONFIG = () => ({
  accessToken: {
    secret: process.env.JWT_ACCESS_SECRET,
    expiresIn: process.env.NODE_ENV === 'production' ? '1h' : '7d',
  },
  refreshToken: {
    secret: process.env.JWT_REFRESH_SECRET,
    expiresIn: '7d',
  },
});

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

const generateTokens = async (userId, role, res) => {
  const config = JWT_CONFIG();
  const accessToken = jwt.sign({ userId, role }, config.accessToken.secret, {
    expiresIn: config.accessToken.expiresIn,
  });

  const refreshToken = jwt.sign({ userId, role }, config.refreshToken.secret, {
    expiresIn: config.refreshToken.expiresIn,
  });

  res.cookie('accessToken', accessToken, COOKIE_OPTIONS);
  res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);

  return { accessToken, refreshToken };
};

export const userController = {
  register: async (req, res) => {
    const { firstName, lastName, email, password, company, role, inviteToken } =
      req.body;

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
        firstName,
        lastName,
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
        res,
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
          accessToken,
          user: {
            id: savedUser._id,
            firstName: savedUser.firstName,
            lastName: savedUser.lastName,
            email: savedUser.email,
            company: savedUser.company,
            role: savedUser.role,
          },
        },
      });

      // If the user registered via an invite link, notify Go to add them as a project member
      if (inviteToken) {
        const goBackendURL =
          process.env.GO_BACKEND_URL || 'http://localhost:5000';
        fetch(`${goBackendURL}/members/accept-invite`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: inviteToken,
            userId: savedUser._id.toString(),
          }),
        }).catch((err) => console.error('Accept-invite call failed:', err));
      }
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

  login: async (req, res) => {
    try {
      const { email, password } = req.body;

      const user = await User.findOne({
        email: { $regex: new RegExp(`^${email}$`, 'i') },
      }).select('+password');

      if (!user || !user.password) {
        return res
          .status(401)
          .json({ success: false, message: 'Invalid email or password' });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res
          .status(401)
          .json({ success: false, message: 'Invalid email or password' });
      }

      await Token.deleteMany({ userId: user._id });

      const { accessToken, refreshToken } = await generateTokens(user._id, user.role, res);

      await Token.create({
        userId: user._id,
        refreshToken,
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
      });

      await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });

      return res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
          accessToken,
          user: {
            id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            company: user.company,
            role: user.role,
          },
        },
      });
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

  refreshToken: async (req, res) => {
    try {
      const refreshToken = req.cookies.refreshToken;

      if (!refreshToken) {
        return res
          .status(401)
          .json({ success: false, message: 'Refresh token required' });
      }

      const decoded = jwt.verify(
        refreshToken,
        JWT_CONFIG().refreshToken.secret,
      );

      const tokenDoc = await Token.findOne({
        userId: decoded.userId,
        refreshToken,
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
        return res
          .status(401)
          .json({ success: false, message: 'User not found' });
      }

      const { accessToken: newAccessToken, refreshToken: newRefreshToken } = await generateTokens(
        user._id,
        user.role,
        res,
      );

      await Token.findOneAndUpdate(
        { userId: user._id, refreshToken },
        {
          refreshToken: newRefreshToken,
          userAgent: req.headers['user-agent'],
          ipAddress: req.ip,
          isRevoked: false,
          createdAt: new Date(),
        },
        { new: true },
      );

      return res.json({
        success: true,
        data: {
          accessToken: newAccessToken,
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
      if (error.name === 'TokenExpiredError')
        message = 'Refresh token has expired';
      else if (error.name === 'JsonWebTokenError')
        message = 'Invalid refresh token format';

      return res
        .status(401)
        .json({ success: false, message, code: error.name });
    }
  },

  logout: async (req, res) => {
    try {
      const refreshToken = req.cookies.refreshToken;
      const userId = req.user.id;

      if (!refreshToken) {
        return res
          .status(400)
          .json({ success: false, message: 'No refresh token provided' });
      }

      const token = await Token.findOneAndUpdate(
        { userId, refreshToken, isRevoked: false },
        { isRevoked: true, revokedAt: new Date(), revokedBy: userId },
        { new: true },
      );

      res.clearCookie('refreshToken', COOKIE_OPTIONS);
      res.clearCookie('accessToken', COOKIE_OPTIONS);

      return res.status(200).json({
        success: true,
        message: token ? 'Logged out successfully' : 'Already logged out',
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

  logoutAll: async (req, res) => {
    try {
      const userId = req.user.id;

      const result = await Token.updateMany(
        { userId, isRevoked: false },
        { isRevoked: true, revokedAt: new Date(), revokedBy: userId },
      );

      res.clearCookie('refreshToken', COOKIE_OPTIONS);
      res.clearCookie('accessToken', COOKIE_OPTIONS);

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

  getProfile: async (req, res) => {
    try {
      const user = await User.findById(req.user.id).select('-password');
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Generate a fresh access token for the frontend's memory store
      // This is crucial for cross-domain requests to the Go backend after a hard refresh
      const accessToken = jwt.sign(
        { userId: user._id, role: user.role },
        JWT_CONFIG().accessToken.secret,
        { expiresIn: JWT_CONFIG().accessToken.expiresIn }
      );

      res.status(200).json({
        success: true,
        data: {
          accessToken,
          user,
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching profile',
        error: error.message,
      });
    }
  },

  updateProfile: async (req, res) => {
    try {
      const { firstName, lastName, company, email } = req.body;
      const userId = req.user.id;

      const user = await User.findById(userId);
      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: 'User not found' });
      }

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
      }

      const updates = {
        ...(firstName && { firstName: firstName.trim() }),
        ...(lastName && { lastName: lastName.trim() }),
        ...(company && { company: company.trim() }),
        ...(email && { email: email.trim() }),
        updatedAt: new Date(),
      };

      const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $set: updates },
        { new: true, runValidators: true, select: '-password' },
      );

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        user: {
          id: updatedUser._id,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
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

  forgotPassword: async (req, res) => {
    try {
      const { email } = req.body;
      const user = await User.findOne({ email });

      if (!user) {
        return res.status(200).json({
          success: true,
          message: 'Password reset instructions have been sent to your email',
        });
      }

      const token = (await crypto.randomBytes(32)).toString('hex');

      await PasswordReset.create({
        email: user.email,
        token,
        expires: new Date(Date.now() + 3600000),
      });

      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${token}`;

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

  resetPassword: async (req, res) => {
    try {
      const { token, password } = req.body;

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
        return res
          .status(404)
          .json({ success: false, message: 'User not found' });
      }

      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
      await user.save();

      passwordReset.used = true;
      await passwordReset.save();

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
