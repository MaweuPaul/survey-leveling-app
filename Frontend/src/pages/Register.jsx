import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useCookies } from 'react-cookie';
import Carousel from '@/components/carousel';
import FacebookIcon from '@/components/icons/facebook';
import GoogleIcon from '@/components/icons/googleIcons';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { register } from '@/services/api';
import { validateForm } from '@/utils/formValidation';

const Register = () => {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [cookies, setCookie] = useCookies(['refreshToken']);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);

    const data = {
      firstName: formData.get('firstName'),
      lastName: formData.get('lastName'),
      email: formData.get('email'),
      password: formData.get('password'),
      confirmPassword: formData.get('confirmPassword'),
      company: formData.get('company'),
      role: 'Surveyor',
    };

    // Frontend validation
    const validationErrors = validateForm(data);
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    // Clear previous errors
    setFormErrors({});
    setError(null);

    if (!formData.get('terms')) {
      setError('You must agree to the Terms & Conditions.');
      return;
    }

    try {
      setLoading(true);
      const response = await register(data);

      // Handle successful registration
      if (response.data?._token) {
        setCookie('refreshToken', response.data._token, {
          path: '/',
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 604800, // 7 days in seconds
        });

        // Store user data in localStorage if needed
        localStorage.setItem('user', JSON.stringify(response.data.user));

        // Redirect to dashboard or home page
        navigate('/dashboard');
      }

      form.reset();
    } catch (err) {
      if (err.errors) {
        // Handle backend validation errors
        const errorMap = {};
        err.errors.forEach((e) => {
          if (!errorMap[e.field]) errorMap[e.field] = [];
          errorMap[e.field].push(e.message);
        });
        setFormErrors(errorMap);
      } else {
        setError(err.message || 'Something went wrong during registration');
      }
    } finally {
      setLoading(false);
    }
  };

  const renderErrors = (field) => {
    if (!formErrors[field]) return null;

    return (
      <div className="mt-1 text-sm text-red-400 space-y-1">
        {formErrors[field].map((error, i) => (
          <p key={i}>• {error}</p>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#1F1B26]">
      <div className="flex h-screen overflow-hidden max-w-[2000px] mx-auto">
        {/* Left - Carousel */}
        <div className="flex-1 flex items-center justify-center p-5">
          <Carousel />
        </div>

        {/* Right - Form */}
        <div className="flex-1 p-12 flex items-center">
          <div className="w-full max-w-md mx-auto text-white">
            <h1 className="text-4xl font-semibold mb-2">Create an account</h1>
            <p className="text-gray-400 mb-6">
              Already have an account?{' '}
              <NavLink to="/login" className="text-white hover:underline">
                Log in
              </NavLink>
            </p>

            {error && (
              <div className="mb-4 p-3 rounded bg-red-900/50 text-white">
                {error}
              </div>
            )}

            <form className="space-y-4" onSubmit={handleRegister}>
              <div className="flex gap-4">
                <div className="flex-1">
                  <Input
                    required
                    name="firstName"
                    placeholder="First name"
                    className="bg-[#2A2533] border-none"
                  />
                  {renderErrors('firstName')}
                </div>
                <div className="flex-1">
                  <Input
                    required
                    name="lastName"
                    placeholder="Last name"
                    className="bg-[#2A2533] border-none"
                  />
                  {renderErrors('lastName')}
                </div>
              </div>

              <div>
                <Input
                  required
                  type="email"
                  name="email"
                  placeholder="Email"
                  className="bg-[#2A2533] border-none"
                />
                {renderErrors('email')}
              </div>

              <div>
                <Input
                  required
                  type="password"
                  name="password"
                  placeholder="Enter your password"
                  className="bg-[#2A2533] border-none"
                />
                {renderErrors('password')}
              </div>

              <div>
                <Input
                  required
                  type="password"
                  name="confirmPassword"
                  placeholder="Confirm password"
                  className="bg-[#2A2533] border-none"
                />
                {renderErrors('confirmPassword')}
              </div>

              <div>
                <Input
                  name="company"
                  placeholder="Company name"
                  className="bg-[#2A2533] border-none"
                />
                {renderErrors('company')}
              </div>

              <div className="flex items-start space-x-2 pt-2">
                <Checkbox
                  id="terms"
                  name="terms"
                  className="border-gray-600 mt-1"
                />
                <label htmlFor="terms" className="text-sm text-gray-400">
                  I agree to the{' '}
                  <NavLink to="/terms" className="text-white hover:underline">
                    Terms & Conditions
                  </NavLink>
                </label>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-purple-600 hover:bg-purple-700 h-12 text-md"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Creating account...
                  </span>
                ) : (
                  'Create account'
                )}
              </Button>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-700" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="bg-[#1F1B26] px-2 text-gray-400">
                    Or register with
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Button
                  variant="outline"
                  className="bg-[#2A2533] border-gray-700 text-white hover:bg-[#2A2533]/80 h-12"
                >
                  <GoogleIcon className="mr-2 h-5 w-5" />
                  Google
                </Button>
                <Button
                  variant="outline"
                  className="bg-[#2A2533] border-gray-700 text-white hover:bg-[#2A2533]/80 h-12"
                >
                  <FacebookIcon className="mr-2 h-5 w-5" />
                  Facebook
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
