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
 * Check if a value is a valid MongoDB ObjectId.
 *
 * mongoose.Types.ObjectId.isValid() alone is not enough here: BSON also
 * accepts plain numbers and treats any 12-character string as convertible,
 * so it returns true for inputs like 123 that are not real ObjectIds. This
 * restricts it to actual ObjectId instances or 24-character hex strings.
 *
 * @param {*} id - value to validate
 * @returns {boolean}
 */
export const isValidObjectId = (id) => {
  if (id instanceof mongoose.Types.ObjectId) {
    return true;
  }
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);
};
