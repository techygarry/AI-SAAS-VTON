import Style from '../../models/Style.js';
import { uploadImage, deleteImage } from '../../config/localStorage.js';
import { ensureAbsoluteUrl } from '../../utils/blobUrl.js';
import { buildTenantQueryWithDefaults } from '../../middleware/tenantIsolation.js';
import { v4 as uuidv4 } from 'uuid';

export const getStyles = async (req, res) => {
  try {
    const { category, search, sort = '-usage_count' } = req.query;
    const query = buildTenantQueryWithDefaults(req, {
      ...(category && { category }),
      ...(search && { name: { $regex: search, $options: 'i' } })
    });
    const styles = await Style.find(query).sort(sort);
    const formatted = styles.map((s) => {
      const obj = s.toObject();
      obj.image_url = ensureAbsoluteUrl(obj.image_url);
      obj.thumbnail_url = ensureAbsoluteUrl(obj.thumbnail_url || obj.image_url);
      obj.medium_url = ensureAbsoluteUrl(obj.medium_url || obj.image_url);
      return obj;
    });
    res.status(200).json({
      success: true,
      styles: formatted,
      pagination: {
        total: formatted.length,
        count: formatted.length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching styles' });
  }
};

export const getStyle = async (req, res) => {
  try {
    const style = await Style.findOne({
      style_id: req.params.id,
      $or: [{ owner_id: req.tenantId }, { owner_id: null, is_admin_default: true }]
    });
    if (!style) return res.status(404).json({ success: false, message: 'Style not found' });
    const obj = style.toObject();
    obj.image_url = ensureAbsoluteUrl(obj.image_url);
    obj.thumbnail_url = ensureAbsoluteUrl(obj.thumbnail_url || obj.image_url);
    obj.medium_url = ensureAbsoluteUrl(obj.medium_url || obj.image_url);
    res.status(200).json({ success: true, style: obj });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching style' });
  }
};

export const createStyle = async (req, res) => {
  try {
    const { name, category, image_base64 } = req.body;
    if (!name || !category || (!image_base64 && !req.file)) {
      return res.status(400).json({ success: false, message: 'Please provide name, category, and image' });
    }

    let imageResult;
    if (req.file) {
      const base64 = req.file.buffer.toString('base64');
      const dataURI = `data:${req.file.mimetype};base64,${base64}`;
      imageResult = await uploadImage(dataURI, 'styles', req.tenantId);
    } else {
      imageResult = await uploadImage(image_base64, 'styles', req.tenantId);
    }

    const style = await Style.create({
      style_id: uuidv4(),
      owner_id: req.tenantId,
      created_by_user_id: req.userId,
      name, category,
      image_url: imageResult.url,
      cloudinary_public_id: imageResult.public_id,
      is_admin_default: false
    });

    res.status(201).json({ success: true, message: 'Style created successfully', style });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating style' });
  }
};

export const updateStyle = async (req, res) => {
  try {
    const { name, category, image_base64 } = req.body;
    const style = await Style.findOne({ style_id: req.params.id, owner_id: req.tenantId });

    if (!style) return res.status(404).json({ success: false, message: 'Style not found' });
    if (style.is_admin_default) return res.status(403).json({ success: false, message: 'Cannot edit admin defaults' });

    // Update fields
    if (name) style.name = name;
    if (category) style.category = category;

    // Handle image update if provided
    if (image_base64 || req.file) {
      // Delete old image first
      if (style.cloudinary_public_id) {
        try {
          await deleteImage(style.cloudinary_public_id);
          console.log('✅ Old style image deleted:', style.cloudinary_public_id);
        } catch (error) {
          console.warn('⚠️  Failed to delete old image:', error.message);
        }
      }

      // Upload new image
      let imageResult;
      if (req.file) {
        const base64 = req.file.buffer.toString('base64');
        const dataURI = `data:${req.file.mimetype};base64,${base64}`;
        imageResult = await uploadImage(dataURI, 'styles', req.tenantId);
      } else {
        imageResult = await uploadImage(image_base64, 'styles', req.tenantId);
      }

      style.image_url = imageResult.url;
      style.cloudinary_public_id = imageResult.public_id;
    }

    await style.save();

    // Format response with absolute URLs
    const obj = style.toObject();
    obj.image_url = ensureAbsoluteUrl(obj.image_url);

    res.status(200).json({ success: true, message: 'Style updated successfully', style: obj });
  } catch (error) {
    console.error('Update style error:', error);
    res.status(500).json({ success: false, message: 'Error updating style', error: error.message });
  }
};

export const deleteStyle = async (req, res) => {
  try {
    const style = await Style.findOne({ style_id: req.params.id, owner_id: req.tenantId });
    if (!style) return res.status(404).json({ success: false, message: 'Style not found' });
    if (style.is_admin_default) return res.status(403).json({ success: false, message: 'Cannot delete admin defaults' });
    if (style.cloudinary_public_id) await deleteImage(style.cloudinary_public_id);
    await Style.deleteOne({ style_id: req.params.id });
    res.status(200).json({ success: true, message: 'Style deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting style' });
  }
};

export default {
  getStyles,
  getStyle,
  createStyle,
  updateStyle,
  deleteStyle
};
