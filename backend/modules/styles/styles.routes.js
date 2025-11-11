import express from 'express';
import stylesController from './styles.controller.js';
import { protect, requirePlan } from '../../middleware/auth.js';
import { uploadSingle, handleUploadError } from '../../middleware/upload.js';

const router = express.Router();

router.use(protect);

// Allow ALL plans to read default styles; restrict mutations to Pro/Pro Plus
router.route('/')
  .get(stylesController.getStyles)
  .post(requirePlan('Pro', 'Pro Plus'), uploadSingle('image'), handleUploadError, stylesController.createStyle);

router.route('/:id')
  .get(stylesController.getStyle)
  .patch(requirePlan('Pro', 'Pro Plus'), uploadSingle('image'), handleUploadError, stylesController.updateStyle)
  .delete(requirePlan('Pro', 'Pro Plus'), stylesController.deleteStyle);

export default router;
