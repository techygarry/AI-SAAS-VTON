import express from 'express';
import usersController from './users.controller.js';
import { protect } from '../../middleware/auth.js';
import { uploadSingle, handleUploadError } from '../../middleware/upload.js';

const router = express.Router();

router.use(protect);

router.get('/profile', usersController.getProfile);
router.patch('/profile', usersController.updateProfile);
router.patch('/profile-picture', uploadSingle('image'), handleUploadError, usersController.updateProfilePicture);
router.patch('/change-password', usersController.changePassword);
router.get('/credits', usersController.getCredits);

export default router;
