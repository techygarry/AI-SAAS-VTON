import Product from '../../models/Product.js';
import { uploadImage, deleteImage } from '../../config/localStorage.js';
import { ensureAbsoluteUrl } from '../../utils/blobUrl.js';
import { buildTenantQueryWithDefaults } from '../../middleware/tenantIsolation.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * @desc    Get all products (tenant + admin defaults)
 * @route   GET /api/products
 * @access  Private
 */
export const getProducts = async (req, res) => {
  try {
    const { category, search, sort = '-usage_count' } = req.query;

    // Build query with tenant filter and admin defaults
    const query = buildTenantQueryWithDefaults(req, {
      ...(category && { category }),
      ...(search && { name: { $regex: search, $options: 'i' } })
    });

    const products = await Product.find(query).sort(sort);

    const formatted = products.map((p) => {
      const obj = p.toObject();
      obj.image_url = ensureAbsoluteUrl(obj.image_url);
      obj.thumbnail_url = ensureAbsoluteUrl(obj.thumbnail_url || obj.image_url);
      obj.medium_url = ensureAbsoluteUrl(obj.medium_url || obj.image_url);
      return obj;
    });

    res.status(200).json({
      success: true,
      products: formatted,
      pagination: {
        total: formatted.length,
        count: formatted.length
      }
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching products'
    });
  }
};

/**
 * @desc    Get single product
 * @route   GET /api/products/:id
 * @access  Private
 */
export const getProduct = async (req, res) => {
  try {
    const product = await Product.findOne({
      product_id: req.params.id,
      $or: [
        { owner_id: req.tenantId },
        { owner_id: null, is_admin_default: true }
      ]
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const obj = product.toObject();
    obj.image_url = ensureAbsoluteUrl(obj.image_url);
    obj.thumbnail_url = ensureAbsoluteUrl(obj.thumbnail_url || obj.image_url);
    obj.medium_url = ensureAbsoluteUrl(obj.medium_url || obj.image_url);

    res.status(200).json({
      success: true,
      product: obj
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching product'
    });
  }
};

/**
 * @desc    Create new product
 * @route   POST /api/products
 * @access  Private
 */
export const createProduct = async (req, res) => {
  try {
    const { name, category, image_base64 } = req.body;

    if (!name || !category || (!image_base64 && !req.file)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, category, and image'
      });
    }

    // Upload image to local storage
    let imageResult;
    if (req.file) {
      // Convert buffer to base64
      const base64 = req.file.buffer.toString('base64');
      const dataURI = `data:${req.file.mimetype};base64,${base64}`;
      imageResult = await uploadImage(dataURI, 'products', req.tenantId);
    } else if (image_base64) {
      imageResult = await uploadImage(image_base64, 'products', req.tenantId);
    }

    // Create product (store single optimized image only)
    const product = await Product.create({
      product_id: uuidv4(),
      owner_id: req.tenantId,
      created_by_user_id: req.userId,
      name,
      category,
      image_url: imageResult.url,
      cloudinary_public_id: imageResult.public_id,
      is_admin_default: false
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product
    });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating product',
      error: error.message
    });
  }
};

/**
 * @desc    Update product
 * @route   PATCH /api/products/:id
 * @access  Private
 */
export const updateProduct = async (req, res) => {
  try {
    const { name, category, image_base64 } = req.body;

    const product = await Product.findOne({
      product_id: req.params.id,
      owner_id: req.tenantId
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or you do not have permission'
      });
    }

    // Cannot edit admin defaults
    if (product.is_admin_default) {
      return res.status(403).json({
        success: false,
        message: 'Cannot edit admin default products'
      });
    }

    // Update fields
    if (name) product.name = name;
    if (category) product.category = category;

    // Handle image update if provided
    if (image_base64 || req.file) {
      // Delete old image first
      if (product.cloudinary_public_id) {
        try {
          await deleteImage(product.cloudinary_public_id);
          console.log('✅ Old product image deleted:', product.cloudinary_public_id);
        } catch (error) {
          console.warn('⚠️  Failed to delete old image:', error.message);
        }
      }

      // Upload new image
      let imageResult;
      if (req.file) {
        const base64 = req.file.buffer.toString('base64');
        const dataURI = `data:${req.file.mimetype};base64,${base64}`;
        imageResult = await uploadImage(dataURI, 'products', req.tenantId);
      } else {
        imageResult = await uploadImage(image_base64, 'products', req.tenantId);
      }

      product.image_url = imageResult.url;
      product.cloudinary_public_id = imageResult.public_id;
    }

    await product.save();

    // Format response with absolute URLs
    const obj = product.toObject();
    obj.image_url = ensureAbsoluteUrl(obj.image_url);

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product: obj
    });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating product',
      error: error.message
    });
  }
};

/**
 * @desc    Delete product
 * @route   DELETE /api/products/:id
 * @access  Private
 */
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findOne({
      product_id: req.params.id,
      owner_id: req.tenantId
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or you do not have permission'
      });
    }

    // Cannot delete admin defaults
    if (product.is_admin_default) {
      return res.status(403).json({
        success: false,
        message: 'Cannot delete admin default products'
      });
    }

    // Delete from local storage
    if (product.cloudinary_public_id) {
      await deleteImage(product.cloudinary_public_id);
    }

    // Delete from database
    await Product.deleteOne({ product_id: req.params.id });

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting product'
    });
  }
};

/**
 * @desc    Increment product usage count
 * @route   POST /api/products/:id/increment-usage
 * @access  Private
 */
export const incrementUsage = async (req, res) => {
  try {
    const product = await Product.findOne({
      product_id: req.params.id
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    await product.incrementUsage();

    res.status(200).json({
      success: true,
      message: 'Usage count updated'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating usage count'
    });
  }
};

export default {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  incrementUsage
};
