export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const STRIPE_PUBLIC_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

export const PLAN_TYPES = {
  BASIC: 'Basic',
  PRO: 'Pro',
  PRO_PLUS: 'Pro Plus',
};

export const PLAN_FEATURES = {
  [PLAN_TYPES.BASIC]: {
    price: 299,
    credits: 300,
    features: [
      'Virtual Try-On with pre-loaded suits',
      'Customer photo management',
      'Generation history (last 100)',
      'Email support',
      'Basic library access',
    ],
    limitations: [
      'No custom fabrics',
      'No custom styles',
      'No WhatsApp sharing',
    ],
  },
  [PLAN_TYPES.PRO]: {
    price: 699,
    credits: 700,
    features: [
      'Custom fabric library',
      'Custom style library',
      'Advanced AI generation',
      'Priority support',
      'All Basic features',
    ],
    limitations: [
      'No WhatsApp sharing',
    ],
  },
  [PLAN_TYPES.PRO_PLUS]: {
    price: 1199,
    credits: 1200,
    features: [
      'WhatsApp direct sharing',
      'Unlimited custom fabrics',
      'Unlimited custom styles',
      'Premium support',
      'Advanced analytics',
      'All Pro features',
    ],
    limitations: [],
  },
};

export const TOPUP_PACKAGES = {
  SMALL: { credits: 50, price: 250 },
  LARGE: { credits: 100, price: 400 },
};

export const PRODUCT_CATEGORIES = [
  'Suits',
  'Blazers',
  'Baskets',
  'Kurtas',
];

export const USER_STATUS = {
  ACTIVE: 'Active',
  PAUSED: 'Paused',
  DELETED: 'Deleted',
};

export const SUBSCRIPTION_STATUS = {
  ACTIVE: 'active',
  PAST_DUE: 'past_due',
  CANCELED: 'canceled',
  INCOMPLETE: 'incomplete',
  TRIALING: 'trialing',
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
  REFUNDED: 'refunded',
  CANCELLED: 'cancelled',
};

export const GENERATION_STATUS = {
  SUCCESS: 'Success',
  FAILED: 'Failed',
  PROCESSING: 'Processing',
};
