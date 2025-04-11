import { useState } from 'react';
import { useCookies } from 'react-cookie';
import { useNavigate } from 'react-router-dom';
import { register, login } from '@/services/api';

export const useAuth = () => {
  const [cookies, , removeCookie] = useCookies(['refreshToken']); // Only need removeCookie
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [accessToken, setAccessToken] = useState(null);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  const handleAuthResponse = (response) => {
    if (response.data) {
      // Store access token in memory (short-lived)
      setAccessToken(response.data._token);
      // Store user data in state (from response)
      if (response.data.user) {
        setUser(response.data.user);
        // Optional: Store in sessionStorage for page refreshes
        sessionStorage.setItem('user', JSON.stringify(response.data.user));
      }
    }
    return response;
  };

  const registerUser = async (formData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await register(formData);
      const processedResponse = handleAuthResponse(response);
      navigate('/instrument-details');
      return processedResponse;
    } catch (err) {
      if (err.errors) {
        setError(err.errors);
      } else {
        setError(err.error || err.message || 'Registration failed');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const loginUser = async (credentials) => {
    setLoading(true);
    setError(null);
    try {
      const response = await login(credentials);
      const processedResponse = handleAuthResponse(response);
      navigate('/dashboard');
      return processedResponse;
    } catch (err) {
      setError(err.message || 'Login failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logoutUser = async () => {
    try {
      // Call backend logout if needed
      await api.post('/auth/logout');
    } finally {
      // Clear frontend state
      setAccessToken(null);
      setUser(null);
      removeCookie('refreshToken', { path: '/' });
      sessionStorage.removeItem('user');
      navigate('/login');
    }
  };

  return {
    accessToken,
    user: user || JSON.parse(sessionStorage.getItem('user') || 'null'),
    error,
    loading,
    isAuthenticated: !!accessToken,
    registerUser,
    loginUser,
    logoutUser,
  };
};
