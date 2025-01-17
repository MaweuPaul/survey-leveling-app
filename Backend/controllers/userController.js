import { User, Token } from '../models/Schema.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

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

// Helper function to generate tokens
const generateTokens = async (userId, role) => {
  try {
    const accessToken = jwt.sign(
      { userId, role },
      JWT_CONFIG.accessToken.secret,
      { expiresIn: JWT_CONFIG.accessToken.expiresIn }
    );

    const refreshToken = jwt.sign({ userId }, JWT_CONFIG.refreshToken.secret, {
      expiresIn: JWT_CONFIG.refreshToken.expiresIn,
    });

    // Store refresh token
    await Token.findOneAndUpdate(
      { userId },
      { refreshToken },
      { upsert: true, new: true }
    );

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

      if (role !== 'surveyor')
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
        role: role,
        lastLogin: new Date(),
      });

      const savedUser = await newUser.save();
      const { accessToken, refreshToken } = await generateTokens(savedUser._id);

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        user: {
          id: savedUser._id,
          firstName: savedUser.firstName,
          lastName: savedUser.lastName,
          email: savedUser.email,
          company: savedUser.company,
          role: savedUser.role,
        },
        accessToken,
        refreshToken,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error creating user',
        error: error.message,
      });
    }
  },

  // Login user
  login: async (req, res) => {
    try {
      const { email, password } = req.body;

      // Find user and handle case sensitivity
      const user = await User.findOne({
        email: { $regex: new RegExp(`^${email}$`, 'i') },
      }).select('+password');

      // Check if user exists
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      // Validate password exists in database
      if (!user.password) {
        return res.status(500).json({
          success: false,
          message: 'Account setup incomplete',
        });
      }

      // Compare passwords
      try {
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
          return res.status(401).json({
            success: false,
            message: 'Invalid email or password',
          });
        }
      } catch (bcryptError) {
        return res.status(500).json({
          success: false,
          message: 'Error verifying credentials',
        });
      }

      try {
        // Generate new tokens
        const { accessToken, refreshToken } = await generateTokens(
          user._id,
          user.role
        );

        // Update tokens in database
        await Promise.all([
          Token.deleteMany({ userId: user._id }),
          Token.create({
            userId: user._id,
            refreshToken,
            userAgent: req.headers['user-agent'],
            ipAddress: req.ip,
          }),
          User.findByIdAndUpdate(user._id, {
            lastLogin: new Date(),
          }),
        ]);

        // Send response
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
            refreshToken,
          },
        });
      } catch (tokenError) {
        return res.status(500).json({
          success: false,
          message: 'Error generating authentication tokens',
        });
      }
    } catch (error) {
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
      const userId = req.userId;
      const oldRefreshToken = req.refreshToken;
      const session = await Token.startSession();
      session.startTransaction();

      try {
        // Get user
        const user = await User.findById(userId);
        if (!user) {
          await session.abortTransaction();
          return res.status(401).json({ message: 'User not found' });
        }

        // Generate new tokens
        const { accessToken, refreshToken } = await generateTokens(
          user._id,
          user.role
        );

        // Delete ALL existing refresh tokens for this user
        await Token.deleteMany({ userId: user._id }, { session });

        // Create new refresh token
        await Token.create(
          [
            {
              userId: user._id,
              refreshToken: refreshToken,
              createdAt: new Date(),
              userAgent: req.headers['user-agent'],
              ipAddress: req.ip,
            },
          ],
          { session }
        );

        await session.commitTransaction();

        res.json({
          accessToken,
          refreshToken,
          user: {
            id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
          },
        });
      } catch (error) {
        // If anything fails, abort the transaction
        await session.abortTransaction();
        throw error;
      } finally {
        session.endSession();
      }
    } catch (error) {
      res.status(500).json({
        message: 'Error refreshing token',
        error:
          process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  },

  // Logout user
  logout: async (req, res) => {
    try {
      const { refreshToken } = req.body;
      const userId = req.userId;

      if (!refreshToken) {
        return res
          .status(400)
          .json({ success: false, message: 'Refresh token required' });
      }

      const result = await Token.findOneAndDelete({
        userId,
        refreshToken,
      });
      if (!result) {
        return res.status(404).json({ message: 'Token not found' });
      }

      res
        .status(200)
        .json({ success: true, message: 'Logged out successfully' });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error during logout',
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
};
