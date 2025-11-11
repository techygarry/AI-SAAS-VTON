import express from 'express';
import customersController from './customers.controller.js';
import { protect, requirePlan } from '../../middleware/auth.js';
import { uploadSingle, handleUploadError } from '../../middleware/upload.js';

const router = express.Router();

router.use(protect);
router.use(requirePlan('Pro', 'Pro Plus')); // Customers only for Pro/Pro Plus

router.route('/')
  .get(customersController.getCustomers)
  .post(uploadSingle('photo'), handleUploadError, customersController.createCustomer);

router.route('/:id')
  .get(customersController.getCustomer)
  .patch(customersController.updateCustomer)
  .delete(customersController.deleteCustomer);

export default router;
