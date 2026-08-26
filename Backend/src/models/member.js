import mongoose from 'mongoose';

/**
 * Project membership record. The project owner is implicitly a member
 * (checked separately via project.owner) — this collection covers
 * everyone else who's been added or has accepted an invite.
 */
const memberSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['owner', 'editor', 'viewer'],
      required: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { collection: 'members' }
);

memberSchema.index({ projectId: 1, userId: 1 }, { unique: true });

export const Member = mongoose.model('Member', memberSchema);
