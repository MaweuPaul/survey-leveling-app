import mongoose from 'mongoose';

/**
 * Check if a user has access to a specific instrument.
 *
 * Access rules:
 *  - Admin: access to all instruments
 *  - Surveyor: access to instruments from their company (case-insensitive)
 *  - Other roles: only instruments they created
 *
 * @param {Object} user - user object with { id, role, company }
 * @param {Object} instrument - instrument document with { company, createdBy }
 * @returns {boolean} true if the user can access the instrument
 */
export const hasInstrumentAccess = (user, instrument) => {
  if (user.role === 'admin') {
    return true;
  }

  if (user.role === 'surveyor') {
    const userCompany = (user.company || '').toLowerCase();
    const instrumentCompany = (instrument.company || '').toLowerCase();
    return userCompany === instrumentCompany;
  }

  // Fall back to creator-only access
  const instrumentCreatorId = instrument.createdBy?._id || instrument.createdBy;
  const userIdStr = user.id.toString();
  const creatorIdStr = instrumentCreatorId.toString();

  return userIdStr === creatorIdStr;
};

/**
 * Build a MongoDB query filter that restricts results based on user role.
 * Admins see everything, surveyors see their company's instruments,
 * others only see what they created.
 *
 * @param {Object} user - user object with { id, role, company }
 * @returns {Object} MongoDB filter object to use in .find() queries
 */
export const buildInstrumentAccessFilter = (user) => {
  const filter = {};

  if (user.role !== 'admin') {
    if (user.role === 'surveyor' && user.company) {
      filter.company = new RegExp('^' + user.company + '$', 'i');
    } else {
      filter.createdBy = user.id;
    }
  }

  return filter;
};

/**
 * Check if a string is a valid MongoDB ObjectId.
 *
 * @param {string} id - ID string to validate
 * @returns {boolean}
 */
export const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);
