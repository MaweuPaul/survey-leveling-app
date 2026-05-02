/**
 * Global error handling middleware.
 * Catches Mongoose validation errors, duplicate key errors,
 * and generic server errors.
 *
 * @param {Error} err - the error object
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next middleware
 */
export const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  // Mongoose validation error — return field-level messages
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation Error',
      errors: Object.values(err.errors).map((error) => error.message),
    });
  }

  // MongoDB duplicate key error (e.g. unique index violation)
  if (err.code === 11000) {
    return res.status(400).json({
      message: 'Duplicate Key Error',
      error: Object.keys(err.keyValue).map((key) => `${key} already exists`),
    });
  }

  // Generic server error — hide details in production
  res.status(500).json({
    message: 'Internal Server Error',
    error:
      process.env.NODE_ENV === 'development'
        ? err.message
        : 'Something went wrong',
  });
};
