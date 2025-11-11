import express from 'express';
import fabricsController from './fabrics.controller.js';
import { protect, requirePlan } from '../../middleware/auth.js';
import { uploadSingle, handleUploadError } from '../../middleware/upload.js';

const router = express.Router();

router.use(protect);
router.use(requirePlan('Pro', 'Pro Plus')); // Fabrics only for Pro/Pro Plus

router.route('/')
  .get(fabricsController.getFabrics)
  .post(uploadSingle('image'), handleUploadError, fabricsController.createFabric);

router.route('/:id')
  .get(fabricsController.getFabric)
  .patch(uploadSingle('image'), handleUploadError, fabricsController.updateFabric)
  .delete(fabricsController.deleteFabric);

export default router;
