import { handleApiError } from './apiError';
import { instance } from './axios';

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
