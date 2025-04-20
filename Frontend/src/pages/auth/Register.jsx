import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EyeClosedIcon, EyeOffIcon, Loader2 } from 'lucide-react';
import { useAuth } from '@/Hooks/useAuth';
import { SurveyorLogoWithTagline } from '@/components/logo';

import image1 from '../../../public/image1.png';

const Register = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const { registerUser, error, loading, isAuthenticated } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  // Redirect if already authenticated
  if (isAuthenticated) {
    // Navigate to the dashboard
    return <Navigate to="/level" replace />;
  }

  const togglePassword = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPassword = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  // Get the return URL from location state, or default to instrument-details
  const from = location.state?.from || '/instrument-details';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    const errors = {};

    // First name validation
    if (!formData.firstName.trim()) {
      errors.firstName = 'First name is required';
    } else if (
      formData.firstName.trim().length < 2 ||
      formData.firstName.trim().length > 50
    ) {
      errors.firstName = 'First name must be between 2 and 50 characters';
    }

    // Last name validation
    if (!formData.lastName.trim()) {
      errors.lastName = 'Last name is required';
    } else if (
      formData.lastName.trim().length < 2 ||
      formData.lastName.trim().length > 50
    ) {
      errors.lastName = 'Last name must be between 2 and 50 characters';
    }

    if (!formData.email) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Invalid email format';
    }

    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (!termsAccepted) {
      errors.terms = 'You must accept the terms and privacy policy';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      await registerUser({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        role: 'surveyor',
      });
      // Navigate to instrument details page after successful registration
      navigate(from, { replace: true });
    } catch (err) {
      // Error handling is done in useAuth hook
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
              Create your account
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Start your surveying journey today
            </p>
          </motion.div>

          {Array.isArray(error) ? (
            <motion.ul className="bg-red-100 text-red-700 p-3 rounded mb-4">
              {error.map((err, i) => (
                <li key={i}>• {err.message}</li>
              ))}
            </motion.ul>
          ) : (
            error && (
              <motion.p className="bg-red-100 text-red-700 p-3 rounded mb-4">
                {error}
              </motion.p>
            )
          )}

          <motion.form
            onSubmit={handleSubmit}
            className="space-y-5"
            variants={containerVariants}
          >
            {/* First Name and Last Name in a row */}
            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
              variants={itemVariants}
            >
              {/* First Name */}
              <div>
                <label className="block text-sm text-gray-500 mb-1">
                  First Name
                </label>
                <Input
                  type="text"
                  name="firstName"
                  placeholder="John"
                  value={formData.firstName}
                  onChange={handleChange}
                  className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                />
                {formErrors.firstName && (
                  <p className="text-sm text-red-500 mt-1">
                    • {formErrors.firstName}
                  </p>
                )}
              </div>

              {/* Last Name */}
              <div>
                <label className="block text-sm text-gray-500 mb-1">
                  Last Name
                </label>
                <Input
                  type="text"
                  name="lastName"
                  placeholder="Doe"
                  value={formData.lastName}
                  onChange={handleChange}
                  className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                />
                {formErrors.lastName && (
                  <p className="text-sm text-red-500 mt-1">
                    • {formErrors.lastName}
                  </p>
                )}
              </div>
            </motion.div>

            <motion.div variants={itemVariants}>
              <label className="block text-sm text-gray-500 mb-1">Email</label>
              <Input
                type="email"
                name="email"
                placeholder="your.email@example.com"
                value={formData.email}
                onChange={handleChange}
                className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
              />
              {formErrors.email && (
                <p className="text-sm text-red-500 mt-1">
                  • {formErrors.email}
                </p>
              )}
            </motion.div>

            <motion.div variants={itemVariants}>
              <label className="block text-sm text-gray-500 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="••••••••••••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  className="rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-yellow-500 h-12 px-4 w-full pr-12"
                />
                <button
                  type="button"
                  onClick={togglePassword}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500"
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

            <motion.div variants={itemVariants}>
              <label className="block text-sm text-gray-500 mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  placeholder="••••••••••••••••••"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-yellow-500 h-12 px-4 w-full pr-12"
                />
                <button
                  type="button"
                  onClick={toggleConfirmPassword}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500"
                >
                  {showConfirmPassword ? (
                    <EyeOffIcon size={20} />
                  ) : (
                    <EyeClosedIcon size={20} />
                  )}
                </button>
              </div>
              {formErrors.confirmPassword && (
                <p className="text-sm text-red-500 mt-1">
                  • {formErrors.confirmPassword}
                </p>
              )}
            </motion.div>

            <motion.div className="flex items-center" variants={itemVariants}>
              <input
                type="checkbox"
                id="terms"
                checked={termsAccepted}
                onChange={() => setTermsAccepted(!termsAccepted)}
                className="h-4 w-4 rounded border-gray-300 text-yellow-500 focus:ring-yellow-500"
              />
              <label
                htmlFor="terms"
                className="ml-2 block text-sm text-gray-600"
              >
                I agree to the{' '}
                <a href="/terms" className="text-blue-600 hover:underline">
                  Terms of Service
                </a>{' '}
                and{' '}
                <a href="/privacy" className="text-blue-600 hover:underline">
                  Privacy Policy
                </a>
              </label>
            </motion.div>
            {formErrors.terms && (
              <motion.p
                className="text-sm text-red-500 mt-1"
                variants={itemVariants}
              >
                • {formErrors.terms}
              </motion.p>
            )}

            <motion.div variants={itemVariants}>
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-medium h-12 rounded-xl"
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  'Create Account'
                )}
              </Button>
            </motion.div>

            <motion.div
              className="text-center text-sm text-gray-500 mt-4 mb-4"
              variants={itemVariants}
            >
              Or sign up with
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
              <span className="text-gray-500">Already have an account?</span>{' '}
              <NavLink to="/login" className="text-blue-600 hover:underline">
                Sign in
              </NavLink>
            </motion.div>
          </motion.form>
        </motion.div>

        {/* Right side image/info */}
        <div className="hidden lg:block w-1/2 bg-yellow-300 relative">
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
          >
            <div className="w-full h-full p-8">
              <img
                src={image1}
                alt="Surveying equipment"
                className="w-full h-full object-cover rounded-xl shadow-lg"
              />

              <motion.div
                className="absolute top-6 left-12"
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.7, duration: 0.6 }}
              >
                <div className="bg-white py-2 px-3 rounded-lg shadow-md">
                  <div className="text-xs text-gray-500 mb-1">Get Started</div>
                  <div className="text-sm font-medium">
                    Complete Your Profile
                  </div>
                  <div className="flex items-center mt-2">
                    <div className="w-2 h-2 rounded-full bg-green-400 mr-1"></div>
                    <div className="text-xs text-gray-500">Step 1 of 3</div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                className="absolute bottom-20 left-12"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.9, duration: 0.6 }}
              >
                <div className="bg-yellow-400 text-black p-3 rounded-lg shadow-lg">
                  <div className="font-medium mb-1">Why join Surveyor?</div>
                  <ul className="text-sm space-y-1">
                    <li className="flex items-center">
                      <span className="mr-1">✓</span> Access to advanced tools
                    </li>
                    <li className="flex items-center">
                      <span className="mr-1">✓</span> Cloud storage for projects
                    </li>
                    {/* <li className="flex items-center">
                      <span className="mr-1">✓</span> Team collaboration
                    </li> */}
                  </ul>
                </div>
              </motion.div>

              <motion.div
                className="absolute top-1/3 right-12"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 1.1, duration: 0.6 }}
              >
                <div className="bg-white rounded-full p-3 shadow-lg">
                  <div className="w-16 h-16 flex items-center justify-center bg-yellow-100 rounded-full">
                    <svg
                      width="32"
                      height="32"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-yellow-600"
                    >
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="2" y1="12" x2="22" y2="12"></line>
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                    </svg>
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

export default Register;
