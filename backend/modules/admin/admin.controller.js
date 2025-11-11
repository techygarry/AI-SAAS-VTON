import User from '../../models/User.js';
import Product from '../../models/Product.js';
import Fabric from '../../models/Fabric.js';
import Style from '../../models/Style.js';
import Generation from '../../models/Generation.js';
import Invoice from '../../models/Invoice.js';
import Payment from '../../models/Payment.js';
import AdminActionLog from '../../models/AdminActionLog.js';
import { uploadImage } from '../../config/localStorage.js';
import { v4 as uuidv4 } from 'uuid';

// Log admin action
const logAdminAction = async (adminUserId, targetOwnerId, actionType, details, metadata = {}) => {
  await AdminActionLog.create({
    log_id: uuidv4(),
    admin_user_id: adminUserId,
    target_owner_id: targetOwnerId,
    action_type: actionType,
    details,
    metadata
  });
};

/**
 * @desc    Get all owners
 * @route   GET /api/admin/owners
 * @access  Admin only
 */
export const getOwners = async (req, res) => {
  try {
    const { status, plan_type, search } = req.query;

    const query = {
      role: 'owner',
      ...(status && { status }),
      ...(plan_type && { plan_type }),
      ...(search && {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { business_name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ]
      })
    };

    const owners = await User.find(query).select('-password').sort('-createdAt');

    res.status(200).json({
      success: true,
      count: owners.length,
      owners
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching owners'
    });
  }
};

/**
 * @desc    Get single owner details
 * @route   GET /api/admin/owners/:id
 * @access  Admin only
 */
export const getOwner = async (req, res) => {
  try {
    const owner = await User.findOne({ owner_id: req.params.id, role: 'owner' }).select('-password');

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: 'Owner not found'
      });
    }

    // Get generation stats
    const totalGenerations = await Generation.countDocuments({ owner_id: req.params.id });
    const thisMonthGenerations = await Generation.countDocuments({
      owner_id: req.params.id,
      createdAt: { $gte: new Date(new Date().setDate(1)) }
    });

    res.status(200).json({
      success: true,
      owner,
      stats: {
        total_generations: totalGenerations,
        this_month_generations: thisMonthGenerations
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching owner'
    });
  }
};

/**
 * @desc    Adjust owner credits
 * @route   PATCH /api/admin/owners/:id/credits
 * @access  Admin only
 */
export const adjustCredits = async (req, res) => {
  try {
    const { credits, action } = req.body; // action: 'add', 'subtract', 'set'

    if (!credits || !action) {
      return res.status(400).json({
        success: false,
        message: 'Please provide credits and action'
      });
    }

    const owner = await User.findOne({ owner_id: req.params.id, role: 'owner' });

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: 'Owner not found'
      });
    }

    const oldCredits = owner.credits_remaining;

    if (action === 'add') {
      owner.credits_remaining += credits;
    } else if (action === 'subtract') {
      owner.credits_remaining = Math.max(0, owner.credits_remaining - credits);
    } else if (action === 'set') {
      owner.credits_remaining = credits;
    }

    await owner.save();

    // Log action
    await logAdminAction(
      req.userId,
      owner.owner_id,
      'Credit Adjustment',
      `${action} ${credits} credits (${oldCredits} -> ${owner.credits_remaining})`,
      { action, credits, old_credits: oldCredits, new_credits: owner.credits_remaining }
    );

    res.status(200).json({
      success: true,
      message: 'Credits adjusted successfully',
      owner: owner.toPublicJSON()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adjusting credits'
    });
  }
};

/**
 * @desc    Change owner plan
 * @route   PATCH /api/admin/owners/:id/plan
 * @access  Admin only
 */
export const changePlan = async (req, res) => {
  try {
    const { plan_type } = req.body;

    if (!plan_type || !['Basic', 'Pro', 'Pro Plus'].includes(plan_type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid plan type'
      });
    }

    const owner = await User.findOne({ owner_id: req.params.id, role: 'owner' });

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: 'Owner not found'
      });
    }

    const oldPlan = owner.plan_type;
    owner.plan_type = plan_type;
    await owner.save();

    // Log action
    await logAdminAction(
      req.userId,
      owner.owner_id,
      'Plan Change',
      `Changed plan from ${oldPlan} to ${plan_type}`,
      { old_plan: oldPlan, new_plan: plan_type }
    );

    res.status(200).json({
      success: true,
      message: 'Plan changed successfully',
      owner: owner.toPublicJSON()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error changing plan'
    });
  }
};

/**
 * @desc    Pause/activate owner account
 * @route   PATCH /api/admin/owners/:id/status
 * @access  Admin only
 */
