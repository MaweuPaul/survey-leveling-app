import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Home, ArrowLeft } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';

const Error404Content = () => {
  const navigate = useNavigate();

  return (
    <motion.div
      className="max-w-md w-full mx-auto p-8 bg-white rounded-xl shadow-lg text-center"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Error Code */}
      <motion.div
        className="text-9xl font-bold text-yellow-500"
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 150 }}
      >
        404
      </motion.div>

      {/* Error Message */}
      <motion.h1
        className="mt-6 text-2xl font-bold text-gray-800"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        Page Not Found
      </motion.h1>

      <motion.p
        className="mt-3 text-gray-600"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
      >
        The page you are looking for doesn't exist or has been moved.
      </motion.p>

      {/* Action Buttons */}
      <motion.div
        className="mt-8 space-y-3"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <Button
          className="w-full bg-yellow-500 hover:bg-yellow-600 text-white"
          onClick={() => navigate('/level')}
        >
          <Home className="mr-2 h-4 w-4" />
          Go to Dashboard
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
  );
};

// This component is used for routes within the dashboard area
const Error404 = () => {
  return (
    <DashboardLayout>
      <Error404Content />
    </DashboardLayout>
  );
};

export default Error404;
