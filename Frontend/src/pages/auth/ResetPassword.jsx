import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Loader2,
  ArrowLeft,
  EyeOff,
  Eye,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import SurveyorLogo from '@/components/logo';
import { resetPassword } from '@/services/auth';
import { useToast } from '@/Hooks/use-toast';

const ResetPassword = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetError, setResetError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [tokenValid, setTokenValid] = useState(true);

  const navigate = useNavigate();
  const { token } = useParams();
  const { toast } = useToast();

  // Check if token exists
  useEffect(() => {
    if (!token) {
      setTokenValid(false);
      setResetError('Invalid or expired password reset link.');
    }
  }, [token]);

  const validateForm = () => {
    const errors = {};

    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }

    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await resetPassword(token, password);

      // Only set success if the API request was successful
      if (response.success) {
        setResetSuccess(true);
        toast({
          title: 'Password reset successful',
          description:
            response.message ||
            'Your password has been reset. You can now log in with your new password.',
          variant: 'success',
        });
      } else {
        setResetError(
          response.message || 'Failed to reset password. Please try again.'
        );
        toast({
          title: 'Reset failed',
          description:
            response.message || 'Failed to reset password. Please try again.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      setResetError(
        error.message ||
          'An error occurred while resetting your password. Please try again.'
      );
      toast({
        title: 'Reset failed',
        description:
          error.message || 'An error occurred while resetting your password.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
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
        className="w-full max-w-md bg-white rounded-3xl shadow-lg overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Form content */}
        <motion.div
          className="p-8 md:p-10"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div className="mb-2" variants={itemVariants}>
            <SurveyorLogo />
          </motion.div>

          <motion.div className="mb-8" variants={itemVariants}>
            <h1 className="text-2xl font-semibold text-gray-800">
              Reset your password
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Create a new password for your account
            </p>
          </motion.div>

          {resetError && !resetSuccess && (
            <motion.div
              className="mb-6 bg-red-50 border border-red-200 rounded-md p-4 flex items-start gap-3"
              variants={itemVariants}
            >
              <AlertTriangle
                size={20}
                className="text-red-600 flex-shrink-0 mt-0.5"
              />
              <div className="text-sm text-red-700">{resetError}</div>
            </motion.div>
          )}

          {!resetSuccess && tokenValid ? (
            <motion.form
              onSubmit={handleSubmit}
              className="space-y-5"
              variants={containerVariants}
            >
              <motion.div variants={itemVariants}>
                <label className="block text-sm text-gray-500 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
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
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="••••••••••••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
                {formErrors.confirmPassword && (
                  <p className="text-sm text-red-500 mt-1">
                    • {formErrors.confirmPassword}
                  </p>
                )}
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
                    'Reset Password'
                  )}
                </Button>
              </motion.div>

              <motion.div
                className="flex justify-center mt-4"
                variants={itemVariants}
              >
                <NavLink
                  to="/login"
                  className="text-blue-600 hover:underline flex items-center"
                >
                  <ArrowLeft size={16} className="mr-1" />
                  Return to login
                </NavLink>
              </motion.div>
            </motion.form>
          ) : (
            <motion.div
              className="text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              {resetSuccess ? (
                <>
                  <div className="flex justify-center mb-6">
                    <CheckCircle size={48} className="text-green-500" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-800 mb-2">
                    Password Reset Complete
                  </h3>
                  <p className="text-gray-500 mb-6">
                    Your password has been reset successfully.
                    <br />
                    You can now login with your new password.
                  </p>
                </>
              ) : (
                <>
                  <div className="flex justify-center mb-6">
                    <AlertTriangle size={48} className="text-amber-500" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-800 mb-2">
                    Invalid Reset Link
                  </h3>
                  <p className="text-gray-500 mb-6">
                    This password reset link is invalid or has expired.
                    <br />
                    Please request a new one.
                  </p>
                </>
              )}

              <Button
                onClick={() => navigate('/login')}
                className="bg-yellow-400 hover:bg-yellow-500 text-black font-medium rounded-xl"
              >
                Return to login
              </Button>

              {!resetSuccess && !tokenValid && (
                <p className="mt-4 text-sm text-gray-500">
                  Need a new reset link?{' '}
                  <NavLink
                    to="/forgot-password"
                    className="text-blue-600 hover:underline"
                  >
                    Request one here
                  </NavLink>
                </p>
              )}
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
};

export default ResetPassword;
