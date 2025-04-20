import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Cookies from 'js-cookie';
import { register, login, logout } from '@/services/auth';
import { instance, setAccessToken, authEvents } from '@/services/axios';

const AuthContext = createContext(null);

// Cookie configuration
const COOKIE_OPTIONS = {
  path: '/',
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  // Max age 30 days in seconds for persistent cookies when "Remember Me" is selected
  expires: 30, // days
};

export const AuthProvider = ({ children }) => {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Initialize access token from either session storage (temporary) or cookies (persistent)
  const [accessToken, setAccessTokenState] = useState(() => {
    // First try to get from session
    const sessionToken = sessionStorage.getItem('accessToken');
    if (sessionToken) return sessionToken;

    // Then check cookies for persistent login
    const cookieToken = Cookies.get('accessToken');
    if (cookieToken) {
      // If found in cookies, also set in the API instance
      setAccessToken(cookieToken);
      return cookieToken;
    }

    return null;
  });

  // Initialize user from either session storage (temporary) or cookies (persistent)
  const [user, setUser] = useState(() => {
    // First try session storage for temporary login
    const sessionUser = sessionStorage.getItem('user');
    if (sessionUser) {
      try {
        return JSON.parse(sessionUser);
      } catch (err) {
        // Invalid JSON in session storage
        sessionStorage.removeItem('user');
      }
    }

    // Then check cookies for persistent login
    const cookieUser = Cookies.get('userData');
    if (cookieUser) {
      try {
        return JSON.parse(cookieUser);
      } catch (err) {
        // Invalid JSON in cookie
        Cookies.remove('userData', { path: '/' });
      }
    }

    return null;
  });

  const navigate = useNavigate();

  // Register the logout handler with axios auth events
  useEffect(() => {
    // Set the auth events handler to trigger logout
    authEvents.onLogout = (reason) => {
      // Log the reason but don't display to user yet
      console.warn('Authentication session ended:', reason);

      // Clear local state
      setAccessTokenState(null);
      setUser(null);

      // Navigate to login with query parameter
      navigate(`/login?reason=${reason || 'session_expired'}`);
    };

    // Cleanup function to remove handler when component unmounts
    return () => {
      authEvents.onLogout = null;
    };
  }, [navigate]);

  // Check if we have a valid user/token on initial load
  useEffect(() => {
    if (accessToken && !user) {
      // If we have a token but no user, try to fetch user data
      // This would be a good place to validate the token or refresh it
      logoutUser(); // For now, just logout if there's a token but no user
    }
  }, []);

  // Handle auth response based on "Remember Me" preference
  const handleAuthResponse = (response, rememberMe = false) => {
    if (response && response.user && response._token) {
      const tokenData = response._token;
      const userData = response.user;

      // Always update the API service token
      setAccessToken(tokenData);
      setAccessTokenState(tokenData);

      // Store the user data
      setUser(userData);

      if (rememberMe) {
        // Store in persistent cookies if "Remember Me" is selected
        Cookies.set('accessToken', tokenData, COOKIE_OPTIONS);
        Cookies.set('userData', JSON.stringify(userData), COOKIE_OPTIONS);
        // You might also want to store the refresh token in a more secure cookie
        if (response.refreshToken) {
          Cookies.set('refreshToken', response.refreshToken, COOKIE_OPTIONS);
        }

        // Clear session storage to avoid duplication
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('user');
      } else {
        // Store in session storage for temporary login
        sessionStorage.setItem('accessToken', tokenData);
        sessionStorage.setItem('user', JSON.stringify(userData));

        // Clear any existing cookies
        Cookies.remove('accessToken', { path: '/' });
        Cookies.remove('userData', { path: '/' });
        Cookies.remove('refreshToken', { path: '/' });
      }

      return response;
    }

    return response;
  };

  const loginUser = async (credentials) => {
    setLoading(true);
    setError(null);
    try {
      const data = await login(credentials);
      handleAuthResponse(data, credentials.rememberMe);
      // Remove automatic navigation - now handled in Login component
      return data;
    } catch (err) {
      setError(err.message || 'Failed to login');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const registerUser = async (formData) => {
    setLoading(true);
    setError(null);
    try {
      // register() already returns response.data.data and sets the token in axios
      const data = await register(formData);

      // By default, new registrations don't use "Remember Me"
      handleAuthResponse(data, false);
      // Remove automatic navigation - now handled in Register component
      return data;
    } catch (err) {
      setError(err.message || 'Failed to register');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logoutUser = async () => {
    try {
      // Use the logout service instead of directly calling the API
      await logout();
    } catch (err) {
      // The logout service already handles errors, so we don't need to do anything here
      console.error('Error during logout:', err);
    } finally {
      // Clear state
      setAccessTokenState(null);
      setUser(null);

      // Clear all storage
      try {
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('user');
      } catch (err) {}

      // Clear all cookies
      Cookies.remove('accessToken', { path: '/' });
      Cookies.remove('userData', { path: '/' });
      Cookies.remove('refreshToken', { path: '/' });

      navigate('/login');
    }
  };

  // Create the context value object
  const authContextValue = {
    user,
    accessToken,
    error,
    loading,
    isAuthenticated: !!accessToken && !!user,
    registerUser,
    loginUser,
    logoutUser,
    // Add useful user data getters
    getUserId: () => {
      return user?.id;
    },
    getUserName: () => {
      const name = user ? `${user.firstName} ${user.lastName}` : '';
      return name;
    },
    getUserCompany: () => {
      return user?.company;
    },
  };

  return (
    <AuthContext.Provider value={authContextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// Enhanced useAuth hook with debug logging
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
};
