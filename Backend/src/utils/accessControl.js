/**
 * Access Control Utilities
 *
 * This file contains utility functions for handling access control across the application.
 * These functions help determine if a user has permission to access, modify, or delete resources.
 */

import mongoose from 'mongoose';

/**
 * Check if a user has access to an instrument
 *
 * Access rules:
 * - Admin users have access to all instruments
 * - Surveyors can access instruments from their company
 * - Other users can only access instruments they created
 *
 * @param {Object} user - User object with id, role, and company properties
 * @param {Object} instrument - Instrument object with company and createdBy properties
 * @returns {boolean} - Whether the user has access to the instrument
 */
export const hasInstrumentAccess = (user, instrument) => {
  // Admin has access to all instruments
  if (user.role === 'admin') {
    return true;
  }

  // Surveyors can access instruments from their company
  if (user.role === 'surveyor') {
    const userCompany = (user.company || '').toLowerCase();
    const instrumentCompany = (instrument.company || '').toLowerCase();
    return userCompany === instrumentCompany;
  }

  // Other users can only access instruments they created
  const instrumentCreatorId = instrument.createdBy?._id || instrument.createdBy;
  const userIdStr = user.id.toString();
  const creatorIdStr = instrumentCreatorId.toString();

  return userIdStr === creatorIdStr;
};

/**
 * Build a MongoDB query filter based on user role for instrument access
 *
 * @param {Object} user - User object with id, role, and company properties
 * @returns {Object} - MongoDB query filter object
 */
export const buildInstrumentAccessFilter = (user) => {
  const filter = {};

  if (user.role !== 'admin') {
    if (user.role === 'surveyor' && user.company) {
      // Case-insensitive exact match for company
      filter.company = new RegExp('^' + user.company + '$', 'i');
    } else {
      // Filter by creator
      filter.createdBy = user.id;
    }
  }

  return filter;
};

/**
 * Check if a string is a valid MongoDB ObjectId
 *
 * @param {string} id - ID to validate
 * @returns {boolean} - Whether the ID is a valid ObjectId
 */
export const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);
