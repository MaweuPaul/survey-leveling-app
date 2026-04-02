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

export const clearAuthTokens = () => {
  // Clear in-memory token
  accessToken = null;

  // Clear cookies
  Cookies.remove('accessToken', { path: '/' });
  Cookies.remove('userData', { path: '/' });
  Cookies.remove('refreshToken', { path: '/' });

  // Clear session storage
  try {
    sessionStorage.removeItem('accessToken');
    sessionStorage.removeItem('user');
  } catch (err) {
    console.error('Error clearing session storage:', err);
  }
};

export const instance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : 'https://survey-leveling-app.onrender.com/api'),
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

// Event to notify app about authentication failures
export const authEvents = {
  onLogout: null,
  onAuthError: null,
};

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

        // Clear all auth tokens
        clearAuthTokens();

        // Trigger logout event for the app to handle
        if (typeof authEvents.onLogout === 'function') {
          authEvents.onLogout('refresh_token_failed');
        } else {
          // Fallback to redirect if event handler not set
          window.location.href = '/login?reason=session_expired';
        }

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
