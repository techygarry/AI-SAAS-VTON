import Generation from '../../models/Generation.js';
import User from '../../models/User.js';
import Product from '../../models/Product.js';
import Fabric from '../../models/Fabric.js';
import Style from '../../models/Style.js';
import Customer from '../../models/Customer.js';
import { uploadImage } from '../../config/localStorage.js';
import { ensureAbsoluteUrl } from '../../utils/blobUrl.js';
import {
  generateVTON,
  generateCustomWithVTON,
  retryGeneration,
} from '../../config/vertexAI.js';
import { buildTenantQuery } from '../../middleware/tenantIsolation.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Auto-delete oldest generations if owner has more than 100
 * @param {string} ownerId - Owner ID
 */
const autoDeleteOldGenerations = async (ownerId) => {
  try {
    const count = await Generation.countDocuments({ owner_id: ownerId });

    if (count > 100) {
      const excessCount = count - 100;

      // Find oldest generations to delete
      const oldGenerations = await Generation.find({ owner_id: ownerId })
        .sort({ created_at: 1 })
        .limit(excessCount)
        .select('generation_id output_image_url');

      // Delete them
      const generationIds = oldGenerations.map((g) => g.generation_id);
      await Generation.deleteMany({ generation_id: { $in: generationIds } });

      console.log(`🗑️  Auto-deleted ${excessCount} old generations for owner ${ownerId}`);
    }
  } catch (error) {
    console.error('❌ Auto-delete error:', error);
  }
};

/**
 * Get available workflow options based on user plan
 * @route   GET /api/generations/workflow-options
 * @access  Private
 */
export const getWorkflowOptions = async (req, res) => {
  try {
    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const workflows = {
      Basic: {
        name: 'Basic VTON',
        description: 'Apply ready-made suit products to customer photos',
        requiredInputs: ['product', 'customer_photo'],
        workflow_type: 'VTON',
      },
      Pro: {
        name: 'Advanced Custom Generation',
        description: 'Generate custom suits from fabric and style, then apply to customer',
        requiredInputs: ['fabric', 'style', 'customer_photo'],
        workflow_type: 'Custom',
      },
      'Pro Plus': {
        name: 'Advanced Custom Generation',
        description: 'Generate custom suits from fabric and style, then apply to customer',
        requiredInputs: ['fabric', 'style', 'customer_photo'],
        workflow_type: 'Custom',
      },
    };

    res.status(200).json({
      success: true,
      data: {
        plan: user.plan_type,
        availableWorkflow: workflows[user.plan_type],
        creditsRemaining: user.credits_remaining,
      },
    });
  } catch (error) {
    console.error('Get workflow options error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching workflow options',
    });
  }
};

/**
 * Generate AI visualization
 * @route   POST /api/generations/generate
 * @access  Private (requires credits)
 */
