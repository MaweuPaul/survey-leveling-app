import { instance } from './axios';

// Get all surveys for the current user
export const getSurveys = async (options = {}) => {
  try {
    const { calculationType, calculate = false } = options;
    // Set up query parameters if needed
    const params = {};
    if (calculationType) params.calculationType = calculationType;
    params.calculate = calculate.toString(); // Convert boolean to string for URL param

    const response = await instance.get('/level/list', { params });
    console.log('Raw API response in service:', response);

    // Return the direct response data which should have format:
    // { success: true, count: X, surveys: [...] }
    return response.data;
  } catch (error) {
    console.error('Error fetching surveys:', error);
    throw new Error(error.response?.data?.message || 'Failed to fetch surveys');
  }
};

// Get a single survey by ID
export const getSurveyById = async (surveyId, options = {}) => {
  try {
    // Support calculation type selection but default to NOT calculate
    const { calculationType = 'riseAndFall', calculate = false } = options;

    // Convert to API-compatible format
    const apiCalculationType =
      calculationType === 'hoc' || calculationType === 'heightOfCollimation'
        ? 'hoc'
        : 'riseAndFall';

    // Only add calculation parameters if explicitly requested
    const params = {};
    if (calculate) {
      params.calculationType = apiCalculationType;
      params.calculate = 'true';
    }

    const response = await instance.get(`/level/${surveyId}`, { params });

    // Normalize calculation type in the response for frontend consistency
    if (
      response.data &&
      response.data.data &&
      response.data.data.calculationType
    ) {
      // Convert 'hoc' or 'heightOfCollimation' to consistent 'heightOfCollimation' for frontend display
      response.data.data.calculationType =
        response.data.data.calculationType === 'hoc'
          ? 'heightOfCollimation'
          : response.data.data.calculationType === 'heightOfCollimation'
          ? 'heightOfCollimation'
          : 'riseAndFall';
    }

    // Also normalize calculation type if it's within the calculations object
    if (
      response.data &&
      response.data.data &&
      response.data.data.calculations &&
      response.data.data.calculations.calculationType
    ) {
      response.data.data.calculations.calculationType =
        response.data.data.calculations.calculationType === 'hoc'
          ? 'heightOfCollimation'
          : response.data.data.calculations.calculationType ===
            'heightOfCollimation'
          ? 'heightOfCollimation'
          : 'riseAndFall';
    }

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

    console.log('createSurvey - Original calculation type:', calculationType);

    // Convert to API-compatible format if using the frontend naming
    const apiCalculationType =
      calculationType === 'hoc'
        ? 'hoc'
        : calculationType === 'heightOfCollimation'
        ? 'hoc'
        : calculationType;

    console.log('createSurvey - API calculation type:', apiCalculationType);

    // Include calculation type in the survey data
    const dataWithCalculations = {
      ...surveyData,
      calculationType: apiCalculationType, // Add calculation type directly to top level
      calculations: {
        ...(surveyData.calculations || {}),
        calculationType: apiCalculationType,
        adjustmentMethod: 'none',
      },
    };

    // Normalize field names for API compatibility
    const normalizedData = normalizeFieldNames(dataWithCalculations);

    // Set up query parameters
    const params = {
      calculationType: apiCalculationType, // Always include calculation type in the query
      calculate: calculate ? 'true' : 'false', // Convert boolean to string for URL param
    };

    console.log('createSurvey - Normalized data being sent:', normalizedData);
    console.log('createSurvey - Request params:', params);

    const response = await instance.post('/level/create', normalizedData, {
      params,
    });

    // Log the response for debugging
    console.log('createSurvey - API response:', response.data);

    // Normalize response format to match what the frontend expects
    if (response.data && response.data.success && response.data.data) {
      // The backend is sending a { success: true, data: {...} } format
      // Return just the data part to be consistent
      return {
        data: response.data.data,
        message: response.data.message,
      };
    }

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
    const {
      calculationType = 'riseAndFall',
      skipCalculations = false,
      calculate = true,
      forceComplete = false, // New option to force completed status
    } = options;

    console.log('updateSurvey - Original calculation type:', calculationType);

    // Convert to API-compatible format if using the frontend naming
    const apiCalculationType =
      calculationType === 'hoc'
        ? 'hoc'
        : calculationType === 'heightOfCollimation'
        ? 'hoc'
        : calculationType;

    console.log('updateSurvey - API calculation type:', apiCalculationType);

    // Include calculation type in the survey data
    const dataWithCalculations = {
      ...surveyData,
      // Set status to completed if forceComplete is true
      ...(forceComplete ? { status: 'completed' } : {}),
      calculationType: apiCalculationType, // Add calculation type directly to top level
      calculations: {
        ...(surveyData.calculations || {}),
        calculationType: apiCalculationType,
        adjustmentMethod: 'none',
      },
    };

    // Normalize field names for API compatibility
    const normalizedData = normalizeFieldNames(dataWithCalculations);

    // Set up query parameters
    const params = {
      calculationType: apiCalculationType, // Always include calculation type in the query
      skipCalculations: skipCalculations ? 'true' : 'false', // Convert boolean to string for URL param
      calculate: calculate ? 'true' : 'false',
      forceComplete: forceComplete ? 'true' : 'false', // New parameter for forcing completed status
    };

    console.log('Updating survey with params:', params);
    console.log('Survey data:', normalizedData);

    const response = await instance.put(`/level/${surveyId}`, normalizedData, {
      params,
    });

    // Log the response for debugging
    console.log('updateSurvey - API response:', response.data);

    return response.data;
  } catch (error) {
    console.error(`Error updating survey ${surveyId}:`, error);
    throw new Error(error.response?.data?.message || 'Failed to update survey');
  }
};

