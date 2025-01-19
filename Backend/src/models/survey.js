import mongoose from 'mongoose';
import SurveyPointSchema from './surveyPoint.js';

const SurveySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    surveyId: {
      type: String,
      required: true,
      unique: true,
      default: () => `SV${Date.now().toString(36).toUpperCase()}`,
    },
    projectName: {
      type: String,
      required: true,
    },
    projectLocation: {
      type: String,
      required: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
    },
    surveyDate: {
      type: Date,
      default: Date.now,
    },
    surveyor: {
      type: String,
      required: true,
    },
    instrument: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InstrumentDetails',
    },
    weather: String,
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
      enum: ['draft', 'in_progress', 'completed', 'verified'],
      default: 'draft',
    },
    isTemporary: {
      type: Boolean,
      default: true,
    },
    metadata: {
      device: String,
      ipAddress: String,
      lastModifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    },
  },
  {
    timestamps: true,
  }
);

SurveySchema.pre('save', function (next) {
  if (this.surveyPoints?.length > 0) {
    this.totalDistance = this.surveyPoints.length;
    const firstPoint = this.surveyPoints[0];
    const lastPoint = this.surveyPoints[this.surveyPoints.length - 1];
    this.closingError = Math.abs(
      firstPoint.reducedLevel - lastPoint.reducedLevel
    );
  }
  next();
});

export const Survey = mongoose.model('Survey', SurveySchema);
