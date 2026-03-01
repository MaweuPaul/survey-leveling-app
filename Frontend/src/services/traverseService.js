import { instance } from './axios';
import { handleApiError } from './apiError';

/**
 * Traverse Survey API Service
 */

export const getTraverseSurveys = async () => {
  try {
    const response = await instance.get('/traverse');
    return response.data;
  } catch (error) {
    throw { message: handleApiError(error) };
  }
};

export const getTraverseSurvey = async (id) => {
  try {
    const response = await instance.get(`/traverse/${id}`);
    return response.data;
  } catch (error) {
    throw { message: handleApiError(error) };
  }
};

export const createTraverseSurvey = async (data) => {
  try {
    const response = await instance.post('/traverse', data);
    return response.data;
  } catch (error) {
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        errors: error.response.data.errors || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

export const updateTraverseSurvey = async (id, data) => {
  try {
    const response = await instance.put(`/traverse/${id}`, data);
    return response.data;
  } catch (error) {
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        errors: error.response.data.errors || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

export const deleteTraverseSurvey = async (id) => {
  try {
    const response = await instance.delete(`/traverse/${id}`);
    return response.data;
  } catch (error) {
    throw { message: handleApiError(error) };
  }
};

export const calculateTraverse = async (data) => {
  try {
    const response = await instance.post('/traverse/calculate', data);
    return response.data;
  } catch (error) {
    throw { message: handleApiError(error) };
  }
};
