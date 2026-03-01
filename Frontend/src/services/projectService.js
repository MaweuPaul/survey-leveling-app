import { instance } from './axios';
import { handleApiError } from './apiError';

export const getProjects = async () => {
  try {
    const response = await instance.get('/projects');
    return response.data;
  } catch (error) {
    throw { message: handleApiError(error) };
  }
};

export const getProject = async (id) => {
  try {
    const response = await instance.get(`/projects/${id}`);
    return response.data;
  } catch (error) {
    throw { message: handleApiError(error) };
  }
};

export const createProject = async (data) => {
  try {
    const response = await instance.post('/projects', data);
    return response.data;
  } catch (error) {
    throw { message: handleApiError(error) };
  }
};

export const updateProject = async (id, data) => {
  try {
    const response = await instance.put(`/projects/${id}`, data);
    return response.data;
  } catch (error) {
    throw { message: handleApiError(error) };
  }
};

export const deleteProject = async (id) => {
  try {
    const response = await instance.delete(`/projects/${id}`);
    return response.data;
  } catch (error) {
    throw { message: handleApiError(error) };
  }
};
