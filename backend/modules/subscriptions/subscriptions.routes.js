import express from 'express';
import {
  createNewSubscription,
  upgradeSubscription,
  downgradeSubscription,
  cancelUserSubscription,
  getSubscriptionStatus,
  purchaseTopUpCredits,
  getUserInvoices,
  getPaymentHistory,
  updateGSTNumber,
} from './subscriptions.controller.js';
import { protect } from '../../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Subscription management
router.post('/create', createNewSubscription);
router.post('/upgrade', upgradeSubscription);
router.post('/downgrade', downgradeSubscription);
router.post('/cancel', cancelUserSubscription);
router.get('/status', getSubscriptionStatus);

// Top-up credits
router.post('/top-up', purchaseTopUpCredits);

// GST number management
router.put('/gst-number', updateGSTNumber);

// Invoices and payment history
router.get('/invoices', getUserInvoices);
router.get('/payments', getPaymentHistory);

export default router;
