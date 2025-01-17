import mongoose from 'mongoose';

const InstrumentDetailsSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ['DIGITAL_LEVEL', 'AUTO_LEVEL', 'LASER_LEVEL', 'OTHER'],
    },
    manufacturer: String,
    model: String,
    serialNumber: {
      type: String,
      required: true,
    },
    lastCalibrationDate: Date,
    nextCalibrationDate: Date,
    calibrationCertificate: {
      number: String,
      issuedBy: String,
      document: String,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'MAINTENANCE', 'RETIRED'],
      default: 'ACTIVE',
    },
    company: {
      type: String,
      required: true,
    },
    notes: String,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

InstrumentDetailsSchema.index({ serialNumber: 1 });
InstrumentDetailsSchema.index({ company: 1 });

export const InstrumentDetails = mongoose.model(
  'InstrumentDetails',
  InstrumentDetailsSchema
);
