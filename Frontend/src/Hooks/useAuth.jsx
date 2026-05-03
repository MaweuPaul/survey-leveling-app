import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { register, login, logout } from '@/services/auth';
import { instance, authEvents } from '@/services/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = sessionStorage.getItem('user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    authEvents.onLogout = (reason) => {
      setUser(null);
      sessionStorage.removeItem('user');
      navigate(`/login?reason=${reason || 'session_expired'}`);
    };

    return () => {
      authEvents.onLogout = null;
    };
  }, [navigate]);

  const loginUser = async (credentials) => {
    setLoading(true);
    setError(null);
    try {
      const data = await login(credentials);
      setUser(data.user);
      sessionStorage.setItem('user', JSON.stringify(data.user));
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
      const data = await register(formData);
      setUser(data.user);
      sessionStorage.setItem('user', JSON.stringify(data.user));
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
      await logout();
    } catch (err) {
      console.error('Error during logout:', err);
    } finally {
      setUser(null);
      sessionStorage.removeItem('user');
      navigate('/login');
    }
  };

  const authContextValue = {
    user,
    error,
    loading,
    isAuthenticated: !!user,
    loginUser,
    registerUser,
    logoutUser,
    getUserId: () => user?.id,
    getUserName: () => (user ? `${user.firstName} ${user.lastName}` : ''),
    getUserCompany: () => user?.company,
  };

  return (
    <AuthContext.Provider value={authContextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
};
