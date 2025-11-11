import User from '../../models/User.js';
import Payment from '../../models/Payment.js';
import Invoice from '../../models/Invoice.js';
import {
  createStripeCustomer,
  createSubscription,
  createPaymentIntent,
  updateSubscription,
  cancelSubscription,
  retrieveSubscription,
  listCustomerInvoices,
  addOrUpdateCustomerTaxId,
  updateStripeCustomer,
  SUBSCRIPTION_PLANS,
  TOP_UP_PACKAGES,
  getPlanPriceId,
} from '../../config/stripe.js';
import { sendSubscriptionConfirmationEmail, sendPaymentReceiptEmail } from '../../config/email.js';

/**
 * @route   POST /api/subscriptions/create
 * @desc    Create a new subscription for user
 * @access  Private
 */
export const createNewSubscription = async (req, res, next) => {
  try {
    const { plan_type } = req.body;
    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Validate plan type
    if (!SUBSCRIPTION_PLANS[plan_type]) {
      return res.status(400).json({
        success: false,
        message: 'Invalid plan type',
      });
    }

    const planConfig = SUBSCRIPTION_PLANS[plan_type];

    // Resolve Stripe price ID at runtime with helpful error if missing
    const { priceId, envKey } = getPlanPriceId(plan_type);
    if (!priceId) {
      return res.status(400).json({
        success: false,
        message: `Stripe price not configured for plan '${plan_type}'. Set ${envKey} in environment.`,
      });
    }

    // Check if user already has Stripe customer
    let stripeCustomerId = user.stripe_customer_id;

    if (!stripeCustomerId) {
      // Create Stripe customer with GST tax ID
      const stripeCustomer = await createStripeCustomer({
        email: user.email,
        name: user.name,
        phone: user.phone,
        owner_id: user.owner_id,
        business_name: user.business_name,
        gst_tax_id: user.gst_tax_id, // Pass GST number
      });

      stripeCustomerId = stripeCustomer.id;
      user.stripe_customer_id = stripeCustomerId;
      await user.save();
    }

    // Create subscription
    const subscription = await createSubscription(stripeCustomerId, priceId, {
      owner_id: user.owner_id,
      plan_type,
    });

    // Resolve PaymentIntent client secret robustly
    let clientSecret = subscription?.latest_invoice?.payment_intent?.client_secret;
    let paymentIntentId = subscription?.latest_invoice?.payment_intent?.id;

    if (!clientSecret) {
      try {
        const latestInvoiceId = typeof subscription.latest_invoice === 'string'
          ? subscription.latest_invoice
          : subscription.latest_invoice?.id;
        if (latestInvoiceId) {
          const inv = await retrieveInvoice(latestInvoiceId);
          if (inv?.payment_intent) {
            if (typeof inv.payment_intent === 'string') {
              const stripe = (await import('../../config/stripe.js')).getStripe();
              const pi = await stripe.paymentIntents.retrieve(inv.payment_intent);
              clientSecret = pi?.client_secret;
              paymentIntentId = pi?.id;
            } else {
              clientSecret = inv.payment_intent?.client_secret;
              paymentIntentId = inv.payment_intent?.id;
            }
          }
        }
      } catch (e) {
        console.warn('Unable to resolve PaymentIntent client_secret from invoice:', e.message);
      }
    }

    // Create payment record
    const payment = await Payment.create({
      owner_id: user.owner_id,
      stripe_subscription_id: subscription.id,
      stripe_payment_intent_id: paymentIntentId,
      payment_type: 'subscription',
      amount: planConfig.price * 100, // Convert to paisa
      currency: 'INR',
      status: 'pending',
      plan_type,
      credits_purchased: planConfig.credits,
    });

    res.status(201).json({
      success: true,
      message: 'Subscription created successfully',
      data: {
        subscriptionId: subscription.id,
        clientSecret: clientSecret,
        client_secret: clientSecret, // alias for robustness on clients
        paymentId: payment.payment_id,
        payment_intent_id: paymentIntentId,
      },
    });
  } catch (error) {
    console.error('Create subscription error:', error);
    next(error);
  }
};

/**
 * @route   POST /api/subscriptions/upgrade
 * @desc    Upgrade user subscription plan
 * @access  Private
 */
