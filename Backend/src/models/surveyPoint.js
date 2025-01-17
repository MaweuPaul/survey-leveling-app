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
    required: function () {
      return !this.intermediateSight;
    },
  },
  intermediateSight: Number,
  foreSight: {
    type: Number,
    required: function () {
      return !this.intermediateSight;
    },
  },
  reducedLevel: {
    type: Number,
    required: true,
  },
  remarks: String,
  coordinates: {
    latitude: Number,
    longitude: Number,
  },
});

export default SurveyPointSchema;
