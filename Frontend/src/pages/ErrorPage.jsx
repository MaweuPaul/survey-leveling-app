import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useRouteError } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Home, ArrowLeft, AlertTriangle, RefreshCw } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';

const ErrorContent = () => {
  const navigate = useNavigate();
  const error = useRouteError();

  // Extract error details
  const errorStatus = error?.status || 500;
  const errorMessage =
    error?.statusText || error?.message || 'An unexpected error occurred';

  // Determine if it's a server error or client error
  const isServerError = errorStatus >= 500;
  const isClientError = errorStatus >= 400 && errorStatus < 500;

  // Set display based on error type
  let title = 'Something went wrong';
  let description = 'We encountered an error while processing your request.';
  let icon = <AlertTriangle className="h-20 w-20 text-yellow-500" />;

  if (errorStatus === 404) {
    title = 'Page Not Found';
    description =
      "The page you are looking for doesn't exist or has been moved.";
    icon = (
      <motion.div
        className="text-9xl font-bold text-yellow-500"
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 150 }}
      >
        404
      </motion.div>
    );
  } else if (isServerError) {
    title = 'Server Error';
    description = 'Our server is experiencing issues. Please try again later.';
    icon = <RefreshCw className="h-20 w-20 text-red-500" />;
  }

  return (
    <motion.div
      className="max-w-md w-full mx-auto p-8 bg-white rounded-xl shadow-lg text-center"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Error Icon/Code */}
      <motion.div
        className="flex justify-center mb-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        {icon}
      </motion.div>

      {/* Error Title */}
      <motion.h1
        className="mt-6 text-2xl font-bold text-gray-800"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        {title}
      </motion.h1>

      {/* Error Description */}
      <motion.p
        className="mt-3 text-gray-600"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
      >
        {description}
      </motion.p>

      {/* Technical Error Details - Only shown in development */}
      {process.env.NODE_ENV === 'development' && (
        <motion.div
          className="mt-4 p-3 bg-gray-100 rounded-lg text-left text-sm text-gray-700 font-mono overflow-x-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <p className="font-semibold">Error Details:</p>
          <p className="truncate">{errorMessage}</p>
          {error?.stack && (
            <details>
              <summary className="cursor-pointer text-yellow-600 hover:text-yellow-700">
                Stack Trace
              </summary>
              <pre className="mt-2 whitespace-pre-wrap text-xs">
                {error.stack}
              </pre>
            </details>
          )}
        </motion.div>
      )}

      {/* Action Buttons */}
      <motion.div
        className="mt-8 space-y-3"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        <Button
          className="w-full bg-yellow-500 hover:bg-yellow-600 text-white"
          onClick={() => navigate('/')}
        >
          <Home className="mr-2 h-4 w-4" />
          Back to Home
        </Button>

        {isServerError && (
          <Button
            className="w-full bg-blue-500 hover:bg-blue-600 text-white"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh Page
          </Button>
        )}

        <Button
          variant="outline"
          className="w-full border-gray-200 hover:bg-gray-50"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Go Back
        </Button>
      </motion.div>
    </motion.div>
  );
};

const ErrorPage = () => {
  return (
    <DashboardLayout>
      <ErrorContent />
    </DashboardLayout>
  );
};

export default ErrorPage;
