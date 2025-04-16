import mongoose from 'mongoose';

const SurveyPointSchema = new mongoose.Schema(
  {
    pointId: {
      type: String,
      required: [true, 'Point ID is required'],
      trim: true,
    },
    stationName: {
      type: String,
      required: [true, 'Station name is required'],
      trim: true,
    },
    backSight: {
      type: Number,
      default: null,
      min: [0, 'Back sight must be a positive number'],
    },
    intermediateSight: {
      type: Number,
      default: null,
      min: [0, 'Intermediate sight must be a positive number'],
    },
    foreSight: {
      type: Number,
      default: null,
      min: [0, 'Fore sight must be a positive number'],
    },
    reducedLevel: {
      type: Number,
      default: null,
    },
    interval: {
      type: Number,
      default: 0,
      min: [0, 'Interval must be a positive number'],
    },
    remarks: {
      type: String,
      default: '',
      trim: true,
    },
    movementType: {
      type: String,
      enum: ['benchmark', 'rise', 'fall', 'level', 'intermediate'],
      default: null,
    },
    rise: {
      type: Number,
      default: null,
      min: [0, 'Rise must be a positive number'],
    },
    fall: {
      type: Number,
      default: null,
      min: [0, 'Fall must be a positive number'],
    },
    // Additional fields for calculation methods
    heightOfCollimation: {
      type: Number,
      default: null,
    },
    heightDifference: {
      type: Number,
      default: null,
    },
    // Coordinates for location reference
    coordinates: {
      latitude: {
        type: Number,
        default: null,
      },
      longitude: {
        type: Number,
        default: null,
      },
      elevation: {
        type: Number,
        default: null,
      },
    },
    // Field for tracking measurement accuracy
    accuracy: {
      type: Number,
      default: null,
      min: [0, 'Accuracy must be a positive number'],
    },
    // For handling different types of points
    pointType: {
      type: String,
      enum: [
        'control',
        'detail',
        'reference',
        'temporary',
        'change_point',
        'intermediate',
      ],
      default: 'detail',
    },
    // For associating with specific survey sessions or equipment setups
    setupId: {
      type: String,
      default: null,
    },
    isCalculated: {
      type: Boolean,
      default: false,
    },
    // Fields for intermediate sight calculations
    isIntermediate: {
      type: Boolean,
      default: false,
    },
    relativeToChangePoint: {
      type: String, // Reference to a change point's pointId
      default: null,
    },
    // For closing error distribution
    correction: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for the staff reading total
SurveyPointSchema.virtual('staffReadingTotal').get(function () {
  let total = 0;
  if (this.backSight) total += this.backSight;
  if (this.intermediateSight) total += this.intermediateSight;
  if (this.foreSight) total += this.foreSight;
  return total > 0 ? total : null;
});

// Virtual for rise/fall calculation based on sights
SurveyPointSchema.virtual('riseOrFall').get(function () {
  if (this.backSight !== null && this.foreSight !== null) {
    return this.backSight - this.foreSight;
  }
  return null;
});

// Virtual to determine if point is a change point
SurveyPointSchema.virtual('isChangePoint').get(function () {
  return (
    this.backSight !== null &&
    (this.foreSight !== null || this.intermediateSight !== null)
  );
});

// Virtual to determine point type based on sight readings
SurveyPointSchema.virtual('determinedPointType').get(function () {
  if (
    this.backSight !== null &&
    this.foreSight === null &&
    this.intermediateSight === null
  ) {
    return 'start_point';
  }

  if (
    this.foreSight !== null &&
    this.backSight === null &&
    this.intermediateSight === null
  ) {
    return 'end_point';
  }

  if (
    this.intermediateSight !== null &&
    this.backSight === null &&
    this.foreSight === null
  ) {
    return 'intermediate';
  }

  if (this.backSight !== null && this.foreSight !== null) {
    return 'change_point';
  }

  return 'unknown';
});

export default SurveyPointSchema;
