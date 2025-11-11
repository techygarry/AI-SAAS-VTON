import { VertexAI } from '@google-cloud/vertexai';
import { GoogleAuth } from 'google-auth-library';
import fs from 'fs';

let vertexAIInstance = null;
let authClient = null;

/**
 * Initialize Google Vertex AI client with service account
 * @returns {VertexAI} Vertex AI instance
 */
export const initializeVertexAI = () => {
  if (!vertexAIInstance) {
    const projectId = process.env.GOOGLE_CLOUD_PROJECT;
    const location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';
    const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;

    if (!projectId) {
      throw new Error('GOOGLE_CLOUD_PROJECT environment variable is not set');
    }

    if (!credentialsPath) {
      throw new Error('GOOGLE_APPLICATION_CREDENTIALS environment variable is not set');
    }

    // Verify credentials file exists
    if (!fs.existsSync(credentialsPath)) {
      throw new Error(`Service account file not found at: ${credentialsPath}`);
    }

    try {
      // Initialize Vertex AI
      vertexAIInstance = new VertexAI({
        project: projectId,
        location: location,
      });

      // Initialize Google Auth
      authClient = new GoogleAuth({
        keyFilename: credentialsPath,
        scopes: ['https://www.googleapis.com/auth/cloud-platform'],
      });

      console.log('✅ Google Vertex AI initialized successfully');
      console.log(`   Project: ${projectId}`);
      console.log(`   Location: ${location}`);
    } catch (error) {
      console.error('❌ Vertex AI initialization failed:', error.message);
      throw error;
    }
  }

  return vertexAIInstance;
};

/**
 * Get Vertex AI instance (lazy initialization)
 * @returns {VertexAI} Vertex AI instance
 */
export const getVertexAI = () => {
  if (!vertexAIInstance) {
    return initializeVertexAI();
  }
  return vertexAIInstance;
};

/**
 * Get authenticated client for API calls
 * @returns {Promise<GoogleAuth>} Authenticated client
 */
export const getAuthClient = async () => {
  if (!authClient) {
    initializeVertexAI();
  }
  return authClient;
};

/**
 * Vertex AI Imagen models configuration
 */
export const VERTEX_AI_MODELS = {
  // Gemini Flash for image generation via response_mime_type
  GEMINI_FLASH_IMAGE: 'gemini-2.5-flash-image',
};

/**
 * Generate image from text prompt using Vertex AI Imagen
 *
 * @param {string} prompt - Text description of the image to generate
 * @param {Object} options - Generation options
 * @returns {Promise<string>} Base64 encoded generated image
 */
export const generateImageFromText = async (prompt, options = {}) => {
  try {
    const vertexAI = getVertexAI();
    const model = options.model || VERTEX_AI_MODELS.GEMINI_FLASH_IMAGE;

    console.log('🎨 Generating image with Vertex AI Gemini 1.5 Flash');
    console.log(`   Model: ${model}`);
    console.log(`   Prompt: ${prompt.substring(0, 100)}...`);

    const generativeModel = vertexAI.preview.getGenerativeModel({
      model: model,
    });

    const request = {
      contents: [{
        role: 'user',
        parts: [{
          text: prompt
        }]
      }],
      generation_config: {
        temperature: options.temperature || 0.4,
        top_p: options.topP || 1,
        top_k: options.topK || 32,
        max_output_tokens: 2048,
        response_mime_type: 'image/png',
      },
    };

    const result = await generativeModel.generateContent(request);
    const response = result.response;

    // Extract image from response
    if (response.candidates && response.candidates[0]) {
      const candidate = response.candidates[0];
      if (candidate.content && candidate.content.parts) {
        const imagePart = candidate.content.parts.find(part => part.inlineData);
        if (imagePart && imagePart.inlineData) {
          console.log('✅ Image generation successful');
          return imagePart.inlineData.data; // Returns base64
        }
      }
    }

    throw new Error('No image data in response');
  } catch (error) {
    console.error('❌ Vertex AI image generation failed:', error.message);
    throw new Error(`Vertex AI image generation failed: ${error.message}`);
  }
};

