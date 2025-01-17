import mongoose from 'mongoose';

const TokenSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    refreshToken: {
      type: String,
      required: true,
    },
    userAgent: String,
    ipAddress: String,
    isRevoked: {
      type: Boolean,
      default: false,
    },
    revokedAt: Date,
    revokedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    lastUsed: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    expires: 7 * 24 * 60 * 60, // 7 days
  }
);

TokenSchema.index({ userId: 1, refreshToken: 1 }, { unique: true });
TokenSchema.index({ userId: 1, createdAt: -1 });

TokenSchema.methods.isValid = function () {
  const expirationTime = 7 * 24 * 60 * 60 * 1000;
  return (
    !this.isRevoked && this.createdAt.getTime() + expirationTime > Date.now()
  );
};

export const Token = mongoose.model('Token', TokenSchema);
