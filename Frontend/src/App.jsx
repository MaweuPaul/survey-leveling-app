import { Routes, Route } from 'react-router-dom';

import { lazy, Suspense } from 'react';
import Home from './pages/home';
import InstrumentDetails from './pages/auth/instrumentDetails';
import LevelingSurveyForm from './pages/survey/levellingForm';
import ViewSurvey from './pages/survey/ViewSurvey';
import LevelSurveyList from './pages/survey/SurveyList';
import { Toaster } from './components/ui/toaster';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorPage from './pages/ErrorPage';
import Error404 from './pages/Error404';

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

        {/* Level Survey Routes - more specific routes first */}
        <Route
          path="/level/edit/:surveyId"
          element={
            <ProtectedRoute>
              <LevelingSurveyForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="/level/new"
          element={
            <ProtectedRoute>
              <LevelingSurveyForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="/level/:surveyId"
          element={
            <ProtectedRoute>
              <ViewSurvey />
            </ProtectedRoute>
          }
        />
        <Route
          path="/level"
          element={
            <ProtectedRoute>
              <LevelSurveyList />
            </ProtectedRoute>
          }
        />

        {/* Error Routes */}
        <Route path="/404" element={<Error404 />} />
        <Route path="/error" element={<ErrorPage />} />

        {/* Catch All Route - 404 */}
        <Route path="*" element={<Error404 />} />
      </Routes>
      <Toaster />
    </>
  );
}

export default App;
