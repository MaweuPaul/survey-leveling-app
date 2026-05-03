import { instance } from './axios';

// Get all surveys for the current user
export const getSurveys = async (options = {}) => {
  try {
    const { calculationType, calculate = false, projectId } = options;

    const params = {};
    if (calculationType) params.calculationType = calculationType;
    if (projectId) params.projectId = projectId;
    params.calculate = calculate.toString();
    const response = await instance.get('/level/list', { params });

    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch surveys');
  }
};

// Get a single survey by ID
export const getSurveyById = async (surveyId, options = {}) => {
  try {
    // Support calculation type selection but default to NOT calculate
    const { calculationType = 'riseAndFall', calculate = false } = options;

    const apiCalculationType =
      calculationType === 'hoc' || calculationType === 'heightOfCollimation'
        ? 'hoc'
        : 'riseAndFall';
    const params = {};
    if (calculate) {
      params.calculationType = apiCalculationType;
      params.calculate = 'true';
    }

    const response = await instance.get(`/level/${surveyId}`, { params });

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

    const getPreferences = () => {
      try {
        const stored = localStorage.getItem('survey_preferences');
        return stored ? JSON.parse(stored) : {};
      } catch {
        return {};
      }
    };
    const prefs = getPreferences();

    const apiCalculationType =
      calculationType === 'hoc'
        ? 'hoc'
        : calculationType === 'heightOfCollimation'
        ? 'hoc'
        : calculationType;

    // Include calculation type in the survey data
    const dataWithCalculations = {
      ...surveyData,
      configuration: {
        ...(surveyData.configuration || {}),
        units: prefs.defaultUnits || 'meters',
        precision: prefs.defaultPrecision ? parseInt(prefs.defaultPrecision) : 3,
        allowableErrorPerKm: prefs.allowableErrorPerKm ? parseFloat(prefs.allowableErrorPerKm) : 0.024,
        autoCalculate: prefs.autoCalculate !== undefined ? prefs.autoCalculate : true,
      },
      calculationType: apiCalculationType,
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
      calculationType: apiCalculationType,
      calculate: calculate ? 'true' : 'false',
    };

    const response = await instance.post('/level/create', normalizedData, {
      params,
    });

    if (response.data && response.data.success && response.data.data) {
      return {
        data: response.data.data,
        message: response.data.message,
      };
    }

    return response;
  } catch (error) {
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
      forceComplete = false,
    } = options;

    const getPreferences = () => {
      try {
        const stored = localStorage.getItem('survey_preferences');
        return stored ? JSON.parse(stored) : {};
      } catch {
        return {};
      }
    };
    const prefs = getPreferences();

    const apiCalculationType =
      calculationType === 'hoc'
        ? 'hoc'
        : calculationType === 'heightOfCollimation'
        ? 'hoc'
        : calculationType;

    // Include calculation type in the survey data
    const dataWithCalculations = {
      ...surveyData,

      ...(forceComplete ? { status: 'completed' } : {}),
      configuration: {
        ...(surveyData.configuration || {}),
        units: prefs.defaultUnits || 'meters',
        precision: prefs.defaultPrecision ? parseInt(prefs.defaultPrecision) : 3,
        allowableErrorPerKm: prefs.allowableErrorPerKm ? parseFloat(prefs.allowableErrorPerKm) : 0.024,
        autoCalculate: prefs.autoCalculate !== undefined ? prefs.autoCalculate : true,
      },
      calculationType: apiCalculationType,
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
      calculationType: apiCalculationType,
      skipCalculations: skipCalculations ? 'true' : 'false',
      calculate: calculate ? 'true' : 'false',
      forceComplete: forceComplete ? 'true' : 'false',
    };

    const response = await instance.put(`/level/${surveyId}`, normalizedData, {
      params,
    });

    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to update survey');
  }
};

// Recalculate an existing survey - minimizes data sent to the server for a more efficient operation
export const recalculateSurvey = async (
  surveyId,
  calculationType = 'riseAndFall'
) => {
  try {
    const apiCalculationType =
      calculationType === 'hoc' || calculationType === 'heightOfCollimation'
        ? 'hoc'
        : 'riseAndFall';

    const displayCalculationType =
      apiCalculationType === 'hoc' ? 'Height of Collimation' : 'Rise and Fall';

    // For recalculation, we only need to send minimal data
    // The server will use existing survey data but recalculate with the specified method
    const minimalData = {
      calculations: {
        calculationType: apiCalculationType,
      },
      calculationType: apiCalculationType,
    };

    // Set up query parameters - always calculate and don't skip calculations
    const params = {
      calculationType: apiCalculationType,
      calculate: 'true',
      skipCalculations: 'false',
      forceComplete: 'true',
    };

    const response = await instance.put(`/level/${surveyId}`, minimalData, {
      params,
    });

    // If successful, normalize the calculation type in the response for consistency
    if (response.data?.data) {
      if (response.data.data.calculationType === 'hoc') {
        response.data.data.calculationType = 'heightOfCollimation';
      }

      if (response.data.data.calculations?.calculationType === 'hoc') {
        response.data.data.calculations.calculationType = 'heightOfCollimation';
      }
    }

    return response.data;
  } catch (error) {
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
    throw new Error(error.response?.data?.message || 'Failed to delete survey');
  }
};

/**
 * Normalizes field names for API compatibility
 * This lets the app use either naming convention interchangeably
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
