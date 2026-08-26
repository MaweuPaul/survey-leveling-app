import mongoose from 'mongoose';

const inviteTokenSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
      unique: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    role: {
      type: String,
      enum: ['owner', 'editor', 'viewer'],
      required: true,
    },
    company: {
      type: String,
      default: '',
    },
    used: {
      type: Boolean,
      default: false,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 48 * 60 * 60 * 1000), // 48 hours
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'invitetokens',
  }
);

inviteTokenSchema.index({ projectId: 1 });

export const InviteToken = mongoose.model('InviteToken', inviteTokenSchema);
