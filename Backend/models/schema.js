import mongoose from 'mongoose';

// User Schema
const UserSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: true,
    index: false,
  },
  lastName: {
    type: String,
    required: true,
    index: false,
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
  company: {
    type: String,
  },
  role: {
    type: String,
    enum: ['surveyor', 'admin'],
    default: 'surveyor',
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  lastLogin: {
    type: Date,
  },
});

// Survey Point Schema
const SurveyPointSchema = new mongoose.Schema({
  pointId: {
    type: String,
    required: true,
  },
  stationName: {
    type: String,
    required: true,
  },
  backSight: {
    type: Number,
    required: true,
  },
  intermediateSight: {
    type: Number,
  },
  foreSight: {
    type: Number,
    required: true,
  },
  reducedLevel: {
    type: Number,
    required: true,
  },
  remarks: {
    type: String,
  },
  coordinates: {
    latitude: {
      type: Number,
      required: false,
    },
    longitude: {
      type: Number,
      required: false,
    },
  },
});

// Main Survey Schema
const SurveySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  surveyId: {
    type: String,
    required: true,
    unique: true,
  },
  projectName: {
    type: String,
    required: true,
  },
  projectLocation: {
    type: String,
    required: true,
  },
  surveyDate: {
    type: Date,
    default: Date.now,
  },
  surveyor: {
    type: String,
    required: true,
  },
  instrumentDetails: {
    type: {
      type: String,
      required: true,
    },
    serialNumber: {
      type: String,
      required: true,
    },
    lastCalibrationDate: {
      type: Date,
    },
  },
  weather: {
    type: String,
  },
  startBenchMark: {
    type: Number,
    required: true,
  },
  surveyPoints: [SurveyPointSchema],
  totalDistance: {
    type: Number,
    default: 0,
  },
  closingError: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['draft', 'completed', 'verified'],
    default: 'draft',
  },
  isTemporary: {
    type: Boolean,
    default: true,
  },
  metadata: {
    device: String,
    browser: String,
    ipAddress: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});
// models/Schema.js
const TokenSchema = new mongoose.Schema({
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
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 7 * 24 * 60 * 60, // 7 days
  },
});

// api key
const ApiKeySchema = new mongoose.Schema({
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
  createdAt: {
    type: Date,
    default: Date.now,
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
  upgradeHistory: [
    {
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
    },
  ],
});

// method to check and reset daily usage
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

//method to check if daily limit is exceeded
ApiKeySchema.methods.isDailyLimitExceeded = function () {
  return (
    this.type === 'LIMITED' &&
    this.dailyLimit !== null &&
    this.dailyUsage >= this.dailyLimit
  );
};
//index for faster queries
TokenSchema.index({ userId: 1, refreshToken: 1 }, { unique: true });
TokenSchema.index({ userId: 1, createdAt: -1 });
//  check if token is valid
TokenSchema.methods.isValid = function () {
  const expirationTime = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds
  const now = new Date();
  return (
    !this.isRevoked && this.createdAt.getTime() + expirationTime > now.getTime()
  );
};

SurveySchema.pre('save', function (next) {
  this.updatedAt = new Date();

  if (this.surveyPoints && this.surveyPoints.length > 0) {
    // Calculate total distance
    this.totalDistance = this.surveyPoints.length;

    // Calculate closing error
    const firstPoint = this.surveyPoints[0];
    const lastPoint = this.surveyPoints[this.surveyPoints.length - 1];
    this.closingError = Math.abs(
      firstPoint.reducedLevel - lastPoint.reducedLevel
    );
  }

  next();
});

const Token = mongoose.model('Token', TokenSchema);
const User = mongoose.model('User', UserSchema);
const Survey = mongoose.model('Survey', SurveySchema);
const ApiKey = mongoose.model('ApiKey', ApiKeySchema);

export { User, Survey, Token, ApiKey };
