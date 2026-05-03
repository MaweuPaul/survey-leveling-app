import { Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { Toaster } from './components/ui/toaster';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './Hooks/index.js';
import { LoadingSpinner } from './components/loadingSpinner';

// Lazy load all components
const Home = lazy(() => import('./pages/home'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const InstrumentDetails = lazy(() => import('./pages/auth/instrumentDetails'));
const LevelingSurveyForm = lazy(() =>
  import('./pages/Levellingsurvey/levellingForm')
);
const ViewSurvey = lazy(() => import('./pages/Levellingsurvey/ViewSurvey'));
const LevelSurveyList = lazy(() =>
  import('./pages/Levellingsurvey/LevelSurveyList')
);
const LongitudinalProfile = lazy(() =>
  import('./pages/Levellingsurvey/LongitudinalProfile')
);
const LongitudinalProfileDetail = lazy(() =>
  import('./pages/Levellingsurvey/LongitudinalProfileDetail')
);
const CrossectionProfile = lazy(() =>
  import('./pages/Levellingsurvey/crossections/cross-sections')
);
const ViewCrossectionProfile = lazy(() =>
  import('./pages/Levellingsurvey/crossections/viewCrossection')
);
const LevellingWithCrossSectionsGuide = lazy(() =>
  import('./pages/Help/LevellingWithCrossSectionsGuide')
);
const MapView = lazy(() => import('./pages/Levellingsurvey/MapView'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Settings = lazy(() => import('./pages/Settings'));
const TraverseList = lazy(() => import('./pages/TraverseSurvey/TraverseList'));
const NewTraverse = lazy(() => import('./pages/TraverseSurvey/NewTraverse'));
const ViewTraverse = lazy(() => import('./pages/TraverseSurvey/ViewTraverse'));
const ErrorPage = lazy(() => import('./pages/ErrorPage'));
const Error404 = lazy(() => import('./pages/Error404'));
const ProjectList = lazy(() => import('./pages/Projects/ProjectList'));
const NewProject = lazy(() => import('./pages/Projects/NewProject'));
const ProjectDashboard = lazy(() => import('./pages/Projects/ProjectDashboard'));

function App() {
  const { isAuthenticated, restoring } = useAuth();

  return (
    <>
      <Routes>
        {/* Root route - show home page */}
        <Route
          path="/"
          element={
            <Suspense fallback={<LoadingSpinner />}>
              <Home />
            </Suspense>
          }
        />

        {/* Dashboard entry point - redirect based on authentication */}
        <Route
          path="/dashboard"
          element={
            restoring ? (
              <LoadingSpinner />
            ) : isAuthenticated ? (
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

        {/* Map View */}
        <Route
          path="/map"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <MapView />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Analytics */}
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <Analytics />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Settings */}
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <Settings />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Traverse Survey routes */}
        <Route
          path="/traverse"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <TraverseList />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/traverse/new"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <NewTraverse />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/traverse/:traverseId"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <ViewTraverse />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Help and guides routes */}
        <Route
          path="/help/cross-sections-guide"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <LevellingWithCrossSectionsGuide />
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
            path="longitudinal"
            element={
              <ProtectedRoute>
                <Suspense fallback={<LoadingSpinner />}>
                  <LongitudinalProfile />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="longitudinal/:surveyId"
            element={
              <ProtectedRoute>
                <Suspense fallback={<LoadingSpinner />}>
                  <LongitudinalProfileDetail />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="cross-sections"
            element={
              <ProtectedRoute>
                <Suspense fallback={<LoadingSpinner />}>
                  <CrossectionProfile />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="cross-sections/:surveyId"
            element={
              <ProtectedRoute>
                <Suspense fallback={<LoadingSpinner />}>
                  <ViewCrossectionProfile />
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

        {/* Projects routes */}
        <Route
          path="/projects"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <ProjectList />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/new"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <NewProject />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/:projectId"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingSpinner />}>
                <ProjectDashboard />
              </Suspense>
            </ProtectedRoute>
          }
        />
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
