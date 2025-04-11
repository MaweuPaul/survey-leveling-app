import { Routes, Route } from 'react-router-dom';

import { lazy } from 'react';
import Home from './pages/home';
import InstrumentDetails from './pages/auth/instrumentDetails';
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));

function App() {
  return (
    <Routes>
      <Route index element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/instrument-details" element={<InstrumentDetails />} />
    </Routes>
  );
}

export default App;
