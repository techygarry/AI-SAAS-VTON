import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

const userSchema = new mongoose.Schema({
  user_id: {
    type: String,
    default: () => uuidv4(),
    unique: true,
    required: true
  },
  owner_id: {
    type: String,
    required: true,
    index: true, // Critical for tenant isolation
    default: function() { return this.user_id; }
  },
  name: {
    type: String,
    required: [true, 'Please provide your name'],
    trim: true
  },
  business_name: {
    type: String,
    required: [true, 'Please provide your business name'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Please provide your email'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 8,
    select: false
  },
  phone: {
    type: String,
    required: [true, 'Please provide your phone number'],
    trim: true
  },
  gst_tax_id: {
    type: String,
    trim: true
  },
  instagram_link: {
    type: String,
    trim: true
  },
  profile_picture_url: {
    type: String
  },
  plan_type: {
    type: String,
    enum: ['Basic', 'Pro', 'Pro Plus'],
    default: 'Basic'
  },
  credits_remaining: {
    type: Number,
    default: 300
  },
  subscription_start_date: {
    type: Date,
    default: Date.now
  },
  subscription_end_date: {
    type: Date,
    default: function() {
      const date = new Date();
      date.setMonth(date.getMonth() + 1);
      return date;
    }
  },
  status: {
    type: String,
    enum: ['Active', 'Paused', 'Deleted'],
    default: 'Active'
  },
  role: {
    type: String,
    enum: ['owner', 'admin'],
    default: 'owner'
  },
  is_primary: {
    type: Boolean,
    default: true
  },
  // Stripe Integration Fields
  stripe_customer_id: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  stripe_subscription_id: {
    type: String,
    sparse: true
  },
  stripe_subscription_status: {
    type: String,
    enum: ['active', 'past_due', 'unpaid', 'canceled', 'incomplete', 'incomplete_expired', 'trialing', 'paused'],
    default: null
  },
  stripe_current_period_end: {
    type: Date
  },
  payment_method_id: {
    type: String
  },
  // Password Reset Fields
  reset_password_token: {
    type: String,
    select: false
  },
  reset_password_expires: {
    type: Date,
    select: false
  }
}, {
  timestamps: true,
  collection: 'users'
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Set owner_id same as user_id for v1 (1:1 relationship)
  if (this.isNew && !this.owner_id) {
    this.owner_id = this.user_id;
  }

  // Only hash password if it's modified
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare passwords
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to get public profile (exclude sensitive data)
userSchema.methods.toPublicJSON = function() {
  return {
    user_id: this.user_id,
    owner_id: this.owner_id,
    name: this.name,
    business_name: this.business_name,
    email: this.email,
    phone: this.phone,
    gst_tax_id: this.gst_tax_id,
    profile_picture_url: this.profile_picture_url,
    plan_type: this.plan_type,
    credits_remaining: this.credits_remaining,
    subscription_start_date: this.subscription_start_date,
    subscription_end_date: this.subscription_end_date,
    status: this.status,
    role: this.role, // Include role for admin access control
    instagram_link: this.instagram_link,
    stripe_subscription_status: this.stripe_subscription_status,
    stripe_current_period_end: this.stripe_current_period_end,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};

// Method to generate password reset token
userSchema.methods.generatePasswordResetToken = function() {
  // Generate random token
  const resetToken = crypto.randomBytes(32).toString('hex');

  // Hash token and set to reset_password_token field
  this.reset_password_token = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // Set expire time (1 hour)
  this.reset_password_expires = Date.now() + 60 * 60 * 1000; // 1 hour

  // Return unhashed token (to send via email)
  return resetToken;
};

// Method to add credits
userSchema.methods.addCredits = function(amount) {
  this.credits_remaining += amount;
  return this.save();
};

// Method to deduct credits
userSchema.methods.deductCredits = function(amount) {
  if (this.credits_remaining < amount) {
    throw new Error('Insufficient credits');
  }
  this.credits_remaining -= amount;
  return this.save();
};

// Method to reset monthly credits based on plan
userSchema.methods.resetMonthlyCredits = function() {
  const creditsByPlan = {
    'Basic': 300,
    'Pro': 700,
    'Pro Plus': 1200
  };

  this.credits_remaining = creditsByPlan[this.plan_type] || 300;
  this.subscription_start_date = new Date();

  const endDate = new Date();
  endDate.setMonth(endDate.getMonth() + 1);
  this.subscription_end_date = endDate;

  return this.save();
};

const User = mongoose.model('User', userSchema);

export default User;
