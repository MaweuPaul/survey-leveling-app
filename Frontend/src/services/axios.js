// services/api.js
import axios from 'axios';
import Cookies from 'js-cookie';

// In-memory token storage
let accessToken = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const getAccessToken = () => {
  // Return in-memory token if available
  if (accessToken) return accessToken;

  // Otherwise check for token in cookies (for "Remember Me" functionality)
  const cookieToken = Cookies.get('accessToken');
  if (cookieToken) {
    // Update in-memory token
    accessToken = cookieToken;
    return cookieToken;
  }

  return null;
};

export const instance = axios.create({
  baseURL: 'https://survey-leveling-app.onrender.com/api',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 10000,
  timeoutErrorMessage: 'timeout error',
  withCredentials: true,
});

instance.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor — handle 401 and refresh
instance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url.includes('/users/login') &&
      !originalRequest.url.includes('/users/refresh-token') &&
      !originalRequest.url.includes('/users/logout')
    ) {
      originalRequest._retry = true;
      try {
        const res = await instance.post('/users/refresh-token');
        const newToken = res.data._token || res.data.data._token;
        setAccessToken(newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return instance(originalRequest);
      } catch (refreshError) {
        console.error('Refresh token failed:', refreshError);

        // window.location.href = '/login'; // Optional: redirect to login
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
