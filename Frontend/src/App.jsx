import { Routes, Route } from 'react-router-dom';

import { lazy, Suspense } from 'react';
import Home from './pages/home';
import InstrumentDetails from './pages/auth/instrumentDetails';
import LevelingSurveyForm from './pages/survey/levellingForm';
import { Toaster } from './components/ui/toaster';
import ProtectedRoute from './components/ProtectedRoute';

const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));

function App() {
  return (
    <>
      <Routes>
        <Route index element={<Home />} />
        <Route
          path="/login"
          element={
            <Suspense fallback={<div>Loading...</div>}>
              <Login />
            </Suspense>
          }
        />
        <Route
          path="/register"
          element={
            <Suspense fallback={<div>Loading...</div>}>
              <Register />
            </Suspense>
          }
        />
        <Route
          path="/instrument-details"
          element={
            <ProtectedRoute>
              <InstrumentDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="/survey"
          element={
            <ProtectedRoute>
              <LevelingSurveyForm />
            </ProtectedRoute>
          }
        />
      </Routes>
      <Toaster />
    </>
  );
}

export default App;
