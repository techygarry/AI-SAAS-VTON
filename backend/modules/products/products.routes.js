import express from 'express';
import productsController from './products.controller.js';
import { protect } from '../../middleware/auth.js';
import { uploadSingle, handleUploadError } from '../../middleware/upload.js';

const router = express.Router();

// All routes are protected
router.use(protect);

router.route('/')
  .get(productsController.getProducts)
  .post(uploadSingle('image'), handleUploadError, productsController.createProduct);

router.route('/:id')
  .get(productsController.getProduct)
  .patch(uploadSingle('image'), handleUploadError, productsController.updateProduct)
  .delete(productsController.deleteProduct);

router.post('/:id/increment-usage', productsController.incrementUsage);

export default router;
