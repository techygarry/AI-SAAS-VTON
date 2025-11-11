import express from 'express';
import { protect, restrictTo } from '../../middleware/auth.js';
import { listCategories, createCategory, updateCategory, deleteCategory } from './categories.controller.js';

const router = express.Router();

// Admin only for write operations; list is allowed for authenticated users to populate dropdowns
router.use(protect);

router.get('/', listCategories);
router.post('/', restrictTo('admin'), createCategory);
router.patch('/:id', restrictTo('admin'), updateCategory);
router.delete('/:id', restrictTo('admin'), deleteCategory);

export default router;


