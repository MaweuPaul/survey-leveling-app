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

// Pre-save middleware to standardize company names (to prevent case-sensitivity issues)
InstrumentDetailsSchema.pre('save', function (next) {
  // Log the instrument being saved for debugging
  console.log('Saving instrument:', {
    serialNumber: this.serialNumber,
    company: this.company,
    createdBy: this.createdBy,
  });

  // Ensure createdBy is a valid ObjectId
  if (this.createdBy && typeof this.createdBy === 'string') {
    try {
      this.createdBy = mongoose.Types.ObjectId(this.createdBy);
    } catch (e) {
      console.warn('Invalid ObjectId for createdBy:', this.createdBy);
    }
  }

  next();
});

InstrumentDetailsSchema.index({ serialNumber: 1 });
InstrumentDetailsSchema.index({ company: 1 });
InstrumentDetailsSchema.index({ createdBy: 1 });

export const InstrumentDetails = mongoose.model(
  'InstrumentDetails',
  InstrumentDetailsSchema
);
