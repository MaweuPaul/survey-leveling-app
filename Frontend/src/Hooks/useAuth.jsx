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
  const [restoring, setRestoring] = useState(true);
  const navigate = useNavigate();

  // Restore session from cookie on mount if sessionStorage is empty
  useEffect(() => {
    const storedUser = sessionStorage.getItem('user');
    if (!storedUser) {
      instance.get('/users/profile')
        .then((res) => {
          const u = res.data?.data || res.data?.user || res.data;
          if (u && u._id) {
            const normalized = {
              id: u._id,
              firstName: u.firstName,
              lastName: u.lastName,
              email: u.email,
              company: u.company,
              role: u.role,
            };
            setUser(normalized);
            sessionStorage.setItem('user', JSON.stringify(normalized));
          }
        })
        .catch(() => {
          // No valid cookie — stay logged out, don't redirect
        })
        .finally(() => setRestoring(false));
    } else {
      setRestoring(false);
    }
  }, []);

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
    restoring,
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