export const updateStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!status || !['Active', 'Paused', 'Deleted'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const owner = await User.findOne({ owner_id: req.params.id, role: 'owner' });

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: 'Owner not found'
      });
    }

    const oldStatus = owner.status;
    owner.status = status;
    await owner.save();

    // Log action
    const actionTypeMap = {
      'Paused': 'Account Pause',
      'Active': 'Account Reactivate',
      'Deleted': 'Account Delete'
    };

    await logAdminAction(
      req.userId,
      owner.owner_id,
      actionTypeMap[status],
      `Changed status from ${oldStatus} to ${status}`,
      { old_status: oldStatus, new_status: status }
    );

    res.status(200).json({
      success: true,
      message: `Account ${status.toLowerCase()} successfully`,
      owner: owner.toPublicJSON()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating status'
    });
  }
};

/**
 * @desc    Create new user (admin only)
 * @route   POST /api/admin/owners
 * @access  Admin only
 */
export const createUser = async (req, res) => {
  try {
    const { name, business_name, email, password, phone, plan_type, credits_remaining } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }

    // Create user
    const user = await User.create({
      user_id: uuidv4(),
      owner_id: uuidv4(),
      name,
      business_name: business_name || name,
      email,
      password, // Will be hashed by pre-save hook
      phone: phone || '',
      plan_type: plan_type || 'Basic',
      credits_remaining: credits_remaining || 300,
      role: 'owner',
      status: 'Active'
    });

    // Log action
    await logAdminAction(
      req.userId,
      user.owner_id,
      'User Creation',
      `Created new user: ${email}`,
      { plan_type: user.plan_type, credits: user.credits_remaining }
    );

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: user.toPublicJSON()
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating user'
    });
  }
};

/**
 * @desc    Delete user (admin only)
 * @route   DELETE /api/admin/owners/:id
 * @access  Admin only
 */
export const deleteUser = async (req, res) => {
  try {
    const owner = await User.findOne({ user_id: req.params.id, role: 'owner' });

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Log action before deletion
    await logAdminAction(
      req.userId,
      owner.owner_id,
      'User Deletion',
      `Permanently deleted user: ${owner.email}`,
      { email: owner.email, name: owner.name }
    );

    // Permanently delete user
    await User.deleteOne({ user_id: req.params.id });

    res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting user'
    });
  }
};

/**
 * @desc    Cancel user subscription (admin only)
 * @route   POST /api/admin/owners/:id/cancel-subscription
 * @access  Admin only
 */
export const cancelUserSubscription = async (req, res) => {
  try {
    const { immediately } = req.body;
    const owner = await User.findOne({ user_id: req.params.id, role: 'owner' });

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!owner.stripe_subscription_id) {
      return res.status(400).json({
        success: false,
        message: 'User has no active subscription'
      });
    }

    // Cancel subscription in Stripe
    const stripe = (await import('../../config/stripe.js')).getStripe();
    let subscription;
    if (immediately) {
      // Immediate cancel: subscription is canceled right away
      subscription = await stripe.subscriptions.cancel(owner.stripe_subscription_id);
    } else {
      // Cancel at period end: update flag
      subscription = await stripe.subscriptions.update(owner.stripe_subscription_id, {
        cancel_at_period_end: true,
      });
    }

    // Update user subscription status
    owner.stripe_subscription_status = subscription.status;
    if (subscription.current_period_end) {
      owner.stripe_current_period_end = new Date(subscription.current_period_end * 1000);
    }
    if (immediately) {
      owner.subscription_end_date = new Date();
    } else if (subscription.current_period_end) {
      owner.subscription_end_date = new Date(subscription.current_period_end * 1000);
    }
    await owner.save();

    // Log action
    await logAdminAction(
      req.userId,
      owner.owner_id,
      'Subscription Cancellation',
      `Cancelled subscription ${immediately ? 'immediately' : 'at period end'}`,
      { subscription_id: owner.stripe_subscription_id, immediately }
    );

    res.status(200).json({
      success: true,
      message: `Subscription cancelled ${immediately ? 'immediately' : 'at period end'}`,
      user: owner.toPublicJSON()
    });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error cancelling subscription'
    });
  }
};

/**
 * @desc    Pause or resume user subscription (admin only)
 * @route   POST /api/admin/owners/:id/pause-subscription
 * @access  Admin only
 */
