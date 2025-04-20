import React, { useState } from 'react';
import { NavLink, useNavigate, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, ArrowLeft, CheckCircle } from 'lucide-react';
import SurveyorLogo from '@/components/logo';
import { forgotPassword } from '@/services/auth';
import { useToast } from '@/Hooks/use-toast';
import { useAuth } from '@/Hooks/useAuth';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();

  // Redirect if already authenticated
  if (isAuthenticated) {
    // Navigate to the dashboard
    return <Navigate to="/level" replace />;
  }

  const validateForm = () => {
    const errors = {};

    if (!email) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Invalid email format';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await forgotPassword(email);

      // Only set emailSent to true if the API request was successful
      if (response.success) {
        setEmailSent(true);

        // Check if there's a preview URL (will only be available in development with Ethereal)
        const previewUrl = response.previewUrl;
        const isRealEmail = response.realEmail;

        if (previewUrl) {
          toast({
            title: response.message || 'Email preview available',
            description: (
              <div>
                <p>
                  Since this is a development environment, you can view your
                  email at:
                </p>
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 underline"
                >
                  Open Email Preview
                </a>
              </div>
            ),
            variant: 'default',
            duration: 10000, // 10 seconds
          });
        } else {
          // Use message from API response
          toast({
            title: 'Email sent',
            description:
              response.message ||
              'Password reset instructions have been sent to your email.',
            variant: 'success',
          });
        }
      } else {
        // If API returns success:false, show the error message
        toast({
          title: 'Error',
          description:
            response.message ||
            'Failed to send reset instructions. Please try again.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      // Show error message from API if available
      toast({
        title: 'Error',
        description:
          error.message ||
          'Failed to send reset instructions. Please try again.',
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
              Forgot your password?
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              {emailSent
                ? 'Check your email for reset instructions'
                : "Enter your email and we'll send you instructions to reset your password"}
            </p>
          </motion.div>

          {!emailSent ? (
            <motion.form
              onSubmit={handleSubmit}
              className="space-y-5"
              variants={containerVariants}
            >
              <motion.div variants={itemVariants}>
                <label className="block text-sm text-gray-500 mb-1">
                  Email
                </label>
                <Input
                  type="email"
                  placeholder="your.email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                />
                {formErrors.email && (
                  <p className="text-sm text-red-500 mt-1">
                    • {formErrors.email}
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
                    'Send reset instructions'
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
              <div className="flex justify-center mb-6">
                <CheckCircle size={48} className="text-green-500" />
              </div>
              <h3 className="text-lg font-medium text-gray-800 mb-2">
                Check your inbox
              </h3>
              <p className="text-gray-500 mb-6">
                We've sent a password reset link to:
                <br />
                <span className="font-medium text-gray-700">{email}</span>
              </p>
              <Button
                onClick={() => navigate('/login')}
                className="bg-yellow-400 hover:bg-yellow-500 text-black font-medium rounded-xl"
              >
                Return to login
              </Button>
              <p className="mt-4 text-sm text-gray-500">
                Didn't receive an email?{' '}
                <button
                  type="button"
                  onClick={() => setEmailSent(false)}
                  className="text-blue-600 hover:underline"
                >
                  Try again
                </button>
              </p>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
};

export default ForgotPassword;
