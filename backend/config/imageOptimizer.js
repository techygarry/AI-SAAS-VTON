import sharp from 'sharp';
import path from 'path';

/**
 * Image optimization configurations
 */
const THUMBNAIL_CONFIG = {
  width: 300,
  height: 300,
  fit: 'cover',
  quality: 80,
  format: 'webp'
};

const MEDIUM_CONFIG = {
  width: 800,
  height: 800,
  fit: 'inside',
  quality: 85,
  format: 'webp'
};

const LARGE_CONFIG = {
  width: 1920,
  height: 1920,
  fit: 'inside',
  quality: 90,
  format: 'webp'
};

/**
 * Generate thumbnail from buffer
 * @param {Buffer} imageBuffer - Original image buffer
 * @returns {Promise<Buffer>} - Optimized thumbnail buffer
 */
const generateThumbnail = async (imageBuffer) => {
  try {
    return await sharp(imageBuffer)
      .resize(THUMBNAIL_CONFIG.width, THUMBNAIL_CONFIG.height, {
        fit: THUMBNAIL_CONFIG.fit,
        position: 'center'
      })
      .webp({ quality: THUMBNAIL_CONFIG.quality })
      .toBuffer();
  } catch (error) {
    console.error('Error generating thumbnail:', error);
    throw new Error('Failed to generate thumbnail');
  }
};

/**
 * Generate medium-sized image from buffer
 * @param {Buffer} imageBuffer - Original image buffer
 * @returns {Promise<Buffer>} - Optimized medium image buffer
 */
const generateMedium = async (imageBuffer) => {
  try {
    return await sharp(imageBuffer)
      .resize(MEDIUM_CONFIG.width, MEDIUM_CONFIG.height, {
        fit: MEDIUM_CONFIG.fit,
        withoutEnlargement: true
      })
      .webp({ quality: MEDIUM_CONFIG.quality })
      .toBuffer();
  } catch (error) {
    console.error('Error generating medium image:', error);
    throw new Error('Failed to generate medium image');
  }
};

/**
 * Optimize original image
 * @param {Buffer} imageBuffer - Original image buffer
 * @returns {Promise<Buffer>} - Optimized image buffer
 */
const optimizeOriginal = async (imageBuffer) => {
  try {
    return await sharp(imageBuffer)
      .resize(LARGE_CONFIG.width, LARGE_CONFIG.height, {
        fit: LARGE_CONFIG.fit,
        withoutEnlargement: true
      })
      .webp({ quality: LARGE_CONFIG.quality })
      .toBuffer();
  } catch (error) {
    console.error('Error optimizing image:', error);
    throw new Error('Failed to optimize image');
  }
};

/**
 * Get image metadata
 * @param {Buffer} imageBuffer - Image buffer
 * @returns {Promise<Object>} - Image metadata {width, height, format, size}
 */
const getImageMetadata = async (imageBuffer) => {
  try {
    const metadata = await sharp(imageBuffer).metadata();
    return {
      width: metadata.width,
      height: metadata.height,
      format: metadata.format,
      size: metadata.size
    };
  } catch (error) {
    console.error('Error getting image metadata:', error);
    return { width: 0, height: 0, format: 'unknown', size: 0 };
  }
};

/**
 * Generate all image variants (thumbnail, medium, optimized)
 * @param {Buffer} imageBuffer - Original image buffer
 * @returns {Promise<Object>} - Object with all variants {thumbnail, medium, original}
 */
const generateAllVariants = async (imageBuffer) => {
  try {
    const [thumbnail, medium, optimized, metadata] = await Promise.all([
      generateThumbnail(imageBuffer),
      generateMedium(imageBuffer),
      optimizeOriginal(imageBuffer),
      getImageMetadata(imageBuffer)
    ]);

    return {
      thumbnail,
      medium,
      original: optimized,
      metadata
    };
  } catch (error) {
    console.error('Error generating image variants:', error);
    throw new Error('Failed to generate image variants');
  }
};

/**
 * Convert base64 to buffer
 * @param {String} base64String - Base64 encoded string
 * @returns {Buffer} - Image buffer
 */
const base64ToBuffer = (base64String) => {
  const base64Data = base64String.replace(/^data:image\/\w+;base64,/, '');
  return Buffer.from(base64Data, 'base64');
};

export {
  generateThumbnail,
  generateMedium,
  optimizeOriginal,
  getImageMetadata,
  generateAllVariants,
  base64ToBuffer,
  THUMBNAIL_CONFIG,
  MEDIUM_CONFIG,
  LARGE_CONFIG
};

export default {
  generateThumbnail,
  generateMedium,
  optimizeOriginal,
  getImageMetadata,
  generateAllVariants,
  base64ToBuffer,
  THUMBNAIL_CONFIG,
  MEDIUM_CONFIG,
  LARGE_CONFIG
};
