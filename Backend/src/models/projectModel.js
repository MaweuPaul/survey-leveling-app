import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
    },
    clientName: { type: String, trim: true, default: '' },
    jobNumber: { type: String, trim: true, default: '' },
    description: { type: String, default: '' },
    status: {
      type: String,
      enum: ['planning', 'active', 'completed', 'archived'],
      default: 'active',
    },
    startDate: { type: Date },
    endDate: { type: Date },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    location: { type: String, default: '' },
    coordinateSystem: { type: String, default: 'local' },
  },
  { timestamps: true },
);

export default mongoose.model('Project', projectSchema);
