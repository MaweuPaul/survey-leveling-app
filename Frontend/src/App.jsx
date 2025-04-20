import { Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { Toaster } from './components/ui/toaster';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './Hooks/useAuth';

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
  const { isAuthenticated } = useAuth();

  return (
    <>
      <Routes>
        {/* Root route - redirect based on authentication status */}
        <Route
          index
          element={
            isAuthenticated ? (
              <Navigate to="/level" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Public/Auth routes */}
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

        {/* Protected Home route if needed */}
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <Home />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Protected Instrument Details route */}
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

        {/* Dashboard/Protected routes with their own 404 handling */}
        <Route path="/level/*">
          <Route
            path="edit/:surveyId"
            element={
              <ProtectedRoute>
                <Suspense fallback={<LoadingSpinner />}>
                  <LevelingSurveyForm />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="new"
            element={
              <ProtectedRoute>
                <Suspense fallback={<LoadingSpinner />}>
                  <LevelingSurveyForm />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path=":surveyId"
            element={
              <ProtectedRoute>
                <Suspense fallback={<LoadingSpinner />}>
                  <ViewSurvey />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            index
            element={
              <ProtectedRoute>
                <Suspense fallback={<LoadingSpinner />}>
                  <LevelSurveyList />
                </Suspense>
              </ProtectedRoute>
            }
          />
          {/* 404 within dashboard area */}
          <Route
            path="*"
            element={
              <ProtectedRoute>
                <Suspense fallback={<LoadingSpinner />}>
                  <Error404 />
                </Suspense>
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Error routes - also protect them */}
        <Route
          path="/error"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <ErrorPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Global 404 - redirect to error page for non-dashboard routes */}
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
