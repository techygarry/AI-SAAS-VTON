import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { generateAllVariants, getImageMetadata, base64ToBuffer as imageOptimizerBase64ToBuffer } from './imageOptimizer.js';
import { getBaseUrl } from '../utils/blobUrl.js';

// Get the base upload path from environment or use default
const UPLOAD_BASE_PATH = process.env.UPLOAD_PATH || './uploads';
const BASE_URL = getBaseUrl();

/**
 * Ensure directory exists
 * @param {String} dirPath - Directory path
 */
const ensureDirectoryExists = async (dirPath) => {
  try {
    await fs.access(dirPath);
  } catch (error) {
    await fs.mkdir(dirPath, { recursive: true });
  }
};

/**
 * Get file extension from base64 string or file path
 * @param {String} filePath - Path to file or base64 string
 * @returns {String} - File extension
 */
const getFileExtension = (filePath) => {
  if (filePath.startsWith('data:image/')) {
    const match = filePath.match(/data:image\/(\w+);/);
    return match ? `.${match[1]}` : '.jpg';
  }
  return path.extname(filePath) || '.jpg';
};

/**
 * Convert base64 to buffer
 * @param {String} base64String - Base64 encoded string
 * @returns {Buffer} - File buffer
 */
const base64ToBuffer = (base64String) => {
  const base64Data = base64String.replace(/^data:image\/\w+;base64,/, '');
  return Buffer.from(base64Data, 'base64');
};

/**
 * Get image dimensions (simplified version without external dependencies)
 * For production, consider using 'image-size' or 'sharp' package
 * @param {Buffer} buffer - Image buffer
 * @returns {Object} - Width and height
 */
const getImageDimensions = (buffer) => {
  // This is a placeholder. For actual dimensions, you should use 'image-size' package
  // For now, return default values
  return { width: 0, height: 0 };
};

/**
 * Upload image to local storage with automatic thumbnail generation
 * @param {String} filePath - Path to file or base64 string
 * @param {String} folder - Folder name for organizing uploads
 * @param {String} ownerId - Tenant ID for organizing uploads
 * @param {Object} options - Upload options { generateThumbnails: true/false }
 * @returns {Promise<Object>} - Upload response with URL and metadata
 */
const uploadImage = async (filePath, folder, ownerId, options = {}) => {
  try {
    const { generateThumbnails = false } = options;

    // Generate unique filename
    const fileId = uuidv4();

    // Create folder structure: uploads/{folder}/{ownerId}
    const targetDir = path.join(UPLOAD_BASE_PATH, folder, ownerId || 'default');
    await ensureDirectoryExists(targetDir);

    // Get file buffer
    let originalBuffer;
    if (filePath.startsWith('data:image/')) {
      // Base64 string
      originalBuffer = base64ToBuffer(filePath);
    } else {
      // File path
      originalBuffer = await fs.readFile(filePath);
    }

    // Generate optimized variants
    const variants = await generateAllVariants(originalBuffer);

    // Save all variants with .webp extension
    const originalFilename = `${fileId}.webp`;
    const thumbnailFilename = `${fileId}_thumb.webp`;
    const mediumFilename = `${fileId}_medium.webp`;

    // Save optimized original
    const originalPath = path.join(targetDir, originalFilename);
    await fs.writeFile(originalPath, variants.original);

    // Save thumbnail and medium only if generateThumbnails is true
    if (generateThumbnails) {
      const thumbnailPath = path.join(targetDir, thumbnailFilename);
      const mediumPath = path.join(targetDir, mediumFilename);

      await Promise.all([
        fs.writeFile(thumbnailPath, variants.thumbnail),
        fs.writeFile(mediumPath, variants.medium)
      ]);
    }

    // Generate URL paths
    const baseRelativePath = path.join(folder, ownerId || 'default').replace(/\\/g, '/');
    const url = `${BASE_URL}/uploads/${baseRelativePath}/${originalFilename}`;
    const thumbnailUrl = generateThumbnails ? `${BASE_URL}/uploads/${baseRelativePath}/${thumbnailFilename}` : url;
    const mediumUrl = generateThumbnails ? `${BASE_URL}/uploads/${baseRelativePath}/${mediumFilename}` : url;

    // Create a pseudo public_id similar to Cloudinary
    const public_id = `${folder}/${ownerId || 'default'}/${fileId}`;

    return {
      url,
      thumbnail_url: thumbnailUrl,
      medium_url: mediumUrl,
      public_id,
      width: variants.metadata.width,
      height: variants.metadata.height,
      filename: originalFilename,
      path: `${baseRelativePath}/${originalFilename}`
    };
  } catch (error) {
    console.error('Local storage upload error:', error);
    throw new Error('Failed to upload image to local storage');
  }
};

/**
 * Delete image from local storage (including all variants)
 * @param {String} publicId - Public ID of the image to delete (format: folder/ownerId/fileId)
 * @returns {Promise<Object>} - Delete response
 */
const deleteImage = async (publicId) => {
  try {
    // Parse public_id to get file path
    // publicId format: folder/ownerId/fileId
    const parts = publicId.split('/');
    if (parts.length < 3) {
      throw new Error('Invalid public_id format');
    }

    const folder = parts[0];
    const ownerId = parts[1];
    const fileId = parts[2];

    // Find all variants of the file (original, thumbnail, medium)
    const targetDir = path.join(UPLOAD_BASE_PATH, folder, ownerId);

    try {
      const files = await fs.readdir(targetDir);
      const filesToDelete = files.filter(file => file.startsWith(fileId));

      // Delete all variants
      const deletePromises = filesToDelete.map(file => {
        const filePath = path.join(targetDir, file);
        return fs.unlink(filePath).catch(err => {
          console.warn(`Could not delete ${file}:`, err.message);
        });
      });

      await Promise.all(deletePromises);

      return { result: 'ok', deletedCount: filesToDelete.length };
    } catch (err) {
      if (err.code === 'ENOENT') {
        return { result: 'not found' };
      }
      throw err;
    }
  } catch (error) {
    console.error('Local storage delete error:', error);
    throw new Error('Failed to delete image from local storage');
  }
};

/**
 * Delete image by URL
 * @param {String} imageUrl - Full URL of the image
 * @returns {Promise<Object>} - Delete response
 */
const deleteImageByUrl = async (imageUrl) => {
  try {
    // Extract the relative path from URL
    const urlParts = imageUrl.split('/uploads/');
    if (urlParts.length < 2) {
      throw new Error('Invalid image URL');
    }

    const relativePath = urlParts[1].replace(/\//g, path.sep);
    const filePath = path.join(UPLOAD_BASE_PATH, relativePath);

    await fs.unlink(filePath);
    return { result: 'ok' };
  } catch (error) {
    console.error('Local storage delete by URL error:', error);
    throw new Error('Failed to delete image from local storage');
  }
};

export { uploadImage, deleteImage, deleteImageByUrl, ensureDirectoryExists };
export default { uploadImage, deleteImage, deleteImageByUrl, ensureDirectoryExists };
