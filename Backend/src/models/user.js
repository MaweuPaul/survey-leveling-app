import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
    },
    lastName: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    company: String,
    role: {
      type: String,
      enum: ['surveyor', 'admin'],
      default: 'surveyor',
      index: true,
    },
    lastLogin: Date,
  },
  {
    timestamps: true,
  }
);

export const User = mongoose.model('User', UserSchema);
