import User from '../../models/User.js';
import { generateToken } from '../../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { sendWelcomeEmail, sendPasswordResetEmail } from '../../config/email.js';
import Payment from '../../models/Payment.js';
import { createStripeCustomer, createSubscription, getStripe, SUBSCRIPTION_PLANS, getPlanPriceId } from '../../config/stripe.js';

/**
 * @desc    Register new user (Owner signup)
 * @route   POST /api/auth/signup
 * @access  Public
 */
export const signup = async (req, res) => {
  try {
    const { name, business_name, email, password, phone, gst_tax_id, plan_type } = req.body;

    // Validate required fields
    if (!name || !business_name || !email || !password || !phone || !plan_type) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields',
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered',
      });
    }

    // Validate plan type
    const validPlans = ['Basic', 'Pro', 'Pro Plus'];
    if (!validPlans.includes(plan_type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid plan type',
      });
    }
    // Do NOT create user here. Initiate Stripe subscription and return client_secret.
    const { priceId, envKey } = getPlanPriceId(plan_type);
    if (!priceId) {
      return res.status(400).json({ success: false, message: `Stripe price not configured for selected plan (${plan_type}). Expected env: ${envKey}` });
    }

    const stripeCustomer = await createStripeCustomer({
      email,
      name,
      phone,
      owner_id: 'pending',
      business_name,
    });

    const subscription = await createSubscription(stripeCustomer.id, priceId, {
      signup_email: email,
      signup_name: name,
      signup_business_name: business_name,
      signup_phone: phone,
      signup_gst_tax_id: gst_tax_id || '',
      signup_plan_type: plan_type,
    });

    res.status(201).json({
      success: true,
      message: 'Payment required to complete signup',
      payment: {
        requires_payment: true,
        client_secret: subscription.latest_invoice.payment_intent.client_secret,
        subscription_id: subscription.id,
        customer_id: stripeCustomer.id,
        plan_type,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating account',
      error: error.message,
    });
  }
};

/** Pre-signup: identical to signup in the new flow */
export const preSignup = signup;

/**
 * @desc    Complete signup after successful payment
 * @route   POST /api/auth/complete-signup
 * @access  Public
 */
export const completeSignup = async (req, res) => {
  try {
    const { name, business_name, email, password, phone, gst_tax_id, plan_type, subscription_id } = req.body;

if (!name || !business_name || !email || !password || !phone || !plan_type || !subscription_id) {
  return res.status(400).json({ success: false, message: 'Missing required fields' });
}

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const stripe = getStripe();
    const subscription = await stripe.subscriptions.retrieve(subscription_id, { expand: ['latest_invoice.payment_intent'] });

    if (!subscription || !subscription.latest_invoice || !subscription.latest_invoice.payment_intent) {
      return res.status(400).json({ success: false, message: 'Could not verify payment' });
    }

    const paymentIntent = subscription.latest_invoice.payment_intent;
    if (paymentIntent.status !== 'succeeded') {
      return res.status(402).json({ success: false, message: 'Payment not completed' });
    }

    const creditsMap = { Basic: 300, Pro: 700, 'Pro Plus': 1200 };

    const user = await User.create({
      user_id: uuidv4(),
      name,
      business_name,
      email,
      password,
      phone,
      gst_tax_id,
      plan_type,
      credits_remaining: creditsMap[plan_type] || 300,
      role: 'owner',
      stripe_customer_id: subscription.customer,
      stripe_subscription_id: subscription.id,
      stripe_subscription_status: subscription.status,
      stripe_current_period_end: new Date(subscription.current_period_end * 1000),
    });

    const token = generateToken(user.user_id, user.owner_id);

    res.status(201).json({
      success: true,
      message: 'Signup completed successfully',
      token,
      user: user.toPublicJSON(),
    });
  } catch (error) {
    console.error('Complete-signup error:', error);
    res.status(500).json({ success: false, message: 'Error completing signup' });
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    // Find user (include password for comparison)
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Check if account is active
    if (user.status !== 'Active') {
      return res.status(403).json({
        success: false,
        message: 'Your account is not active. Please contact support.',
      });
    }

    // Compare password
    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Generate token
    const token = generateToken(user.user_id, user.owner_id);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: user.toPublicJSON(),
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error logging in',
      error: error.message,
    });
  }
};

/**
 * @desc    Get current logged in user
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req, res) => {
  try {
    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      user: user.toPublicJSON(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching user data',
    });
  }
};

/**
 * @desc    Forgot password - Send reset token via email
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email address',
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      // Don't reveal if email exists for security
      return res.status(200).json({
        success: true,
        message: 'If an account exists with that email, a password reset link has been sent.',
      });
    }

    // Generate reset token
    const resetToken = user.generatePasswordResetToken();
    await user.save({ validateBeforeSave: false });

    // Send reset email
    try {
      await sendPasswordResetEmail(user, resetToken);

      res.status(200).json({
        success: true,
        message: 'Password reset link has been sent to your email',
      });
    } catch (emailError) {
      // If email fails, clear the reset token
      user.reset_password_token = undefined;
      user.reset_password_expires = undefined;
      await user.save({ validateBeforeSave: false });

      console.error('❌ Failed to send reset email:', emailError);

      return res.status(500).json({
        success: false,
        message: 'Failed to send password reset email. Please try again later.',
      });
    }
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing forgot password request',
    });
  }
};

/**
 * @desc    Reset password using token
 * @route   POST /api/auth/reset-password/:token
 * @access  Public
 */
export const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;
    const { token } = req.params;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide new password',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long',
      });
    }

    // Hash the token from URL to compare with stored hash
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find user with valid reset token
    const user = await User.findOne({
      reset_password_token: hashedToken,
      reset_password_expires: { $gt: Date.now() }, // Token not expired
    }).select('+reset_password_token +reset_password_expires');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token',
      });
    }

    // Set new password
    user.password = password;
    user.reset_password_token = undefined;
    user.reset_password_expires = undefined;
    await user.save();

    // Generate new token for automatic login
    const authToken = generateToken(user.user_id, user.owner_id);

    res.status(200).json({
      success: true,
      message: 'Password reset successful',
      token: authToken,
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Error resetting password',
    });
  }
};

/**
 * @desc    Logout user (stateless JWT, just return success)
 * @route   POST /api/auth/logout
 * @access  Private
 */
export const logout = async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

export default {
  signup,
  preSignup,
  completeSignup,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  logout,
};
