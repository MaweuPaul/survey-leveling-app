import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  EyeClosed,
  EyeClosedIcon,
  EyeOff,
  EyeOffIcon,
  Loader2,
} from 'lucide-react';
import { useAuth } from '@/Hooks/useAuth';
import SurveyorLogo from '@/components/logo';

import image2 from '../../../public/image2.png';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { loginUser, error, loading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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
    } catch (err) {
      // Error handling is already done in useAuth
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
            <SurveyorLogo />
          </motion.div>

          <motion.div className="mb-8" variants={itemVariants}>
            <h1 className="text-2xl font-semibold text-gray-800">
              Welcome back
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Sign in to your account
            </p>
          </motion.div>

          {error && (
            <motion.div
              className="bg-red-100 text-red-700 p-3 rounded mb-4"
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
                className="rounded-xl !bg-gray-50 border-solid !border-gray-500 focus:outline-none focus:ring-2 focus:ring-yellow-500 h-12 px-4 w-full pr-12"
              />
              {formErrors.email && (
                <p className="text-sm text-red-500 mt-1">
                  • {formErrors.email}
                </p>
              )}
            </motion.div>

            <motion.div variants={itemVariants} className="relative ">
              <label className="block text-sm text-gray-500 mb-1">
                Password
              </label>

              <button
                type="button"
                onClick={togglePassword}
                className="absolute right-3 top-1/2 transform -transalate-y-1/2"
              >
                {showPassword ? (
                  <EyeOffIcon size={20} />
                ) : (
                  <EyeClosedIcon size={20} />
                )}
              </button>

              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 !focus:ring-yellow-500 h-12 px-4 w-full pr-12"
              />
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
                  className="text-blue-600 hover:underline"
                >
                  Forgot password?
                </NavLink>
              </div>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-medium h-12 rounded-xl"
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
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
              <NavLink to="/register" className="text-blue-600 hover:underline">
                Create account
              </NavLink>
            </motion.div>
          </motion.form>
        </motion.div>

        {/* Right side image */}
        <div className="hidden lg:block w-1/2 bg-yellow-300 relative">
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
          >
            <div className="w-full h-full p-8">
              <img
                src={image2}
                alt="Survey team"
                className="w-full h-full object-cover rounded-xl shadow-lg"
              />

              <motion.div
                className="absolute top-6 right-12"
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.7, duration: 0.6 }}
              >
                <div className="bg-yellow-400 text-black py-2 px-3 rounded-lg shadow-md text-sm flex items-center">
                  <span className="mr-1">🔍</span> Your Surveyor Dashboard
                  <span className="ml-2 text-xs text-gray-700">
                    1 new notification
                  </span>
                </div>
              </motion.div>

              <motion.div
                className="absolute bottom-20 right-12"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.9, duration: 0.6 }}
              >
                <div className="bg-white p-3 rounded-lg shadow-md">
                  <div className="text-xs text-gray-500 mb-1">
                    Current Project
                  </div>
                  <div className="text-sm font-medium">
                    Highway Extension Survey
                  </div>
                  <div className="flex mt-2">
                    <div className="w-6 h-6 rounded-full bg-gray-300 -mr-1"></div>
                    <div className="w-6 h-6 rounded-full bg-gray-300 -mr-1"></div>
                    <div className="w-6 h-6 rounded-full bg-gray-300 -mr-1"></div>
                    <div className="text-xs text-gray-400 ml-2 flex items-center">
                      +2 team members
                    </div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                className="absolute top-1/3 left-10"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 1.1, duration: 0.6 }}
              >
                <div className="bg-white rounded-lg shadow-lg p-3">
                  <div className="font-medium text-sm mb-1">
                    Recent Measurements
                  </div>
                  <div className="flex items-center space-x-1 text-xs">
                    <div className="h-8 w-4 bg-yellow-400 rounded"></div>
                    <div className="h-6 w-4 bg-yellow-300 rounded"></div>
                    <div className="h-10 w-4 bg-yellow-500 rounded"></div>
                    <div className="h-5 w-4 bg-yellow-200 rounded"></div>
                    <div className="h-7 w-4 bg-yellow-400 rounded"></div>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
