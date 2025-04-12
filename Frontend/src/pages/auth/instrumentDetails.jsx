import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Calendar, UploadCloud } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/Hooks/useAuth';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { registerInstrument } from '@/services/intruments';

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
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [uploadedFile, setUploadedFile] = useState(null);

  // Initialize form with user data when available
  const [formData, setFormData] = useState(() => ({
    type: '',
    manufacturer: '',
    model: '',
    serialNumber: '',
    lastCalibrationDate: null,
    nextCalibrationDate: null,
    calibrationCertificate: {
      number: '',
      issuedBy: '',
      document: null,
    },
    status: 'ACTIVE', // Default value from schema
    company: user?.company || '',
    notes: '',
  }));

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
    setFormData((prev) => ({
      ...prev,
      [name]: date,
    }));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadedFile(file);
      setFormData((prev) => ({
        ...prev,
        calibrationCertificate: {
          ...prev.calibrationCertificate,
          document: file.name,
        },
      }));
    }
  };

  // Validate according to schema requirements
  const validateForm = () => {
    const errors = {};

    // Required fields validation based on schema
    if (!formData.type) {
      errors.type = 'Instrument type is required';
    } else if (!INSTRUMENT_TYPES.some((t) => t.value === formData.type)) {
      errors.type = 'Invalid instrument type';
    }

    if (!formData.serialNumber) {
      errors.serialNumber = 'Serial number is required';
    }

    if (!formData.company) {
      errors.company = 'Company name is required';
    }

    if (
      formData.status &&
      !STATUS_OPTIONS.some((s) => s.value === formData.status)
    ) {
      errors.status = 'Invalid status';
    }

    // Date validations
    if (formData.lastCalibrationDate && formData.nextCalibrationDate) {
      if (formData.nextCalibrationDate < formData.lastCalibrationDate) {
        errors.nextCalibrationDate =
          'Next calibration date cannot be before last calibration date';
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isAuthenticated || !user) {
      navigate('/login');
      return;
    }

    if (!validateForm()) return;

    setLoading(true);

    try {
      // Prepare data according to schema structure
      const submitData = {
        ...formData,
        // Format dates for MongoDB if they exist
        lastCalibrationDate: formData.lastCalibrationDate
          ? formData.lastCalibrationDate.toISOString()
          : undefined,
        nextCalibrationDate: formData.nextCalibrationDate
          ? formData.nextCalibrationDate.toISOString()
          : undefined,
      };

      console.log('Submitting instrument details:', submitData);

      const response = await registerInstrument(submitData);

      if (onComplete) {
        onComplete(submitData);
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('Error saving instrument details:', error);
    } finally {
      setLoading(false);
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
        transition={{ duration: 0.6 }}
      >
        <div className="p-8 md:p-10">
          <motion.div
            className="mb-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            {renderUserInfo()}

            <div className="flex items-center mb-2">
              <div className="w-8 h-8 rounded-full bg-yellow-400 flex items-center justify-center text-black font-medium mr-3">
                2
              </div>
              <h1 className="text-2xl font-semibold text-gray-800">
                Add Your Instrument Details
              </h1>
            </div>
            <p className="text-gray-500">
              This step is optional. You can add your instrument details now or
              later.
            </p>
          </motion.div>

          <motion.form
            onSubmit={handleSubmit}
            className="space-y-8"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {/* Instrument Basic Info */}
            <motion.div
              className="p-6 bg-gray-50 rounded-xl border border-gray-200"
              variants={itemVariants}
            >
              <h2 className="text-lg font-semibold text-gray-800 mb-5 flex items-center">
                <span className="w-6 h-6 rounded-full bg-yellow-400 text-black font-medium mr-2 flex items-center justify-center">
                  1
                </span>
                Instrument Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* Instrument Type - Using enum values from schema */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Instrument Type*
                  </label>
                  <select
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
                    <p className="text-sm text-red-500 mt-1">
                      • {formErrors.type}
                    </p>
                  )}
                </div>

                {/* Company */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Company*
                  </label>
                  <input
                    type="text"
                    name="company"
                    placeholder="Your company name"
                    value={formData.company}
                    onChange={handleChange}
                    className={
                      formErrors.company ? errorInputClasses : inputClasses
                    }
                  />
                  {formErrors.company && (
                    <p className="text-sm text-red-500 mt-1">
                      • {formErrors.company}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* Manufacturer */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Manufacturer
                  </label>
                  <input
                    type="text"
                    name="manufacturer"
                    placeholder="e.g. Leica, Topcon"
                    value={formData.manufacturer}
                    onChange={handleChange}
                    className={inputClasses}
                  />
                </div>

                {/* Model */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Model
                  </label>
                  <input
                    type="text"
                    name="model"
                    placeholder="e.g. LS15, AT-B4A"
                    value={formData.model}
                    onChange={handleChange}
                    className={inputClasses}
                  />
                </div>
              </div>

              {/* Serial Number */}
              <div className="mb-6">
                <label className="block text-gray-700 mb-2 font-medium">
                  Serial Number*
                </label>
                <input
                  type="text"
                  name="serialNumber"
                  placeholder="Instrument serial number"
                  value={formData.serialNumber}
                  onChange={handleChange}
                  className={
                    formErrors.serialNumber ? errorInputClasses : inputClasses
                  }
                />
                {formErrors.serialNumber && (
                  <p className="text-sm text-red-500 mt-1">
                    • Serial number is required
                  </p>
                )}
              </div>

              {/* Status - Using enum values from schema */}
              <div>
                <label className="block text-gray-700 mb-2 font-medium">
                  Status
                </label>
                <select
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
                  <p className="text-sm text-red-500 mt-1">
                    • {formErrors.status}
                  </p>
                )}
              </div>
            </motion.div>

            {/* Calibration Info */}
            <motion.div
              className="p-6 bg-gray-50 rounded-xl border border-gray-200"
              variants={itemVariants}
            >
              <h2 className="text-lg font-semibold text-gray-800 mb-5 flex items-center">
                <span className="w-6 h-6 rounded-full bg-yellow-400 text-black font-medium mr-2 flex items-center justify-center">
                  2
                </span>
                Calibration Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* Last Calibration Date with DatePicker */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Last Calibration Date
                  </label>
                  <div className={datePickerWrapperClasses}>
                    <DatePicker
                      selected={formData.lastCalibrationDate}
                      onChange={(date) =>
                        handleDateChange(date, 'lastCalibrationDate')
                      }
                      placeholderText="mm/dd/yyyy"
                      className={datePickerClasses}
                      dateFormat="MM/dd/yyyy"
                      isClearable
                      showMonthDropdown
                      showYearDropdown
                      dropdownMode="select"
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 pointer-events-none">
                      <Calendar size={18} />
                    </div>
                  </div>
                </div>

                {/* Next Calibration Date with DatePicker */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Next Calibration Date
                  </label>
                  <div className={datePickerWrapperClasses}>
                    <DatePicker
                      selected={formData.nextCalibrationDate}
                      onChange={(date) =>
                        handleDateChange(date, 'nextCalibrationDate')
                      }
                      placeholderText="mm/dd/yyyy"
                      className={
                        formErrors.nextCalibrationDate
                          ? datePickerErrorClasses
                          : datePickerClasses
                      }
                      dateFormat="MM/dd/yyyy"
                      isClearable
                      showMonthDropdown
                      showYearDropdown
                      dropdownMode="select"
                      minDate={formData.lastCalibrationDate} // Can't be before last calibration date
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 pointer-events-none">
                      <Calendar size={18} />
                    </div>
                  </div>
                  {formErrors.nextCalibrationDate && (
                    <p className="text-sm text-red-500 mt-1">
                      • {formErrors.nextCalibrationDate}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* Certificate Number */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Certificate Number
                  </label>
                  <input
                    type="text"
                    name="calibrationCertificate.number"
                    placeholder="e.g. CAL-2023-004578"
                    value={formData.calibrationCertificate.number}
                    onChange={handleChange}
                    className={inputClasses}
                  />
                </div>

                {/* Issued By */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Issued By
                  </label>
                  <input
                    type="text"
                    name="calibrationCertificate.issuedBy"
                    placeholder="e.g. CalibTech Services"
                    value={formData.calibrationCertificate.issuedBy}
                    onChange={handleChange}
                    className={inputClasses}
                  />
                </div>
              </div>

              {/* Certificate Upload */}
              <div>
                <label className="block text-gray-700 mb-2 font-medium">
                  Calibration Certificate
                </label>
                <div className="flex items-center justify-center w-full">
                  <label className="flex flex-col items-center justify-center w-full h-32 border border-dashed border-gray-300 rounded-lg cursor-pointer bg-white hover:bg-gray-50">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <UploadCloud className="w-8 h-8 mb-3 text-gray-400" />
                      <p className="mb-2 text-sm text-gray-500">
                        <span className="font-semibold text-yellow-500">
                          Click to upload
                        </span>{' '}
                        or drag and drop
                      </p>
                      <p className="text-xs text-gray-500">
                        PDF, JPG or PNG (MAX. 5MB)
                      </p>
                    </div>
                    <input
                      type="file"
                      className="hidden"
                      onChange={handleFileUpload}
                      accept=".pdf,.jpg,.jpeg,.png"
                    />
                  </label>
                </div>
                {uploadedFile && (
                  <p className="text-sm text-green-600 mt-2">
                    ✓ {uploadedFile.name}
                  </p>
                )}
              </div>
            </motion.div>

            {/* Notes */}
            <motion.div
              className="p-6 bg-gray-50 rounded-xl border border-gray-200"
              variants={itemVariants}
            >
              <label className="block text-gray-700 mb-2 font-medium">
                Notes
              </label>
              <textarea
                name="notes"
                placeholder="Any additional information about this instrument"
                value={formData.notes}
                onChange={handleChange}
                className={inputClasses + ' min-h-[120px] resize-y'}
                rows={4}
              />
            </motion.div>

            {/* Action Buttons */}
            <motion.div className="flex gap-4 pt-4" variants={itemVariants}>
              <button
                type="button"
                onClick={onSkip}
                disabled={loading}
                className="flex-1 bg-white border border-gray-200 text-gray-700 font-medium py-3 px-4 rounded-xl hover:bg-gray-50"
              >
                Skip for Now
              </button>

              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-black font-medium py-3 px-4 rounded-xl"
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin mx-auto" />
                ) : (
                  'Save & Continue'
                )}
              </button>
            </motion.div>
          </motion.form>

          <motion.div
            className="mt-8 flex justify-center"
            variants={itemVariants}
          >
            <div className="flex space-x-2">
              <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
              <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
              <div className="w-2 h-2 rounded-full bg-gray-300"></div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default InstrumentDetails;
