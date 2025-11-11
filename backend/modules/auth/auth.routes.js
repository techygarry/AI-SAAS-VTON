import express from 'express';
import { signup, preSignup, completeSignup, login, getMe, forgotPassword, resetPassword, logout } from './auth.controller.js';
import { protect } from '../../middleware/auth.js';

const router = express.Router();

// Public routes
router.post('/signup', signup);
router.post('/pre-signup', preSignup);
router.post('/complete-signup', completeSignup);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);

// Protected routes
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);

export default router;
