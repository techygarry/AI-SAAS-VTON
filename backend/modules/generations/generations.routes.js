import express from 'express';
import generationsController from './generations.controller.js';
import { protect, checkCredits } from '../../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/workflow-options', generationsController.getWorkflowOptions);
router.post('/generate', checkCredits(1), generationsController.generateImage);
router.get('/', generationsController.getGenerations);
router.get('/:id', generationsController.getGenerationById);
router.delete('/:id', generationsController.deleteGeneration);

export default router;
