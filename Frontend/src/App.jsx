import { Routes, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { Toaster } from './components/ui/toaster';
import ProtectedRoute from './components/ProtectedRoute';

// Loading spinner component for Suspense fallback
const LoadingSpinner = () => (
  <div className="flex items-center justify-center h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
  </div>
);

// Lazy load all components
const Home = lazy(() => import('./pages/home'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const InstrumentDetails = lazy(() => import('./pages/auth/instrumentDetails'));
const LevelingSurveyForm = lazy(() => import('./pages/survey/levellingForm'));
const ViewSurvey = lazy(() => import('./pages/survey/ViewSurvey'));
const LevelSurveyList = lazy(() => import('./pages/survey/SurveyList'));
const ErrorPage = lazy(() => import('./pages/ErrorPage'));
const Error404 = lazy(() => import('./pages/Error404'));

function App() {
  return (
    <>
      <Routes>
        <Route
          index
          element={
            <Suspense fallback={<LoadingSpinner />}>
              <Home />
            </Suspense>
          }
        />
        <Route
          path="/login"
          element={
            <Suspense fallback={<LoadingSpinner />}>
              <Login />
            </Suspense>
          }
        />
        <Route
          path="/register"
          element={
            <Suspense fallback={<LoadingSpinner />}>
              <Register />
            </Suspense>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <Suspense fallback={<LoadingSpinner />}>
              <ForgotPassword />
            </Suspense>
          }
        />
        <Route
          path="/reset-password/:token"
          element={
            <Suspense fallback={<LoadingSpinner />}>
              <ResetPassword />
            </Suspense>
          }
        />
        <Route
          path="/instrument-details"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <InstrumentDetails />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Level Survey Routes - more specific routes first */}
        <Route
          path="/level/edit/:surveyId"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <LevelingSurveyForm />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/level/new"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <LevelingSurveyForm />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/level/:surveyId"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <ViewSurvey />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/level"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <LevelSurveyList />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Error Routes */}
        <Route
          path="/404"
          element={
            <Suspense fallback={<LoadingSpinner />}>
              <Error404 />
            </Suspense>
          }
        />
        <Route
          path="/error"
          element={
            <Suspense fallback={<LoadingSpinner />}>
              <ErrorPage />
            </Suspense>
          }
        />

        {/* Catch All Route - 404 */}
        <Route
          path="*"
          element={
            <Suspense fallback={<LoadingSpinner />}>
              <Error404 />
            </Suspense>
          }
        />
      </Routes>
      <Toaster />
    </>
  );
}

export default App;
