import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/**
 * Protect routes - Verify JWT token and attach user to request
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Check if token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from token (exclude password)
      const user = await User.findOne({ user_id: decoded.user_id }).select('-password');

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not found'
        });
      }

      // Check if account is active
      if (user.status !== 'Active') {
        return res.status(403).json({
          success: false,
          message: 'Your account is not active. Please contact support.'
        });
      }

      // Attach user and tenant ID to request
      req.user = user;
      req.tenantId = user.owner_id; // Critical for tenant isolation
      req.userId = user.user_id;

      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token failed'
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error in authentication'
    });
  }
};

/**
 * Restrict to specific roles
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action'
      });
    }
    next();
  };
};

/**
 * Check if user has required plan
 */
const requirePlan = (...plans) => {
  return (req, res, next) => {
    if (!plans.includes(req.user.plan_type)) {
      return res.status(403).json({
        success: false,
        message: `This feature requires ${plans.join(' or ')} plan`
      });
    }
    next();
  };
};

/**
 * Check if user has sufficient credits
 */
const checkCredits = (creditsRequired = 1) => {
  return (req, res, next) => {
    if (req.user.credits_remaining < creditsRequired) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient credits. Please purchase top-up credits.',
        credits_remaining: req.user.credits_remaining
      });
    }
    next();
  };
};

/**
 * Generate JWT token
 */
const generateToken = (userId, ownerId) => {
  return jwt.sign(
    { user_id: userId, owner_id: ownerId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '30d' }
  );
};

export { protect, restrictTo, requirePlan, checkCredits, generateToken };
export default { protect, restrictTo, requirePlan, checkCredits, generateToken };
