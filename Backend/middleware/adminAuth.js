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