/**
 * Generate image with image-to-image transformation
 * Similar to VTON - transforms source image based on prompt
 *
 * @param {string} sourceImageBase64 - Source image in base64
 * @param {string} prompt - Transformation prompt
 * @param {Object} options - Generation options
 * @returns {Promise<string>} Base64 encoded generated image
 */
export const generateImageToImage = async (sourceImageBase64, prompt, options = {}) => {
  try {
    const vertexAI = getVertexAI();
    const model = options.model || VERTEX_AI_MODELS.GEMINI_FLASH_IMAGE;

    console.log('🎨 Generating image-to-image with Vertex AI Gemini 1.5 Flash');
    console.log(`   Model: ${model}`);
    console.log(`   Prompt: ${prompt.substring(0, 100)}...`);

    const generativeModel = vertexAI.preview.getGenerativeModel({
      model: model,
    });

    // Remove data URL prefix if present
    const cleanBase64 = sourceImageBase64.replace(/^data:image\/[a-z]+;base64,/, '');

    const request = {
      contents: [{
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: cleanBase64
            }
          },
          {
            text: prompt
          }
        ]
      }],
      generation_config: {
        temperature: options.temperature || 0.4,
        top_p: options.topP || 1,
        top_k: options.topK || 32,
        max_output_tokens: 2048,
        response_mime_type: 'image/png',
      },
    };

    const result = await generativeModel.generateContent(request);
    const response = result.response;

    // Extract image from response
    if (response.candidates && response.candidates[0]) {
      const candidate = response.candidates[0];
      if (candidate.content && candidate.content.parts) {
        const imagePart = candidate.content.parts.find(part => part.inlineData);
        if (imagePart && imagePart.inlineData) {
          console.log('✅ Image-to-image generation successful');
          return imagePart.inlineData.data;
        }
      }
    }

    throw new Error('No image data in response');
  } catch (error) {
    console.error('❌ Vertex AI image-to-image failed:', error.message);
    throw new Error(`Vertex AI image-to-image failed: ${error.message}`);
  }
};

/**
 * Virtual Try-On using Vertex AI
 * Apply garment to person image using image-to-image transformation
 *
 * @param {string} garmentImageBase64 - Garment image in base64
 * @param {string} personImageBase64 - Person image in base64
 * @param {Object} options - Additional options
 * @returns {Promise<string>} Base64 encoded generated image
 */
export const generateVTON = async (garmentImageBase64, personImageBase64, options = {}) => {
  try {
    console.log('🎨 Generating VTON with Vertex AI Gemini 1.5 Flash');

    // Create a detailed prompt for VTON
    const category = options.category || 'upper_body';
    const garmentDescription = options.garmentDescription || 'a professional suit';

    const prompt = `Transform this person's clothing to wear ${garmentDescription}.
    The person should be wearing the garment naturally with proper fit and alignment.
    Maintain the person's pose, face, and body proportions exactly.
    The garment should look realistic with natural shadows and lighting.
    Category: ${category}.
    High quality, professional photography, realistic details.`;

    // Use image-to-image with person as source and garment context in prompt
    const result = await generateImageToImage(personImageBase64, prompt, {
      temperature: 0.3,
      model: VERTEX_AI_MODELS.GEMINI_FLASH_IMAGE,
      ...options
    });

    console.log('✅ VTON generation successful');
    return result;
  } catch (error) {
    console.error('❌ VTON generation failed:', error.message);
    throw new Error(`VTON generation failed: ${error.message}`);
  }
};

/**
 * Generate custom garment from fabric and style
 *
 * @param {string} fabricImageBase64 - Fabric texture in base64
 * @param {string} styleImageBase64 - Style reference in base64
 * @param {Object} options - Additional options
 * @returns {Promise<string>} Base64 encoded generated garment image
 */
