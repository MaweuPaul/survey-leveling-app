import Carousel from '@/components/carousel';
import FacebookIcon from '@/components/icons/facebook';
import GoogleIcon from '@/components/icons/googleIcons';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { register } from '@/services/api';

import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';

const Register = () => {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const createAccount = async (event) => {
    event.preventDefault();

    try {
      setLoading(true);
      setError(null);

      const formData = new FormData(event.target);
      const data = {
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        email: formData.get('email'),
        password: formData.get('password'),
        confirmPassword: formData.get('confirmPassword'),
        company: formData.get('company'),
        role: 'Surveyor',
      };

      // Validate passwords match
      if (data.password !== data.confirmPassword) {
        throw new Error('Passwords do not match.');
      }

      // Check if terms are agreed to
      if (!formData.get('terms')) {
        throw new Error('You must agree to the Terms & Conditions.');
      }
      // Send registration request
      const response = await register(data);
      // Handle successful registration
      console.log('Registration successful:', response);

      // navigate('/login');
    } catch (err) {
      setError(err.message || 'An unexpected error occurred.');
      console.error('Registration error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1F1B26] mx-auto">
      <div className="w-full mx-auto max-w-[2000px]">
        <div className="bg-[#1F1B26] overflow-x-hidden h-screen flex">
          {/* Left side with image and carousel */}
          <div className="h-full flex-1 flex items-center justify-center p-5">
            <Carousel />
          </div>

          {/* Right side with form */}
          <div className="flex-1 p-12">
            <div className="mx-auto">
              <h1 className="text-4xl font-semibold text-white mb-2">
                Create an account
              </h1>
              <p className="text-gray-400 mb-8">
                Already have an account?{' '}
                <NavLink to="/login" className="text-white hover:underline">
                  Log in
                </NavLink>
              </p>

              {error && (
                <div className="mb-4 rounded-md bg-error p-2 w-full text-white">
                  {error}
                </div>
              )}

              <form
                className="space-y-4 flex flex-col gap-3 text-white"
                onSubmit={createAccount}
              >
                <div className="flex gap-4">
                  <Input
                    required
                    type="text"
                    name="firstName"
                    placeholder="First name"
                    className="bg-[#2A2533] border-none"
                  />
                  <Input
                    required
                    type="text"
                    name="lastName"
                    placeholder="Last name"
                    className="bg-[#2A2533] border-none"
                  />
                </div>

                <Input
                  required
                  type="email"
                  name="email"
                  placeholder="Email"
                  className="bg-[#2A2533] border-none"
                />

                <Input
                  required
                  type="password"
                  name="password"
                  placeholder="Enter your password"
                  className="bg-[#2A2533] border-none"
                />
                <Input
                  required
                  type="password"
                  name="confirmPassword"
                  placeholder="Confirm password"
                  className="bg-[#2A2533] border-none"
                />
                <Input
                  required
                  type="text"
                  name="company"
                  placeholder="Company Name"
                  className="bg-[#2A2533] border-none"
                />

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="terms"
                    name="terms"
                    className="border-gray-600"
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
                  className="w-full bg-purple-600 hover:bg-purple-700"
                >
                  Create account
                </Button>

                <div className="relative my-8">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-700"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 text-gray-400 bg-[#1F1B26]">
                      Or register with
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Button
                    variant="outline"
                    className="bg-[#2A2533] border-gray-700 text-white hover:bg-[#2A2533]/80"
                  >
                    <GoogleIcon className="mr-2 h-5 w-5" />
                    Google
                  </Button>
                  <Button
                    variant="outline"
                    className="bg-[#2A2533] border-gray-700 text-white hover:bg-[#2A2533]/80"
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
    </div>
  );
};

export default Register;
