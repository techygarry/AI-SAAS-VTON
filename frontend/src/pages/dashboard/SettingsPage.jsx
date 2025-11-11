import { useState, useEffect } from 'react';
import { User, Lock, Upload, X, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { userService } from '../../api/services';
import { validateImage } from '../../utils/validators';
import { formatDate } from '../../utils/formatters';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const SettingsPage = () => {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Profile form
  const [profileData, setProfileData] = useState({
    name: '',
    business_name: '',
    email: '',
    phone: '',
    instagram_link: '',
  });

  // Password form
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  // Profile picture
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        business_name: user.business_name || '',
        email: user.email || '',
        phone: user.phone || '',
        instagram_link: user.instagram_link || '',
      });
      setProfilePicturePreview(user.profile_picture_url);
    }
  }, [user]);

  const handleProfilePictureSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validation = validateImage(file);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    setProfilePicture(file);
    setProfilePicturePreview(URL.createObjectURL(file));
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await userService.updateProfile(profileData);
      toast.success('Profile updated successfully');
      await refreshUser();
    } catch (error) {
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateProfilePicture = async () => {
    if (!profilePicture) {
      toast.error('Please select an image');
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      // Backend expects field name 'image'
      formData.append('image', profilePicture);

      await userService.uploadProfilePicture(formData);
      toast.success('Profile picture updated successfully');
      await refreshUser();
      setProfilePicture(null);
    } catch (error) {
      toast.error(error.message || 'Failed to update profile picture');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (passwordData.new_password !== passwordData.confirm_password) {
      toast.error('New passwords do not match');
      return;
    }

    if (passwordData.new_password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    setSubmitting(true);

    try {
      await userService.changePassword({
        current_password: passwordData.current_password,
        new_password: passwordData.new_password,
      });

      toast.success('Password changed successfully');
      setPasswordData({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });
    } catch (error) {
      toast.error(error.message || 'Failed to change password');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-600 mt-1">Manage your account settings and preferences</p>
      </div>

      {/* Profile Picture */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <User className="w-5 h-5" />
          Profile Picture
        </h3>

        <div className="flex items-center gap-4">
          <div className="relative">
            {profilePicturePreview ? (
              <img
                src={profilePicturePreview}
                alt="Profile"
                className="w-24 h-24 rounded-full object-cover border-2 border-gray-200"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center">
                <User className="w-12 h-12 text-gray-400" />
              </div>
            )}
            {profilePicture && (
              <button
                onClick={() => {
                  setProfilePicture(null);
                  setProfilePicturePreview(user?.profile_picture_url);
                }}
                className="absolute -top-1 -right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-700"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex-1">
            <label className="btn btn-outline cursor-pointer">
              <Upload className="w-4 h-4" />
              Choose Image
              <input
                type="file"
                accept="image/*"
                onChange={handleProfilePictureSelect}
                className="hidden"
              />
            </label>
            <p className="text-xs text-gray-500 mt-2">PNG, JPG up to 10MB</p>
          </div>

          {profilePicture && (
            <button
              onClick={handleUpdateProfilePicture}
              disabled={submitting}
              className="btn btn-primary"
            >
              <Save className="w-4 h-4" />
              {submitting ? 'Saving...' : 'Save Picture'}
            </button>
          )}
        </div>
      </div>

      {/* Profile Information */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <User className="w-5 h-5" />
          Profile Information
        </h3>

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <input
                type="text"
                value={profileData.name}
                onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                className="input"
                required
              />
            </div>

            <div>
              <label className="label">Business Name</label>
              <input
                type="text"
                value={profileData.business_name}
                onChange={(e) => setProfileData({ ...profileData, business_name: e.target.value })}
                className="input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                value={profileData.email}
                className="input bg-gray-50"
                disabled
              />
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>

            <div>
              <label className="label">Phone</label>
              <input
                type="tel"
                value={profileData.phone}
                className="input bg-gray-50"
                disabled
              />
              <p className="text-xs text-gray-500 mt-1">Phone cannot be changed</p>
            </div>
          </div>

          <div>
            <label className="label">Instagram Link (optional)</label>
            <input
              type="url"
              value={profileData.instagram_link}
              onChange={(e) => setProfileData({ ...profileData, instagram_link: e.target.value })}
              placeholder="https://instagram.com/yourbusiness"
              className="input"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary"
            >
              <Save className="w-4 h-4" />
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Change Password */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Lock className="w-5 h-5" />
          Change Password
        </h3>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="label">Current Password</label>
            <input
              type="password"
              value={passwordData.current_password}
              onChange={(e) => setPasswordData({ ...passwordData, current_password: e.target.value })}
              className="input"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">New Password</label>
              <input
                type="password"
                value={passwordData.new_password}
                onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                className="input"
                required
                minLength={8}
              />
            </div>

            <div>
              <label className="label">Confirm New Password</label>
              <input
                type="password"
                value={passwordData.confirm_password}
                onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                className="input"
                required
                minLength={8}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary"
            >
              <Lock className="w-4 h-4" />
              {submitting ? 'Changing...' : 'Change Password'}
            </button>
          </div>
        </form>
      </div>

      {/* Account Information */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Account Information</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Plan Type:</span>
            <span className="font-medium text-gray-900">{user?.plan_type}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Credits Remaining:</span>
            <span className="font-medium text-primary-600">{user?.credits_remaining}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Account Created:</span>
            <span className="font-medium text-gray-900">
              {formatDate(user?.createdAt)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
