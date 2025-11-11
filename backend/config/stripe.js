import Stripe from 'stripe';

let stripeInstance = null;

/**
 * Initialize Stripe with API key
 * @returns {Stripe} Stripe instance
 */
export const initializeStripe = () => {
  if (!stripeInstance) {
    const apiKey = process.env.STRIPE_SECRET_KEY;

    if (!apiKey) {
      throw new Error('STRIPE_SECRET_KEY environment variable is not set');
    }

    stripeInstance = new Stripe(apiKey, {
      apiVersion: '2024-11-20.acacia', // Latest API version
      maxNetworkRetries: 3,
      timeout: 30000, // 30 seconds
    });

    console.log('✅ Stripe initialized successfully');
  }

  return stripeInstance;
};

/**
 * Get Stripe instance (lazy initialization)
 * @returns {Stripe} Stripe instance
 */
export const getStripe = () => {
  if (!stripeInstance) {
    return initializeStripe();
  }
  return stripeInstance;
};
console.log('Loaded Stripe prices:', {
  basic: process.env.STRIPE_BASIC_PRICE_ID,
  pro: process.env.STRIPE_PRO_PRICE_ID,
  pro_plus: process.env.STRIPE_PRO_PLUS_PRICE_ID
});
/**
 * Subscription plan configurations with Stripe Price IDs
 */
export const SUBSCRIPTION_PLANS = {
  Basic: {
    name: 'Basic',
    price: 299, // ₹299/month
    credits: 300,
    stripePriceId: process.env.STRIPE_BASIC_PRICE_ID,
    features: ['Product Library', 'Basic VTON', '300 generations/month'],
  },
  Pro: {
    name: 'Pro',
    price: 699, // ₹699/month
    credits: 700,
    stripePriceId: process.env.STRIPE_PRO_PRICE_ID,
    features: [
      'Everything in Basic',
      'Custom Fabrics & Styles',
      'Customer Library',
      '700 generations/month',
    ],
  },
  'Pro Plus': {
    name: 'Pro Plus',
    price: 1199, // ₹1199/month
    credits: 1200,
    stripePriceId: process.env.STRIPE_PRO_PLUS_PRICE_ID,
    features: [
      'Everything in Pro',
      'WhatsApp Sharing',
      'Priority Support',
      '1200 generations/month',
    ],
  },
};

/**
 * Get Stripe Price ID for a given plan type from env at runtime.
 * Falls back to SUBSCRIPTION_PLANS when available.
 */
export const getPlanPriceId = (planType) => {
  const envKeyMap = {
    Basic: 'STRIPE_BASIC_PRICE_ID',
    Pro: 'STRIPE_PRO_PRICE_ID',
    'Pro Plus': 'STRIPE_PRO_PLUS_PRICE_ID',
  };
  const envKey = envKeyMap[planType];
  const fromEnv = envKey ? process.env[envKey] : undefined;
  const fromStatic = SUBSCRIPTION_PLANS[planType]?.stripePriceId;
  return { priceId: fromEnv || fromStatic, envKey };
};

/**
 * Top-up credit packages
 */
export const TOP_UP_PACKAGES = {
  50: {
    credits: 50,
    price: 250, // ₹250
    stripePriceId: process.env.STRIPE_TOPUP_50_PRICE_ID,
  },
  100: {
    credits: 100,
    price: 400, // ₹400
    stripePriceId: process.env.STRIPE_TOPUP_100_PRICE_ID,
  },
};

/**
 * Create a Stripe customer
 * @param {Object} customerData - Customer data
 * @returns {Promise<Object>} Stripe customer
 */
export const createStripeCustomer = async (customerData) => {
  const stripe = getStripe();

  const customer = await stripe.customers.create({
    email: customerData.email,
    name: customerData.name,
    phone: customerData.phone,
    metadata: {
      owner_id: customerData.owner_id,
      business_name: customerData.business_name || '',
      gst_tax_id: customerData.gst_tax_id || '',
    },
  });

  // If GST number is provided, register it with Stripe as a Tax ID
  if (customerData.gst_tax_id) {
    try {
      await stripe.customers.createTaxId(customer.id, {
        type: 'in_gst', // Indian GST
        value: customerData.gst_tax_id,
      });
      console.log(`✅ Tax ID registered for customer ${customer.id}: ${customerData.gst_tax_id}`);
    } catch (error) {
      console.error('❌ Failed to register Tax ID:', error.message);
      // Don't fail customer creation if tax ID registration fails
    }
  }

  return customer;
};

/**
 * Create a subscription for a customer
 * @param {string} customerId - Stripe customer ID
 * @param {string} priceId - Stripe price ID
 * @param {Object} metadata - Additional metadata
 * @returns {Promise<Object>} Stripe subscription
 */
export const createSubscription = async (customerId, priceId, metadata = {}) => {
  const stripe = getStripe();

  return await stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: priceId }],
    payment_behavior: 'default_incomplete',
    payment_settings: { save_default_payment_method: 'on_subscription' },
    expand: ['latest_invoice.payment_intent'],
    metadata,
  });
};

/**
 * Create a payment intent for one-time purchase (top-up)
 * @param {number} amount - Amount in smallest currency unit (paisa for INR)
 * @param {string} currency - Currency code
 * @param {string} customerId - Stripe customer ID
 * @param {Object} metadata - Additional metadata
 * @returns {Promise<Object>} Payment intent
 */
