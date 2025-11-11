import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const fabricSchema = new mongoose.Schema({
  fabric_id: {
    type: String,
    default: () => uuidv4(),
    unique: true,
    required: true
  },
  owner_id: {
    type: String,
    index: true, // Critical for tenant isolation
    default: null // null for admin-uploaded defaults
  },
  created_by_user_id: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: [true, 'Please provide fabric name'],
    trim: true
  },
  category: {
    type: String,
    enum: ['Suits', 'Blazers', 'Baskets', 'Kurtas'],
    required: [true, 'Please select a category']
  },
  image_url: {
    type: String,
    required: [true, 'Please provide fabric image']
  },
  thumbnail_url: {
    type: String
  },
  medium_url: {
    type: String
  },
  cloudinary_public_id: {
    type: String
  },
  usage_count: {
    type: Number,
    default: 0
  },
  is_admin_default: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  collection: 'fabrics'
});

// Compound indexes for optimal multi-tenant queries
fabricSchema.index({ owner_id: 1, usage_count: -1 });
fabricSchema.index({ owner_id: 1, category: 1 });
fabricSchema.index({ owner_id: 1, createdAt: -1 });

// Method to increment usage count
fabricSchema.methods.incrementUsage = async function() {
  this.usage_count += 1;
  await this.save();
};

const Fabric = mongoose.model('Fabric', fabricSchema);

export default Fabric;
