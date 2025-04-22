import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Calendar, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { registerInstrument } from '@/services/intruments';
import { useToast } from '@/hooks/use-toast';

//match the schema enum values exactly
const INSTRUMENT_TYPES = [
  { value: 'DIGITAL_LEVEL', label: 'Digital Level' },
  { value: 'AUTO_LEVEL', label: 'Auto Level' },
  { value: 'LASER_LEVEL', label: 'Laser Level' },
  { value: 'OTHER', label: 'Other' },
];

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'MAINTENANCE', label: 'In Maintenance' },
  { value: 'RETIRED', label: 'Retired' },
];

const InstrumentDetails = ({ onComplete, onSkip }) => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [serverError, setServerError] = useState(null);

  // Initialize form with user data when available
  const initialFormData = {
    type: '',
    manufacturer: '',
    model: '',
    serialNumber: '',
    lastCalibrationDate: null,
    nextCalibrationDate: null,
    status: 'ACTIVE',
    company: user ? user.company || '' : '',
    notes: '',
  };

  const [formData, setFormData] = useState(initialFormData);

  // Check authentication once on component mount
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  // Update form when user data changes
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        company: user.company || prev.company,
      }));
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Clear error for this field when user starts typing
    if (formErrors[name]) {
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }

    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData((prev) => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value,
        },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  // Handle date changes for DatePicker
  const handleDateChange = (date, name) => {
    // Clear error for this field when user selects a date
    if (formErrors[name]) {
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }

    setFormData((prev) => ({
      ...prev,
      [name]: date,
    }));
  };

  // Validate according to schema requirements
  const validateForm = () => {
    const errors = {};

    if (!formData.type.trim()) {
      errors.type = 'Type is required';
    }

    if (!formData.manufacturer.trim()) {
      errors.manufacturer = 'Manufacturer is required';
    }

    if (!formData.model.trim()) {
      errors.model = 'Model is required';
    }

    if (!formData.serialNumber.trim()) {
      errors.serialNumber = 'Serial number is required';
    }

    if (!formData.company.trim()) {
      errors.company = 'Company is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast({
        title: 'Error',
        description: 'Please fix the errors in the form',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      // Prepare data for submission
      const dataToSubmit = {
        ...formData,
        lastCalibrationDate: formData.lastCalibrationDate
          ? new Date(formData.lastCalibrationDate).toISOString()
          : null,
        nextCalibrationDate: formData.nextCalibrationDate
          ? new Date(formData.nextCalibrationDate).toISOString()
          : null,
      };

      // Create new instrument
      const response = await registerInstrument(dataToSubmit);
      toast({
        title: 'Success',
        description: 'Instrument created successfully',
        variant: 'success',
      });

      // Navigate to the instruments list or dashboard
      navigate('/level');
    } catch (error) {
      console.error('Error saving instrument:', error);
      toast({
        title: 'Error',
        description:
          error.response?.data?.message || 'Failed to save instrument',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    if (onSkip) {
      onSkip();
    } else {
      navigate('/level');
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.3,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring', stiffness: 300, damping: 24 },
    },
  };

  // Show a loading state if we're checking authentication
  if (!user && isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-yellow-400" />
        <p className="ml-2">Loading user information...</p>
      </div>
    );
  }

  // User info display
  const renderUserInfo = () => (
    <motion.div className="mb-6" variants={itemVariants}>
      {user && (
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
          <p className="text-gray-700">
            Creating instrument as:{' '}
            <span className="font-medium">
              {user.firstName} {user.lastName}
            </span>
          </p>
          {user.company && (
            <p className="text-gray-700">Company: {user.company}</p>
          )}
        </div>
      )}
    </motion.div>
  );

  // Input styles
  const inputClasses =
    'w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-yellow-300 focus:border-yellow-400 outline-none';
  const errorInputClasses =
    'w-full px-4 py-3 rounded-lg border border-red-300 focus:ring-2 focus:ring-red-100 focus:border-red-400 outline-none';

  // Custom styles for the datepicker
  const datePickerWrapperClasses = 'relative';
  const datePickerClasses =
    'w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-yellow-300 focus:border-yellow-400 outline-none';
  const datePickerErrorClasses =
    'w-full px-4 py-3 rounded-lg border border-red-300 focus:ring-2 focus:ring-red-100 focus:border-red-400 outline-none';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <motion.div
        className="w-full max-w-4xl bg-white rounded-3xl shadow-lg overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="px-6 py-8 md:p-10">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-8"
          >
            <motion.div variants={itemVariants}>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
                Set Up Your Instrument
              </h1>
              <p className="text-gray-500 mt-2">
                Please provide details about the leveling instrument you'll be
                using
              </p>
            </motion.div>

            {/* Server error alert */}
            {serverError && (
              <motion.div
                className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start"
                variants={itemVariants}
              >
                <AlertCircle className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0" />
                <p>{serverError}</p>
              </motion.div>
            )}

            {renderUserInfo()}

            <motion.form
              onSubmit={handleSubmit}
              className="space-y-6"
              variants={containerVariants}
            >
              <motion.div variants={itemVariants}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Type */}
                  <div>
                    <label
                      htmlFor="type"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Instrument Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="type"
                      name="type"
                      value={formData.type}
                      onChange={handleChange}
                      className={
                        formErrors.type ? errorInputClasses : inputClasses
                      }
                    >
                      <option value="">Select Type</option>
                      {INSTRUMENT_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                    {formErrors.type && (
                      <p className="mt-1 text-sm text-red-600">
                        {formErrors.type}
                      </p>
                    )}
                  </div>

                  {/* Serial Number */}
                  <div>
                    <label
                      htmlFor="serialNumber"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Serial Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="serialNumber"
                      name="serialNumber"
                      placeholder="e.g. XYZ123456"
                      value={formData.serialNumber}
                      onChange={handleChange}
                      className={
                        formErrors.serialNumber
                          ? errorInputClasses
                          : inputClasses
                      }
                    />
                    {formErrors.serialNumber && (
                      <p className="mt-1 text-sm text-red-600">
                        {formErrors.serialNumber}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>

              <motion.div variants={itemVariants}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Manufacturer */}
                  <div>
                    <label
                      htmlFor="manufacturer"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Manufacturer
                    </label>
                    <input
                      type="text"
                      id="manufacturer"
                      name="manufacturer"
                      placeholder="e.g. Leica, Trimble, Sokkia"
                      value={formData.manufacturer}
                      onChange={handleChange}
                      className={inputClasses}
                    />
                  </div>

                  {/* Model */}
                  <div>
                    <label
                      htmlFor="model"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Model
                    </label>
                    <input
                      type="text"
                      id="model"
                      name="model"
                      placeholder="e.g. NA720, LL300"
                      value={formData.model}
                      onChange={handleChange}
                      className={inputClasses}
                    />
                  </div>
                </div>
              </motion.div>

              <motion.div variants={itemVariants}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Last Calibration Date */}
                  <div>
                    <label
                      htmlFor="lastCalibrationDate"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Last Calibration Date
                    </label>
                    <div className={datePickerWrapperClasses}>
                      <DatePicker
                        selected={formData.lastCalibrationDate}
                        onChange={(date) =>
                          handleDateChange(date, 'lastCalibrationDate')
                        }
                        className={
                          formErrors.lastCalibrationDate
                            ? datePickerErrorClasses
                            : datePickerClasses
                        }
                        maxDate={new Date()}
                        placeholderText="Select date"
                        dateFormat="MMMM d, yyyy"
                      />
                      <Calendar className="absolute right-3 top-3 h-5 w-5 text-gray-400" />
                    </div>
                    {formErrors.lastCalibrationDate && (
                      <p className="mt-1 text-sm text-red-600">
                        {formErrors.lastCalibrationDate}
                      </p>
                    )}
                  </div>

                  {/* Next Calibration Date */}
                  <div>
                    <label
                      htmlFor="nextCalibrationDate"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Next Calibration Date
                    </label>
                    <div className={datePickerWrapperClasses}>
                      <DatePicker
                        selected={formData.nextCalibrationDate}
                        onChange={(date) =>
                          handleDateChange(date, 'nextCalibrationDate')
                        }
                        className={
                          formErrors.nextCalibrationDate
                            ? datePickerErrorClasses
                            : datePickerClasses
                        }
                        placeholderText="Select date"
                        dateFormat="MMMM d, yyyy"
                      />
                      <Calendar className="absolute right-3 top-3 h-5 w-5 text-gray-400" />
                    </div>
                    {formErrors.nextCalibrationDate && (
                      <p className="mt-1 text-sm text-red-600">
                        {formErrors.nextCalibrationDate}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>

              <motion.div variants={itemVariants}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Status */}
                  <div>
                    <label
                      htmlFor="status"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Status
                    </label>
                    <select
                      id="status"
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      className={
                        formErrors.status ? errorInputClasses : inputClasses
                      }
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status.value} value={status.value}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                    {formErrors.status && (
                      <p className="mt-1 text-sm text-red-600">
                        {formErrors.status}
                      </p>
                    )}
                  </div>

                  {/* Company */}
                  <div>
                    <label
                      htmlFor="company"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Company <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="company"
                      name="company"
                      placeholder="Your company name"
                      value={formData.company}
                      onChange={handleChange}
                      className={
                        formErrors.company ? errorInputClasses : inputClasses
                      }
                      disabled={user && user.company}
                    />
                    {formErrors.company && (
                      <p className="mt-1 text-sm text-red-600">
                        {formErrors.company}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>

              <motion.div variants={itemVariants}>
                <label
                  htmlFor="notes"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="3"
                  placeholder="Any additional information about the instrument"
                  value={formData.notes}
                  onChange={handleChange}
                  className={inputClasses}
                ></textarea>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="flex flex-col sm:flex-row sm:justify-between gap-4 pt-4"
              >
                <button
                  type="button"
                  onClick={handleSkip}
                  className="w-full sm:w-auto px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                >
                  Skip for now
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto px-6 py-3 bg-yellow-500 rounded-lg text-white font-medium hover:bg-yellow-600 transition-colors flex justify-center items-center disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin mr-2 h-5 w-5" />
                      Saving...
                    </>
                  ) : (
                    'Save & Continue'
                  )}
                </button>
              </motion.div>

              <motion.p
                variants={itemVariants}
                className="text-xs text-gray-500 text-center mt-4"
              >
                Fields marked with <span className="text-red-500">*</span> are
                required
              </motion.p>
            </motion.form>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default InstrumentDetails;
