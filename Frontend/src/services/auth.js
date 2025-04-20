import { handleApiError } from './apiError';
import { instance, setAccessToken } from './axios';
import Cookies from 'js-cookie';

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

export const logout = async () => {
  try {
    // For HTTP-only cookies, the backend will get the refreshToken from cookies
    // Only try to get it from JS cookies as a fallback
    const refreshToken = Cookies.get('refreshToken') || null;

    // Send the refreshToken in the request body if available
    const response = await instance.post('/users/logout', { refreshToken });

    // Clear token after successful logout
    setAccessToken(null);
    return response.data;
  } catch (error) {
    // Even if the API call fails, we'll consider it a "successful" logout
    // on the client side by clearing the token
    setAccessToken(null);

    // Still handle the error for logging purposes
    if (error.response?.data?.message) {
      console.error('Logout error:', error.response.data.message);
    } else {
      console.error('Logout error:', handleApiError(error));
    }

    // Return a "success" response even though the API call failed
    return { success: true, message: 'Logged out' };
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
