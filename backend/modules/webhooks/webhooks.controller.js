import User from '../../models/User.js';
import Payment from '../../models/Payment.js';
import Invoice from '../../models/Invoice.js';
import { constructWebhookEvent } from '../../config/stripe.js';
import {
  sendSubscriptionConfirmationEmail,
  sendPaymentReceiptEmail,
} from '../../config/email.js';

/**
 * @route   POST /api/webhooks/stripe
 * @desc    Handle Stripe webhook events
 * @access  Public (verified by Stripe signature)
 */
export const handleStripeWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const rawBody = req.rawBody; // We'll need to set this up in server.js

  try {
    // Construct event from webhook
    const event = constructWebhookEvent(rawBody, sig);

    console.log('🔔 Stripe webhook received:', event.type);

    // Handle different event types
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentIntentSucceeded(event.data.object);
        break;

      case 'payment_intent.payment_failed':
        await handlePaymentIntentFailed(event.data.object);
        break;

      case 'customer.subscription.created':
        await handleSubscriptionCreated(event.data.object);
        break;

      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;

      case 'invoice.paid':
        await handleInvoicePaid(event.data.object);
        break;

      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event.data.object);
        break;

      case 'invoice.finalized':
        await handleInvoiceFinalized(event.data.object);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    // Return 200 to acknowledge receipt
    res.status(200).json({ received: true });
  } catch (error) {
    console.error('❌ Webhook error:', error.message);
    return res.status(400).json({
      success: false,
      message: `Webhook Error: ${error.message}`,
    });
  }
};

/**
 * Handle successful payment intent
 */
const handlePaymentIntentSucceeded = async (paymentIntent) => {
  try {
    console.log('✅ Payment succeeded:', paymentIntent.id);

    // Find payment record
    const payment = await Payment.findOne({
      stripe_payment_intent_id: paymentIntent.id,
    });

    if (!payment) {
      console.error('Payment record not found for:', paymentIntent.id);
      return;
    }

    // Update payment status
    await payment.markAsPaid();

    // Find user
    const user = await User.findOne({ owner_id: payment.owner_id });

    if (!user) {
      console.error('User not found for payment:', payment.owner_id);
      return;
    }

    // Add credits to user account
    if (payment.credits_purchased > 0) {
      await user.addCredits(payment.credits_purchased);
      console.log(`✅ Added ${payment.credits_purchased} credits to user ${user.email}`);
    }

    // Update plan if subscription payment
    if (payment.payment_type === 'subscription' && payment.plan_type) {
      user.plan_type = payment.plan_type;
      await user.save();
    }

    // Send confirmation email
    try {
      await sendPaymentReceiptEmail(user, payment);
    } catch (emailError) {
      console.error('Failed to send payment receipt email:', emailError);
    }
  } catch (error) {
    console.error('Error handling payment intent succeeded:', error);
  }
};

/**
 * Handle failed payment intent
 */
const handlePaymentIntentFailed = async (paymentIntent) => {
  try {
    console.log('❌ Payment failed:', paymentIntent.id);

    const payment = await Payment.findOne({
      stripe_payment_intent_id: paymentIntent.id,
    });

    if (payment) {
      await payment.markAsFailed(paymentIntent.last_payment_error?.message || 'Payment failed');
    }
  } catch (error) {
    console.error('Error handling payment intent failed:', error);
  }
};

/**
 * Handle subscription created
 */
const handleSubscriptionCreated = async (subscription) => {
  try {
    console.log('🆕 Subscription created:', subscription.id);

    // Find user by Stripe customer ID
    const user = await User.findOne({ stripe_customer_id: subscription.customer });

    if (!user) {
      console.error('User not found for customer:', subscription.customer);
      return;
    }

    // Update user subscription details
    user.stripe_subscription_id = subscription.id;
    user.stripe_subscription_status = subscription.status;
    user.stripe_current_period_end = new Date(subscription.current_period_end * 1000);
    await user.save();
  } catch (error) {
    console.error('Error handling subscription created:', error);
  }
};

/**
 * Handle subscription updated
 */
const handleSubscriptionUpdated = async (subscription) => {
  try {
    console.log('🔄 Subscription updated:', subscription.id);

    const user = await User.findOne({ stripe_subscription_id: subscription.id });

    if (!user) {
      console.error('User not found for subscription:', subscription.id);
      return;
    }

    // Update subscription status
    user.stripe_subscription_status = subscription.status;
    user.stripe_current_period_end = new Date(subscription.current_period_end * 1000);

    // Handle subscription cancellation
    if (subscription.cancel_at_period_end) {
      console.log('⚠️  Subscription will be cancelled at period end');
      user.metadata = user.metadata || {};
      user.metadata.cancel_at_period_end = true;
    }

    await user.save();
  } catch (error) {
    console.error('Error handling subscription updated:', error);
  }
};

/**
 * Handle subscription deleted/cancelled
 */
const handleSubscriptionDeleted = async (subscription) => {
  try {
    console.log('🗑️  Subscription deleted:', subscription.id);

    const user = await User.findOne({ stripe_subscription_id: subscription.id });

    if (!user) {
      console.error('User not found for subscription:', subscription.id);
      return;
    }

    // Update user status
    user.stripe_subscription_status = 'canceled';
    user.status = 'Paused'; // Pause account when subscription ends
    await user.save();

    console.log(`User ${user.email} subscription cancelled`);
  } catch (error) {
    console.error('Error handling subscription deleted:', error);
  }
};

/**
 * Handle invoice paid
 */
