import express from 'express';
import adminController, { getLimiterStatus, updateLimiterStatus, getOwnerInvoices, getOwnerPayments } from './admin.controller.js';
import { protect, restrictTo } from '../../middleware/auth.js';
import { uploadSingle, handleUploadError } from '../../middleware/upload.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(restrictTo('admin'));

// Owner management
router.get('/owners', adminController.getOwners);
router.post('/owners', adminController.createUser);
router.get('/owners/:id', adminController.getOwner);
router.delete('/owners/:id', adminController.deleteUser);
router.patch('/owners/:id/credits', adminController.adjustCredits);
router.patch('/owners/:id/plan', adminController.changePlan);
router.patch('/owners/:id/status', adminController.updateStatus);
router.post('/owners/:id/cancel-subscription', adminController.cancelUserSubscription);
router.post('/owners/:id/pause-subscription', adminController.pauseUserSubscription);

// Default content management
router.post('/defaults/products', uploadSingle('image'), handleUploadError, adminController.createDefaultProduct);
router.post('/defaults/fabrics', uploadSingle('image'), handleUploadError, adminController.createDefaultFabric);
router.post('/defaults/styles', uploadSingle('image'), handleUploadError, adminController.createDefaultStyle);

// Platform statistics
router.get('/stats', adminController.getStats);

// Rate limiter controls (admin)
router.get('/limiters', getLimiterStatus);
router.patch('/limiters', updateLimiterStatus);

// Billing details per owner (admin)
router.get('/owners/:id/invoices', getOwnerInvoices);
router.get('/owners/:id/payments', getOwnerPayments);

export default router;
