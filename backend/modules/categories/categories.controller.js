import Category from '../../models/Category.js';

export const listCategories = async (req, res) => {
  try {
    const { type } = req.query;
    const query = {};
    if (type && ['product', 'fabric', 'style'].includes(type)) {
      query.type = type;
    }
    const categories = await Category.find(query).sort({ type: 1, name: 1 });
    res.status(200).json({ success: true, data: { categories } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching categories' });
  }
};

export const createCategory = async (req, res) => {
  try {
    const { type, name } = req.body;
    if (!type || !['product', 'fabric', 'style'].includes(type) || !name) {
      return res.status(400).json({ success: false, message: 'Provide valid type and name' });
    }
    const exists = await Category.findOne({ type, name: name.trim() });
    if (exists) {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }
    const category = await Category.create({ type, name: name.trim() });
    res.status(201).json({ success: true, message: 'Category created', data: { category } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating category' });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Provide category name' });
    }
    const category = await Category.findOne({ category_id: id });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    category.name = name.trim();
    await category.save();
    res.status(200).json({ success: true, message: 'Category updated', data: { category } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating category' });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Category.deleteOne({ category_id: id });
    if (!deleted.deletedCount) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    res.status(200).json({ success: true, message: 'Category deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting category' });
  }
};

export default {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};