export const upgradeSubscription = async (req, res, next) => {
  try {
    const { new_plan_type } = req.body;
    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Validate plan upgrade
    const planHierarchy = ['Basic', 'Pro', 'Pro Plus'];
    const currentPlanIndex = planHierarchy.indexOf(user.plan_type);
    const newPlanIndex = planHierarchy.indexOf(new_plan_type);

    if (newPlanIndex <= currentPlanIndex) {
      return res.status(400).json({
        success: false,
        message: 'You can only upgrade to a higher plan. Use downgrade endpoint for lower plans.',
      });
    }

    if (!SUBSCRIPTION_PLANS[new_plan_type]) {
      return res.status(400).json({
        success: false,
        message: 'Invalid plan type',
      });
    }

    const newPlanConfig = SUBSCRIPTION_PLANS[new_plan_type];

    // Update Stripe subscription
    if (user.stripe_subscription_id) {
      await updateSubscription(user.stripe_subscription_id, newPlanConfig.stripePriceId);
    }

    // Calculate prorated credits
    const currentPlanConfig = SUBSCRIPTION_PLANS[user.plan_type];
    const creditDifference = newPlanConfig.credits - currentPlanConfig.credits;

    // Update user
    user.plan_type = new_plan_type;
    user.credits_remaining += creditDifference; // Add prorated credits immediately
    await user.save();

    // Create payment record for upgrade
    await Payment.create({
      owner_id: user.owner_id,
      stripe_subscription_id: user.stripe_subscription_id,
      payment_type: 'upgrade',
      amount: (newPlanConfig.price - currentPlanConfig.price) * 100, // Prorated amount
      currency: 'INR',
      status: 'succeeded',
      plan_type: new_plan_type,
      credits_purchased: creditDifference,
      paid_at: new Date(),
    });

    res.status(200).json({
      success: true,
      message: 'Subscription upgraded successfully',
      data: {
        new_plan_type,
        credits_remaining: user.credits_remaining,
      },
    });
  } catch (error) {
    console.error('Upgrade subscription error:', error);
    next(error);
  }
};

/**
 * @route   POST /api/subscriptions/downgrade
 * @desc    Schedule downgrade at period end
 * @access  Private
 */
export const downgradeSubscription = async (req, res, next) => {
  try {
    const { new_plan_type } = req.body;
    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Validate plan downgrade
    const planHierarchy = ['Basic', 'Pro', 'Pro Plus'];
    const currentPlanIndex = planHierarchy.indexOf(user.plan_type);
    const newPlanIndex = planHierarchy.indexOf(new_plan_type);

    if (newPlanIndex >= currentPlanIndex) {
      return res.status(400).json({
        success: false,
        message: 'Use upgrade endpoint for higher plans.',
      });
    }

    if (!SUBSCRIPTION_PLANS[new_plan_type]) {
      return res.status(400).json({
        success: false,
        message: 'Invalid plan type',
      });
    }

    // Schedule downgrade at period end (no immediate change, no refunds)
    // Store the scheduled downgrade plan in metadata
    user.metadata = user.metadata || {};
    user.metadata.scheduled_downgrade = new_plan_type;
    user.metadata.downgrade_effective_date = user.subscription_end_date;
    await user.save();

    res.status(200).json({
      success: true,
      message: `Downgrade scheduled. Your plan will change to ${new_plan_type} at the end of your current billing period.`,
      data: {
        current_plan: user.plan_type,
        scheduled_plan: new_plan_type,
        effective_date: user.subscription_end_date,
      },
    });
  } catch (error) {
    console.error('Downgrade subscription error:', error);
    next(error);
  }
};

/**
 * @route   POST /api/subscriptions/cancel
 * @desc    Cancel user subscription
 * @access  Private
 */
export const cancelUserSubscription = async (req, res, next) => {
  try {
    const { immediately } = req.body;
    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (!user.stripe_subscription_id) {
      return res.status(400).json({
        success: false,
        message: 'No active subscription found',
      });
    }

    // Cancel Stripe subscription
    await cancelSubscription(user.stripe_subscription_id, immediately || false);

    // Update user status
    if (immediately) {
      user.status = 'Paused';
      user.stripe_subscription_status = 'canceled';
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: immediately
        ? 'Subscription cancelled immediately'
        : 'Subscription will be cancelled at the end of billing period',
    });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    next(error);
  }
};

/**
 * @route   GET /api/subscriptions/status
 * @desc    Get subscription status
 * @access  Private
 */
