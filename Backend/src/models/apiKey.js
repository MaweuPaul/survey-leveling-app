import mongoose from 'mongoose';

const upgradeHistorySchema = new mongoose.Schema({
  fromType: String,
  toType: String,
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  reason: String,
});

const ApiKeySchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
    },
    iv: {
      type: String,
      required: true,
    },
    authTag: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['LIMITED', 'UNLIMITED'],
      default: 'LIMITED',
    },
    lastUsed: Date,
    usageCount: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    allowedRoutes: [
      {
        type: String,
      },
    ],
    dailyLimit: {
      type: Number,
      default: null,
    },
    dailyUsage: {
      type: Number,
      default: 0,
    },
    lastResetDate: {
      type: Date,
      default: Date.now,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    upgradeHistory: [upgradeHistorySchema],
  },
  {
    timestamps: true,
  }
);

// Method to check and reset daily usage
ApiKeySchema.methods.checkAndResetDaily = function () {
  const today = new Date().setHours(0, 0, 0, 0);
  const lastReset = this.lastResetDate?.setHours(0, 0, 0, 0);

  if (lastReset < today) {
    this.dailyUsage = 0;
    this.lastResetDate = new Date();
    return true;
  }
  return false;
};

// Method to check if daily limit is exceeded
ApiKeySchema.methods.isDailyLimitExceeded = function () {
  return (
    this.type === 'LIMITED' &&
    this.dailyLimit !== null &&
    this.dailyUsage >= this.dailyLimit
  );
};

// Add indexes for better query performance
ApiKeySchema.index({ key: 1 }, { unique: true });
ApiKeySchema.index({ createdBy: 1 });
ApiKeySchema.index({ isActive: 1 });
ApiKeySchema.index({ type: 1 });

export const ApiKey = mongoose.model('ApiKey', ApiKeySchema);
