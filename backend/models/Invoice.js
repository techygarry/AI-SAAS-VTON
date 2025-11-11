import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const invoiceSchema = new mongoose.Schema(
  {
    invoice_id: {
      type: String,
      default: () => uuidv4(),
      unique: true,
      index: true,
    },
    invoice_number: {
      type: String,
      unique: true,
      required: true,
    },
    owner_id: {
      type: String,
      required: [true, 'Owner ID is required'],
      index: true,
    },
    payment_id: {
      type: String,
      ref: 'Payment',
    },
    stripe_invoice_id: {
      type: String,
      unique: true,
      sparse: true,
    },
    stripe_subscription_id: {
      type: String,
    },
    invoice_type: {
      type: String,
      enum: ['subscription', 'top_up', 'upgrade', 'one_time'],
      required: true,
    },
    status: {
      type: String,
      enum: ['draft', 'open', 'paid', 'void', 'uncollectible'],
      default: 'draft',
      index: true,
    },
    amount_due: {
      type: Number,
      required: [true, 'Amount is required'],
      min: 0,
    },
    amount_paid: {
      type: Number,
      default: 0,
    },
    amount_remaining: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    plan_type: {
      type: String,
      enum: ['Basic', 'Pro', 'Pro Plus'],
    },
    credits_purchased: {
      type: Number,
      default: 0,
    },
    billing_period_start: {
      type: Date,
    },
    billing_period_end: {
      type: Date,
    },
    due_date: {
      type: Date,
    },
    paid_at: {
      type: Date,
    },
    invoice_pdf_url: {
      type: String,
    },
    customer_details: {
      name: String,
      email: String,
      phone: String,
      business_name: String,
      gst_tax_id: String,
      address: {
        line1: String,
        line2: String,
        city: String,
        state: String,
        postal_code: String,
        country: { type: String, default: 'IN' },
      },
    },
    line_items: [
      {
        description: String,
        quantity: { type: Number, default: 1 },
        unit_amount: Number,
        amount: Number,
      },
    ],
    tax_amount: {
      type: Number,
      default: 0,
    },
    tax_percent: {
      type: Number,
      default: 0,
    },
    subtotal: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
      required: true,
    },
    notes: {
      type: String,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    collection: 'invoices',
  }
);

// Compound indexes for multi-tenant queries
invoiceSchema.index({ owner_id: 1, created_at: -1 });
invoiceSchema.index({ owner_id: 1, status: 1 });
invoiceSchema.index({ owner_id: 1, invoice_type: 1 });
invoiceSchema.index({ invoice_number: 1 });

// Generate invoice number before validation so required validator passes
invoiceSchema.pre('validate', async function (next) {
  if (this.isNew && !this.invoice_number) {
    const count = await mongoose.model('Invoice').countDocuments();
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    this.invoice_number = `INV-${year}${month}-${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

// Calculate totals before saving
invoiceSchema.pre('save', function (next) {
  // Only recalculate amounts if line items are provided
  if (this.line_items && this.line_items.length > 0) {
    this.subtotal = this.line_items.reduce((sum, item) => sum + (item.amount || 0), 0);
    if (this.tax_percent > 0) {
      this.tax_amount = (this.subtotal * this.tax_percent) / 100;
    } else {
      this.tax_amount = 0;
    }
    this.total = this.subtotal + this.tax_amount;
  }

  // Ensure amount fields are consistent without overwriting explicit totals
  if (typeof this.total === 'number') {
    this.amount_due = this.total;
    this.amount_remaining = this.total - (this.amount_paid || 0);
  }

  next();
});

// Methods
invoiceSchema.methods.markAsPaid = function (paidAmount) {
  this.status = 'paid';
  this.amount_paid = paidAmount || this.amount_due;
  this.amount_remaining = 0;
  this.paid_at = new Date();
  return this.save();
};

invoiceSchema.methods.markAsVoid = function () {
  this.status = 'void';
  return this.save();
};

const Invoice = mongoose.model('Invoice', invoiceSchema);

export default Invoice;
