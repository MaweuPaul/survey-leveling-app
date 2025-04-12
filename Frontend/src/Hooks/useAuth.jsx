import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCookies } from 'react-cookie';
import { register, login } from '@/services/auth';
import { instance, setAccessToken } from '@/services/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [cookies, , removeCookie] = useCookies(['refreshToken']);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const [accessToken, setAccessTokenState] = useState(() => {
    const token = sessionStorage.getItem('accessToken');

    return token;
  });

  const [user, setUser] = useState(() => {
    const savedUser = sessionStorage.getItem('user');

    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (err) {
      return null;
    }
  });

  const navigate = useNavigate();

  // Add effect to check and debug auth state changes
  useEffect(() => {}, [accessToken, user]);

  // Update auth context with new user data
  const updateAuthContext = (tokenData, userData) => {
    try {
      // Update token in API service first
      setAccessToken(tokenData);

      // Update token in local state and storage
      setAccessTokenState(tokenData);
      sessionStorage.setItem('accessToken', tokenData);

      // Update user data
      setUser(userData);
      const userJSON = JSON.stringify(userData);
      sessionStorage.setItem('user', userJSON);
    } catch (err) {}
  };

  const handleAuthResponse = (response) => {
    // Check if response has the expected fields directly
    if (response && response.user && response._token) {
      const tokenData = response._token;
      const userData = response.user;
      // Update API service token
      setAccessToken(tokenData);

      // Update local state and storage
      setAccessTokenState(tokenData);
      sessionStorage.setItem('accessToken', tokenData);

      // Update user data
      setUser(userData);
      const userJSON = JSON.stringify(userData);
      sessionStorage.setItem('user', userJSON);
      return response;
    } else {
    }
    return response;
  };
  const loginUser = async (credentials) => {
    setLoading(true);
    setError(null);
    try {
      const data = await login(credentials);

      handleAuthResponse(data);
      navigate('/dashboard');
      return data;
    } catch (err) {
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

      handleAuthResponse(data);
      navigate('/instrument-details');
      return data;
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logoutUser = async () => {
    try {
      await instance.post('/users/logout');
    } catch (err) {
    } finally {
      setAccessToken(null);
      setAccessTokenState(null);
      setUser(null);

      try {
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('user');
      } catch (err) {}

      removeCookie('refreshToken', { path: '/' });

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
