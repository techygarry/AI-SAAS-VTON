import Fabric from '../../models/Fabric.js';
import { uploadImage, deleteImage } from '../../config/localStorage.js';
import { ensureAbsoluteUrl } from '../../utils/blobUrl.js';
import { buildTenantQueryWithDefaults } from '../../middleware/tenantIsolation.js';
import { v4 as uuidv4 } from 'uuid';

export const getFabrics = async (req, res) => {
  try {
    const { category, search, sort = '-usage_count' } = req.query;
    const query = buildTenantQueryWithDefaults(req, {
      ...(category && { category }),
      ...(search && { name: { $regex: search, $options: 'i' } })
    });
    const fabrics = await Fabric.find(query).sort(sort);
    const formatted = fabrics.map((f) => {
      const obj = f.toObject();
      obj.image_url = ensureAbsoluteUrl(obj.image_url);
      obj.thumbnail_url = ensureAbsoluteUrl(obj.thumbnail_url || obj.image_url);
      obj.medium_url = ensureAbsoluteUrl(obj.medium_url || obj.image_url);
      return obj;
    });
    res.status(200).json({
      success: true,
      fabrics: formatted,
      pagination: {
        total: formatted.length,
        count: formatted.length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching fabrics' });
  }
};

export const getFabric = async (req, res) => {
  try {
    const fabric = await Fabric.findOne({
      fabric_id: req.params.id,
      $or: [{ owner_id: req.tenantId }, { owner_id: null, is_admin_default: true }]
    });
    if (!fabric) return res.status(404).json({ success: false, message: 'Fabric not found' });
    const obj = fabric.toObject();
    obj.image_url = ensureAbsoluteUrl(obj.image_url);
    obj.thumbnail_url = ensureAbsoluteUrl(obj.thumbnail_url || obj.image_url);
    obj.medium_url = ensureAbsoluteUrl(obj.medium_url || obj.image_url);
    res.status(200).json({ success: true, fabric: obj });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching fabric' });
  }
};

export const createFabric = async (req, res) => {
  try {
    const { name, category, image_base64 } = req.body;
    if (!name || !category || (!image_base64 && !req.file)) {
      return res.status(400).json({ success: false, message: 'Please provide name, category, and image' });
    }

    let imageResult;
    if (req.file) {
      const base64 = req.file.buffer.toString('base64');
      const dataURI = `data:${req.file.mimetype};base64,${base64}`;
      imageResult = await uploadImage(dataURI, 'fabrics', req.tenantId);
    } else {
      imageResult = await uploadImage(image_base64, 'fabrics', req.tenantId);
    }

    const fabric = await Fabric.create({
      fabric_id: uuidv4(),
      owner_id: req.tenantId,
      created_by_user_id: req.userId,
      name, category,
      image_url: imageResult.url,
      cloudinary_public_id: imageResult.public_id,
      is_admin_default: false
    });

    res.status(201).json({ success: true, message: 'Fabric created successfully', fabric });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating fabric' });
  }
};

export const updateFabric = async (req, res) => {
  try {
    const { name, category, image_base64 } = req.body;
    const fabric = await Fabric.findOne({ fabric_id: req.params.id, owner_id: req.tenantId });

    if (!fabric) return res.status(404).json({ success: false, message: 'Fabric not found' });
    if (fabric.is_admin_default) return res.status(403).json({ success: false, message: 'Cannot edit admin defaults' });

    // Update fields
    if (name) fabric.name = name;
    if (category) fabric.category = category;

    // Handle image update if provided
    if (image_base64 || req.file) {
      // Delete old image first
      if (fabric.cloudinary_public_id) {
        try {
          await deleteImage(fabric.cloudinary_public_id);
          console.log('✅ Old fabric image deleted:', fabric.cloudinary_public_id);
        } catch (error) {
          console.warn('⚠️  Failed to delete old image:', error.message);
        }
      }

      // Upload new image
      let imageResult;
      if (req.file) {
        const base64 = req.file.buffer.toString('base64');
        const dataURI = `data:${req.file.mimetype};base64,${base64}`;
        imageResult = await uploadImage(dataURI, 'fabrics', req.tenantId);
      } else {
        imageResult = await uploadImage(image_base64, 'fabrics', req.tenantId);
      }

      fabric.image_url = imageResult.url;
      fabric.cloudinary_public_id = imageResult.public_id;
    }

    await fabric.save();

    // Format response with absolute URLs
    const obj = fabric.toObject();
    obj.image_url = ensureAbsoluteUrl(obj.image_url);

    res.status(200).json({ success: true, message: 'Fabric updated successfully', fabric: obj });
  } catch (error) {
    console.error('Update fabric error:', error);
    res.status(500).json({ success: false, message: 'Error updating fabric', error: error.message });
  }
};

export const deleteFabric = async (req, res) => {
  try {
    const fabric = await Fabric.findOne({ fabric_id: req.params.id, owner_id: req.tenantId });
    if (!fabric) return res.status(404).json({ success: false, message: 'Fabric not found' });
    if (fabric.is_admin_default) return res.status(403).json({ success: false, message: 'Cannot delete admin defaults' });
    if (fabric.cloudinary_public_id) await deleteImage(fabric.cloudinary_public_id);
    await Fabric.deleteOne({ fabric_id: req.params.id });
    res.status(200).json({ success: true, message: 'Fabric deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting fabric' });
  }
};

export default {
  getFabrics,
  getFabric,
  createFabric,
  updateFabric,
  deleteFabric
};
