import mongoose from 'mongoose';
import Project from '../models/projectModel.js';
import { Member } from '../models/member.js';

/**
 * Resolves the requesting user's role on the project in the route params
 * (:projectId) and attaches it as req.projectRole. The project owner is
 * implicitly 'owner' without needing a Member record; everyone else must
 * have one.
 *
 * Returns 400 for a malformed projectId, 404 if the project doesn't
 * exist, 403 if the user isn't the owner or a member.
 */
export const requireProjectMember = async (req, res, next) => {
  const { projectId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    return res.status(400).json({ error: 'invalid project id' });
  }

  try {
    const project = await Project.findById(projectId).select('owner');
    if (!project) {
      return res.status(404).json({ error: 'project not found' });
    }

    if (project.owner.toString() === req.user.id) {
      req.projectRole = 'owner';
      return next();
    }

    const member = await Member.findOne({
      projectId,
      userId: req.user.id,
    }).select('role');

    if (!member) {
      return res.status(403).json({ error: 'not a member of this project' });
    }

    req.projectRole = member.role;
    next();
  } catch (error) {
    res.status(500).json({ error: 'failed to resolve project membership' });
  }
};

/**
 * Restricts a route to the given req.projectRole values.
 * Must run after requireProjectMember.
 */
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.projectRole)) {
    return res.status(403).json({ error: 'insufficient permissions' });
  }
  next();
};