const handleInvoicePaid = async (invoice) => {
  try {
    console.log('✅ Invoice paid:', invoice.id);
    console.log('Invoice customer:', invoice.customer);
    console.log('Invoice amount:', invoice.amount_paid);

    // Find user by Stripe customer ID
    const user = await User.findOne({ stripe_customer_id: invoice.customer });

    if (!user) {
      console.error('❌ User not found for Stripe customer:', invoice.customer);
      console.error('Make sure the user has stripe_customer_id set correctly');
      return;
    }

    console.log('✅ Found user:', user.email, 'owner_id:', user.owner_id);

    // Create/update invoice record
    let invoiceRecord = await Invoice.findOne({ stripe_invoice_id: invoice.id });

    if (!invoiceRecord) {
      console.log('Creating new invoice record for:', invoice.id);
      invoiceRecord = new Invoice({
        // Prefer Stripe's invoice number when available
        invoice_number: invoice.number || undefined,
        owner_id: user.owner_id,
        stripe_invoice_id: invoice.id,
        stripe_subscription_id: invoice.subscription,
        invoice_type: invoice.subscription ? 'subscription' : 'one_time',
        status: 'paid',
        amount_due: invoice.amount_due,
        amount_paid: invoice.amount_paid,
        currency: invoice.currency.toUpperCase(),
        paid_at: new Date(invoice.status_transitions.paid_at * 1000),
        invoice_pdf_url: invoice.invoice_pdf,
        customer_details: {
          name: user.name,
          email: user.email,
          phone: user.phone,
          business_name: user.business_name,
          gst_tax_id: user.gst_tax_id,
        },
        billing_period_start: invoice.period_start
          ? new Date(invoice.period_start * 1000)
          : undefined,
        billing_period_end: invoice.period_end ? new Date(invoice.period_end * 1000) : undefined,
        total: invoice.total,
      });

      await invoiceRecord.save();
      console.log('✅ Invoice record created:', invoiceRecord.invoice_id);
    } else {
      console.log('Updating existing invoice record:', invoiceRecord.invoice_id);
      await invoiceRecord.markAsPaid(invoice.amount_paid);
      console.log('✅ Invoice record updated');
    }

    // Reset monthly credits if it's a subscription renewal
    if (invoice.subscription && invoice.billing_reason === 'subscription_cycle') {
      await user.resetMonthlyCredits();
      console.log(`✅ Monthly credits reset for user ${user.email}`);

      // Send subscription confirmation email
      try {
        await sendSubscriptionConfirmationEmail(user, user.plan_type);
      } catch (emailError) {
        console.error('Failed to send subscription confirmation email:', emailError);
      }
    }
  } catch (error) {
    console.error('❌ Error handling invoice paid:', error);
    console.error('Error stack:', error.stack);
  }
};

/**
 * Handle invoice payment failed
 */
const handleInvoicePaymentFailed = async (invoice) => {
  try {
    console.log('❌ Invoice payment failed:', invoice.id);

    const user = await User.findOne({ stripe_customer_id: invoice.customer });

    if (!user) {
      console.error('User not found for customer:', invoice.customer);
      return;
    }

    // Update user subscription status
    user.stripe_subscription_status = 'past_due';
    await user.save();

    console.log(`User ${user.email} payment failed - subscription past due`);

    // TODO: Send payment failed notification email
  } catch (error) {
    console.error('Error handling invoice payment failed:', error);
  }
};

/**
 * Handle invoice finalized
 */
const handleInvoiceFinalized = async (invoice) => {
  try {
    console.log('📄 Invoice finalized:', invoice.id);
    console.log('Invoice customer:', invoice.customer);

    const user = await User.findOne({ stripe_customer_id: invoice.customer });

    if (!user) {
      console.error('❌ User not found for Stripe customer:', invoice.customer);
      console.error('Make sure the user has stripe_customer_id set correctly');
      return;
    }

    console.log('✅ Found user:', user.email, 'owner_id:', user.owner_id);

    // Create invoice record if it doesn't exist
    const existingInvoice = await Invoice.findOne({ stripe_invoice_id: invoice.id });

    if (!existingInvoice) {
      console.log('Creating new invoice record for finalized invoice:', invoice.id);
      const invoiceRecord = new Invoice({
        owner_id: user.owner_id,
        stripe_invoice_id: invoice.id,
        stripe_subscription_id: invoice.subscription,
        invoice_type: invoice.subscription ? 'subscription' : 'one_time',
        status: 'open',
        amount_due: invoice.amount_due,
        currency: invoice.currency.toUpperCase(),
        invoice_pdf_url: invoice.invoice_pdf,
        customer_details: {
          name: user.name,
          email: user.email,
          phone: user.phone,
          business_name: user.business_name,
          gst_tax_id: user.gst_tax_id,
        },
        billing_period_start: invoice.period_start
          ? new Date(invoice.period_start * 1000)
          : undefined,
        billing_period_end: invoice.period_end ? new Date(invoice.period_end * 1000) : undefined,
        due_date: invoice.due_date ? new Date(invoice.due_date * 1000) : undefined,
        total: invoice.total,
      });

      await invoiceRecord.save();
      console.log('✅ Invoice record created for finalized invoice:', invoiceRecord.invoice_id);
    } else {
      console.log('Invoice record already exists, skipping');
    }
  } catch (error) {
    console.error('❌ Error handling invoice finalized:', error);
    console.error('Error stack:', error.stack);
  }
};

export default {
  handleStripeWebhook,
};
