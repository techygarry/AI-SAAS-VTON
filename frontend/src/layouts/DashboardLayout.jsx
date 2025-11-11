import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Shirt,
  Palette,
  Users,
  Wand2,
  CreditCard,
  Settings,
  LogOut,
  Menu,
  X,
  Coins,
  User,
  Bell,
  History
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Badge from '../components/ui/Badge';
import PanelSwitcher from '../components/PanelSwitcher';
import { formatCurrency } from '../utils/formatters';
import { PLAN_TYPES } from '../constants';

const DashboardLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const canAccessCustomLibrary = user?.plan_type !== PLAN_TYPES.BASIC;

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Generate', href: '/dashboard/generate', icon: Wand2 },
    { name: 'Generation History', href: '/dashboard/generations', icon: History },
    { name: 'Products', href: '/dashboard/products', icon: ShoppingBag },
    {
      name: 'Fabrics',
      href: '/dashboard/fabrics',
      icon: Shirt,
      disabled: !canAccessCustomLibrary,
      badge: !canAccessCustomLibrary ? 'Pro' : null,
    },
    {
      name: 'Styles',
      href: '/dashboard/styles',
      icon: Palette,
      disabled: !canAccessCustomLibrary,
      badge: !canAccessCustomLibrary ? 'Pro' : null,
    },
    { name: 'Customers', href: '/dashboard/customers', icon: Users },
    { name: 'Billing', href: '/dashboard/billing', icon: CreditCard },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getPlanBadgeVariant = (plan) => {
    if (plan === PLAN_TYPES.PRO_PLUS) return 'primary';
    if (plan === PLAN_TYPES.PRO) return 'info';
    return 'default';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation Bar */}
      <div className="fixed top-0 left-0 right-0 h-14 bg-white border-b border-gray-200 z-40">
        <div className="h-full px-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm">AI</span>
              </div>
              <span className="font-semibold text-gray-900 hidden sm:block">
                AI VTON Platform
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Panel Switcher (Admin Only) */}
            <PanelSwitcher user={user} />

            {/* Credits Display */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg border border-gray-200">
              <Coins className="w-4 h-4 text-primary-600" />
              <span className="text-sm font-semibold text-gray-900">
                {user?.credits_remaining || 0}
              </span>
              <span className="text-xs text-gray-500">credits</span>
            </div>

            {/* Notifications */}
            <button className="p-2 rounded-lg hover:bg-gray-100 relative">
              <Bell className="w-5 h-5 text-gray-600" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>

            {/* User Menu */}
            <div className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-gray-100 cursor-pointer">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium text-gray-900 leading-none">
                  {user?.name}
                </p>
                <p className="text-xs text-gray-500">{user?.business_name}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <div
        className={`fixed top-14 left-0 bottom-0 w-64 bg-white border-r border-gray-200 z-30 transform transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-full flex flex-col">
          {/* Plan Badge */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-500">Current Plan</span>
              <Badge variant={getPlanBadgeVariant(user?.plan_type)}>
                {user?.plan_type}
              </Badge>
            </div>
            <button
              onClick={() => navigate('/dashboard/billing')}
              className="w-full text-xs text-primary-600 hover:text-primary-700 font-medium text-left"
            >
              Upgrade Plan →
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-1">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;

              if (item.disabled) {
                return (
                  <div
                    key={item.name}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-400 cursor-not-allowed"
                  >
                    <item.icon className="w-5 h-5" />
                    <span className="flex-1 text-sm font-medium">{item.name}</span>
                    {item.badge && (
                      <Badge variant="primary" size="sm">{item.badge}</Badge>
                    )}
                  </div>
                );
              }

              return (
                <NavLink
                  key={item.name}
                  to={item.href}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`
                  }
                >
                  <item.icon className="w-5 h-5" />
                  <span className="flex-1 text-sm font-medium">{item.name}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Logout Button */}
          <div className="p-3 border-t border-gray-200">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-sm font-medium">Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="pt-14 lg:pl-64">
        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;
