import Replicate from 'replicate';

let replicateInstance = null;

/**
 * Initialize Replicate AI client
 * @returns {Replicate} Replicate instance
 */
export const initializeReplicate = () => {
  if (!replicateInstance) {
    const apiKey = process.env.REPLICATE_API_TOKEN;

    if (!apiKey) {
      throw new Error('REPLICATE_API_TOKEN environment variable is not set');
    }

    replicateInstance = new Replicate({
      auth: apiKey,
    });

    console.log('✅ Replicate AI initialized successfully');
  }

  return replicateInstance;
};

/**
 * Get Replicate instance (lazy initialization)
 * @returns {Replicate} Replicate instance
 */
export const getReplicate = () => {
  if (!replicateInstance) {
    return initializeReplicate();
  }
  return replicateInstance;
};

/**
 * AI Models configuration for different workflows
 */
export const AI_MODELS = {
  // Virtual Try-On (VTON) Models
  VTON: {
    // Primary VTON model for applying garments to person images
    primary: 'cuuupid/idm-vton:c871bb9b046607b680449ecbae55fd8c6d945e0a1948644bf2361b3d021d3ff4',
    // Alternative VTON models for fallback
    fallback: 'viktorfa/oot_diffusion:fe4ea9d21e72da4e3a7f23886e9f5cb60eee9e31c43b3b4f6e7c8c8e2e8f0c2e',
  },
  // Custom Suit Generation from Fabric + Style
  CUSTOM_GENERATION: {
    // Stable Diffusion for custom garment generation from fabric textures
    primary: 'stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b',
    // Alternative model
    fallback: 'lucataco/animate-diff:beecf59c4aee8d81bf04f0381033dfa10dc16e845b4ae00d281e2fa377e48a9f',
  },
};

/**
 * Generate Virtual Try-On (VTON) image
 * Apply a garment image to a person image
 *
 * @param {string} garmentImageUrl - URL of the garment/suit image
 * @param {string} personImageUrl - URL of the person/customer image
 * @param {Object} options - Additional options
 * @returns {Promise<string>} Generated image URL
 */
export const generateVTON = async (garmentImageUrl, personImageUrl, options = {}) => {
  const replicate = getReplicate();

  try {
    const input = {
      garm_img: garmentImageUrl,
      human_img: personImageUrl,
      garment_des: options.garmentDescription || 'a suit',
      category: options.category || 'upper_body',
      ...options,
    };

    console.log('🎨 Generating VTON with Replicate:', {
      model: AI_MODELS.VTON.primary,
      garment: garmentImageUrl.substring(0, 50) + '...',
      person: personImageUrl.substring(0, 50) + '...',
    });

    const output = await replicate.run(AI_MODELS.VTON.primary, { input });

    // Replicate returns an array of URLs or a single URL
    const imageUrl = Array.isArray(output) ? output[0] : output;

    console.log('✅ VTON generation successful');
    return imageUrl;
  } catch (error) {
    console.error('❌ VTON generation failed:', error.message);
    throw new Error(`VTON generation failed: ${error.message}`);
  }
};

/**
 * Generate custom garment from fabric texture and style
 *
 * @param {string} fabricImageUrl - URL of the fabric texture
 * @param {string} styleImageUrl - URL of the style reference
 * @param {Object} options - Additional options
 * @returns {Promise<string>} Generated garment image URL
 */
export const generateCustomGarment = async (fabricImageUrl, styleImageUrl, options = {}) => {
  const replicate = getReplicate();

  try {
    // Create a prompt describing the garment with fabric and style
    const prompt = options.prompt || `A ${options.category || 'suit'} made with this fabric texture, following this style design, professional product photography, white background, high quality, detailed`;

    const input = {
      prompt,
      image: fabricImageUrl, // Use fabric as base image
      strength: 0.8, // How much to preserve the fabric texture
      num_outputs: 1,
      num_inference_steps: 50,
      guidance_scale: 7.5,
      ...options,
    };

    console.log('🎨 Generating custom garment with Replicate:', {
      model: AI_MODELS.CUSTOM_GENERATION.primary,
      fabric: fabricImageUrl.substring(0, 50) + '...',
      style: styleImageUrl.substring(0, 50) + '...',
    });

    const output = await replicate.run(AI_MODELS.CUSTOM_GENERATION.primary, { input });

    const imageUrl = Array.isArray(output) ? output[0] : output;

    console.log('✅ Custom garment generation successful');
    return imageUrl;
  } catch (error) {
    console.error('❌ Custom garment generation failed:', error.message);
    throw new Error(`Custom garment generation failed: ${error.message}`);
  }
};

/**
 * Complete workflow: Generate custom garment + Apply VTON
 *
 * @param {string} fabricImageUrl - Fabric texture URL
 * @param {string} styleImageUrl - Style reference URL
 * @param {string} personImageUrl - Person/customer image URL
 * @param {Object} options - Additional options
 * @returns {Promise<Object>} Generated images (garment + final VTON)
 */
export const generateCustomWithVTON = async (
  fabricImageUrl,
  styleImageUrl,
  personImageUrl,
  options = {}
) => {
  try {
    console.log('🚀 Starting custom generation + VTON workflow');

    // Step 1: Generate custom garment from fabric + style
    const customGarmentUrl = await generateCustomGarment(fabricImageUrl, styleImageUrl, {
      category: options.category,
      prompt: options.garmentPrompt,
    });

    // Step 2: Apply the custom garment to person using VTON
    const finalImageUrl = await generateVTON(customGarmentUrl, personImageUrl, {
      category: options.category,
      garmentDescription: options.garmentDescription,
    });

    console.log('✅ Complete custom workflow successful');

    return {
      customGarmentUrl,
      finalImageUrl,
    };
  } catch (error) {
    console.error('❌ Custom workflow failed:', error.message);
    throw new Error(`Custom workflow failed: ${error.message}`);
  }
};

/**
 * Retry wrapper for AI generation with exponential backoff
 *
 * @param {Function} generationFn - Generation function to retry
 * @param {number} maxRetries - Maximum number of retries (default: 2)
 * @param {number} initialDelay - Initial delay in ms (default: 1000)
 * @returns {Promise<any>} Generation result
 */
export const retryGeneration = async (generationFn, maxRetries = 2, initialDelay = 1000) => {
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      console.log(`🔄 Generation attempt ${attempt + 1}/${maxRetries + 1}`);
      return await generationFn();
    } catch (error) {
      lastError = error;
      console.error(`❌ Attempt ${attempt + 1} failed:`, error.message);

      if (attempt < maxRetries) {
        const delay = initialDelay * Math.pow(2, attempt); // Exponential backoff
        console.log(`⏳ Retrying in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw new Error(`Generation failed after ${maxRetries + 1} attempts: ${lastError.message}`);
};

/**
 * Health check for Replicate API
 * @returns {Promise<boolean>} True if API is accessible
 */
export const healthCheck = async () => {
  try {
    const replicate = getReplicate();
    // Try to list models (lightweight operation)
    await replicate.models.list();
    return true;
  } catch (error) {
    console.error('❌ Replicate health check failed:', error.message);
    return false;
  }
};

export default {
  initializeReplicate,
  getReplicate,
  AI_MODELS,
  generateVTON,
  generateCustomGarment,
  generateCustomWithVTON,
  retryGeneration,
  healthCheck,
};
