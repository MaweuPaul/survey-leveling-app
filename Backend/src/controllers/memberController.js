import * as memberService from '../services/memberService.js';

/**
 * Member/invite route handlers.
 *
 * Response shapes intentionally match what the frontend already expects
 * ({ members }, { users }, { invites }, { error }) rather than the rest
 * of the API's { success, data } envelope — these routes were ported
 * from a separate service the frontend was already calling directly.
 */
export const memberController = {
  createMember: async (req, res) => {
    try {
      const { userId, role } = req.body;
      const member = await memberService.addMember(
        req.params.projectId,
        userId,
        role
      );
      res.status(201).json({ member });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  },

  getProjectMembers: async (req, res) => {
    try {
      const members = await memberService.getProjectMembers(
        req.params.projectId
      );
      res.json({ members });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  searchMembers: async (req, res) => {
    try {
      const email = req.query.email || '';
      const users = await memberService.searchUsers(
        req.user.id,
        req.params.projectId,
        email
      );
      res.json({ users });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  inviteMember: async (req, res) => {
    try {
      const { email, role } = req.body;
      const result = await memberService.inviteUser(
        req.user.id,
        req.params.projectId,
        email,
        role
      );
      res.status(201).json({ message: result });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  },

  listInvites: async (req, res) => {
    try {
      const invites = await memberService.listInvites(req.params.projectId);
      res.json({ invites });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  revokeInvite: async (req, res) => {
    try {
      await memberService.revokeInvite(
        req.params.inviteId,
        req.params.projectId
      );
      res.json({ message: 'invite revoked' });
    } catch (error) {
      res.status(404).json({ error: error.message });
    }
  },

  resendInvite: async (req, res) => {
    try {
      await memberService.resendInvite(
        req.user.id,
        req.params.inviteId,
        req.params.projectId
      );
      res.json({ message: 'invite resent' });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  },

  updateMember: async (req, res) => {
    try {
      const { role } = req.body;
      await memberService.updateMemberRole(
        req.params.projectId,
        req.params.userId,
        role
      );
      res.json({ message: 'member updated' });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  },

  removeMember: async (req, res) => {
    try {
      await memberService.removeMember(
        req.params.projectId,
        req.params.userId
      );
      res.json({ message: 'member removed' });
    } catch (error) {
      res.status(404).json({ error: error.message });
    }
  },

  acceptInvite: async (req, res) => {
    try {
      const { token, userId } = req.body;
      await memberService.acceptInvite(token, userId);
      res.json({ message: 'invite accepted' });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  },
};
