import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const categorySchema = new mongoose.Schema({
  category_id: {
    type: String,
    default: () => uuidv4(),
    unique: true,
    required: true
  },
  type: {
    type: String,
    enum: ['product', 'fabric', 'style'],
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    index: true
  }
}, {
  timestamps: true,
  collection: 'categories'
});

categorySchema.index({ type: 1, name: 1 }, { unique: true });

const Category = mongoose.model('Category', categorySchema);
export default Category;


