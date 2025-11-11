import { body, param, query, validationResult } from 'express-validator';

/**
 * Middleware to handle validation errors
 */
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((err) => ({
        field: err.path || err.param,
        message: err.msg,
      })),
    });
  }

  next();
};

/**
 * Auth Validation Rules
 */
export const validateSignup = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 100 }).withMessage('Name must be between 2-100 characters'),

  body('business_name').trim().notEmpty().withMessage('Business name is required').isLength({ min: 2, max: 150 }).withMessage('Business name must be between 2-150 characters'),

  body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Please provide a valid email').normalizeEmail(),

  body('password').trim().notEmpty().withMessage('Password is required').isLength({ min: 8 }).withMessage('Password must be at least 8 characters long'),

  body('phone').trim().notEmpty().withMessage('Phone number is required').isMobilePhone().withMessage('Please provide a valid phone number'),

  body('plan_type').notEmpty().withMessage('Plan type is required').isIn(['Basic', 'Pro', 'Pro Plus']).withMessage('Invalid plan type'),

  body('gst_tax_id').optional().trim(),

  handleValidationErrors,
];

export const validateLogin = [
  body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Please provide a valid email').normalizeEmail(),

  body('password').trim().notEmpty().withMessage('Password is required'),

  handleValidationErrors,
];

export const validateForgotPassword = [
  body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Please provide a valid email').normalizeEmail(),

  handleValidationErrors,
];

export const validateResetPassword = [
  param('token').notEmpty().withMessage('Reset token is required'),

  body('password').trim().notEmpty().withMessage('Password is required').isLength({ min: 8 }).withMessage('Password must be at least 8 characters long'),

  handleValidationErrors,
];

/**
 * User Profile Validation
 */
export const validateProfileUpdate = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2-100 characters'),

  body('business_name').optional().trim().isLength({ min: 2, max: 150 }).withMessage('Business name must be between 2-150 characters'),

  body('instagram_link').optional().trim().isURL().withMessage('Please provide a valid URL'),

  handleValidationErrors,
];

export const validateChangePassword = [
  body('current_password').trim().notEmpty().withMessage('Current password is required'),

  body('new_password').trim().notEmpty().withMessage('New password is required').isLength({ min: 8 }).withMessage('New password must be at least 8 characters long'),

  handleValidationErrors,
];

/**
 * Library Resource Validation (Products, Fabrics, Styles)
 */
export const validateLibraryItem = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 100 }).withMessage('Name must be between 2-100 characters'),

  body('category').notEmpty().withMessage('Category is required').isIn(['Suits', 'Blazers', 'Baskets', 'Kurtas']).withMessage('Invalid category'),

  handleValidationErrors,
];

export const validateLibraryItemUpdate = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2-100 characters'),

  body('category').optional().isIn(['Suits', 'Blazers', 'Baskets', 'Kurtas']).withMessage('Invalid category'),

  handleValidationErrors,
];

/**
 * Customer Validation
 */
export const validateCustomer = [
  body('name').trim().notEmpty().withMessage('Customer name is required').isLength({ min: 2, max: 100 }).withMessage('Name must be between 2-100 characters'),

  body('phone').trim().notEmpty().withMessage('Phone number is required').isMobilePhone().withMessage('Please provide a valid phone number'),

  handleValidationErrors,
];

export const validateCustomerUpdate = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2-100 characters'),

  body('phone').optional().trim().isMobilePhone().withMessage('Please provide a valid phone number'),

  handleValidationErrors,
];

/**
 * Generation Validation
 */
export const validateGeneration = [
  body('customer_photo_base64').notEmpty().withMessage('Customer photo is required'),

  body('product_id').if(body('fabric_id').not().exists()).notEmpty().withMessage('Product ID is required for Basic plan'),

  body('fabric_id').if(body('product_id').not().exists()).notEmpty().withMessage('Fabric ID is required for Pro/Pro Plus plans'),

  body('style_id').if(body('product_id').not().exists()).notEmpty().withMessage('Style ID is required for Pro/Pro Plus plans'),

  body('customer_name').optional().trim().isLength({ max: 100 }).withMessage('Customer name too long'),

  body('customer_phone').optional().trim().isMobilePhone().withMessage('Invalid phone number'),

  handleValidationErrors,
];

/**
 * Subscription Validation
 */
export const validateSubscriptionCreate = [
  body('plan_type').notEmpty().withMessage('Plan type is required').isIn(['Basic', 'Pro', 'Pro Plus']).withMessage('Invalid plan type'),

  handleValidationErrors,
];

export const validateSubscriptionChange = [
  body('new_plan_type').notEmpty().withMessage('New plan type is required').isIn(['Basic', 'Pro', 'Pro Plus']).withMessage('Invalid plan type'),

  handleValidationErrors,
];

export const validateTopUpPurchase = [
  body('credits').notEmpty().withMessage('Credits are required').isInt({ min: 1 }).withMessage('Credits must be a positive integer').isIn([50, 100]).withMessage('Invalid credit package. Available: 50, 100'),

  handleValidationErrors,
];

/**
 * WhatsApp Sharing Validation
 */
export const validateWhatsAppShare = [
  body('generation_id').notEmpty().withMessage('Generation ID is required').isUUID().withMessage('Invalid generation ID'),

  body('phone_number').optional().trim().isMobilePhone().withMessage('Invalid phone number'),

  body('custom_message').optional().trim().isLength({ max: 1000 }).withMessage('Message too long (max 1000 characters)'),

  handleValidationErrors,
];

/**
 * Pagination Validation
 */
export const validatePagination = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),

  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1-100'),

  handleValidationErrors,
];

/**
 * Admin Validation
 */
export const validateAdminCreditAdjustment = [
  body('credits_to_add').notEmpty().withMessage('Credits amount is required').isInt().withMessage('Credits must be an integer'),

  body('reason').optional().trim().isLength({ max: 500 }).withMessage('Reason too long'),

  handleValidationErrors,
];

export const validateAdminPlanChange = [
  body('new_plan_type').notEmpty().withMessage('New plan type is required').isIn(['Basic', 'Pro', 'Pro Plus']).withMessage('Invalid plan type'),

  handleValidationErrors,
];

export const validateAdminStatusChange = [
  body('status').notEmpty().withMessage('Status is required').isIn(['Active', 'Paused', 'Deleted']).withMessage('Invalid status'),

  handleValidationErrors,
];

/**
 * ID Parameter Validation
 */
export const validateUUID = (paramName = 'id') => [
  param(paramName).notEmpty().withMessage(`${paramName} is required`).isUUID().withMessage(`Invalid ${paramName} format`),

  handleValidationErrors,
];

export default {
  handleValidationErrors,
  validateSignup,
  validateLogin,
  validateForgotPassword,
  validateResetPassword,
  validateProfileUpdate,
  validateChangePassword,
  validateLibraryItem,
  validateLibraryItemUpdate,
  validateCustomer,
  validateCustomerUpdate,
  validateGeneration,
  validateSubscriptionCreate,
  validateSubscriptionChange,
  validateTopUpPurchase,
  validateWhatsAppShare,
  validatePagination,
  validateAdminCreditAdjustment,
  validateAdminPlanChange,
  validateAdminStatusChange,
  validateUUID,
};
