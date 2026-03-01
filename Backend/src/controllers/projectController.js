import Project from '../models/projectModel.js';

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// GET all projects for logged-in user
export const getProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find({ owner: req.user._id }).sort({ updatedAt: -1 });
  res.status(200).json({ success: true, data: projects });
});

// GET single project
export const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
  res.status(200).json({ success: true, data: project });
});

// POST create project
export const createProject = asyncHandler(async (req, res) => {
  const { name, clientName, jobNumber, description, status, startDate, endDate, location, coordinateSystem } = req.body;
  if (!name) return res.status(400).json({ success: false, message: 'Project name is required' });

  const project = await Project.create({
    name, clientName, jobNumber, description, status, startDate, endDate, location, coordinateSystem,
    owner: req.user._id,
  });
  res.status(201).json({ success: true, data: project });
});

// PUT update project
export const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
  res.status(200).json({ success: true, data: project });
});

// DELETE project
export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
  res.status(200).json({ success: true, message: 'Project deleted' });
});
