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
      : 'https://surevor-go-backend.onrender.com'),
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

// In-memory token store — avoids httpOnly cookie cross-domain issue
// The Node.js backend returns the accessToken in the response body on login/refresh
let _accessToken = null;
export const tokenStore = {
  set: (token) => { _accessToken = token; },
  get: () => _accessToken,
  clear: () => { _accessToken = null; },
};

// Attach Bearer token to all Go backend requests
goInstance.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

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
        const refreshRes = await instance.post('/users/refresh-token');
        // Store the new access token for Go backend calls
        if (refreshRes.data?.data?.accessToken) {
          tokenStore.set(refreshRes.data.data.accessToken);
        }
        return instance(originalRequest);
      } catch (refreshError) {
        console.error('Refresh token failed:', refreshError);
        tokenStore.clear();

        if (typeof authEvents.onLogout === 'function') {
          authEvents.onLogout('refresh_token_failed');
        } else {
          window.location.href = '/login?reason=session_expired';
        }

        return Promise.reject(refreshError);
      }
    }

    // Surface rate-limit messages to the caller
    if (error.response?.status === 429) {
      const msg = error.response.data?.message || 'Too many requests. Please try again later.';
      const e = new Error(msg);
      e.response = error.response;
      return Promise.reject(e);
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
        const refreshRes = await instance.post('/users/refresh-token');
        if (refreshRes.data?.data?.accessToken) {
          tokenStore.set(refreshRes.data.data.accessToken);
          originalRequest.headers['Authorization'] = `Bearer ${refreshRes.data.data.accessToken}`;
        }
        return goInstance(originalRequest);
      } catch (refreshError) {
        console.error('Refresh token failed:', refreshError);
        tokenStore.clear();
        if (typeof authEvents.onLogout === 'function') {
          authEvents.onLogout('refresh_token_failed');
        } else {
          window.location.href = '/login?reason=session_expired';
        }
        return Promise.reject(refreshError);
      }
    }
    // Surface rate-limit messages to the caller
    if (error.response?.status === 429) {
      const msg = error.response.data?.message || 'Too many requests. Please try again later.';
      const e = new Error(msg);
      e.response = error.response;
      return Promise.reject(e);
    }
    return Promise.reject(error);
  },
);
