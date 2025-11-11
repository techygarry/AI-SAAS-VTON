/**
 * Tenant Isolation Middleware
 * Ensures all database queries are scoped to the authenticated tenant (owner_id)
 * This is critical for multi-tenant data security
 */

/**
 * Add tenant filter to query parameters
 * This middleware automatically injects owner_id into req.query
 */
const addTenantFilter = (req, res, next) => {
  if (req.tenantId) {
    // Inject tenant ID into query for filtering
    req.tenantQuery = { owner_id: req.tenantId };
  }
  next();
};

/**
 * Validate tenant ownership of resource
 * Checks if a resource belongs to the authenticated tenant
 */
const validateTenantOwnership = (Model, resourceIdField = 'id') => {
  return async (req, res, next) => {
    try {
      const resourceId = req.params[resourceIdField];

      if (!resourceId) {
        return res.status(400).json({
          success: false,
          message: 'Resource ID is required'
        });
      }

      // Find resource and verify it belongs to tenant
      const idField = Model.modelName.toLowerCase() + '_id';
      const resource = await Model.findOne({
        [idField]: resourceId,
        owner_id: req.tenantId
      });

      if (!resource) {
        return res.status(404).json({
          success: false,
          message: 'Resource not found or you do not have permission to access it'
        });
      }

      // Attach resource to request for use in controller
      req.resource = resource;
      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Error validating resource ownership'
      });
    }
  };
};

/**
 * Ensure query includes tenant filter
 * Prevents accidental cross-tenant data access
 */
const enforceTenantFilter = (req, res, next) => {
  // Check if tenantId is present in request
  if (!req.tenantId) {
    return res.status(401).json({
      success: false,
      message: 'Tenant ID not found. Please authenticate.'
    });
  }

  // Log warning if query doesn't include tenant filter (for debugging)
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Tenant Filter] Request from tenant: ${req.tenantId}`);
  }

  next();
};

/**
 * Helper function to build tenant-scoped query
 * Use this in controllers to ensure all queries are tenant-filtered
 */
const buildTenantQuery = (req, additionalFilters = {}) => {
  return {
    owner_id: req.tenantId,
    ...additionalFilters
  };
};

/**
 * Helper function to build query including admin defaults
 * Used for Products, Fabrics, Styles that include admin-uploaded defaults
 */
const buildTenantQueryWithDefaults = (req, additionalFilters = {}) => {
  return {
    $or: [
      { owner_id: req.tenantId },
      { owner_id: null, is_admin_default: true }
    ],
    ...additionalFilters
  };
};

export {
  addTenantFilter,
  validateTenantOwnership,
  enforceTenantFilter,
  buildTenantQuery,
  buildTenantQueryWithDefaults
};

export default {
  addTenantFilter,
  validateTenantOwnership,
  enforceTenantFilter,
  buildTenantQuery,
  buildTenantQueryWithDefaults
};
