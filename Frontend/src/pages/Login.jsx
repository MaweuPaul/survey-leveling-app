import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import Carousel from '@/components/carousel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/Hooks/useAuth';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const { loginUser, error, loading } = useAuth();
  const navigate = useNavigate();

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
      await loginUser({ email, password });
      // Redirect handled by useAuth after successful login
    } catch (err) {
      // Error handling is already done in useAuth
    }
  };

  return (
    <div className="w-full flex items-start justify-around min-h-screen bg-black">
      <Carousel />
      <div className="flex flex-col p-5 gap-10 text-white w-full max-w-md">
        <h1 className="text-4xl">Welcome back. Login to your account</h1>

        <span>
          Don't have an account?{' '}
          <NavLink to="/register" className="underline underline-offset-4">
            Create account
          </NavLink>
        </span>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {error && (
            <div className="bg-red-900/50 text-white p-3 rounded">{error}</div>
          )}

          <div className="space-y-2">
            <Input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-[#2A2533] border-none text-white"
            />
            {formErrors.email && (
              <p className="text-sm text-red-500">{formErrors.email}</p>
            )}
          </div>

          <div className="space-y-2">
            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-[#2A2533] border-none text-white"
            />
            {formErrors.password && (
              <p className="text-sm text-red-500">{formErrors.password}</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-700 h-12"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Login'}
          </Button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-700" />
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="bg-black px-2 text-gray-400">
              Or continue with
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Button variant="outline" className="bg-[#2A2533] border-gray-700">
            Google
          </Button>
          <Button variant="outline" className="bg-[#2A2533] border-gray-700">
            Facebook
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Login;