export const generateImage = async (req, res) => {
  try {
    const {
      product_id,
      fabric_id,
      style_id,
      customer_photo_base64,
      customer_name,
      customer_phone,
      customer_id,
    } = req.body;

    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check credits (bypass for admin users)
    const isAdmin = user.role === 'admin';
    if (!isAdmin && user.credits_remaining < 1) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient credits. Please purchase more credits or upgrade your plan.',
      });
    }

    // Determine workflow/mode based on plan and provided inputs
    // Modes:
    // - 'VTON' (product + customer)
    // - 'StyleOnly' (style + customer)
    // - 'Custom' (fabric + style + customer)
    let workflowType = '';
    if (user.plan_type === 'Basic') {
      if (!product_id || !customer_photo_base64) {
        return res.status(400).json({ success: false, message: 'Product ID and customer photo are required for Basic plan' });
      }
      workflowType = 'VTON';
    } else {
      if (product_id) {
        if (!customer_photo_base64) {
          return res.status(400).json({ success: false, message: 'Customer photo is required' });
        }
        workflowType = 'VTON';
      } else if (style_id && fabric_id) {
        if (!customer_photo_base64) {
          return res.status(400).json({ success: false, message: 'Customer photo is required' });
        }
        workflowType = 'Custom';
      } else if (style_id) {
        if (!customer_photo_base64) {
          return res.status(400).json({ success: false, message: 'Customer photo is required' });
        }
        workflowType = 'StyleOnly';
      } else {
        return res.status(400).json({ success: false, message: 'Provide product_id OR style_id (with optional fabric_id) and customer photo' });
      }
    }

    // Upload customer photo to storage
    console.log('📤 Uploading customer photo...');
    const customerPhotoResult = await uploadImage(customer_photo_base64, 'customers', req.tenantId);

    let generationRecord = null;
    const generationId = uuidv4();

    try {
      // WORKFLOW 1: Basic Plan - VTON (Product + Customer)
      if (workflowType === 'VTON') {
        // Fetch product
        const product = await Product.findOne({
          product_id,
          $or: [{ owner_id: req.tenantId }, { is_admin_default: true }],
        });

        if (!product) {
          return res.status(404).json({
            success: false,
            message: 'Product not found',
          });
        }

        // Increment product usage count
        await product.incrementUsage();

        // Create generation record BEFORE attempting AI
        generationRecord = await Generation.create({
          generation_id: generationId,
          owner_id: req.tenantId,
          created_by_user_id: req.userId,
          customer_id: customer_id || null,
          customer_name: customer_name || null,
          customer_phone: customer_phone || null,
          plan_type: user.plan_type,
          workflow_type: workflowType,
          inputs: {
            product_id,
            product_name: product.name,
            customer_photo_url: customerPhotoResult.url,
          },
          status: 'Processing',
          ai_model_used: 'Google Gemini 1.5 Flash',
        });

        // Generate with Vertex AI + Auto-retry (2 attempts)
        console.log(`🎨 Starting VTON generation with Vertex AI (auto-retry enabled)...`);
        const startTime = Date.now();

        // Convert product image URL to base64 for Vertex AI
        const productImageResponse = await fetch(product.image_url);
        const productImageBuffer = await productImageResponse.arrayBuffer();
        const productImageBase64 = Buffer.from(productImageBuffer).toString('base64');

        // Vertex AI returns base64 directly
        const outputImageBase64 = await retryGeneration(
          async () => {
            return await generateVTON(productImageBase64, customer_photo_base64, {
              category: product.category?.toLowerCase() || 'upper_body',
              garmentDescription: `${product.name} ${product.category}`,
            });
          },
          2, // maxRetries
          1000 // initialDelay
        );

        const ttgi = (Date.now() - startTime) / 1000;

        // Upload output image to our storage (prefix base64 with data URI)
        console.log('📤 Uploading generated image...');
        const outputDataUri = `data:image/png;base64,${outputImageBase64}`;
        const outputResult = await uploadImage(outputDataUri, 'generations', req.tenantId, { generateThumbnails: false });

        // Update generation record (store a single image URL)
        generationRecord.output_image_url = outputResult.url;
        generationRecord.status = 'Success';
        generationRecord.ttgi_seconds = ttgi;
        await generationRecord.save();

        // Deduct credit (skip for admin)
        if (!isAdmin) {
          await user.deductCredits(1);
        }

        // Auto-delete old generations
        await autoDeleteOldGenerations(req.tenantId);

        return res.status(201).json({
          success: true,
          message: 'Image generated successfully',
          data: {
            generation_id: generationRecord.generation_id,
            output_image_url: ensureAbsoluteUrl(generationRecord.output_image_url, req),
            ttgi_seconds: generationRecord.ttgi_seconds,
            credits_remaining: user.credits_remaining,
          },
        });
      }

      // WORKFLOW 2: Style Only (Style + Customer)
      else if (workflowType === 'StyleOnly') {
        const style = await Style.findOne({
          style_id,
          $or: [{ owner_id: req.tenantId }, { is_admin_default: true }],
        });

        if (!style) {
          return res.status(404).json({ success: false, message: 'Style not found' });
        }

        await style.incrementUsage();

        generationRecord = await Generation.create({
          generation_id: generationId,
          owner_id: req.tenantId,
          created_by_user_id: req.userId,
          customer_id: customer_id || null,
          customer_name: customer_name || null,
          customer_phone: customer_phone || null,
          plan_type: user.plan_type,
          workflow_type: 'Style Only',
          inputs: {
            style_id,
            style_name: style.name,
            customer_photo_url: customerPhotoResult.url,
          },
          status: 'Processing',
          ai_model_used: 'Google Gemini 1.5 Flash',
        });

        console.log(`🎨 Starting Style-only VTON with Vertex AI (auto-retry enabled)...`);
        const startTime = Date.now();

        // Convert style image URL to base64
        const styleImageResponse = await fetch(style.image_url);
        const styleImageBuffer = await styleImageResponse.arrayBuffer();
        const styleImageBase64 = Buffer.from(styleImageBuffer).toString('base64');

        const outputImageBase64 = await retryGeneration(
          async () => {
            return await generateVTON(styleImageBase64, customer_photo_base64, {
              category: style.category?.toLowerCase() || 'upper_body',
              garmentDescription: `${style.name} style`,
            });
          },
          2,
          1000
        );

        const ttgi = (Date.now() - startTime) / 1000;

        console.log('📤 Uploading generated image...');
        const outputDataUri = `data:image/png;base64,${outputImageBase64}`;
        const outputResult = await uploadImage(outputDataUri, 'generations', req.tenantId, { generateThumbnails: false });

        generationRecord.output_image_url = outputResult.url;
        generationRecord.status = 'Success';
        generationRecord.ttgi_seconds = ttgi;
        await generationRecord.save();

        if (!isAdmin) {
          await user.deductCredits(1);
        }

        await autoDeleteOldGenerations(req.tenantId);

        return res.status(201).json({
          success: true,
          message: 'Image generated successfully',
          data: {
            generation_id: generationRecord.generation_id,
            output_image_url: ensureAbsoluteUrl(generationRecord.output_image_url, req),
            ttgi_seconds: generationRecord.ttgi_seconds,
            credits_remaining: user.credits_remaining,
          },
        });
      }

      // WORKFLOW 3: Pro/Pro Plus - Custom Generation (Fabric + Style + Customer)
      else if (workflowType === 'Custom') {
        // Fetch fabric and style
        const fabric = await Fabric.findOne({
          fabric_id,
          $or: [{ owner_id: req.tenantId }, { is_admin_default: true }],
        });

        const style = await Style.findOne({
          style_id,
          $or: [{ owner_id: req.tenantId }, { is_admin_default: true }],
        });

        if (!fabric || !style) {
          return res.status(404).json({
            success: false,
            message: 'Fabric or Style not found',
          });
        }

        // Increment usage counts
        await fabric.incrementUsage();
        await style.incrementUsage();

        // Create generation record
        generationRecord = await Generation.create({
          generation_id: generationId,
          owner_id: req.tenantId,
          created_by_user_id: req.userId,
          customer_id: customer_id || null,
          customer_name: customer_name || null,
          customer_phone: customer_phone || null,
          plan_type: user.plan_type,
          workflow_type: workflowType,
          inputs: {
            fabric_id,
            fabric_name: fabric.name,
            style_id,
            style_name: style.name,
            customer_photo_url: customerPhotoResult.url,
          },
          status: 'Processing',
          ai_model_used: 'Google Gemini 1.5 Flash',
        });

        // Generate with Vertex AI (Custom Garment + VTON) + Auto-retry
        console.log(`🎨 Starting Custom Generation workflow with Vertex AI (auto-retry enabled)...`);
        const startTime = Date.now();

        // Convert fabric and style images to base64 for Vertex AI
        const fabricImageResponse = await fetch(fabric.image_url);
        const fabricImageBuffer = await fabricImageResponse.arrayBuffer();
        const fabricImageBase64 = Buffer.from(fabricImageBuffer).toString('base64');

        const styleImageResponse = await fetch(style.image_url);
        const styleImageBuffer = await styleImageResponse.arrayBuffer();
        const styleImageBase64 = Buffer.from(styleImageBuffer).toString('base64');

        // Vertex AI returns base64 images directly
        const result = await retryGeneration(
          async () => {
            return await generateCustomWithVTON(
              fabricImageBase64,
              styleImageBase64,
              customer_photo_base64,
              {
                category: style.category?.toLowerCase() || 'upper_body',
                garmentDescription: `${style.name} ${style.category} using ${fabric.name} fabric`,
                garmentPrompt: `Design a ${style.category} inspired by the provided style reference, constructed with the provided fabric texture. Ensure the pattern scale is realistic, seams and lapels align with classic tailoring, and the output is a studio product rendering.`,
              }
            );
          },
          2, // maxRetries
          1000 // initialDelay
        );

        const ttgi = (Date.now() - startTime) / 1000;

        // Upload final output and garment images (prefix with data URI)
        console.log('📤 Uploading generated images...');
        const finalDataUri = `data:image/png;base64,${result.finalImageBase64}`;
        const garmentDataUri = `data:image/png;base64,${result.customGarmentBase64}`;
        const outputResult = await uploadImage(finalDataUri, 'generations', req.tenantId);
        const customGarmentResult = await uploadImage(garmentDataUri, 'generations', req.tenantId);

        // Update generation record
        generationRecord.output_image_url = outputResult.url;
        generationRecord.output_thumbnail_url = outputResult.thumbnail_url;
        generationRecord.output_medium_url = outputResult.medium_url;
        generationRecord.status = 'Success';
        generationRecord.ttgi_seconds = ttgi;
        generationRecord.metadata = {
          custom_garment_url: customGarmentResult.url,
        };
        await generationRecord.save();

        // Deduct credit (skip for admin)
        if (!isAdmin) {
          await user.deductCredits(1);
        }

        // Auto-delete old generations
        await autoDeleteOldGenerations(req.tenantId);

        return res.status(201).json({
          success: true,
          message: 'Custom suit generated successfully',
          data: {
            generation_id: generationRecord.generation_id,
            output_image_url: ensureAbsoluteUrl(generationRecord.output_image_url, req),
            custom_garment_url: ensureAbsoluteUrl(customGarmentResult.url, req),
            ttgi_seconds: generationRecord.ttgi_seconds,
            credits_remaining: user.credits_remaining,
          },
        });
      }
    } catch (error) {
      console.error('❌ Generation failed after retries:', error);

      // Update generation record as failed (don't save to history per PRD)
      if (generationRecord) {
        generationRecord.status = 'Failed';
        generationRecord.error_message = error.message;
        generationRecord.retry_count = 2;
        await generationRecord.save();

        // Delete failed generation from history
        await Generation.deleteOne({ generation_id: generationRecord.generation_id });
      }

      return res.status(500).json({
        success: false,
        message: 'Generation failed after 2 auto-retry attempts. Please try again with a different image or contact support.',
        error: error.message,
      });
    }
  } catch (error) {
    console.error('Generate image error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating image',
      error: error.message,
    });
  }
};

