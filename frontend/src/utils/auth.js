/**
 * Authentication and Authorization Utilities
 *
 * These utilities help ensure proper access control throughout the application
 */

/**
 * Check if a user is an administrator
 * @param {Object} user - The user object from AuthContext
 * @returns {boolean} - True if user is admin, false otherwise
 */
export const isAdmin = (user) => {
  return user && user.role === 'admin';
};

/**
 * Check if a user is a regular owner/customer
 * @param {Object} user - The user object from AuthContext
 * @returns {boolean} - True if user is owner, false otherwise
 */
export const isOwner = (user) => {
  return user && user.role === 'owner';
};

/**
 * Get the appropriate dashboard route based on user role
 * @param {Object} user - The user object from AuthContext
 * @returns {string} - The dashboard route path
 */
export const getDashboardRoute = (user) => {
  if (isAdmin(user)) {
    return '/admin';
  }
  return '/dashboard';
};

/**
 * Check if user has access to custom library (fabrics, styles)
 * @param {Object} user - The user object from AuthContext
 * @returns {boolean} - True if user can access custom library
 */
export const canAccessCustomLibrary = (user) => {
  return user && user.plan_type !== 'Basic';
};

/**
 * Check if user has Pro Plus features
 * @param {Object} user - The user object from AuthContext
 * @returns {boolean} - True if user has Pro Plus plan
 */
export const hasProPlusAccess = (user) => {
  return user && user.plan_type === 'Pro Plus';
};