export const getSubscriptionStatus = async (req, res, next) => {
  try {
    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    let stripeSubscription = null;
    if (user.stripe_subscription_id) {
      try {
        stripeSubscription = await retrieveSubscription(user.stripe_subscription_id);
      } catch (error) {
        console.error('Error retrieving Stripe subscription:', error);
      }
    }

    res.status(200).json({
      success: true,
      data: {
        plan_type: user.plan_type,
        credits_remaining: user.credits_remaining,
        subscription_start_date: user.subscription_start_date,
        subscription_end_date: user.subscription_end_date,
        status: user.status,
        stripe_subscription_status: user.stripe_subscription_status,
        stripe_current_period_end: user.stripe_current_period_end,
        stripe_subscription: stripeSubscription,
      },
    });
  } catch (error) {
    console.error('Get subscription status error:', error);
    next(error);
  }
};

/**
 * @route   POST /api/subscriptions/top-up
 * @desc    Purchase top-up credits
 * @access  Private
 */
export const purchaseTopUpCredits = async (req, res, next) => {
  try {
    const { credits } = req.body;
    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Validate credit package
    if (!TOP_UP_PACKAGES[credits]) {
      return res.status(400).json({
        success: false,
        message: 'Invalid credit package. Available: 50, 100',
      });
    }

    const packageConfig = TOP_UP_PACKAGES[credits];

    // Ensure Stripe customer exists
    let stripeCustomerId = user.stripe_customer_id;

    if (!stripeCustomerId) {
      const stripeCustomer = await createStripeCustomer({
        email: user.email,
        name: user.name,
        phone: user.phone,
        owner_id: user.owner_id,
        business_name: user.business_name,
        gst_tax_id: user.gst_tax_id, // Pass GST number
      });

      stripeCustomerId = stripeCustomer.id;
      user.stripe_customer_id = stripeCustomerId;
      await user.save();
    }

    // Create payment intent
    const paymentIntent = await createPaymentIntent(
      packageConfig.price * 100, // Convert to paisa
      'inr',
      stripeCustomerId,
      {
        owner_id: user.owner_id,
        credits,
        payment_type: 'top_up',
      }
    );

    // Create payment record
    const payment = await Payment.create({
      owner_id: user.owner_id,
      stripe_payment_intent_id: paymentIntent.id,
      payment_type: 'top_up',
      amount: packageConfig.price * 100,
      currency: 'INR',
      status: 'pending',
      credits_purchased: credits,
    });

    res.status(201).json({
      success: true,
      message: 'Payment initiated for top-up credits',
      data: {
        clientSecret: paymentIntent.client_secret,
        paymentId: payment.payment_id,
        credits,
        amount: packageConfig.price,
      },
    });
  } catch (error) {
    console.error('Purchase top-up error:', error);
    next(error);
  }
};

/**
 * @route   GET /api/subscriptions/invoices
 * @desc    Get user invoices (fetches from Stripe and syncs to DB)
 * @access  Private
 */
