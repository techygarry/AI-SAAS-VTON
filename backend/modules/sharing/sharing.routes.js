import express from 'express';
import { generateWhatsAppShareLink, getSharingOptions } from './sharing.controller.js';
import { protect, requirePlan } from '../../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Get sharing options for user's plan
router.get('/options', getSharingOptions);

// Generate WhatsApp share link (Pro Plus only)
router.post('/whatsapp', requirePlan('Pro Plus'), generateWhatsAppShareLink);

export default router;
