import { User, Token } from '../model/Schema.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Helper function to generate tokens
const generateTokens = async (userId) => {
  try {
    const accessToken = jwt.sign(
      { userId },
      process.env.JWT_ACCESS_SECRET || 'access-secret-key',
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { userId },
      process.env.JWT_REFRESH_SECRET || 'refresh-secret-key',
      { expiresIn: '7d' }
    );

    await Token.create({
      userId,
      refreshToken,
    });

    return { accessToken, refreshToken };
  } catch (error) {
    throw new Error('Error generating tokens');
  }
};

export const userController = {
  // Register new user
  register: async (req, res) => {
    const { name, email, password, company } = req.body;

    try {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists' });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const newUser = new User({
        name,
        email,
        password: hashedPassword,
        company,
        lastLogin: new Date(),
      });

      const savedUser = await newUser.save();
      const { accessToken, refreshToken } = await generateTokens(savedUser._id);

      res.status(201).json({
        message: 'User created successfully',
        user: {
          id: savedUser._id,
          name: savedUser.name,
          email: savedUser.email,
          company: savedUser.company,
          role: savedUser.role,
        },
        accessToken,
        refreshToken,
      });
    } catch (error) {
      console.error('Error creating user:', error);
      res
        .status(500)
        .json({ message: 'Error creating user', error: error.message });
    }
  },

  // Login user
  login: async (req, res) => {
    const { email, password } = req.body;

    try {
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: 'Invalid password' });
      }

      user.lastLogin = new Date();
      await user.save();

      const { accessToken, refreshToken } = await generateTokens(user._id);

      res.status(200).json({
        message: 'Login successful',
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          company: user.company,
          role: user.role,
        },
        accessToken,
        refreshToken,
      });
    } catch (error) {
      console.error('Error logging in:', error);
      res
        .status(500)
        .json({ message: 'Error logging in', error: error.message });
    }
  },

  // Refresh token
  refreshToken: async (req, res) => {
    const { refreshToken } = req.body;

    try {
      const decoded = jwt.verify(
        refreshToken,
        process.env.JWT_REFRESH_SECRET || 'refresh-secret-key'
      );

      const tokenDoc = await Token.findOne({ refreshToken });
      if (!tokenDoc) {
        return res.status(401).json({ message: 'Invalid refresh token' });
      }

      const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
        await generateTokens(decoded.userId);

      await Token.deleteOne({ refreshToken });

      res.status(200).json({
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      });
    } catch (error) {
      console.error('Error refreshing token:', error);
      res
        .status(500)
        .json({ message: 'Error refreshing token', error: error.message });
    }
  },

  // Logout user
  logout: async (req, res) => {
    try {
      const { refreshToken } = req.body;
      await Token.deleteOne({ refreshToken });
      res.status(200).json({ message: 'Logged out successfully' });
    } catch (error) {
      console.error('Error logging out:', error);
      res
        .status(500)
        .json({ message: 'Error logging out', error: error.message });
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
      console.error('Error fetching profile:', error);
      res
        .status(500)
        .json({ message: 'Error fetching profile', error: error.message });
    }
  },

  // Update user profile
  updateProfile: async (req, res) => {
    const { name, company } = req.body;

    try {
      const user = await User.findById(req.userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      if (name) user.name = name;
      if (company) user.company = company;

      await user.save();

      res.status(200).json({
        message: 'Profile updated successfully',
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          company: user.company,
          role: user.role,
        },
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      res
        .status(500)
        .json({ message: 'Error updating profile', error: error.message });
    }
  },
};