export const getUserInvoices = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    let invoices = [];

    // If user has a Stripe customer ID, fetch invoices from Stripe
    if (user.stripe_customer_id) {
      try {
        // Fetch invoices from Stripe
        const stripeInvoices = await listCustomerInvoices(user.stripe_customer_id, parseInt(limit));

        // Sync each invoice to database if it doesn't exist
        for (const stripeInvoice of stripeInvoices) {
          let invoiceRecord = await Invoice.findOne({ stripe_invoice_id: stripeInvoice.id });

          if (!invoiceRecord && stripeInvoice.status !== 'draft') {
            // Create invoice record
            invoiceRecord = new Invoice({
              invoice_number: stripeInvoice.number || undefined,
              owner_id: user.owner_id,
              stripe_invoice_id: stripeInvoice.id,
              stripe_subscription_id: stripeInvoice.subscription || undefined,
              invoice_type: stripeInvoice.subscription ? 'subscription' : 'one_time',
              status: stripeInvoice.status === 'paid' ? 'paid' : stripeInvoice.status,
              amount_due: stripeInvoice.amount_due,
              amount_paid: stripeInvoice.amount_paid || 0,
              amount_remaining: stripeInvoice.amount_remaining || 0,
              currency: (stripeInvoice.currency || 'inr').toUpperCase(),
              plan_type: user.plan_type,
              credits_purchased: SUBSCRIPTION_PLANS[user.plan_type]?.credits || 0,
              billing_period_start: stripeInvoice.period_start
                ? new Date(stripeInvoice.period_start * 1000)
                : undefined,
              billing_period_end: stripeInvoice.period_end
                ? new Date(stripeInvoice.period_end * 1000)
                : undefined,
              due_date: stripeInvoice.due_date ? new Date(stripeInvoice.due_date * 1000) : undefined,
              paid_at: stripeInvoice.status_transitions?.paid_at
                ? new Date(stripeInvoice.status_transitions.paid_at * 1000)
                : undefined,
              invoice_pdf_url: stripeInvoice.invoice_pdf || stripeInvoice.hosted_invoice_url,
              customer_details: {
                name: user.name,
                email: user.email,
                phone: user.phone,
                business_name: user.business_name,
                gst_tax_id: user.gst_tax_id,
              },
              line_items: stripeInvoice.lines?.data?.map(line => ({
                description: line.description || 'Subscription',
                quantity: line.quantity || 1,
                unit_amount: line.price?.unit_amount || 0,
                amount: line.amount || 0,
              })) || [],
              subtotal: stripeInvoice.subtotal || 0,
              total: stripeInvoice.total || 0,
              tax_amount: stripeInvoice.tax || 0,
            });

            try {
              await invoiceRecord.save();
              console.log(`✅ Synced invoice ${stripeInvoice.id} to database`);
            } catch (saveError) {
              console.error(`Failed to save invoice ${stripeInvoice.id}:`, saveError.message);
            }
          }
        }

        // Now fetch from database (which should now include synced invoices)
        const skip = (page - 1) * limit;
        invoices = await Invoice.find({ owner_id: req.tenantId })
          .sort({ created_at: -1 })
          .skip(skip)
          .limit(parseInt(limit));
      } catch (stripeError) {
        console.error('Error fetching invoices from Stripe:', stripeError);
        // Fallback to database only
        const skip = (page - 1) * limit;
        invoices = await Invoice.find({ owner_id: req.tenantId })
          .sort({ created_at: -1 })
          .skip(skip)
          .limit(parseInt(limit));
      }
    } else {
      // No Stripe customer ID, just fetch from database
      const skip = (page - 1) * limit;
      invoices = await Invoice.find({ owner_id: req.tenantId })
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(parseInt(limit));
    }

    const total = await Invoice.countDocuments({ owner_id: req.tenantId });

    res.status(200).json({
      success: true,
      data: {
        invoices,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Get invoices error:', error);
    next(error);
  }
};

/**
 * @route   GET /api/subscriptions/payments
 * @desc    Get user payment history
 * @access  Private
 */
export const getPaymentHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, type } = req.query;
    const skip = (page - 1) * limit;

    const query = { owner_id: req.tenantId };
    if (type) {
      query.payment_type = type;
    }

    const payments = await Payment.find(query)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Payment.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        payments,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Get payment history error:', error);
    next(error);
  }
};

/**
 * @route   PUT /api/subscriptions/gst-number
 * @desc    Update user's GST number and register with Stripe
 * @access  Private
 */
export const updateGSTNumber = async (req, res, next) => {
  try {
    const { gst_tax_id } = req.body;
    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Validate GST number format (basic validation)
    if (gst_tax_id) {
      const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
      if (!gstRegex.test(gst_tax_id)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid GST number format. Please provide a valid 15-character GST number.',
        });
      }
    }

    // Update user's GST number
    user.gst_tax_id = gst_tax_id;
    await user.save();

    // If user has a Stripe customer ID, update the tax ID in Stripe
    if (user.stripe_customer_id && gst_tax_id) {
      try {
        await addOrUpdateCustomerTaxId(user.stripe_customer_id, gst_tax_id);

        // Also update customer metadata
        await updateStripeCustomer(user.stripe_customer_id, {
          metadata: {
            gst_tax_id: gst_tax_id,
          },
        });

        console.log(`✅ GST number updated for user ${user.email}`);
      } catch (stripeError) {
        console.error('Failed to update Stripe tax ID:', stripeError);
        // Return success for user update but warn about Stripe
        return res.status(200).json({
          success: true,
          message: 'GST number updated in our system, but failed to sync with Stripe. Please contact support.',
          data: {
            gst_tax_id: user.gst_tax_id,
          },
        });
      }
    }

    res.status(200).json({
      success: true,
      message: 'GST number updated successfully',
      data: {
        gst_tax_id: user.gst_tax_id,
      },
    });
  } catch (error) {
    console.error('Update GST number error:', error);
    next(error);
  }
};

export default {
  createNewSubscription,
  upgradeSubscription,
  downgradeSubscription,
  cancelUserSubscription,
  getSubscriptionStatus,
  purchaseTopUpCredits,
  getUserInvoices,
  getPaymentHistory,
  updateGSTNumber,
};
