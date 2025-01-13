import Carousel from '@/components/carousel';
import React from 'react';
import { NavLink } from 'react-router-dom';

const Login = () => {
  return (
    <div className="w-full flex items-start justify-around min-h-screen bg-black">
      <Carousel />
      <div className="flex flex-col p-5 gap-10 text-white">
        <h1 className="text-4xl  ">Welcome back. Login to your account</h1>
        <span>
          Don't have an account{' '}
          <NavLink to="/register" className="underline underline-offset-4">
            Create account
          </NavLink>
        </span>
      </div>
    </div>
  );
};

export default Login;
