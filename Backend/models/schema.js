import mongoose from 'mongoose';

// User Schema
const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
  },
  company: {
    type: String,
  },
  role: {
    type: String,
    enum: ['surveyor', 'admin'],
    default: 'surveyor',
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
const TokenSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  refreshToken: {
    type: String,
    required: true,
    unique: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 7 * 24 * 60 * 60, // Automatically delete after 7 days
  },
  isRevoked: {
    type: Boolean,
    default: false,
  },
  userAgent: String,
  ipAddress: String,
});

//index for faster queries
TokenSchema.index({ userId: 1, refreshToken: 1 });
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

export { User, Survey, Token };
