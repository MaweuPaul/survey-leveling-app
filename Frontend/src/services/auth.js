import { handleApiError } from './apiError';
import { instance, setAccessToken } from './axios';

export const register = async (data) => {
  try {
    const response = await instance.post('/users/register', data);
    setAccessToken(response.data.data._token);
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

export const login = async (data) => {
  try {
    const response = await instance.post('/users/login', data);
    setAccessToken(response.data.data._token);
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

export const forgotPassword = async (email) => {
  try {
    const response = await instance.post('/users/forgot-password', { email });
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

export const resetPassword = async (token, newPassword) => {
  try {
    const response = await instance.post('/users/reset-password', {
      token,
      password: newPassword,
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
