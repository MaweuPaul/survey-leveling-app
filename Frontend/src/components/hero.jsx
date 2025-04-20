import React from 'react';
import { motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  ArrowRight,
  Check,
  Play,
  Map,
  Building,
  ArrowUpRight,
} from 'lucide-react';

const HeroSection = () => {
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-yellow-400 via-amber-50 to-yellow-100">
      {/* Background decorative elements */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-yellow-400 rounded-full filter blur-3xl opacity-20"></div>
      <div className="absolute bottom-10 right-10 w-56 h-56 bg-yellow-500 rounded-full filter blur-3xl opacity-20"></div>
      <div className="absolute top-40 right-20 w-40 h-40 bg-amber-300 rounded-full filter blur-2xl opacity-20"></div>

      {/* Decorative grid pattern */}
      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>

      {/* Content */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
        <div className="flex flex-col lg:flex-row items-center gap-16">
          {/* Left text content */}
          <div className="lg:w-1/2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
            >
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-yellow-100 border border-yellow-200 mb-6">
                <span className="text-sm font-medium text-yellow-800">
                  New: Rise & Fall Calculations
                </span>
                <ArrowUpRight className="ml-2 h-3.5 w-3.5 text-yellow-800" />
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
                Modern <span className="text-yellow-500">Surveying</span> for
                Modern Teams
              </h1>
              <p className="mt-6 text-lg md:text-xl text-gray-700 max-w-2xl">
                Our complete digital solution helps surveying professionals
                streamline workflows, collaborate effectively, and deliver
                precise results faster than ever before.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row gap-4">
                <NavLink to="/register" className="w-full sm:w-auto">
                  <Button className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-medium text-lg rounded-xl h-14 px-6 sm:px-8 shadow-lg shadow-yellow-500/20 transition-all hover:shadow-xl hover:shadow-yellow-500/30">
                    Get Started Free
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </NavLink>
                <Button
                  variant="outline"
                  className="w-full sm:w-auto text-gray-800 border-gray-300 hover:bg-gray-50 font-medium text-lg rounded-xl h-14 px-6 sm:px-8 flex items-center justify-center transition-all"
                >
                  <Play className="mr-2 h-5 w-5 text-yellow-500" />
                  Watch Demo
                </Button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-gray-600">
                <div className="flex items-center">
                  <div className="bg-green-100 rounded-full p-1 mr-2">
                    <Check className="h-4 w-4 text-green-600" />
                  </div>
                  <span>No credit card required</span>
                </div>
                <div className="flex items-center">
                  <div className="bg-green-100 rounded-full p-1 mr-2">
                    <Check className="h-4 w-4 text-green-600" />
                  </div>
                  <span>Free 14-day trial</span>
                </div>
                <div className="flex items-center">
                  <div className="bg-green-100 rounded-full p-1 mr-2">
                    <Check className="h-4 w-4 text-green-600" />
                  </div>
                  <span>Cancel anytime</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right image content */}
          <div className="lg:w-1/2 relative">
            <motion.div
              className="relative"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.2 }}
            >
              {/* Mockup frame */}
              <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100 p-2">
                <div className="bg-gray-50 rounded-xl overflow-hidden">
                  {/* Browser-like top bar */}
                  <div className="bg-gray-100 h-10 flex items-center px-4 border-b border-gray-200">
                    <div className="flex space-x-2">
                      <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                      <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                      <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                    </div>
                    <div className="ml-4 bg-white rounded-md h-6 w-64"></div>
                  </div>

                  {/* Dashboard image */}
                  <img
                    src="/api/placeholder/800/450"
                    alt="Surveyor Dashboard"
                    className="w-full object-cover"
                  />
                </div>
              </div>

              {/* Decorative elements */}
              <motion.div
                className="absolute -z-10 -top-6 -right-6 w-36 h-36 bg-yellow-500 rounded-full"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5, delay: 0.4 }}
              />
              <motion.div
                className="absolute -z-10 -bottom-4 -left-4 w-28 h-28 bg-yellow-400 rounded-full"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5, delay: 0.5 }}
              />

              {/* Floating elements */}
              <motion.div
                className="absolute top-0 left-0 bg-white p-3 rounded-lg shadow-lg flex items-center gap-2 border border-gray-100"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.7 }}
              >
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <Check className="h-4 w-4 text-green-600" />
                </div>
                <span className="text-sm font-medium">Survey Complete</span>
              </motion.div>

              <motion.div
                className="absolute -top-6 right-28 bg-white p-3 rounded-lg shadow-lg border border-gray-100"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.8 }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <Map className="h-4 w-4 text-blue-600" />
                  </div>
                  <span className="text-sm font-medium">4 sites mapped</span>
                </div>
              </motion.div>

              <motion.div
                className="absolute bottom-12 right-0 bg-white p-3 rounded-lg shadow-lg border border-gray-100"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.9 }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                    <Building className="h-4 w-4 text-purple-600" />
                  </div>
                  <div>
                    <span className="text-sm font-medium block">
                      Team collaboration
                    </span>
                    <span className="text-xs text-green-600">
                      3 members online
                    </span>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Wave SVG divider */}
      <div className="w-full">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1440 200"
          className="w-full"
        >
          <path
            fill="#FFF"
            fillOpacity="1"
            d="M0,160L48,165.3C96,171,192,181,288,176C384,171,480,149,576,128C672,107,768,85,864,96C960,107,1056,149,1152,160C1248,171,1344,149,1392,138.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
          ></path>
        </svg>
      </div>
    </div>
  );
};

export default HeroSection;
