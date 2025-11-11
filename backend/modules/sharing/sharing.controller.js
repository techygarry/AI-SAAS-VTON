import User from '../../models/User.js';
import Generation from '../../models/Generation.js';

/**
 * @desc    Generate WhatsApp share link (Pro Plus only)
 * @route   POST /api/sharing/whatsapp
 * @access  Private (Pro Plus only)
 */
export const generateWhatsAppShareLink = async (req, res) => {
  try {
    const { generation_id, phone_number, custom_message } = req.body;

    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check if user is Pro Plus
    if (user.plan_type !== 'Pro Plus') {
      return res.status(403).json({
        success: false,
        message: 'WhatsApp sharing is only available for Pro Plus users',
      });
    }

    // Validate generation ID
    if (!generation_id) {
      return res.status(400).json({
        success: false,
        message: 'Generation ID is required',
      });
    }

    // Fetch generation
    const generation = await Generation.findOne({
      generation_id,
      owner_id: req.tenantId,
    });

    if (!generation) {
      return res.status(404).json({
        success: false,
        message: 'Generation not found',
      });
    }

    // Build WhatsApp message
    const businessName = user.business_name || user.name;
    const instagramLink = user.instagram_link || '';

    const defaultMessage = `Here's your custom suit design from ${businessName}! 🤵\n\nView your design: ${generation.output_image_url}\n${instagramLink ? `\n📸 Follow us: ${instagramLink}` : ''}`;

    const message = custom_message || defaultMessage;

    // Build WhatsApp URL
    // Format: https://wa.me/<phone>?text=<message>
    let whatsappUrl = 'https://wa.me/';

    if (phone_number) {
      // Remove any non-digit characters from phone number
      const cleanPhone = phone_number.replace(/\D/g, '');
      whatsappUrl += cleanPhone;
    }

    // URL encode the message
    whatsappUrl += `?text=${encodeURIComponent(message)}`;

    res.status(200).json({
      success: true,
      data: {
        whatsapp_url: whatsappUrl,
        message,
        image_url: generation.output_image_url,
        phone_number: phone_number || 'Not specified',
      },
    });
  } catch (error) {
    console.error('Generate WhatsApp share link error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating WhatsApp share link',
    });
  }
};

/**
 * @desc    Get sharing options for user's plan
 * @route   GET /api/sharing/options
 * @access  Private
 */
export const getSharingOptions = async (req, res) => {
  try {
    const user = await User.findOne({ user_id: req.userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const options = {
      download: true, // All plans can download
      whatsapp: user.plan_type === 'Pro Plus', // Only Pro Plus
      email: false, // Not implemented in V1
      social_media: false, // Not implemented in V1
    };

    res.status(200).json({
      success: true,
      data: {
        plan: user.plan_type,
        sharing_options: options,
        business_name: user.business_name,
        instagram_link: user.instagram_link,
      },
    });
  } catch (error) {
    console.error('Get sharing options error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching sharing options',
    });
  }
};

export default {
  generateWhatsAppShareLink,
  getSharingOptions,
};
