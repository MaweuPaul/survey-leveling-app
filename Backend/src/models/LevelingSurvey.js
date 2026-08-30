import mongoose from 'mongoose';
import SurveyPointSchema from './surveyPoint.js';

const LevelingSurveySchema = new mongoose.Schema(
  {
    projectName: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
    },
    projectLocation: {
      type: String,
      required: [true, 'Project location is required'],
      trim: true,
    },
    company: {
      type: String,
      trim: true,
      default: '',
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project ID is required'],
    },
    surveyor: {
      type: String,
      required: [true, 'Surveyor name is required'],
      trim: true,
    },
    benchmarkElevation: {
      type: Number,
      required: [true, 'Benchmark elevation is required'],
    },
    // Add legacy field for compatibility
    startBenchMark: {
      type: Number,
      get: function () {
        return this.benchmarkElevation;
      },
      set: function (val) {
        this.benchmarkElevation = val;
        return val;
      },
    },
    weather: {
      type: String,
      trim: true,
      default: '',
    },
    instrumentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InstrumentDetails',
    },
    // Add legacy field for compatibility
    instrument: {
      type: String,
      get: function () {
        return this.instrumentId ? this.instrumentId.toString() : null;
      },
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project ID is required'],
    },
    // Add legacy field for compatibility
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      get: function () {
        return this.userId;
      },
    },
    points: [SurveyPointSchema],
    // Add legacy field for compatibility
    surveyPoints: {
      type: [SurveyPointSchema],
      get: function () {
        return this.points;
      },
    },
    status: {
      type: String,
      enum: ['draft', 'in_progress', 'completed', 'archived', 'cancelled'],
      default: 'draft',
    },
    date: {
      type: Date,
      default: Date.now,
    },
    // Add legacy field for compatibility
    surveyDate: {
      type: Date,
      get: function () {
        return this.date;
      },
      set: function (val) {
        this.date = val;
        return val;
      },
    },
    // Enhanced calculation fields
    calculations: {
      // Original calculation fields
      backSightSum: Number,
      foreSightSum: Number,
      intermediateSightSum: Number,
      sumDifference: Number,
      levelDifference: Number,
      allowableError: Number,
      isWithinTolerance: Boolean,
      totalRise: Number,
      totalFall: Number,

      // Additional calculation fields
      calculationType: {
        type: String,
        enum: ['heightOfCollimation', 'riseAndFall'],
        default: 'riseAndFall',
      },
      heightOfCollimation: Number,
      initialHeightOfCollimation: Number,
      finalHeightOfCollimation: Number,
      totalDistance: Number,
      closingError: Number,
      // Tracks when the calculation engine last ran for this survey — the
      // controller has always written this, but the field was missing here,
      // so Mongoose's strict mode silently dropped it on every save.
      lastCalculated: Date,
      adjustedLevels: Boolean,
      adjustmentMethod: {
        type: String,
        enum: ['proportional', 'equalDistribution', 'none'],
        default: 'none',
      },
      adjustmentFactor: Number,
      // Precision and accuracy metrics
      precision: Number,
      accuracy: Number,
      // Error details
      errorDetails: {
        message: String,
        code: String,
        timestamp: Date,
      },
    },

    // Survey metadata
    metadata: {
      deviceInfo: {
        type: String,
        default: '',
      },
      ipAddress: {
        type: String,
        default: '',
      },
      osVersion: {
        type: String,
        default: '',
      },
      appVersion: {
        type: String,
        default: '',
      },
      // For tracking when calculations were last performed
      lastCalculated: {
        type: Date,
        default: null,
      },
      // For tracking survey revisions
      revisionNumber: {
        type: Number,
        default: 1,
      },
      // For recording reference benchmarks
      referenceBenchmarks: [
        {
          name: String,
          elevation: Number,
          description: String,
          coordinates: {
            latitude: Number,
            longitude: Number,
          },
        },
      ],
    },

    // Survey configuration
    configuration: {
      units: {
        type: String,
        enum: ['meters', 'feet', 'yards'],
        default: 'meters',
      },
      precision: {
        type: Number,
        default: 3, // Number of decimal places
      },
      allowableErrorPerKm: {
        type: Number,
        default: 0.024, // Standard allowable error per km (24mm per km)
      },
      autoCalculate: {
        type: Boolean,
        default: true,
      },
    },

    // Project-related information
    projectInfo: {
      clientName: {
        type: String,
        default: '',
      },
      clientContact: {
        type: String,
        default: '',
      },
      projectNumber: {
        type: String,
        default: '',
      },
      projectDescription: {
        type: String,
        default: '',
      },
      startDate: {
        type: Date,
        default: null,
      },
      endDate: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, getters: true },
    toObject: { virtuals: true, getters: true },
  },
);

// Virtual for total distance
LevelingSurveySchema.virtual('totalDistance').get(function () {
  if (!this.points || this.points.length === 0) return 0;
  return this.points.reduce((total, point) => total + (point.interval || 0), 0);
});

// Virtual for point count
LevelingSurveySchema.virtual('pointCount').get(function () {
  return this.points ? this.points.length : 0;
});

// Generate a survey ID like the original Survey model
LevelingSurveySchema.virtual('surveyId').get(function () {
  return `SV${this._id.toString().substr(-6).toUpperCase()}`;
});

// Virtual to determine if all calculations are complete
LevelingSurveySchema.virtual('isCalculated').get(function () {
  if (!this.points || this.points.length === 0) return false;
  return this.points.every((point) => point.isCalculated === true);
});

// Virtual to get the final reduced level (last point)
LevelingSurveySchema.virtual('finalReducedLevel').get(function () {
  if (!this.points || this.points.length === 0) return null;
  const lastPoint = this.points[this.points.length - 1];
  return lastPoint.reducedLevel;
});

// Add index for better query performance
LevelingSurveySchema.index({ projectId: 1, userId: 1, createdAt: -1 });
LevelingSurveySchema.index({ userId: 1, createdAt: -1 });
LevelingSurveySchema.index({ projectName: 1 });
LevelingSurveySchema.index({ 'metadata.revisionNumber': 1 });

export const LevelingSurvey = mongoose.model(
  'LevelingSurvey',
  LevelingSurveySchema,
);
