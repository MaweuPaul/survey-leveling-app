import { handleApiError } from './apiError';
import { instance } from './axios';

const handleAuthError = (error) => {
  if (
    error.response?.data?.message === 'Validation failed' &&
    Array.isArray(error.response.data.errors)
  ) {
    throw { message: 'Validation failed', errors: error.response.data.errors };
  }
  if (error.response?.data?.message) {
    throw {
      message: error.response.data.message,
      error: error.response.data.error || null,
    };
  }
  throw { message: handleApiError(error) };
};

export const register = async (data) => {
  try {
    const response = await instance.post('/users/register', data);
    return response.data.data;
  } catch (error) {
    handleAuthError(error);
  }
};

export const login = async (data) => {
  try {
    const response = await instance.post('/users/login', data);
    return response.data.data;
  } catch (error) {
    handleAuthError(error);
  }
};

export const logout = async () => {
  try {
    const response = await instance.post('/users/logout');
    return response.data;
  } catch (error) {
    console.error(
      'Logout error:',
      error.response?.data?.message || handleApiError(error),
    );
    return { success: true, message: 'Logged out' };
  }
};

export const forgotPassword = async (email) => {
  try {
    const response = await instance.post('/users/forgot-password', { email });
    return response.data;
  } catch (error) {
    handleAuthError(error);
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
    handleAuthError(error);
  }
};
