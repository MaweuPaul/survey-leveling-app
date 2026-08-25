import React from 'react';
import { motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';

const surveyRows = [
  {
    project: 'Site Access Road',
    id: '7C2A19',
    date: '12 Jun',
    method: 'Rise & Fall',
    status: 'Completed',
  },
  {
    project: 'Drainage Realignment',
    id: 'F0913B',
    date: '08 Jun',
    method: 'Height of Collimation',
    status: 'Completed',
  },
  {
    project: 'Boundary Resurvey',
    id: '4491DE',
    date: '02 Jun',
    method: 'Rise & Fall',
    status: 'Draft',
  },
];

const HeroSection = () => {
  return (
    <div className="bg-[#faf7f0]">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-14 lg:pt-16 pb-20">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-14 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-1.5 bg-white border border-gray-200 rounded-full pl-3 pr-4 py-1.5 text-xs text-gray-600 mb-7 shadow-sm">
              <span className="h-1.5 w-1.5 bg-yellow-400 rounded-full" />
              Levelling &amp; traverse calculations
            </div>

            <h1 className="font-display text-[2.75rem] sm:text-6xl lg:text-[4.5rem] font-medium text-gray-900 leading-[1.05] tracking-tight">
              Field readings in,{' '}
              <span className="relative inline-block whitespace-nowrap">
                <span className="relative z-10">checked results</span>
                <span className="absolute inset-x-0 bottom-1 h-[0.4em] bg-yellow-300/70 -z-0 -rotate-1" />
              </span>{' '}
              out.
            </h1>

            <p className="mt-7 text-lg text-gray-600 max-w-lg leading-relaxed">
              Surveyor reduces levels and checks closing error for Height of
              Collimation and Rise &amp; Fall runs, and applies Compass or
              Transit adjustment to traverses, organized by project.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-5">
              <NavLink to="/register">
                <Button className="bg-gray-900 hover:bg-black text-white font-medium text-base rounded-full h-13 pl-6 pr-2 py-2 group">
                  Get Started Free
                  <span className="ml-3 bg-yellow-400 group-hover:bg-yellow-300 rounded-full h-8 w-8 flex items-center justify-center transition-colors">
                    <ArrowUpRight className="h-4 w-4 text-black" />
                  </span>
                </Button>
              </NavLink>
              <NavLink
                to="/login"
                className="text-gray-700 hover:text-gray-900 font-medium underline-offset-4 hover:underline"
              >
                Log in
              </NavLink>
            </div>
          </motion.div>

          {/* Photography — circular crop with a floating readout card */}
          <motion.div
            className="relative mx-auto w-full max-w-sm lg:max-w-none"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15 }}
          >
            <div className="relative aspect-square rounded-full overflow-hidden shadow-xl ring-1 ring-black/5">
              <img
                src="https://images.unsplash.com/photo-1545186070-de624ed19875?w=900&q=80&fm=jpg&fit=crop"
                alt="Dumpy level surveying instrument"
                className="w-full h-full object-cover"
              />
            </div>

            <motion.div
              className="absolute -bottom-5 -left-4 sm:-left-8 bg-white rounded-2xl shadow-lg p-4 flex items-center gap-3 max-w-[220px]"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.55 }}
            >
              <div className="bg-yellow-100 rounded-full h-9 w-9 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="h-4.5 w-4.5 text-yellow-700" />
              </div>
              <div>
                <p className="text-xs text-gray-500 leading-tight">
                  Traverse precision
                </p>
                <p className="text-sm font-semibold text-gray-900 font-mono">
                  1 : 32,600
                </p>
              </div>
            </motion.div>

            <motion.div
              className="absolute -top-4 -right-2 sm:-right-6 bg-gray-900 text-white rounded-xl shadow-lg px-3.5 py-2.5"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.7 }}
            >
              <p className="text-[10px] text-gray-400 uppercase tracking-wide">
                Closing error
              </p>
              <p className="text-sm font-semibold font-mono">0.006 m</p>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Product panel */}
      <motion.div
        className="relative border-t border-gray-200 bg-white overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6 }}
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(#00000008 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />
        <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-mono text-gray-400 uppercase tracking-wider">
              Level Surveys
            </span>
            <span className="text-xs font-mono text-gray-300">
              surveyor.app/level
            </span>
          </div>
          <div className="divide-y divide-gray-100">
            {surveyRows.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between py-3.5 text-sm"
              >
                <div className="flex items-baseline gap-3">
                  <span className="font-medium text-gray-900">
                    {row.project}
                  </span>
                  <span className="font-mono text-xs text-gray-400">
                    #{row.id}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-gray-500 text-xs hidden sm:inline">
                    {row.method}
                  </span>
                  <span className="text-gray-400 text-xs font-mono hidden md:inline">
                    {row.date}
                  </span>
                  <span
                    className={`text-xs font-medium rounded-full px-2.5 py-1 ${
                      row.status === 'Completed'
                        ? 'bg-green-50 text-green-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {row.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default HeroSection;
