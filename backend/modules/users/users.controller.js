import User from '../../models/User.js';
import { uploadImage, deleteImage } from '../../config/localStorage.js';

export const getProfile = async (req, res) => {
  try {
    const user = await User.findOne({ user_id: req.userId });
    res.status(200).json({ success: true, user: user.toPublicJSON() });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching profile' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, business_name, instagram_link } = req.body;
    const user = await User.findOne({ user_id: req.userId });

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (name) user.name = name;
    if (business_name) user.business_name = business_name;
    if (instagram_link !== undefined) user.instagram_link = instagram_link;

    await user.save();
    res.status(200).json({ success: true, message: 'Profile updated successfully', user: user.toPublicJSON() });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating profile' });
  }
};

export const updateProfilePicture = async (req, res) => {
  try {
    const user = await User.findOne({ user_id: req.userId });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please provide an image' });
    }

    const base64 = req.file.buffer.toString('base64');
    const dataURI = `data:${req.file.mimetype};base64,${base64}`;
    const imageResult = await uploadImage(dataURI, 'profile-pictures', req.tenantId);

    user.profile_picture_url = imageResult.url;
    await user.save();

    res.status(200).json({ success: true, message: 'Profile picture updated', user: user.toPublicJSON() });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating profile picture' });
  }
};

export const changePassword = async (req, res) => {
  try {
    // Accept both camelCase and snake_case for compatibility
    const currentPassword = req.body.currentPassword || req.body.current_password;
    const newPassword = req.body.newPassword || req.body.new_password;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Please provide both current and new password' });
    }

    const user = await User.findOne({ user_id: req.userId }).select('+password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ success: false, message: 'Error changing password' });
  }
};

export const getCredits = async (req, res) => {
  try {
    const user = await User.findOne({ user_id: req.userId });
    res.status(200).json({
      success: true,
      credits_remaining: user.credits_remaining,
      plan_type: user.plan_type
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching credits' });
  }
};

export default {
  getProfile,
  updateProfile,
  updateProfilePicture,
  changePassword,
  getCredits
};
