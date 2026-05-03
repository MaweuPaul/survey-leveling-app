import rateLimit from 'express-rate-limit';

/** Rate limiter for login attempts — 10 attempts per 15 minutes. */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  message: {
    success: false,
    message: 'Too many login attempts, please try again after 15 minutes',
  },
});

/** General API rate limiter — 100 requests per hour per IP. */
export const apiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after an hour',
  },
});

/** Rate limiter for logout attempts — 5 attempts per 15 minutes. */
export const logoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: 'Too many logout attempts. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
