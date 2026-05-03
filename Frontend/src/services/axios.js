import axios from 'axios';

export const instance = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV
      ? 'http://localhost:3000/api'
      : 'https://survey-leveling-app.onrender.com/api'),
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 10000,
  timeoutErrorMessage: 'timeout error',
  withCredentials: true,
});

export const goInstance = axios.create({
  baseURL:
    import.meta.env.VITE_GO_API_URL ||
    (import.meta.env.DEV
      ? 'http://localhost:5000'
      : 'https://survey-leveling-app.onrender.com'), // Adjust prod URL as needed
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 10000,
  timeoutErrorMessage: 'timeout error',
  withCredentials: true,
});

export const authEvents = {
  onLogout: null,
  onAuthError: null,
};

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
        await instance.post('/users/refresh-token');
        return instance(originalRequest);
      } catch (refreshError) {
        console.error('Refresh token failed:', refreshError);

        if (typeof authEvents.onLogout === 'function') {
          authEvents.onLogout('refresh_token_failed');
        } else {
          window.location.href = '/login?reason=session_expired';
        }

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

goInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        await instance.post('/users/refresh-token');
        return goInstance(originalRequest);
      } catch (refreshError) {
        console.error('Refresh token failed:', refreshError);
        if (typeof authEvents.onLogout === 'function') {
          authEvents.onLogout('refresh_token_failed');
        } else {
          window.location.href = '/login?reason=session_expired';
        }
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  },
);
