import mongoose from 'mongoose';
const Schema = mongoose.Schema;

// Schema for individual stations/setups in the traverse
const traverseStationSchema = new Schema({
  stationName: {
    type: String,
    required: true,
    trim: true,
  },
  stationType: {
    type: String,
    enum: ['control', 'traverse', 'sideshot'],
    default: 'traverse',
  },
  northing: {
    type: Number,
  },
  easting: {
    type: Number,
  },
  elevation: {
    type: Number,
  },
  instrumentHeight: {
    type: Number,
    default: 0,
  },
  isKnownPoint: {
    type: Boolean,
    default: false,
  },
  remarks: {
    type: String,
    trim: true,
  },
});

// Schema for observations between stations
const traverseObservationSchema = new Schema({
  fromStation: {
    type: String,
    required: true,
    trim: true,
  },
  toStation: {
    type: String,
    required: true,
    trim: true,
  },
  backsightStation: {
    type: String,
    trim: true,
  },
  horizontalAngle: {
    type: Number,
  },
  azimuth: {
    type: Number,
  },
  zenithAngle: {
    type: Number,
  },
  slopeDistance: {
    type: Number,
  },
  horizontalDistance: {
    type: Number,
  },
  targetHeight: {
    type: Number,
    default: 0,
  },
  deltaElevation: {
    type: Number,
  },
  faceLeft: {
    type: Boolean,
    default: true,
  },
  observationType: {
    type: String,
    enum: ['angle', 'direction', 'distance', 'combined'],
    default: 'combined',
  },
  remarks: {
    type: String,
    trim: true,
  },
});

const traverseSurveySchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    location: {
      type: String,
      trim: true,
    },
    surveyor: {
      type: String,
      trim: true,
    },
    coordinateSystem: {
      type: String,
      default: 'local', // 'local' or EPSG code like 'EPSG:32737'
      trim: true,
    },
    equipment: {
      type: Schema.Types.ObjectId,
      ref: 'Instrument',
    },
    traverseType: {
      type: String,
      enum: ['open', 'closed', 'loop'],
      default: 'open',
    },
    angleUnit: {
      type: String,
      enum: ['degree', 'gon', 'radian'],
      default: 'degree',
    },
    distanceUnit: {
      type: String,
      enum: ['meter', 'feet', 'yard'],
      default: 'meter',
    },
    stations: [traverseStationSchema],
    observations: [traverseObservationSchema],
    closure: {
      linearError: Number,
      angularError: Number,
      relativeAccuracy: Number,
      precisionRatio: String,
    },
    adjustmentMethod: {
      type: String,
      enum: ['none', 'compass', 'transit', 'leastSquares', 'crandall'],
      default: 'none',
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isAdjusted: {
      type: Boolean,
      default: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project is required'],
    },
  },
  { timestamps: true }
);

export const TraverseSurvey = mongoose.model(
  'TraverseSurvey',
  traverseSurveySchema
);
