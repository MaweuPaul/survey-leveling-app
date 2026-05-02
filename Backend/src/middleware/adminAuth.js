/**
 * Admin-only authorization middleware.
 * Must be used after the auth middleware (requires req.userRole).
 * Returns 403 if the user is not an admin.
 *
 * @param {Object} req - Express request (req.userRole must be set by auth middleware)
 * @param {Object} res - Express response
 * @param {Function} next - Express next middleware
 */
export const adminAuth = (req, res, next) => {
  try {
    if (!req.userRole || req.userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Admin privileges required',
      });
    }

    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Authorization error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
