import crypto from 'crypto';
import { Member } from '../models/member.js';
import { InviteToken } from '../models/inviteToken.js';
import { User } from '../models/user.js';
import { sendInviteEmail } from './emailService.js';

const VALID_ROLES = ['owner', 'editor', 'viewer'];

/**
 * Escapes regex special characters so user input can be safely embedded
 * in a MongoDB $regex without enabling ReDoS or unintended pattern matches.
 */
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const addMember = async (projectId, userId, role) => {
  if (!VALID_ROLES.includes(role)) {
    throw new Error('invalid role');
  }

  const existing = await Member.findOne({ projectId, userId });
  if (existing) {
    throw new Error('user is already a member');
  }

  return Member.create({ projectId, userId, role });
};

/**
 * Returns all members of a project, each enriched with the user's
 * firstName/lastName/email.
 */
export const getProjectMembers = async (projectId) => {
  const members = await Member.find({ projectId }).lean();

  const userIds = members.map((m) => m.userId);
  const users = await User.find({ _id: { $in: userIds } })
    .select('firstName lastName email')
    .lean();
  const usersById = new Map(users.map((u) => [u._id.toString(), u]));

  return members.map((m) => {
    const user = usersById.get(m.userId.toString());
    return {
      id: m._id,
      projectId: m.projectId,
      userId: m.userId,
      role: m.role,
      joinedAt: m.joinedAt,
      ...(user && {
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
      }),
    };
  });
};

export const removeMember = async (projectId, userId) => {
  const result = await Member.deleteOne({ projectId, userId });
  if (result.deletedCount === 0) {
    throw new Error('member not found');
  }
};

export const updateMemberRole = async (projectId, userId, newRole) => {
  if (!VALID_ROLES.includes(newRole)) {
    throw new Error('invalid role');
  }

  const result = await Member.updateOne(
    { projectId, userId },
    { $set: { role: newRole } }
  );

  if (result.matchedCount === 0) {
    throw new Error('member not found');
  }
};

/**
 * Finds users matching the email query, excluding existing project
 * members and the caller, optionally filtered to the caller's company.
 */
export const searchUsers = async (callerId, projectId, emailQuery) => {
  const caller = await User.findById(callerId).select('company').lean();
  const companyFilter = caller?.company ? { company: caller.company } : {};

  const members = await Member.find({ projectId }).select('userId').lean();
  const excludedIds = [callerId, ...members.map((m) => m.userId)];

  const users = await User.find({
    _id: { $nin: excludedIds },
    email: { $regex: escapeRegex(emailQuery), $options: 'i' },
    ...companyFilter,
  })
    .select('firstName lastName email role')
    .limit(10)
    .lean();

  return users.map((u) => ({
    id: u._id,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    role: u.role,
  }));
};

const buildInviteLink = (token) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  return `${frontendUrl}/register?invite=${token}`;
};

/**
 * Adds an existing user as a member directly, or emails an invite link
 * to a new email address.
 *
 * @returns {'existing_user_added' | 'invite_sent'}
 */
export const inviteUser = async (callerId, projectId, email, role) => {
  const caller = await User.findById(callerId).select('company').lean();

  const existingUser = await User.findOne({
    email: { $regex: `^${escapeRegex(email)}$`, $options: 'i' },
  });

  if (existingUser) {
    await addMember(projectId, existingUser._id, role);
    return 'existing_user_added';
  }

  const token = crypto.randomBytes(32).toString('hex');

  await InviteToken.create({
    token,
    projectId,
    email: email.toLowerCase(),
    role,
    company: caller?.company || '',
  });

  await sendInviteEmail(email, buildInviteLink(token), caller?.company);

  return 'invite_sent';
};

/**
 * Validates an invite token, adds the user as a member, and marks the
 * token used. Idempotent-ish: fails harmlessly if already used/expired.
 */
export const acceptInvite = async (token, userId) => {
  const invite = await InviteToken.findOne({
    token,
    used: false,
    expiresAt: { $gt: new Date() },
  });

  if (!invite) {
    throw new Error('invalid or expired invite token');
  }

  await addMember(invite.projectId, userId, invite.role);

  invite.used = true;
  await invite.save();
};

export const listInvites = async (projectId) => {
  return InviteToken.find({ projectId }).sort({ createdAt: -1 }).lean();
};

export const revokeInvite = async (inviteId, projectId) => {
  const result = await InviteToken.deleteOne({ _id: inviteId, projectId });
  if (result.deletedCount === 0) {
    throw new Error('invite not found');
  }
};

export const resendInvite = async (callerId, inviteId, projectId) => {
  const old = await InviteToken.findOne({ _id: inviteId, projectId });
  if (!old) {
    throw new Error('invite not found');
  }

  await InviteToken.deleteOne({ _id: inviteId });

  const caller = await User.findById(callerId).select('company').lean();
  const token = crypto.randomBytes(32).toString('hex');

  await InviteToken.create({
    token,
    projectId,
    email: old.email,
    role: old.role,
    company: caller?.company || '',
  });

  await sendInviteEmail(old.email, buildInviteLink(token), caller?.company);
};