export const pauseUserSubscription = async (req, res) => {
  try {
    const { action, behavior } = req.body; // action: 'pause' | 'resume'
    const owner = await User.findOne({ user_id: req.params.id, role: 'owner' });

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!owner.stripe_subscription_id) {
      return res.status(400).json({
        success: false,
        message: 'User has no active subscription'
      });
    }

    const stripe = (await import('../../config/stripe.js')).getStripe();

    let subscription;
    if (action === 'pause') {
      const pauseBehavior = behavior || 'mark_uncollectible';
      subscription = await stripe.subscriptions.update(owner.stripe_subscription_id, {
        pause_collection: { behavior: pauseBehavior }
      });
    } else if (action === 'resume') {
      subscription = await stripe.subscriptions.update(owner.stripe_subscription_id, {
        pause_collection: null
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Use \"pause\" or \"resume\".'
      });
    }

    // Persist latest Stripe subscription status and period end
    const isPausedNow = Boolean(subscription.pause_collection);
    owner.stripe_subscription_status = action === 'pause'
      ? 'paused'
      : subscription.status || owner.stripe_subscription_status;
    if (subscription.current_period_end) {
      owner.stripe_current_period_end = new Date(subscription.current_period_end * 1000);
    }
    await owner.save();

    await logAdminAction(
      req.userId,
      owner.owner_id,
      action === 'pause' ? 'Subscription Pause' : 'Subscription Resume',
      action === 'pause' ? 'Paused subscription billing in Stripe' : 'Resumed subscription billing in Stripe',
      { subscription_id: owner.stripe_subscription_id, action, behavior: behavior || 'mark_uncollectible' }
    );

    res.status(200).json({
      success: true,
      message: action === 'pause' ? 'Subscription paused in Stripe' : 'Subscription resumed in Stripe',
      user: owner.toPublicJSON(),
      stripe: {
        status: subscription.status,
        pause_collection: subscription.pause_collection || null,
      }
    });
  } catch (error) {
    console.error('Pause/resume subscription error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error updating subscription pause state'
    });
  }
};
/**
 * @desc    Upload admin default product
 * @route   POST /api/admin/defaults/products
 * @access  Admin only
 */
export const createDefaultProduct = async (req, res) => {
  try {
    const { name, category, image_base64 } = req.body;

    if (!name || !category || (!image_base64 && !req.file)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, category, and image'
      });
    }

    let imageResult;
    if (req.file) {
      const base64 = req.file.buffer.toString('base64');
      const dataURI = `data:${req.file.mimetype};base64,${base64}`;
      imageResult = await uploadImage(dataURI, 'defaults/products', 'admin');
    } else {
      imageResult = await uploadImage(image_base64, 'defaults/products', 'admin');
    }

    const product = await Product.create({
      product_id: uuidv4(),
      owner_id: null,
      created_by_user_id: req.userId,
      name, category,
      image_url: imageResult.url,
      cloudinary_public_id: imageResult.public_id,
      is_admin_default: true
    });

    res.status(201).json({
      success: true,
      message: 'Default product created successfully',
      product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating default product'
    });
  }
};

/**
 * @desc    Upload admin default fabric
 * @route   POST /api/admin/defaults/fabrics
 * @access  Admin only
 */
export const createDefaultFabric = async (req, res) => {
  try {
    const { name, category, image_base64 } = req.body;

    if (!name || !category || (!image_base64 && !req.file)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, category, and image'
      });
    }

    let imageResult;
    if (req.file) {
      const base64 = req.file.buffer.toString('base64');
      const dataURI = `data:${req.file.mimetype};base64,${base64}`;
      imageResult = await uploadImage(dataURI, 'defaults/fabrics', 'admin');
    } else {
      imageResult = await uploadImage(image_base64, 'defaults/fabrics', 'admin');
    }

    const fabric = await Fabric.create({
      fabric_id: uuidv4(),
      owner_id: null,
      created_by_user_id: req.userId,
      name, category,
      image_url: imageResult.url,
      cloudinary_public_id: imageResult.public_id,
      is_admin_default: true
    });

    res.status(201).json({
      success: true,
      message: 'Default fabric created successfully',
      fabric
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating default fabric'
    });
  }
};

/**
 * @desc    Upload admin default style
 * @route   POST /api/admin/defaults/styles
 * @access  Admin only
 */
export const createDefaultStyle = async (req, res) => {
  try {
    const { name, category, image_base64 } = req.body;

    if (!name || !category || (!image_base64 && !req.file)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, category, and image'
      });
    }

    let imageResult;
    if (req.file) {
      const base64 = req.file.buffer.toString('base64');
      const dataURI = `data:${req.file.mimetype};base64,${base64}`;
      imageResult = await uploadImage(dataURI, 'defaults/styles', 'admin');
    } else {
      imageResult = await uploadImage(image_base64, 'defaults/styles', 'admin');
    }

    const style = await Style.create({
      style_id: uuidv4(),
      owner_id: null,
      created_by_user_id: req.userId,
      name, category,
      image_url: imageResult.url,
      cloudinary_public_id: imageResult.public_id,
      is_admin_default: true
    });

    res.status(201).json({
      success: true,
      message: 'Default style created successfully',
      style
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating default style'
    });
  }
};

