import { instance } from './axios';

/**
 * Helper function to handle API errors
 * @param {Object} error - The error object from the API response or catch block
 * @returns {string} - A user-friendly error message
 */
function handleApiError(error) {
  if (error.response) {
    const statusCode = error.response.status;
    const message = error.response.data?.message || 'An error occurred.';

    switch (statusCode) {
      case 400:
        return `Bad Request: ${message}`;
      case 401:
        return 'Unauthorized: Please log in.';
      case 403:
        return 'Forbidden: You do not have access.';
      case 404:
        return 'Not Found: The requested resource could not be found.';
      case 500:
        return 'Server Error: Please try again later.';
      default:
        return `Error ${statusCode}: ${message}`;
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
    throw handleApiError(error);
  }
};