// Recalculate an existing survey - minimizes data sent to the server for a more efficient operation
export const recalculateSurvey = async (
  surveyId,
  calculationType = 'riseAndFall'
) => {
  try {
    console.log(
      'recalculateSurvey - Original calculation type:',
      calculationType
    );

    // Convert to API-compatible format for calculation type
    const apiCalculationType =
      calculationType === 'hoc' || calculationType === 'heightOfCollimation'
        ? 'hoc'
        : 'riseAndFall';

    console.log(
      'recalculateSurvey - API calculation type:',
      apiCalculationType
    );

    // Frontend display name for logging
    const displayCalculationType =
      apiCalculationType === 'hoc' ? 'Height of Collimation' : 'Rise and Fall';

    // For recalculation, we only need to send minimal data
    // The server will use existing survey data but recalculate with the specified method
    const minimalData = {
      calculations: {
        calculationType: apiCalculationType,
      },
      calculationType: apiCalculationType, // Also set at top level for consistency
    };

    // Set up query parameters - always calculate and don't skip calculations
    const params = {
      calculationType: apiCalculationType,
      calculate: 'true',
      skipCalculations: 'false',
      forceComplete: 'true', // Mark as completed after calculation
    };

    console.log(
      `Recalculating survey ${surveyId} with ${displayCalculationType} method`
    );

    const response = await instance.put(`/level/${surveyId}`, minimalData, {
      params,
    });

    // Log the response for debugging
    console.log('recalculateSurvey - API response:', response.data);

    // If successful, normalize the calculation type in the response for consistency
    if (response.data?.data) {
      if (response.data.data.calculationType === 'hoc') {
        response.data.data.calculationType = 'heightOfCollimation';
      }

      if (response.data.data.calculations?.calculationType === 'hoc') {
        response.data.data.calculations.calculationType = 'heightOfCollimation';
      }

      console.log(
        'recalculateSurvey - Response calculation type (normalized):',
        response.data.data.calculationType
      );
    }

    return response.data;
  } catch (error) {
    console.error(`Error recalculating survey ${surveyId}:`, error);
    throw new Error(
      error.response?.data?.message || 'Failed to recalculate survey'
    );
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