export const generateCustomGarment = async (fabricImageBase64, styleImageBase64, options = {}) => {
  try {
    console.log('🎨 Generating custom garment with Vertex AI Gemini 1.5 Flash');

    const category = options.category || 'suit';
    const garmentPrompt = options.prompt ||
      `Design a professional ${category} using the provided fabric texture and style reference.
      Requirements:
      - Follow formal tailoring standards and proportions similar to the style reference.
      - Apply the fabric texture realistically with correct scale, seams, and drape.
      - Output product-only on neutral/white background, well-lit, studio quality.
      - Preserve crisp edges and realistic material response (specular, shadows).`;

    const vertexAI = getVertexAI();
    const generativeModel = vertexAI.preview.getGenerativeModel({ model: VERTEX_AI_MODELS.GEMINI_FLASH_IMAGE });

    const cleanFabricBase64 = fabricImageBase64.replace(/^data:image\/[a-z]+;base64,/, '');
    const cleanStyleBase64 = styleImageBase64.replace(/^data:image\/[a-z]+;base64,/, '');

    const request = {
      contents: [{
        role: 'user',
        parts: [
          { inlineData: { mimeType: 'image/png', data: cleanFabricBase64 } },
          { inlineData: { mimeType: 'image/png', data: cleanStyleBase64 } },
          { text: garmentPrompt }
        ]
      }],
      generation_config: {
        temperature: options.temperature || 0.4,
        top_p: options.topP || 1,
        top_k: options.topK || 32,
        max_output_tokens: 2048,
        response_mime_type: 'image/png',
      },
    };

    const result = await generativeModel.generateContent(request);
    const response = result.response;
    if (response.candidates && response.candidates[0]) {
      const candidate = response.candidates[0];
      if (candidate.content && candidate.content.parts) {
        const imagePart = candidate.content.parts.find(part => part.inlineData);
        if (imagePart && imagePart.inlineData) {
          console.log('✅ Custom garment generation successful');
          return imagePart.inlineData.data;
        }
      }
    }
    throw new Error('No image data in response');
  } catch (error) {
    console.error('❌ Custom garment generation failed:', error.message);
    throw new Error(`Custom garment generation failed: ${error.message}`);
  }
};

/**
 * Complete workflow: Generate custom garment + Apply VTON
 *
 * @param {string} fabricImageBase64 - Fabric texture
 * @param {string} styleImageBase64 - Style reference
 * @param {string} personImageBase64 - Person image
 * @param {Object} options - Additional options
 * @returns {Promise<Object>} Generated images (garment + final VTON)
 */
export const generateCustomWithVTON = async (
  fabricImageBase64,
  styleImageBase64,
  personImageBase64,
  options = {}
) => {
  try {
    console.log('🚀 Starting custom generation + VTON workflow with Vertex AI Gemini 1.5 Flash');

    // Step 1: Generate custom garment from fabric
    const customGarmentBase64 = await generateCustomGarment(
      fabricImageBase64,
      styleImageBase64,
      {
        category: options.category,
        prompt: options.garmentPrompt,
      }
    );

    // Step 2: Apply the custom garment to person using VTON
    const finalImageBase64 = await generateVTON(
      customGarmentBase64,
      personImageBase64,
      {
        category: options.category,
        garmentDescription: options.garmentDescription || 'a custom tailored suit',
      }
    );

    console.log('✅ Complete custom workflow successful');

    return {
      customGarmentBase64,
      finalImageBase64,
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
        const delay = initialDelay * Math.pow(2, attempt);
        console.log(`⏳ Retrying in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw new Error(`Generation failed after ${maxRetries + 1} attempts: ${lastError.message}`);
};

/**
 * Health check for Vertex AI
 * @returns {Promise<boolean>} True if API is accessible
 */
export const healthCheck = async () => {
  try {
    const vertexAI = getVertexAI();
    const auth = await getAuthClient();
    const client = await auth.getClient();
    const projectId = await auth.getProjectId();

    console.log(`✅ Vertex AI health check passed - Project: ${projectId}`);
    return true;
  } catch (error) {
    console.error('❌ Vertex AI health check failed:', error.message);
    return false;
  }
};

export default {
  initializeVertexAI,
  getVertexAI,
  getAuthClient,
  VERTEX_AI_MODELS,
  generateImageFromText,
  generateImageToImage,
  generateVTON,
  generateCustomGarment,
  generateCustomWithVTON,
  retryGeneration,
  healthCheck,
};
