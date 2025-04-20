// import mongoose from 'mongoose';
// import SurveyPointSchema from './surveyPoint.js';
// import { surveyPreSave } from '../services/surveySchema.presave.js';

// const SurveySchema = new mongoose.Schema(
//   {
//     user: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'User',
//       required: true,
//     },
//     surveyId: {
//       type: String,
//       required: true,
//       unique: true,
//       default: () => `SV${Date.now().toString(36).toUpperCase()}`,
//     },
//     projectName: {
//       type: String,
//       required: true,
//     },
//     projectLocation: {
//       type: String,
//       required: true,
//     },
//     company: {
//       type: String,
//       required: true,
//     },
//     surveyor: {
//       type: String,
//       required: true,
//     },
//     startBenchMark: {
//       type: Number,
//       required: true,
//     },
//     weather: String,
//     instrument: {
//       type: String,
//       required: true,
//     },
//     surveyPoints: [SurveyPointSchema],
//     totalDistance: Number,
//     closingError: Number,
//     status: {
//       type: String,
//       enum: ['in_progress', 'completed', 'cancelled'],
//       default: 'in_progress',
//     },
//     isTemporary: {
//       type: Boolean,
//       default: true,
//     },
//     metadata: {
//       device: String,
//       ipAddress: String,
//     },
//     calculations: {
//       backSightSum: Number,
//       foreSightSum: Number,
//       sumDifference: Number,
//       levelDifference: Number,
//       allowableError: Number,
//       isWithinTolerance: Boolean,
//       rise: Number,
//       fall: Number,
//     },
//     surveyDate: {
//       type: Date,
//       // default: Date.now,
//     },
//   },
//   {
//     timestamps: true,
//   }
// );

// //pre-save hook
// SurveySchema.pre('save', surveyPreSave);

// export const Survey = mongoose.model('Survey', SurveySchema);