/**
 * @desc    Get platform statistics
 * @route   GET /api/admin/stats
 * @access  Admin only
 */
export const getStats = async (req, res) => {
  try {
    const totalOwners = await User.countDocuments({ role: 'owner' });
    const activeOwners = await User.countDocuments({ role: 'owner', status: 'Active' });
    const pausedOwners = await User.countDocuments({ role: 'owner', status: 'Paused' });
    const deletedOwners = await User.countDocuments({ role: 'owner', status: 'Deleted' });

    const totalGenerations = await Generation.countDocuments();
    const successfulGenerations = await Generation.countDocuments({ status: 'Success' });
    const failedGenerations = await Generation.countDocuments({ status: 'Failed' });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayGenerations = await Generation.countDocuments({
      createdAt: { $gte: today }
    });

    const thisWeek = new Date();
    thisWeek.setDate(thisWeek.getDate() - 7);

    const weekGenerations = await Generation.countDocuments({
      createdAt: { $gte: thisWeek }
    });

    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);

    const monthGenerations = await Generation.countDocuments({
      createdAt: { $gte: thisMonth }
    });

    // Average TTGI
    const avgTTGI = await Generation.aggregate([
      { $match: { status: 'Success', ttgi_seconds: { $gt: 0 } } },
      { $group: { _id: null, avgTTGI: { $avg: '$ttgi_seconds' } } }
    ]);

    const generationsByPlan = await Generation.aggregate([
      { $group: { _id: '$plan_type', count: { $sum: 1 } } }
    ]);

    res.status(200).json({
      success: true,
      stats: {
        owners: {
          total: totalOwners,
          active: activeOwners,
          paused: pausedOwners,
          deleted: deletedOwners
        },
        generations: {
          total: totalGenerations,
          successful: successfulGenerations,
          failed: failedGenerations,
          today: todayGenerations,
          this_week: weekGenerations,
          this_month: monthGenerations
        },
        average_ttgi: avgTTGI[0]?.avgTTGI || 0,
        generations_by_plan: generationsByPlan
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics'
    });
  }
};

export default {
  getOwners,
  getOwner,
  createUser,
  deleteUser,
  adjustCredits,
  changePlan,
  updateStatus,
  cancelUserSubscription,
  pauseUserSubscription,
  createDefaultProduct,
  createDefaultFabric,
  createDefaultStyle,
  getStats
};

/**
 * Rate limiter controls via env
 */
const limiterFlags = [
  'RATE_LIMIT_ENABLED',
  'RATE_LIMIT_API_ENABLED',
  'RATE_LIMIT_AUTH_ENABLED',
  'RATE_LIMIT_PASSWORD_RESET_ENABLED',
  'RATE_LIMIT_GENERATION_ENABLED',
  'RATE_LIMIT_UPLOAD_ENABLED',
  'RATE_LIMIT_PAYMENT_ENABLED',
  'RATE_LIMIT_ADMIN_ENABLED',
  'RATE_LIMIT_WHATSAPP_ENABLED',
];

export const getLimiterStatus = async (req, res) => {
  const status = Object.fromEntries(
    limiterFlags.map((key) => [key, process.env[key] ?? 'true'])
  );
  res.status(200).json({ success: true, data: status });
};

export const updateLimiterStatus = async (req, res) => {
  const updates = req.body || {};
  const applied = {};
  for (const key of limiterFlags) {
    if (key in updates) {
      const val = String(updates[key]).toLowerCase();
      const normalized = (val === 'false' || val === '0') ? 'false' : 'true';
      process.env[key] = normalized;
      applied[key] = normalized;
    }
  }
  res.status(200).json({ success: true, message: 'Limiter flags updated', data: applied });
};

export const getOwnerInvoices = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;
    const invoices = await Invoice.find({ owner_id: id })
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    const total = await Invoice.countDocuments({ owner_id: id });
    res.status(200).json({ success: true, data: { invoices, pagination: { page: parseInt(page), limit: parseInt(limit), total } } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching invoices' });
  }
};

export const getOwnerPayments = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;
    const payments = await Payment.find({ owner_id: id })
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    const total = await Payment.countDocuments({ owner_id: id });
    res.status(200).json({ success: true, data: { payments, pagination: { page: parseInt(page), limit: parseInt(limit), total } } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching payments' });
  }
};
