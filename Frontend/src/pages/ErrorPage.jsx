import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Home, ArrowLeft, AlertTriangle, RefreshCw } from 'lucide-react';
import SurveyorLogo from '@/components/logo';

const ErrorPage = () => {
  const navigate = useNavigate();

  // Default error information
  const errorStatus = 404;
  const errorMessage = 'The page you requested could not be found';

  // Determine if it's a server error or client error
  const isServerError = false;
  const isClientError = true;

  // Set display based on error type
  let title = 'Page Not Found';
  let description =
    "The page you are looking for doesn't exist or has been moved.";
  let icon = (
    <motion.div
      className="text-9xl font-bold text-yellow-500"
      initial={{ scale: 0.8 }}
      animate={{ scale: 1 }}
      transition={{ delay: 0.2, type: 'spring', stiffness: 150 }}
    >
      404
    </motion.div>
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gray-50">
      <div className="w-full max-w-md mb-6">
        <SurveyorLogo />
      </div>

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
    </div>
  );
};

export default ErrorPage;
