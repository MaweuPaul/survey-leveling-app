import mongoose from 'mongoose';
import Project from '../models/projectModel.js';

/**
 * Wraps an async route handler to catch errors and forward them to Express error middleware.
 *
 * @param {Function} fn - async route handler (req, res, next)
 * @returns {Function} wrapped handler
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/**
 * List all projects for the authenticated user, sorted by most recently updated.
 *
 * @route GET /api/projects
 * @param {Object} req - Express request (req.user._id)
 * @param {Object} res - Express response
 * @returns {Object} JSON with { success, data: Project[] }
 */
export const getProjects = asyncHandler(async (req, res) => {
  // Find projects where user is owner
  const ownedProjects = await Project.find({ owner: req.user.id });
  const ownedProjectIds = ownedProjects.map(p => p._id.toString());

  // Find projects where user is a member (query the 'members' collection)
  const memberDocs = await mongoose.connection.db.collection('members').find({
    userId: new mongoose.Types.ObjectId(req.user.id)
  }).toArray();
  
  const memberProjectIds = memberDocs.map(doc => doc.projectId);

  // Combine and fetch all unique projects
  const allProjects = await Project.find({
    $or: [
      { owner: req.user.id },
      { _id: { $in: memberProjectIds } }
    ]
  }).sort({
    updatedAt: -1,
  });

  res.status(200).json({ success: true, data: allProjects });
});

/**
 * Get a single project by ID. Only returns projects owned by the authenticated user.
 *
 * @route GET /api/projects/:id
 * @param {Object} req - Express request (req.params.id, req.user._id)
 * @param {Object} res - Express response
 * @returns {Object} JSON with { success, data: Project }
 */
export const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findOne({
    _id: req.params.id,
  });

  if (!project)
    return res
      .status(404)
      .json({ success: false, message: 'Project not found' });

  // Check if user is owner
  const isOwner = project.owner && project.owner.toString() === req.user.id;

  // If not owner, check if user is a member
  let isMember = false;
  if (!isOwner) {
    const memberDoc = await mongoose.connection.db.collection('members').findOne({
      projectId: project._id,
      userId: new mongoose.Types.ObjectId(req.user.id)
    });
    isMember = !!memberDoc;
  }

  if (!isOwner && !isMember) {
    return res
      .status(403)
      .json({ success: false, message: 'You do not have access to this project' });
  }

  res.status(200).json({ success: true, data: project });
});

/**
 * Create a new project.
 *
 * @route POST /api/projects
 * @param {Object} req - Express request with { name, clientName, jobNumber, description, status, startDate, endDate, location, coordinateSystem }
 * @param {Object} res - Express response
 * @returns {Object} JSON with { success, data: Project }
 */
export const createProject = asyncHandler(async (req, res) => {
  const {
    name,
    clientName,
    jobNumber,
    description,
    status,
    startDate,
    endDate,
    location,
    coordinateSystem,
  } = req.body;

  if (!name)
    return res
      .status(400)
      .json({ success: false, message: 'Project name is required' });

  // 1. create project first
  const project = await Project.create({
    name,
    clientName,
    jobNumber,
    description,
    status,
    startDate,
    endDate,
    location,
    coordinateSystem,
    owner: req.user.id,
  });

  // 2. then add owner as member in Go
  await fetch(`${process.env.GO_BACKEND_URL}/projects/${project._id}/members`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: req.header('Authorization'),
    },
    body: JSON.stringify({
      userId: req.user.id,
      role: 'owner',
    }),
  });

  res.status(201).json({ success: true, data: project });
});

/**
 * Update a project. Only the owner can update.
 *
 * @route PUT /api/projects/:id
 * @param {Object} req - Express request with update fields in body
 * @param {Object} res - Express response
 * @returns {Object} JSON with { success, data: Project }
 */
export const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    req.body,
    { new: true, runValidators: true },
  );
  if (!project)
    return res
      .status(404)
      .json({ success: false, message: 'Project not found' });
  res.status(200).json({ success: true, data: project });
});

/**
 * Delete a project permanently. Only the owner can delete.
 *
 * @route DELETE /api/projects/:id
 * @param {Object} req - Express request (req.params.id, req.user._id)
 * @param {Object} res - Express response
 * @returns {Object} JSON with { success, message }
 */
export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndDelete({
    _id: req.params.id,
    owner: req.user.id,
  });
  if (!project)
    return res
      .status(404)
      .json({ success: false, message: 'Project not found' });
  res.status(200).json({ success: true, message: 'Project deleted' });
});
