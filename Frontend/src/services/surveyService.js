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
export const getSurveyById = async (surveyId, options = {}) => {
  try {
    // Support calculation type selection
    const { calculationType = 'riseAndFall' } = options;

    const response = await instance.get(`/level/${surveyId}`, {
      params: { calculationType },
    });

    return response.data;
  } catch (error) {
    console.error(`Error fetching survey ${surveyId}:`, error);
    throw new Error(
      error.response?.data?.message || 'Failed to fetch survey details'
    );
  }
};

// Create a new survey
export const createSurvey = async (surveyData, options = {}) => {
  try {
    // Support calculation type and immediate calculation
    const { calculationType = 'riseAndFall', calculate = true } = options;

    // Include calculation type in the survey data
    const dataWithCalculations = {
      ...surveyData,
      calculations: {
        ...(surveyData.calculations || {}),
        calculationType,
        adjustmentMethod: 'none',
      },
    };

    // Normalize field names for API compatibility
    const normalizedData = normalizeFieldNames(dataWithCalculations);

    // Set up query parameters
    const params = {};
    if (calculationType) params.calculationType = calculationType;
    if (calculate) params.calculate = 'true';

    const response = await instance.post('/level/create', normalizedData, {
      params,
    });

    return response;
  } catch (error) {
    console.error('Error creating survey:', error);
    throw new Error(error.response?.data?.message || 'Failed to create survey');
  }
};

// Update an existing survey
export const updateSurvey = async (surveyId, surveyData, options = {}) => {
  try {
    // Support calculation type and skipping calculations
    const { calculationType = 'riseAndFall', skipCalculations = false } =
      options;

    // Include calculation type in the survey data
    const dataWithCalculations = {
      ...surveyData,
      calculations: {
        ...(surveyData.calculations || {}),
        calculationType,
        adjustmentMethod: 'none',
      },
    };

    // Normalize field names for API compatibility
    const normalizedData = normalizeFieldNames(dataWithCalculations);

    // Set up query parameters
    const params = {};
    if (calculationType) params.calculationType = calculationType;
    if (skipCalculations) params.skipCalculations = 'true';

    const response = await instance.put(`/level/${surveyId}`, normalizedData, {
      params,
    });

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

/**
 * Normalizes field names for API compatibility
 * This lets the frontend use either naming convention interchangeably
 * @param {Object} data - Survey data to normalize
 * @returns {Object} - Normalized data
 */
function normalizeFieldNames(data) {
  const result = { ...data };

  // Handle benchmark elevation
  if (
    data.startBenchMark !== undefined &&
    data.benchmarkElevation === undefined
  ) {
    result.benchmarkElevation = data.startBenchMark;
  } else if (
    data.benchmarkElevation !== undefined &&
    data.startBenchMark === undefined
  ) {
    result.startBenchMark = data.benchmarkElevation;
  }

  // Handle survey points
  if (data.surveyPoints !== undefined && data.points === undefined) {
    // Process survey points to ensure required fields
    const processedPoints = data.surveyPoints.map((point) => {
      // Create a copy to avoid mutating the original
      const processedPoint = { ...point };

      // Add movementType if missing
      if (processedPoint.movementType === undefined) {
        // Determine movement type based on available data
        if (
          point.pointId === 'P1' ||
          point.remarks?.toLowerCase().includes('benchmark') ||
          point.remarks?.toLowerCase().includes('datum')
        ) {
          processedPoint.movementType = 'benchmark';
        } else if (point.backSight !== null && point.foreSight === null) {
          processedPoint.movementType = 'rise';
        } else if (point.backSight === null && point.foreSight !== null) {
          processedPoint.movementType = 'fall';
        } else {
          processedPoint.movementType = 'level';
        }
      }

      // Add default reducedLevel if missing
      if (processedPoint.reducedLevel === undefined) {
        processedPoint.reducedLevel = 0; // This will be calculated by the backend
      }

      return processedPoint;
    });

    result.points = processedPoints;
  } else if (data.points !== undefined && data.surveyPoints === undefined) {
    // Process points to ensure required fields
    const processedPoints = data.points.map((point) => {
      // Create a copy to avoid mutating the original
      const processedPoint = { ...point };

      // Add movementType if missing
      if (processedPoint.movementType === undefined) {
        // Determine movement type based on available data
        if (
          point.pointId === 'P1' ||
          point.remarks?.toLowerCase().includes('benchmark') ||
          point.remarks?.toLowerCase().includes('datum')
        ) {
          processedPoint.movementType = 'benchmark';
        } else if (point.backSight !== null && point.foreSight === null) {
          processedPoint.movementType = 'rise';
        } else if (point.backSight === null && point.foreSight !== null) {
          processedPoint.movementType = 'fall';
        } else {
          processedPoint.movementType = 'level';
        }
      }

      // Add default reducedLevel if missing
      if (processedPoint.reducedLevel === undefined) {
        processedPoint.reducedLevel = 0; // This will be calculated by the backend
      }

      return processedPoint;
    });

    result.surveyPoints = processedPoints;
  }

  // Handle instrument reference
  if (data.instrument !== undefined && data.instrumentId === undefined) {
    result.instrumentId = data.instrument;
  } else if (data.instrumentId !== undefined && data.instrument === undefined) {
    result.instrument = data.instrumentId;
  }

  // Handle user ID
  if (data.user !== undefined && data.userId === undefined) {
    result.userId = data.user;
  } else if (data.userId !== undefined && data.user === undefined) {
    result.user = data.userId;
  }

  // Handle survey date
  if (data.surveyDate !== undefined && data.date === undefined) {
    result.date = data.surveyDate;
  } else if (data.date !== undefined && data.surveyDate === undefined) {
    result.surveyDate = data.date;
  }

  // Handle calculation type in the calculations object
  // This ensures the calculation type is set in the data, not just as a query parameter
  if (data.calculations?.calculationType) {
    // If calculations object exists with calculationType, preserve it
    result.calculations = result.calculations || {};
    result.calculations.calculationType = data.calculations.calculationType;
  }

  return result;
}
