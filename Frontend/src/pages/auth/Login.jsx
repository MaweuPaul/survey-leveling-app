import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  EyeClosedIcon,
  EyeOffIcon,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '@/Hooks/useAuth';
import { SurveyorLogoWithTagline } from '@/components/logo';
import { useToast } from '@/Hooks/use-toast';

import image2 from '../../../public/image2.png';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [sessionMessage, setSessionMessage] = useState(null);
  const { loginUser, error, loading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Check URL parameters for session expiration messages
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const reason = params.get('reason');

    if (reason) {
      let message = 'Please log in again to continue.';

      // Set specific messages based on reason
      if (reason === 'session_expired') {
        message = 'Your session has expired. Please log in again.';
      } else if (reason === 'refresh_token_failed') {
        message =
          'Your authentication token could not be refreshed. Please log in again.';
      }

      setSessionMessage(message);

      // Clean up the URL
      const url = new URL(window.location);
      url.searchParams.delete('reason');
      window.history.replaceState({}, '', url);
    }
  }, [location]);

  // Redirect if already authenticated
  if (isAuthenticated) {
    // Navigate to the return URL or default to the dashboard
    const from = location.state?.from || '/level';
    return <Navigate to={from} replace />;
  }

  // toggle password
  const togglePassword = () => {
    setShowPassword(!showPassword);
  };

  // Get the return URL from location state, or default to dashboard
  const from = location.state?.from || '/level';

  const validateForm = () => {
    const errors = {};

    if (!email) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Invalid email format';
    }

    if (!password) {
      errors.password = 'Password is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      await loginUser({ email, password, rememberMe });
      // Redirect to the page user was trying to access
      navigate(from, { replace: true });

      // Show success toast
      toast({
        title: 'Login successful!',
        description: 'Welcome back to your account',
        variant: 'success',
      });
    } catch (err) {
      // Error handling is already done in useAuth
      toast({
        title: 'Login failed',
        description: 'Please check your credentials and try again.',
        variant: 'destructive',
      });
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.3,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring', stiffness: 300, damping: 24 },
    },
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <motion.div
        className="w-full max-w-6xl bg-white rounded-3xl shadow-lg overflow-hidden flex"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Left side form */}
        <motion.div
          className="w-full lg:w-1/2 p-8 md:p-10"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div className="mb-2" variants={itemVariants}>
            <SurveyorLogoWithTagline />
          </motion.div>

          <motion.div className="mb-8" variants={itemVariants}>
            <h1 className="text-2xl font-semibold text-gray-800">
              Welcome back
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Sign in to your account
            </p>
          </motion.div>

          {/* Session expiration message */}
          {sessionMessage && (
            <motion.div
              className="bg-amber-100 text-amber-800 p-3 rounded-lg mb-4 flex items-start"
              variants={itemVariants}
            >
              <AlertTriangle className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" />
              <span>{sessionMessage}</span>
            </motion.div>
          )}

          {error && (
            <motion.div
              className="bg-red-100 text-red-700 p-3 rounded-lg mb-4"
              variants={itemVariants}
            >
              {error}
            </motion.div>
          )}

          <motion.form
            onSubmit={handleSubmit}
            className="space-y-5"
            variants={containerVariants}
          >
            <motion.div variants={itemVariants}>
              <label className="block text-sm text-gray-500 mb-1">Email</label>
              <Input
                type="email"
                placeholder="your.email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`rounded-xl bg-gray-50 border-gray-200 h-12 px-4 ${
                  formErrors.email
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                    : 'focus:ring-yellow-500 focus:border-yellow-500'
                }`}
              />
              {formErrors.email && (
                <p className="text-sm text-red-500 mt-1">
                  • {formErrors.email}
                </p>
              )}
            </motion.div>

            <motion.div variants={itemVariants} className="relative">
              <label className="block text-sm text-gray-500 mb-1">
                Password
              </label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`rounded-xl bg-gray-50 border-gray-200 h-12 pr-10 ${
                    formErrors.password
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                      : 'focus:ring-yellow-500 focus:border-yellow-500'
                  }`}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  onClick={togglePassword}
                >
                  {showPassword ? (
                    <EyeOffIcon size={20} />
                  ) : (
                    <EyeClosedIcon size={20} />
                  )}
                </button>
              </div>
              {formErrors.password && (
                <p className="text-sm text-red-500 mt-1">
                  • {formErrors.password}
                </p>
              )}
            </motion.div>

            <motion.div
              className="flex items-center justify-between"
              variants={itemVariants}
            >
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="remember"
                  checked={rememberMe}
                  onChange={() => setRememberMe(!rememberMe)}
                  className="h-4 w-4 rounded border-gray-300 text-yellow-500 focus:ring-yellow-500"
                />
                <label
                  htmlFor="remember"
                  className="ml-2 block text-sm text-gray-600"
                >
                  Remember me
                </label>
              </div>
              <div className="text-sm">
                <NavLink
                  to="/forgot-password"
                  className="text-yellow-500 hover:text-yellow-700"
                >
                  Forgot password?
                </NavLink>
              </div>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-yellow-500 hover:bg-yellow-600 text-white font-medium rounded-xl transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign in'
                )}
              </Button>
            </motion.div>

            <motion.div
              className="text-center text-sm text-gray-500 mt-4 mb-4"
              variants={itemVariants}
            >
              Or sign in with
            </motion.div>

            <motion.div
              className="grid grid-cols-2 gap-3"
              variants={itemVariants}
            >
              <button
                type="button"
                className="flex items-center justify-center bg-white border border-gray-200 rounded-xl h-12 hover:bg-gray-50"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  className="mr-2"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Google
              </button>

              <button
                type="button"
                className="flex items-center justify-center bg-white border border-gray-200 rounded-xl h-12 hover:bg-gray-50"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  className="mr-2 text-blue-600"
                  fill="currentColor"
                >
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                Facebook
              </button>
            </motion.div>

            <motion.div
              className="text-center text-sm mt-6"
              variants={itemVariants}
            >
              <span className="text-gray-500">Don't have an account?</span>{' '}
              <NavLink
                to="/register"
                className="text-yellow-500 hover:text-yellow-700 font-medium"
              >
                Create account
              </NavLink>
            </motion.div>
          </motion.form>
        </motion.div>

        {/* Right side image */}
        <motion.div
          className="hidden lg:block lg:w-1/2 bg-yellow-50 relative"
          initial={{ x: 100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          <img
            src={image2}
            alt="Survey team"
            className="absolute inset-0 w-full h-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/20 to-transparent"></div>

          <div className="absolute bottom-0 left-0 right-0 p-10 bg-gradient-to-t from-black/80 to-transparent text-white">
            <h2 className="text-3xl font-bold mb-3">Welcome Back</h2>
            <p className="mb-5">
              Access your surveying projects and tools for accurate leveling and
              precision measurements.
            </p>
            <div className="flex space-x-2">
              <div className="w-2 h-2 rounded-full bg-white"></div>
              <div className="w-2 h-2 rounded-full bg-white/50"></div>
              <div className="w-2 h-2 rounded-full bg-white/50"></div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Login;