export const createPaymentIntent = async (amount, currency, customerId, metadata = {}) => {
  const stripe = getStripe();

  return await stripe.paymentIntents.create({
    amount,
    currency,
    customer: customerId,
    automatic_payment_methods: {
      enabled: true,
    },
    metadata,
  });
};

/**
 * Update a subscription (upgrade/downgrade)
 * @param {string} subscriptionId - Stripe subscription ID
 * @param {string} newPriceId - New price ID
 * @returns {Promise<Object>} Updated subscription
 */
export const updateSubscription = async (subscriptionId, newPriceId) => {
  const stripe = getStripe();

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);

  return await stripe.subscriptions.update(subscriptionId, {
    items: [
      {
        id: subscription.items.data[0].id,
        price: newPriceId,
      },
    ],
    proration_behavior: 'create_prorations', // Prorate charges for upgrades
  });
};

/**
 * Cancel a subscription
 * @param {string} subscriptionId - Stripe subscription ID
 * @param {boolean} immediately - Cancel immediately or at period end
 * @returns {Promise<Object>} Cancelled subscription
 */
export const cancelSubscription = async (subscriptionId, immediately = false) => {
  const stripe = getStripe();

  if (immediately) {
    return await stripe.subscriptions.cancel(subscriptionId);
  } else {
    return await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });
  }
};

/**
 * Retrieve a subscription
 * @param {string} subscriptionId - Stripe subscription ID
 * @returns {Promise<Object>} Subscription
 */
export const retrieveSubscription = async (subscriptionId) => {
  const stripe = getStripe();
  return await stripe.subscriptions.retrieve(subscriptionId);
};

/**
 * Create an invoice
 * @param {string} customerId - Stripe customer ID
 * @param {Object} metadata - Additional metadata
 * @returns {Promise<Object>} Invoice
 */
export const createInvoice = async (customerId, metadata = {}) => {
  const stripe = getStripe();

  return await stripe.invoices.create({
    customer: customerId,
    auto_advance: true,
    metadata,
  });
};

/**
 * Retrieve an invoice
 * @param {string} invoiceId - Stripe invoice ID
 * @returns {Promise<Object>} Invoice
 */
export const retrieveInvoice = async (invoiceId) => {
  const stripe = getStripe();
  return await stripe.invoices.retrieve(invoiceId);
};

/**
 * List invoices for a customer
 * @param {string} customerId - Stripe customer ID
 * @param {number} limit - Number of invoices to retrieve
 * @returns {Promise<Array>} List of invoices
 */
export const listCustomerInvoices = async (customerId, limit = 10) => {
  const stripe = getStripe();
  const invoices = await stripe.invoices.list({
    customer: customerId,
    limit,
  });
  return invoices.data;
};

/**
 * Add or update Tax ID for a Stripe customer
 * @param {string} customerId - Stripe customer ID
 * @param {string} gstNumber - GST number
 * @returns {Promise<Object>} Tax ID object
 */
export const addOrUpdateCustomerTaxId = async (customerId, gstNumber) => {
  const stripe = getStripe();

  if (!gstNumber) {
    throw new Error('GST number is required');
  }

  try {
    // First, check if customer already has tax IDs
    const taxIds = await stripe.customers.listTaxIds(customerId, { limit: 10 });

    // Delete existing GST tax IDs
    for (const taxId of taxIds.data) {
      if (taxId.type === 'in_gst') {
        await stripe.customers.deleteTaxId(customerId, taxId.id);
        console.log(`Deleted old tax ID: ${taxId.id}`);
      }
    }

    // Create new tax ID
    const newTaxId = await stripe.customers.createTaxId(customerId, {
      type: 'in_gst',
      value: gstNumber,
    });

    console.log(`✅ Tax ID registered/updated for customer ${customerId}: ${gstNumber}`);
    return newTaxId;
  } catch (error) {
    console.error('❌ Failed to add/update Tax ID:', error.message);
    throw error;
  }
};

/**
 * Get customer's tax IDs
 * @param {string} customerId - Stripe customer ID
 * @returns {Promise<Array>} List of tax IDs
 */
export const getCustomerTaxIds = async (customerId) => {
  const stripe = getStripe();
  const taxIds = await stripe.customers.listTaxIds(customerId, { limit: 10 });
  return taxIds.data;
};

/**
 * Update Stripe customer information
 * @param {string} customerId - Stripe customer ID
 * @param {Object} updateData - Data to update
 * @returns {Promise<Object>} Updated customer
 */
export const updateStripeCustomer = async (customerId, updateData) => {
  const stripe = getStripe();
  return await stripe.customers.update(customerId, updateData);
};

/**
 * Construct webhook event from request
 * @param {string} payload - Request body
 * @param {string} signature - Stripe signature header
 * @returns {Object} Stripe event
 */
export const constructWebhookEvent = (payload, signature) => {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET environment variable is not set');
  }

  return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
};

export default {
  initializeStripe,
  getStripe,
  SUBSCRIPTION_PLANS,
  TOP_UP_PACKAGES,
  createStripeCustomer,
  createSubscription,
  createPaymentIntent,
  updateSubscription,
  cancelSubscription,
  retrieveSubscription,
  createInvoice,
  retrieveInvoice,
  listCustomerInvoices,
  addOrUpdateCustomerTaxId,
  getCustomerTaxIds,
  updateStripeCustomer,
  constructWebhookEvent,
  getPlanPriceId,
};
