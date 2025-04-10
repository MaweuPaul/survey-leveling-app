import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useCookies } from 'react-cookie';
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

    const validationErrors = validateForm(data);
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    if (!formData.get('terms')) {
      setError('You must agree to the Terms & Conditions.');
      return;
    }

    try {
      setLoading(true);
      const response = await register(data);

      if (response.data?._token) {
        setCookie('refreshToken', response.data._token, {
          path: '/',
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 604800,
        });

        localStorage.setItem('user', JSON.stringify(response.data.user));
        navigate('/dashboard');
      }

      form.reset();
    } catch (err) {
      if (err.errors) {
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

  const renderErrors = (field) =>
    formErrors[field] && (
      <div className="text-sm text-red-500 mt-1">
        {formErrors[field].map((err, i) => (
          <p key={i}>• {err}</p>
        ))}
      </div>
    );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="w-full max-w-6xl bg-white rounded-3xl shadow-lg overflow-hidden flex">
        {/* Left side form */}
        <div className="w-full lg:w-1/2 p-8 md:p-10">
          <div className="mb-2">
            <h2 className="text-lg font-medium text-gray-600">Surveyor</h2>
          </div>
          <div className="mb-8">
            <h1 className="text-2xl font-semibold text-gray-800">
              Create an account
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Sign up and get 30 day free trial
            </p>
          </div>

          {error && (
            <div className="bg-red-100 text-red-700 p-3 rounded mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-500 mb-1">
                  First name
                </label>
                <Input
                  name="firstName"
                  placeholder="Amelia Laurent"
                  className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                  required
                />
                {renderErrors('firstName')}
              </div>

              <div>
                <label className="block text-sm text-gray-500 mb-1">
                  Last name
                </label>
                <Input
                  name="lastName"
                  placeholder=""
                  className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                  required
                />
                {renderErrors('lastName')}
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-500 mb-1">Email</label>
              <Input
                type="email"
                name="email"
                placeholder="amelialaurent752@gmail.com"
                className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                required
              />
              {renderErrors('email')}
            </div>

            <div>
              <label className="block text-sm text-gray-500 mb-1">
                Password
              </label>
              <div className="relative">
                <Input
                  type="password"
                  name="password"
                  placeholder="••••••••••••••••••"
                  className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4 pr-12"
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs"
                >
                  text
                </button>
              </div>
              {renderErrors('password')}
            </div>

            <div>
              <label className="block text-sm text-gray-500 mb-1">
                Confirm password
              </label>
              <Input
                type="password"
                name="confirmPassword"
                placeholder="••••••••••••••••••"
                className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                required
              />
              {renderErrors('confirmPassword')}
            </div>

            <div>
              <label className="block text-sm text-gray-500 mb-1">
                Company name (optional)
              </label>
              <Input
                name="company"
                placeholder=""
                className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
              />
              {renderErrors('company')}
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-medium h-12 rounded-xl mt-2"
            >
              {loading ? 'Creating account...' : 'Submit'}
            </Button>

            <div className="text-center text-sm text-gray-500 mt-4 mb-4">
              Or register with
            </div>

            <div className="grid grid-cols-2 gap-3">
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
            </div>

            <div className="flex items-center justify-between mt-6">
              <div className="flex items-center space-x-2">
                <Checkbox id="terms" name="terms" className="rounded-sm" />
                <label htmlFor="terms" className="text-xs text-gray-600">
                  I agree to the{' '}
                  <NavLink
                    to="/terms"
                    className="text-blue-600 hover:underline"
                  >
                    Terms & Conditions
                  </NavLink>
                </label>
              </div>
            </div>

            <div className="text-center text-sm mt-4">
              <span className="text-gray-500">Already have an account?</span>{' '}
              <NavLink to="/login" className="text-blue-600 hover:underline">
                Sign in
              </NavLink>
            </div>
          </form>
        </div>

        {/* Right side image */}
        <div className="hidden lg:block w-1/2 bg-yellow-300 relative">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-full h-full p-8">
              <img
                src="/images/team-meeting.jpg"
                alt="Survey team meeting"
                className="w-full h-full object-cover rounded-xl shadow-lg"
              />
              <div className="absolute top-6 right-12">
                <div className="bg-yellow-400 text-black py-2 px-3 rounded-lg shadow-md text-sm flex items-center">
                  <span className="mr-1">📅</span> Site Survey With Team
                  <span className="ml-2 text-xs text-gray-700">
                    Surveyor Calendar
                  </span>
                </div>
              </div>
              <div className="absolute bottom-20 right-12">
                <div className="bg-white p-3 rounded-lg shadow-md">
                  <div className="text-xs text-gray-500 mb-1">
                    Daily Levelling
                  </div>
                  <div className="text-sm font-medium">10:30am-11:00am</div>
                  <div className="flex mt-2">
                    <div className="w-6 h-6 rounded-full bg-gray-300 -mr-1"></div>
                    <div className="w-6 h-6 rounded-full bg-gray-300 -mr-1"></div>
                    <div className="w-6 h-6 rounded-full bg-gray-300 -mr-1"></div>
                  </div>
                </div>
              </div>
              <div className="absolute top-1/3 right-16">
                <div className="flex space-x-2">
                  <div className="flex flex-col items-center">
                    <div className="text-xs text-gray-500">Sun</div>
                    <div className="bg-gray-200 w-8 h-8 rounded-full flex items-center justify-center mt-1">
                      22
                    </div>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="text-xs text-gray-500">Mon</div>
                    <div className="bg-gray-200 w-8 h-8 rounded-full flex items-center justify-center mt-1">
                      23
                    </div>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="text-xs text-gray-500">Tue</div>
                    <div className="bg-gray-200 w-8 h-8 rounded-full flex items-center justify-center mt-1">
                      24
                    </div>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="text-xs text-gray-500">Wed</div>
                    <div className="bg-gray-200 w-8 h-8 rounded-full flex items-center justify-center mt-1">
                      25
                    </div>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="text-xs text-gray-500">Thu</div>
                    <div className="bg-yellow-400 w-8 h-8 rounded-full flex items-center justify-center mt-1">
                      26
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
