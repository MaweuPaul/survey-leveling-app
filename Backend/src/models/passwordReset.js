import mongoose from 'mongoose';

const passwordResetSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    token: {
      type: String,
      required: true,
    },
    expires: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 3600000), // 1 hour expiration
    },
    used: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Add indexes for optimal performance
passwordResetSchema.index({ email: 1 });
passwordResetSchema.index({ token: 1 });
passwordResetSchema.index({ expires: 1 }, { expireAfterSeconds: 0 }); // Auto-delete expired tokens

export const PasswordReset = mongoose.model(
  'PasswordReset',
  passwordResetSchema
);
