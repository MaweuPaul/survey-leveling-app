import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation, Navigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  EyeClosedIcon,
  Loader2,
  CheckCircle,
  XCircle,
  EyeOffIcon,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '@/Hooks/useAuth';
import { SurveyorLogoWithTagline } from '@/components/logo';
import { useToast } from '@/Hooks/use-toast';
import { goInstance } from '@/services/axios';

import image1 from '../../../public/image1.png';

const Register = () => {
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get('invite');

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const { registerUser, error, loading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    hasMinLength: false,
    hasNumber: false,
    hasSpecial: false,
    hasUppercase: false,
  });
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [isAcceptingInvite, setIsAcceptingInvite] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  // Only redirect authenticated users who did not just register
  if (isAuthenticated && !registrationComplete) {
    return <Navigate to="/level" replace />;
  }

  const togglePassword = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPassword = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Clear error when user starts typing
    if (formErrors[name]) {
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }

    setFormData((prev) => ({ ...prev, [name]: value }));

    // Check password strength on change
    if (name === 'password') {
      checkPasswordStrength(value);
    }
  };

  const checkPasswordStrength = (password) => {
    const hasMinLength = password.length >= 8;
    const hasNumber = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    const hasUppercase = /[A-Z]/.test(password);

    // Calculate score (0-4)
    let score = 0;
    if (hasMinLength) score++;
    if (hasNumber) score++;
    if (hasSpecial) score++;
    if (hasUppercase) score++;

    setPasswordStrength({
      score,
      hasMinLength,
      hasNumber,
      hasSpecial,
      hasUppercase,
    });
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

    // Email validation
    if (!formData.email) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Invalid email format';
    }

    // Password validation
    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    } else if (passwordStrength.score < 3) {
      errors.password = 'Password is too weak';
    }

    // Password confirmation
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
      const result = await registerUser({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        role: 'surveyor',
      });

      // If this is an invite registration, accept the invite
      if (inviteToken && result?.user?.id) {
        setIsAcceptingInvite(true);
        try {
          await goInstance.post('/members/accept-invite', {
            token: inviteToken,
            userId: result.user.id,
          });
          toast({
            title: 'Welcome to the project!',
            description: 'You have been added to the project successfully.',
          });
        } catch (inviteErr) {
          console.error('Failed to accept invite:', inviteErr);
          toast({
            title: 'Invite issue',
            description: 'Account created but the invite link may have expired.',
            variant: 'destructive',
          });
        } finally {
          setIsAcceptingInvite(false);
        }
      } else {
        toast({
          title: 'Registration successful!',
          description: 'Setting up your account...',
          variant: 'success',
        });
      }

      setRegistrationComplete(true);

      setTimeout(() => {
        // Invite registrations go to projects, normal registrations to instrument setup
        navigate(inviteToken ? '/projects' : '/instrument-details', { replace: true });
      }, 100);
    } catch (err) {
      toast({
        title: 'Registration failed',
        description: 'Please try again.',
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

  // Get password strength color
  const getPasswordStrengthColor = () => {
    const { score } = passwordStrength;
    if (score === 0) return 'bg-gray-200';
    if (score === 1) return 'bg-red-500';
    if (score === 2) return 'bg-orange-500';
    if (score === 3) return 'bg-yellow-500';
    return 'bg-green-500';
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

          {/* Invite banner */}
          {inviteToken && (
            <motion.div
              variants={itemVariants}
              className="mb-4 flex items-center gap-3 bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3"
            >
              <UserPlus size={18} className="text-yellow-600 flex-shrink-0" />
              <p className="text-sm text-yellow-800">
                You've been <strong>invited to join a project</strong>. Create your account below to accept.
              </p>
            </motion.div>
          )}

          <motion.div className="mb-8" variants={itemVariants}>
            <h1 className="text-2xl font-semibold text-gray-800">
              {inviteToken ? 'Accept your invitation' : 'Create your account'}
            </h1>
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
                  className={`rounded-xl bg-gray-50 border-gray-200 h-12 px-4 ${
                    formErrors.firstName
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                      : ''
                  }`}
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
                  className={`rounded-xl bg-gray-50 border-gray-200 h-12 px-4 ${
                    formErrors.lastName
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                      : ''
                  }`}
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
                className={`rounded-xl bg-gray-50 border-gray-200 h-12 px-4 ${
                  formErrors.email
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                    : ''
                }`}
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
                <Input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Create a secure password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`rounded-xl bg-gray-50 border-gray-200 h-12 pr-10 ${
                    formErrors.password
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                      : ''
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

              {/* Password strength indicator */}
              {formData.password && (
                <div className="mt-2">
                  <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getPasswordStrengthColor()}`}
                      style={{ width: `${passwordStrength.score * 25}%` }}
                    ></div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <div className="flex items-center text-xs">
                      {passwordStrength.hasMinLength ? (
                        <CheckCircle className="h-3.5 w-3.5 text-green-500 mr-1" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-gray-400 mr-1" />
                      )}
                      <span
                        className={
                          passwordStrength.hasMinLength
                            ? 'text-green-600'
                            : 'text-gray-500'
                        }
                      >
                        At least 8 characters
                      </span>
                    </div>
                    <div className="flex items-center text-xs">
                      {passwordStrength.hasNumber ? (
                        <CheckCircle className="h-3.5 w-3.5 text-green-500 mr-1" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-gray-400 mr-1" />
                      )}
                      <span
                        className={
                          passwordStrength.hasNumber
                            ? 'text-green-600'
                            : 'text-gray-500'
                        }
                      >
                        Contains number
                      </span>
                    </div>
                    <div className="flex items-center text-xs">
                      {passwordStrength.hasUppercase ? (
                        <CheckCircle className="h-3.5 w-3.5 text-green-500 mr-1" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-gray-400 mr-1" />
                      )}
                      <span
                        className={
                          passwordStrength.hasUppercase
                            ? 'text-green-600'
                            : 'text-gray-500'
                        }
                      >
                        Contains uppercase letter
                      </span>
                    </div>
                    <div className="flex items-center text-xs">
                      {passwordStrength.hasSpecial ? (
                        <CheckCircle className="h-3.5 w-3.5 text-green-500 mr-1" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-gray-400 mr-1" />
                      )}
                      <span
                        className={
                          passwordStrength.hasSpecial
                            ? 'text-green-600'
                            : 'text-gray-500'
                        }
                      >
                        Contains special character
                      </span>
                    </div>
                  </div>
                </div>
              )}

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
                  name="confirmPassword"
                  placeholder="Confirm your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={`rounded-xl bg-gray-50 border-gray-200 h-12 pr-10 ${
                    formErrors.confirmPassword
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                      : ''
                  }`}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  onClick={toggleConfirmPassword}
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

            <motion.div variants={itemVariants}>
              <div className="flex items-start mb-2">
                <div className="flex items-center h-5">
                  <input
                    id="terms"
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={() => setTermsAccepted(!termsAccepted)}
                    className="w-4 h-4 bg-gray-50 rounded border-gray-300 focus:ring-yellow-500 text-yellow-500"
                  />
                </div>
                <label htmlFor="terms" className="ml-2 text-sm text-gray-600">
                  I agree to the{' '}
                  <NavLink
                    to="/terms"
                    className="text-yellow-500 hover:text-yellow-700"
                  >
                    Terms of Service
                  </NavLink>{' '}
                  and{' '}
                  <NavLink
                    to="/privacy"
                    className="text-yellow-500 hover:text-yellow-700"
                  >
                    Privacy Policy
                  </NavLink>
                </label>
              </div>
              {formErrors.terms && (
                <p className="text-sm text-red-500 mt-1">
                  • {formErrors.terms}
                </p>
              )}
            </motion.div>

            <motion.div variants={itemVariants}>
              <Button
                type="submit"
                disabled={loading || isAcceptingInvite}
                className="w-full h-12 bg-yellow-500 hover:bg-yellow-600 rounded-xl font-medium transition-colors"
              >
                {loading || isAcceptingInvite ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isAcceptingInvite ? 'Joining Project...' : 'Creating Account...'}
                  </>
                ) : (
                  inviteToken ? 'Create Account & Join Project' : 'Create Account'
                )}
              </Button>
            </motion.div>

            <motion.div variants={itemVariants} className="text-center">
              <p className="text-gray-600 text-sm">
                Already have an account?{' '}
                <NavLink
                  to="/login"
                  className="text-yellow-500 hover:text-yellow-700 font-medium"
                >
                  Log in
                </NavLink>
              </p>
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
            src={image1}
            alt="Surveyor working with equipment"
            className="absolute inset-0 w-full h-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/20 to-transparent"></div>

          <div className="absolute bottom-0 left-0 right-0 p-10 bg-gradient-to-t from-black/80 to-transparent text-white">
            <h2 className="text-3xl font-bold mb-3">Precision Surveying</h2>
            <p className="mb-5">Accurate and precision calculations.</p>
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

export default Register;