/**
 * Get all generations for owner (with pagination and filters)
 * @route   GET /api/generations
 * @access  Private
 */
export const getGenerations = async (req, res) => {
  try {
    const { page = 1, limit = 20, customer_id, plan_type, workflow_type, date_from, date_to } = req.query;

    const skip = (page - 1) * limit;

    // Build query
    const query = buildTenantQuery(req, {});

    if (customer_id) {
      query.customer_id = customer_id;
    }

    if (plan_type) {
      query.plan_type = plan_type;
    }

    if (workflow_type) {
      query.workflow_type = workflow_type;
    }

    if (date_from || date_to) {
      query.created_at = {};
      if (date_from) {
        query.created_at.$gte = new Date(date_from);
      }
      if (date_to) {
        query.created_at.$lte = new Date(date_to);
      }
    }

    // Only fetch successful generations
    query.status = 'Success';

    const generations = await Generation.find(query)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Generation.countDocuments(query);

    const formatted = generations.map((g) => {
      const obj = g.toObject();
      obj.output_image_url = ensureAbsoluteUrl(obj.output_image_url, req);
      obj.output_thumbnail_url = ensureAbsoluteUrl(obj.output_thumbnail_url || obj.output_image_url, req);
      obj.output_medium_url = ensureAbsoluteUrl(obj.output_medium_url || obj.output_image_url, req);
      return obj;
    });

    res.status(200).json({
      success: true,
      data: {
        generations: formatted,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Get generations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching generations',
    });
  }
};

/**
 * Get single generation
 * @route   GET /api/generations/:id
 * @access  Private
 */
export const getGenerationById = async (req, res) => {
  try {
    const { id } = req.params;

    const generation = await Generation.findOne({
      generation_id: id,
      owner_id: req.tenantId,
    });

    if (!generation) {
      return res.status(404).json({
        success: false,
        message: 'Generation not found',
      });
    }

    const obj = generation.toObject();
    obj.output_image_url = ensureAbsoluteUrl(obj.output_image_url, req);
    obj.output_thumbnail_url = ensureAbsoluteUrl(obj.output_thumbnail_url || obj.output_image_url, req);
    obj.output_medium_url = ensureAbsoluteUrl(obj.output_medium_url || obj.output_image_url, req);

    res.status(200).json({
      success: true,
      data: obj,
    });
  } catch (error) {
    console.error('Get generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching generation',
    });
  }
};

/**
 * Delete generation
 * @route   DELETE /api/generations/:id
 * @access  Private
 */
export const deleteGeneration = async (req, res) => {
  try {
    const { id } = req.params;

    const generation = await Generation.findOne({
      generation_id: id,
      owner_id: req.tenantId,
    });

    if (!generation) {
      return res.status(404).json({
        success: false,
        message: 'Generation not found',
      });
    }

    await Generation.deleteOne({ generation_id: id });

    res.status(200).json({
      success: true,
      message: 'Generation deleted successfully',
    });
  } catch (error) {
    console.error('Delete generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting generation',
    });
  }
};

export default {
  getWorkflowOptions,
  generateImage,
  getGenerations,
  getGenerationById,
  deleteGeneration,
};
