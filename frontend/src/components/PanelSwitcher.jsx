import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Shield, User, ChevronDown } from 'lucide-react';

/**
 * Panel Switcher Component
 * Allows admins to seamlessly switch between Admin Panel and User Dashboard
 */
const PanelSwitcher = ({ user }) => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Only show for admin users
  if (!user || user.role !== 'admin') {
    return null;
  }

  const isAdminPanel = location.pathname.startsWith('/admin');
  const currentPanel = isAdminPanel ? 'Admin Panel' : 'User Dashboard';
  const Icon = isAdminPanel ? Shield : User;

  const handleSwitch = () => {
    if (isAdminPanel) {
      // Switch to user dashboard
      navigate('/dashboard');
    } else {
      // Switch to admin panel
      navigate('/admin');
    }
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
      >
        <Icon className="w-4 h-4" />
        <span className="text-sm font-medium">{currentPanel}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full left-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-20">
            <div className="p-2">
              <button
                onClick={handleSwitch}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  !isAdminPanel
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'hover:bg-gray-50'
                }`}
                disabled={!isAdminPanel}
              >
                <User className="w-5 h-5" />
                <div className="flex-1 text-left">
                  <p className="text-sm font-medium text-gray-900">User Dashboard</p>
                  <p className="text-xs text-gray-500">Test user experience</p>
                </div>
                {!isAdminPanel && (
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                    Current
                  </span>
                )}
              </button>

              <button
                onClick={handleSwitch}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors mt-1 ${
                  isAdminPanel
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'hover:bg-gray-50'
                }`}
                disabled={isAdminPanel}
              >
                <Shield className="w-5 h-5" />
                <div className="flex-1 text-left">
                  <p className="text-sm font-medium text-gray-900">Admin Panel</p>
                  <p className="text-xs text-gray-500">Manage platform</p>
                </div>
                {isAdminPanel && (
                  <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded">
                    Current
                  </span>
                )}
              </button>
            </div>

            <div className="border-t border-gray-200 px-4 py-3 bg-gray-50 rounded-b-lg">
              <p className="text-xs text-gray-600">
                <span className="font-medium">Admin Mode:</span> Seamlessly switch between panels for testing and management
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default PanelSwitcher;
