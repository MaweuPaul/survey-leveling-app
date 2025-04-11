import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Calendar, UploadCloud } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const InstrumentDetails = ({ onComplete, onSkip }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    type: '',
    manufacturer: '',
    model: '',
    serialNumber: '',
    lastCalibrationDate: '',
    nextCalibrationDate: '',
    calibrationCertificate: {
      number: '',
      issuedBy: '',
      document: null,
    },
    status: 'ACTIVE',
    company: '',
    notes: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [uploadedFile, setUploadedFile] = useState(null);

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

  const validateForm = () => {
    const errors = {};

    if (!formData.type) {
      errors.type = 'Instrument type is required';
    }

    if (!formData.serialNumber) {
      errors.serialNumber = 'Serial number is required';
    }

    if (!formData.company) {
      errors.company = 'Company name is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);

    try {
      // Here you would send the form data to your API
      // const response = await api.post('/instrument-details', formData);

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      if (onComplete) {
        onComplete(formData);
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
            className="space-y-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {/* Instrument Basic Info */}
            <motion.div className="space-y-5" variants={itemVariants}>
              <h2 className="text-lg font-medium text-gray-700">
                Instrument Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Instrument Type */}
                <div>
                  <label className="block text-sm text-gray-500 mb-1">
                    Instrument Type*
                  </label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    className="w-full rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                  >
                    <option value="">Select Type</option>
                    <option value="DIGITAL_LEVEL">Digital Level</option>
                    <option value="AUTO_LEVEL">Auto Level</option>
                    <option value="LASER_LEVEL">Laser Level</option>
                    <option value="OTHER">Other</option>
                  </select>
                  {formErrors.type && (
                    <p className="text-sm text-red-500 mt-1">
                      • {formErrors.type}
                    </p>
                  )}
                </div>

                {/* Company */}
                <div>
                  <label className="block text-sm text-gray-500 mb-1">
                    Company*
                  </label>
                  <Input
                    type="text"
                    name="company"
                    placeholder="Your company name"
                    value={formData.company}
                    onChange={handleChange}
                    className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                  />
                  {formErrors.company && (
                    <p className="text-sm text-red-500 mt-1">
                      • {formErrors.company}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Manufacturer */}
                <div>
                  <label className="block text-sm text-gray-500 mb-1">
                    Manufacturer
                  </label>
                  <Input
                    type="text"
                    name="manufacturer"
                    placeholder="e.g. Leica, Topcon"
                    value={formData.manufacturer}
                    onChange={handleChange}
                    className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                  />
                </div>

                {/* Model */}
                <div>
                  <label className="block text-sm text-gray-500 mb-1">
                    Model
                  </label>
                  <Input
                    type="text"
                    name="model"
                    placeholder="e.g. LS15, AT-B4A"
                    value={formData.model}
                    onChange={handleChange}
                    className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                  />
                </div>
              </div>

              {/* Serial Number */}
              <div>
                <label className="block text-sm text-gray-500 mb-1">
                  Serial Number*
                </label>
                <Input
                  type="text"
                  name="serialNumber"
                  placeholder="Instrument serial number"
                  value={formData.serialNumber}
                  onChange={handleChange}
                  className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                />
                {formErrors.serialNumber && (
                  <p className="text-sm text-red-500 mt-1">
                    • {formErrors.serialNumber}
                  </p>
                )}
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm text-gray-500 mb-1">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="MAINTENANCE">In Maintenance</option>
                  <option value="RETIRED">Retired</option>
                </select>
              </div>
            </motion.div>

            {/* Calibration Info */}
            <motion.div className="space-y-5 pt-4" variants={itemVariants}>
              <h2 className="text-lg font-medium text-gray-700">
                Calibration Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Last Calibration Date */}
                <div>
                  <label className="block text-sm text-gray-500 mb-1">
                    Last Calibration Date
                  </label>
                  <div className="relative">
                    <Input
                      type="date"
                      name="lastCalibrationDate"
                      value={formData.lastCalibrationDate}
                      onChange={handleChange}
                      className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                      <Calendar size={18} />
                    </div>
                  </div>
                </div>

                {/* Next Calibration Date */}
                <div>
                  <label className="block text-sm text-gray-500 mb-1">
                    Next Calibration Date
                  </label>
                  <div className="relative">
                    <Input
                      type="date"
                      name="nextCalibrationDate"
                      value={formData.nextCalibrationDate}
                      onChange={handleChange}
                      className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                      <Calendar size={18} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Certificate Number */}
                <div>
                  <label className="block text-sm text-gray-500 mb-1">
                    Certificate Number
                  </label>
                  <Input
                    type="text"
                    name="calibrationCertificate.number"
                    placeholder="e.g. CAL-2023-004578"
                    value={formData.calibrationCertificate.number}
                    onChange={handleChange}
                    className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                  />
                </div>

                {/* Issued By */}
                <div>
                  <label className="block text-sm text-gray-500 mb-1">
                    Issued By
                  </label>
                  <Input
                    type="text"
                    name="calibrationCertificate.issuedBy"
                    placeholder="e.g. CalibTech Services"
                    value={formData.calibrationCertificate.issuedBy}
                    onChange={handleChange}
                    className="rounded-xl bg-gray-50 border-gray-200 h-12 px-4"
                  />
                </div>
              </div>

              {/* Certificate Upload */}
              <div>
                <label className="block text-sm text-gray-500 mb-1">
                  Calibration Certificate
                </label>
                <div className="flex items-center justify-center w-full">
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl border-gray-300 cursor-pointer bg-gray-50 hover:bg-gray-100">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <UploadCloud className="w-8 h-8 mb-3 text-gray-400" />
                      <p className="mb-2 text-sm text-gray-500">
                        <span className="font-semibold">Click to upload</span>{' '}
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
            <motion.div variants={itemVariants}>
              <label className="block text-sm text-gray-500 mb-1">Notes</label>
              <Textarea
                name="notes"
                placeholder="Any additional information about this instrument"
                value={formData.notes}
                onChange={handleChange}
                className="rounded-xl bg-gray-50 border-gray-200 min-h-32 px-4 py-3"
              />
            </motion.div>

            {/* Action Buttons */}
            <motion.div className="flex gap-3 pt-4" variants={itemVariants}>
              <Button
                type="button"
                onClick={onSkip}
                disabled={loading}
                className="flex-1 bg-white border border-gray-200 text-gray-700 font-medium h-12 rounded-xl hover:bg-gray-50"
              >
                Skip for Now
              </Button>

              <Button
                type="submit"
                disabled={loading}
                className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-black font-medium h-12 rounded-xl"
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  'Save & Continue'
                )}
              </Button>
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
