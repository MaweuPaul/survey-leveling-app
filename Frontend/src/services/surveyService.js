// services/surveyService.js

import { instance } from './axios';

export const createSurvey = async (surveyData) => {
  try {
    const response = await instance.post('/level/create', surveyData);
    return response.data;
  } catch (error) {
    if (error.response?.data?.message) {
      throw new Error(error.response.data.message);
    }
    throw new Error('Failed to create survey');
  }
};

export const getSurveys = async (params = {}) => {
  try {
    const response = await instance.get('/level', { params });
    return response.data;
  } catch (error) {
    throw new Error('Failed to fetch surveys');
  }
};

export const getSurveyById = async (id) => {
  try {
    const response = await instance.get(`/level/${id}`);
    return response.data;
  } catch (error) {
    throw new Error('Failed to fetch survey details');
  }
};
