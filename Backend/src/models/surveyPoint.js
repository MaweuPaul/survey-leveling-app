import mongoose from 'mongoose';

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
    default: null,
  },
  foreSight: {
    type: Number,
    default: null,
  },
  reducedLevel: {
    type: Number,
    required: true,
  },
  interval: {
    type: Number,
    required: true,
  },
  remarks: {
    type: String,
  },
  movementType: {
    type: String,
    enum: ['benchmark', 'rise', 'fall', 'no change'],
    required: true,
  },
  rise: {
    type: Number,
    default: null,
  },
  fall: {
    type: Number,
    default: null,
  },
});

export default SurveyPointSchema;
