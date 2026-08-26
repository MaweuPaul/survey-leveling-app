import express from 'express';
import { memberController } from '../controllers/memberController.js';
import { auth } from '../middleware/auth.js';
import {
  requireProjectMember,
  requireRole,
} from '../middleware/projectRole.js';

const router = express.Router({ mergeParams: true });

// Not project-scoped, so it skips requireProjectMember — matches a
// registered user accepting an invite they were emailed.
router.post('/members/accept-invite', auth, memberController.acceptInvite);

router.use('/projects/:projectId/members', auth, requireProjectMember);

router.get('/projects/:projectId/members', memberController.getProjectMembers);
router.get(
  '/projects/:projectId/members/search',
  memberController.searchMembers
);
router.post(
  '/projects/:projectId/members',
  requireRole('owner'),
  memberController.createMember
);
router.post(
  '/projects/:projectId/members/invite',
  requireRole('owner'),
  memberController.inviteMember
);
router.get(
  '/projects/:projectId/members/invites',
  requireRole('owner'),
  memberController.listInvites
);
router.delete(
  '/projects/:projectId/members/invites/:inviteId',
  requireRole('owner'),
  memberController.revokeInvite
);
router.post(
  '/projects/:projectId/members/invites/:inviteId/resend',
  requireRole('owner'),
  memberController.resendInvite
);
router.put(
  '/projects/:projectId/members/:userId',
  requireRole('owner'),
  memberController.updateMember
);
router.delete(
  '/projects/:projectId/members/:userId',
  requireRole('owner'),
  memberController.removeMember
);

export default router;
