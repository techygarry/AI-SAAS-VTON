import rateLimit from 'express-rate-limit';

/**
 * General API Rate Limiter
 * Applies to all API routes
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes',
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: (req) => {
    // Skip rate limiting for admin users
    if (req.user && req.user.role === 'admin') {
      return true;
    }
    return false;
  },
});

/**
 * Strict Rate Limiter for Authentication Routes
 * Prevents brute force attacks
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 login/signup requests per windowMs
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again after 15 minutes',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful requests
});

/**
 * Password Reset Rate Limiter
 * Prevents abuse of password reset functionality
 */
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // Limit each IP to 3 password reset requests per hour
  message: {
    success: false,
    message: 'Too many password reset attempts, please try again after 1 hour',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * AI Generation Rate Limiter
 * Prevents abuse of AI generation endpoint
 */
export const generationLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // Limit each IP to 5 generations per minute
  message: {
    success: false,
    message: 'Too many generation requests. Please wait a moment before trying again.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip for Pro Plus users (give them higher limits)
    if (req.user && req.user.plan_type === 'Pro Plus') {
      return false; // Still apply, but could have separate limiter
    }
    return false;
  },
});

/**
 * Pro Plus Generation Rate Limiter
 * Higher limits for Pro Plus users
 */
export const proPlusGenerationLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // Pro Plus users get 10 generations per minute
  message: {
    success: false,
    message: 'Too many generation requests. Please wait a moment before trying again.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Only apply to Pro Plus users
    if (req.user && req.user.plan_type === 'Pro Plus') {
      return false; // Apply this limiter
    }
    return true; // Skip for non-Pro Plus
  },
});

/**
 * File Upload Rate Limiter
 * Prevents abuse of file upload endpoints
 */
export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // Limit each IP to 50 uploads per 15 minutes
  message: {
    success: false,
    message: 'Too many uploads, please try again later',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Payment/Subscription Rate Limiter
 * Prevents rapid subscription changes or payment attempts
 */
export const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 payment/subscription requests per 15 minutes
  message: {
    success: false,
    message: 'Too many payment requests, please try again later',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Webhook Rate Limiter
 * Protects webhook endpoints
 */
export const webhookLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // Allow 100 webhook calls per minute (Stripe can send many)
  message: {
    success: false,
    message: 'Too many webhook requests',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Admin Operations Rate Limiter
 * Protects admin endpoints from abuse
 */
export const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Higher limit for admin operations
  message: {
    success: false,
    message: 'Too many admin requests',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * WhatsApp Share Rate Limiter (Pro Plus only)
 * Prevents spam via WhatsApp sharing
 */
export const whatsappShareLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // Limit to 50 WhatsApp shares per hour
  message: {
    success: false,
    message: 'Too many WhatsApp share requests. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Dynamic Rate Limiter based on user plan
 * Can be used to apply different limits based on subscription tier
 */
export const createDynamicLimiter = () => {
  return rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: async (req) => {
      // Determine limit based on user's plan
      if (!req.user) return 5; // Not authenticated

      switch (req.user.plan_type) {
        case 'Basic':
          return 5; // 5 requests per minute
        case 'Pro':
          return 10; // 10 requests per minute
        case 'Pro Plus':
          return 20; // 20 requests per minute
        default:
          return 5;
      }
    },
    message: {
      success: false,
      message: 'Rate limit exceeded for your plan',
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // Always apply, never skip
      return false;
    },
  });
};

/**
 * Wrap a limiter so it can be toggled via env var at request time.
 * If process.env[flag] === 'false' or '0' or global RATE_LIMIT_ENABLED === 'false',
 * the limiter is skipped (no-op).
 */
export const maybeLimiter = (flag, limiter) => {
  return (req, res, next) => {
    const globalOn = process.env.RATE_LIMIT_ENABLED !== 'false' && process.env.RATE_LIMIT_ENABLED !== '0';
    const localOn = !flag || (process.env[flag] !== 'false' && process.env[flag] !== '0');
    if (globalOn && localOn) {
      return limiter(req, res, next);
    }
    return next();
  };
};

export default {
  apiLimiter,
  authLimiter,
  passwordResetLimiter,
  generationLimiter,
  proPlusGenerationLimiter,
  uploadLimiter,
  paymentLimiter,
  webhookLimiter,
  adminLimiter,
  whatsappShareLimiter,
  createDynamicLimiter,
  maybeLimiter,
};
