import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const customerSchema = new mongoose.Schema({
  customer_id: {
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
  name: {
    type: String,
    required: [true, 'Please provide customer name'],
    trim: true
  },
  phone: {
    type: String,
    required: [true, 'Please provide customer phone number'],
    trim: true
  },
  photo_url: {
    type: String
  },
  photo_thumbnail_url: {
    type: String
  },
  photo_medium_url: {
    type: String
  },
  cloudinary_public_id: {
    type: String
  }
}, {
  timestamps: true,
  collection: 'customers'
});

// Compound unique index - phone unique per tenant (owner_id)
customerSchema.index({ owner_id: 1, phone: 1 }, { unique: true });
customerSchema.index({ owner_id: 1, createdAt: -1 });

const Customer = mongoose.model('Customer', customerSchema);

export default Customer;
