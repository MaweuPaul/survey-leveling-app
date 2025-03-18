import { instance } from './axios';

/**
 * Helper function to handle API errors
 * @param {Object} error
 * @returns {string}
 */
function handleApiError(error) {
  if (error.response) {
    const statusCode = error.response.status;
    const apiMessage =
      error.response.data?.message ||
      error.response.data?.error ||
      'An error occurred.';

    switch (statusCode) {
      case 400:
        return `Bad Request: ${apiMessage}`;
      case 401:
        return 'Unauthorized: Please log in.';
      case 403:
        return 'Forbidden: You do not have access.';
      case 404:
        return 'Not Found: The requested resource could not be found.';
      case 500:
        return 'Server Error: Please try again later.';
      default:
        return `Error ${statusCode}: ${apiMessage}`;
    }
  } else if (error.request) {
    return 'Network Error: Unable to reach the server.';
  } else {
    return `Error: ${error.message}`;
  }
}

export const register = async (data) => {
  try {
    const response = await instance.post('/users/register', data);
    return response.data.data;
  } catch (error) {
    console.error('API Error Response:', error.response?.data);

    if (error.response?.data) {
      throw error.response.data;
    }

    throw { message: handleApiError(error) };
  }
};

export const login = async (data) => {
  try {
    const response = await instance.post('/users/login');
    return response.data.data;
  } catch (error) {
    throw handleApiError(error);
  }
};
