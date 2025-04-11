// services/api.js
import axios from 'axios';
// In-memory token storage
let accessToken = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

// Axios instance
export const instance = axios.create({
  baseURL: 'http://localhost:4000/api',
  headers: {
    Accept: 'application/json',
  },
  timeout: 5000,
  timeoutErrorMessage: 'timeout error',
  withCredentials: true,
});

instance.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.usersorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

//interceptor — handle 401 and refresh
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
        const res = await axios.get(
          'http://localhost:4000/api/users/refresh-token',
          {
            withCredentials: true,
          }
        );

        const newToken = res.data._token;
        setAccessToken(newToken);

        originalRequest.headers.usersorization = `Bearer ${newToken}`;
        return instance(originalRequest); // Retry original request
      } catch (refreshError) {
        console.error('Refresh token failed:', refreshError);
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
