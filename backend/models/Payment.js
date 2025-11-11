import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const paymentSchema = new mongoose.Schema(
  {
    payment_id: {
      type: String,
      default: () => uuidv4(),
      unique: true,
      index: true,
    },
    owner_id: {
      type: String,
      required: [true, 'Owner ID is required'],
      index: true,
    },
    stripe_payment_intent_id: {
      type: String,
      unique: true,
      sparse: true,
    },
    stripe_subscription_id: {
      type: String,
      sparse: true,
    },
    stripe_invoice_id: {
      type: String,
      sparse: true,
    },
    payment_type: {
      type: String,
      enum: ['subscription', 'top_up', 'upgrade', 'one_time'],
      required: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'succeeded', 'failed', 'refunded', 'cancelled'],
      default: 'pending',
      index: true,
    },
    plan_type: {
      type: String,
      enum: ['Basic', 'Pro', 'Pro Plus'],
    },
    credits_purchased: {
      type: Number,
      default: 0,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    payment_method: {
      type: String,
    },
    failure_reason: {
      type: String,
    },
    refund_amount: {
      type: Number,
      default: 0,
    },
    refund_reason: {
      type: String,
    },
    paid_at: {
      type: Date,
    },
    refunded_at: {
      type: Date,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    collection: 'payments',
  }
);

// Compound indexes for multi-tenant queries
paymentSchema.index({ owner_id: 1, created_at: -1 });
paymentSchema.index({ owner_id: 1, status: 1 });
paymentSchema.index({ owner_id: 1, payment_type: 1 });

// Methods
paymentSchema.methods.markAsPaid = function () {
  this.status = 'succeeded';
  this.paid_at = new Date();
  return this.save();
};

paymentSchema.methods.markAsFailed = function (reason) {
  this.status = 'failed';
  this.failure_reason = reason;
  return this.save();
};

paymentSchema.methods.processRefund = function (amount, reason) {
  this.status = 'refunded';
  this.refund_amount = amount || this.amount;
  this.refund_reason = reason;
  this.refunded_at = new Date();
  return this.save();
};

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
