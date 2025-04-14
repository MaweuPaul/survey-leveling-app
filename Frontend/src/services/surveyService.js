import { instance } from './axios';

// Get all surveys for the current user
export const getSurveys = async () => {
  try {
    const response = await instance.get('/level/list');
    return response.data;
  } catch (error) {
    console.error('Error fetching surveys:', error);
    throw new Error(error.response?.data?.message || 'Failed to fetch surveys');
  }
};

// Get a single survey by ID
export const getSurveyById = async (surveyId) => {
  try {
    const response = await instance.get(`/level/${surveyId}`);
    return response.data;
  } catch (error) {
    console.error(`Error fetching survey ${surveyId}:`, error);
    throw new Error(
      error.response?.data?.message || 'Failed to fetch survey details'
    );
  }
};

// Create a new survey
export const createSurvey = async (surveyData) => {
  try {
    const response = await instance.post('/level/create', surveyData);
    return response;
  } catch (error) {
    console.error('Error creating survey:', error);
    throw new Error(error.response?.data?.message || 'Failed to create survey');
  }
};

// Update an existing survey
export const updateSurvey = async (surveyId, surveyData) => {
  try {
    const response = await instance.put(`/level/${surveyId}`, surveyData);
    return response.data;
  } catch (error) {
    console.error(`Error updating survey ${surveyId}:`, error);
    throw new Error(error.response?.data?.message || 'Failed to update survey');
  }
};

// Delete a survey
export const deleteSurvey = async (surveyId) => {
  try {
    const response = await instance.delete(`/level/${surveyId}`);
    return response.data;
  } catch (error) {
    console.error(`Error deleting survey ${surveyId}:`, error);
    throw new Error(error.response?.data?.message || 'Failed to delete survey');
  }
};
