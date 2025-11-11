import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const generationSchema = new mongoose.Schema({
  generation_id: {
    type: String,
    default: () => uuidv4(),
    unique: true,
    required: true
  },
  owner_id: {
    type: String,
    required: true,
    index: true // Critical for tenant isolation
  },
  created_by_user_id: {
    type: String,
    required: true
  },
  customer_id: {
    type: String,
    default: null
  },
  customer_name: {
    type: String
  },
  customer_phone: {
    type: String
  },
  plan_type: {
    type: String,
    enum: ['Basic', 'Pro', 'Pro Plus'],
    required: true
  },
  workflow_type: {
    type: String,
    enum: ['VTON', 'Custom'],
    required: true
  },
  inputs: {
    product_id: String,
    fabric_id: String,
    style_id: String,
    customer_photo_url: String,
    product_name: String,
    fabric_name: String,
    style_name: String
  },
  output_image_url: {
    type: String
  },
  output_thumbnail_url: {
    type: String
  },
  output_medium_url: {
    type: String
  },
  cloudinary_public_id: {
    type: String
  },
  ai_model_used: {
    type: String,
    default: 'Gemini-Pro-Vision'
  },
  ttgi_seconds: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['Success', 'Failed', 'Processing'],
    default: 'Processing'
  },
  retry_count: {
    type: Number,
    default: 0
  },
  error_message: {
    type: String
  }
}, {
  timestamps: true,
  collection: 'generations'
});

// Compound indexes for optimal multi-tenant queries
generationSchema.index({ owner_id: 1, createdAt: -1 });
generationSchema.index({ owner_id: 1, customer_id: 1 });
generationSchema.index({ owner_id: 1, status: 1 });

const Generation = mongoose.model('Generation', generationSchema);

export default Generation;
