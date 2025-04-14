import { handleApiError } from './apiError';
import { instance } from './axios';

// Create new instrument
export const registerInstrument = async (data) => {
  try {
    const response = await instance.post('/instruments', data);
    return response.data.data;
  } catch (error) {
    if (
      error.response?.data?.message === 'Validation failed' &&
      Array.isArray(error.response.data.errors)
    ) {
      throw {
        message: 'Validation failed',
        errors: error.response.data.errors,
      };
    }
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        error: error.response.data.error || null,
      };
    }

    throw { message: handleApiError(error) };
  }
};

// Get all instruments with optional filtering
export const getInstruments = async (params = {}) => {
  try {
    const response = await instance.get('/instruments', { params });
    return response.data;
  } catch (error) {
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        error: error.response.data.error || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

// Get instrument by ID
export const getInstrumentById = async (id) => {
  try {
    const response = await instance.get(`/instruments/${id}`);
    return response.data;
  } catch (error) {
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        error: error.response.data.error || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

// Update instrument
export const updateInstrument = async (id, data) => {
  try {
    const response = await instance.put(`/instruments/${id}`, data);
    return response.data;
  } catch (error) {
    if (
      error.response?.data?.message === 'Validation failed' &&
      Array.isArray(error.response.data.errors)
    ) {
      throw {
        message: 'Validation failed',
        errors: error.response.data.errors,
      };
    }
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        error: error.response.data.error || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

// Delete instrument
export const deleteInstrument = async (id) => {
  try {
    const response = await instance.delete(`/instruments/${id}`);
    return response.data;
  } catch (error) {
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        error: error.response.data.error || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

// Get calibration status
export const getCalibrationStatus = async () => {
  try {
    const response = await instance.get('/instruments/calibration/status');
    return response.data;
  } catch (error) {
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        error: error.response.data.error || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

// Get instruments by type
export const getInstrumentsByType = async (type) => {
  try {
    const response = await instance.get('/instruments', {
      params: { type },
    });
    return response.data;
  } catch (error) {
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        error: error.response.data.error || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

// Get instruments by status
export const getInstrumentsByStatus = async (status) => {
  try {
    const response = await instance.get('/instruments', {
      params: { status },
    });
    return response.data;
  } catch (error) {
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        error: error.response.data.error || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

// Get instruments requiring calibration
export const getInstrumentsRequiringCalibration = async () => {
  try {
    const today = new Date().toISOString();
    const response = await instance.get('/instruments', {
      params: {
        nextCalibrationDate: { $lte: today },
        status: 'ACTIVE',
      },
    });
    return response.data;
  } catch (error) {
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        error: error.response.data.error || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

// Update calibration details
export const updateCalibration = async (id, calibrationData) => {
  try {
    const response = await instance.put(`/instruments/${id}`, {
      lastCalibrationDate: calibrationData.lastCalibrationDate,
      nextCalibrationDate: calibrationData.nextCalibrationDate,
      calibrationCertificate: calibrationData.calibrationCertificate,
    });
    return response.data;
  } catch (error) {
    if (
      error.response?.data?.message === 'Validation failed' &&
      Array.isArray(error.response.data.errors)
    ) {
      throw {
        message: 'Validation failed',
        errors: error.response.data.errors,
      };
    }
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        error: error.response.data.error || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

// Upload calibration certificate
export const uploadCalibrationCertificate = async (id, file) => {
  try {
    const formData = new FormData();
    formData.append('certificate', file);

    const response = await instance.post(
      `/instruments/${id}/upload-certificate`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  } catch (error) {
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        error: error.response.data.error || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

// Get instrument statistics
export const getInstrumentStats = async () => {
  try {
    const response = await instance.get('/instruments/stats');
    return response.data;
  } catch (error) {
    if (error.response?.data?.message) {
      throw {
        message: error.response.data.message,
        error: error.response.data.error || null,
      };
    }
    throw { message: handleApiError(error) };
  }
};

// Constants for instrument types and status
export const INSTRUMENT_TYPES = [
  { value: 'DIGITAL_LEVEL', label: 'Digital Level' },
  { value: 'AUTO_LEVEL', label: 'Auto Level' },
  { value: 'LASER_LEVEL', label: 'Laser Level' },
  { value: 'OTHER', label: 'Other' },
];

export const INSTRUMENT_STATUS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'MAINTENANCE', label: 'In Maintenance' },
  { value: 'RETIRED', label: 'Retired' },
];
