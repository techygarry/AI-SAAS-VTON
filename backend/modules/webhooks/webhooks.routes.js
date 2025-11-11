import express from 'express';
import { handleStripeWebhook } from './webhooks.controller.js';

const router = express.Router();

// Stripe webhook - raw body required for signature verification
// Note: This route needs special raw body handling in server.js
router.post('/stripe', handleStripeWebhook);

export default router;
