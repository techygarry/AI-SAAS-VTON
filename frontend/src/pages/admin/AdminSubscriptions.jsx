import { useState, useEffect } from 'react';
import {
  CreditCard,
  Search,
  Eye,
  Calendar,
  DollarSign,
  TrendingUp,
  Users,
  X,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle
} from 'lucide-react';
import { adminService } from '../../api/services';
import { PLAN_TYPES } from '../../constants';
import { formatDate, formatCurrency } from '../../utils/formatters';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import { usePagination } from '../../hooks/usePagination';
import toast from 'react-hot-toast';

const AdminSubscriptions = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPlan, setFilterPlan] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [stats, setStats] = useState({
    totalSubscriptions: 0,
    activeSubscriptions: 0,
    totalRevenue: 0,
    monthlyRevenue: 0
  });
  const pagination = usePagination();

  useEffect(() => {
    fetchUsers();
    fetchStats();
  }, [pagination.page, searchTerm, filterPlan, filterStatus]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm || undefined,
        plan_type: filterPlan || undefined,
        status: filterStatus || undefined
      };

      const { data } = await adminService.getOwners(params);
      setUsers(data.owners || []);
      pagination.setTotal(data.count || 0);
    } catch (error) {
      toast.error('Failed to load subscriptions');
      console.error('Error loading subscriptions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const { data } = await adminService.getStats();
      if (data.success) {
        setStats({
          totalSubscriptions: data.data?.total_users || 0,
          activeSubscriptions: data.data?.active_users || 0,
          totalRevenue: data.data?.total_revenue || 0,
          monthlyRevenue: data.data?.monthly_revenue || 0
        });
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleViewDetails = async (user) => {
    try {
      const { data } = await adminService.getOwner(user.user_id);
      setSelectedUser(data.owner || data.data);
      setShowDetailsModal(true);
    } catch (error) {
      toast.error('Failed to load subscription details');
    }
  };

  const getPlanBadgeVariant = (plan) => {
    if (plan === PLAN_TYPES.PRO_PLUS) return 'primary';
    if (plan === PLAN_TYPES.PRO) return 'info';
    return 'default';
  };

  const getStatusBadgeVariant = (status) => {
    if (status === 'Active') return 'success';
    if (status === 'Paused') return 'warning';
    return 'danger';
  };

  const getSubscriptionStatusBadgeVariant = (status) => {
    if (status === 'active') return 'success';
    if (status === 'trialing') return 'info';
    if (status === 'past_due') return 'warning';
    return 'danger';
  };

  const getSubscriptionStatusIcon = (status) => {
    if (status === 'active') return <CheckCircle className="w-4 h-4" />;
    if (status === 'trialing') return <Clock className="w-4 h-4" />;
    if (status === 'past_due') return <AlertCircle className="w-4 h-4" />;
    return <XCircle className="w-4 h-4" />;
  };

  return (
    <div className="max-w-7xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <CreditCard className="w-7 h-7" />
          Subscription Management
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Manage user subscriptions, plans, and billing
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Subscriptions</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.totalSubscriptions}
              </p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-primary-100 flex items-center justify-center">
              <Users className="w-6 h-6 text-primary-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Subscriptions</p>
              <p className="text-2xl font-bold text-green-600 mt-1">
                {stats.activeSubscriptions}
              </p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(stats.totalRevenue)}
              </p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Monthly Revenue</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(stats.monthlyRevenue)}
              </p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-orange-100 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, email, or business..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>

          <select
            value={filterPlan}
            onChange={(e) => setFilterPlan(e.target.value)}
            className="input md:w-48"
          >
            <option value="">All Plans</option>
            <option value={PLAN_TYPES.BASIC}>Basic</option>
            <option value={PLAN_TYPES.PRO}>Pro</option>
            <option value={PLAN_TYPES.PRO_PLUS}>Pro Plus</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input md:w-48"
          >
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
            <option value="Deleted">Deleted</option>
          </select>
        </div>
      </div>

      {/* Subscriptions Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <LoadingSpinner size="lg" />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No subscriptions found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Plan
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Credits
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Stripe Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Subscription Date
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {users.map((user) => (
                    <tr key={user.user_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {user.name}
                          </div>
                          <div className="text-xs text-gray-500">{user.email}</div>
                          {user.business_name && (
                            <div className="text-xs text-gray-500">{user.business_name}</div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant={getPlanBadgeVariant(user.plan_type)}>
                          {user.plan_type}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-primary-600">
                          {user.credits_remaining}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant={getStatusBadgeVariant(user.status)}>
                          {user.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {user.stripe_subscription_status ? (
                          <Badge variant={getSubscriptionStatusBadgeVariant(user.stripe_subscription_status)}>
                            <span className="flex items-center gap-1">
                              {getSubscriptionStatusIcon(user.stripe_subscription_status)}
                              {user.stripe_subscription_status}
                            </span>
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400">No subscription</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(user.subscription_start_date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleViewDetails(user)}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination {...pagination} />
          </>
        )}
      </div>

      {/* Subscription Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Subscription Details"
        maxWidth="max-w-3xl"
      >
        {selectedUser && (
          <div className="space-y-6">
            {/* User Info */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">User Information</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-600">Name</p>
                  <p className="font-medium text-gray-900">{selectedUser.name}</p>
                </div>
                <div>
                  <p className="text-gray-600">Email</p>
                  <p className="font-medium text-gray-900">{selectedUser.email}</p>
                </div>
                <div>
                  <p className="text-gray-600">Phone</p>
                  <p className="font-medium text-gray-900">{selectedUser.phone || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-gray-600">Business Name</p>
                  <p className="font-medium text-gray-900">{selectedUser.business_name || 'N/A'}</p>
                </div>
              </div>
            </div>

            {/* Subscription Info */}
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Subscription Details</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-600">Current Plan</p>
                  <Badge variant={getPlanBadgeVariant(selectedUser.plan_type)}>
                    {selectedUser.plan_type}
                  </Badge>
                </div>
                <div>
                  <p className="text-gray-600">Credits Remaining</p>
                  <p className="font-medium text-primary-600">{selectedUser.credits_remaining}</p>
                </div>
                <div>
                  <p className="text-gray-600">Account Status</p>
                  <Badge variant={getStatusBadgeVariant(selectedUser.status)}>
                    {selectedUser.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-gray-600">Subscription Start</p>
                  <p className="font-medium text-gray-900">
                    {formatDate(selectedUser.subscription_start_date)}
                  </p>
                </div>
                {selectedUser.subscription_end_date && (
                  <div>
                    <p className="text-gray-600">Subscription End</p>
                    <p className="font-medium text-gray-900">
                      {formatDate(selectedUser.subscription_end_date)}
                    </p>
                  </div>
                )}
                {selectedUser.stripe_current_period_end && (
                  <div>
                    <p className="text-gray-600">Current Period End</p>
                    <p className="font-medium text-gray-900">
                      {formatDate(selectedUser.stripe_current_period_end)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Stripe Info */}
            {selectedUser.stripe_customer_id && (
              <div className="border-t pt-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Stripe Information</h3>
                <div className="grid grid-cols-1 gap-3 text-sm">
                  <div>
                    <p className="text-gray-600">Customer ID</p>
                    <p className="font-mono text-xs text-gray-900">{selectedUser.stripe_customer_id}</p>
                  </div>
                  {selectedUser.stripe_subscription_id && (
                    <div>
                      <p className="text-gray-600">Subscription ID</p>
                      <p className="font-mono text-xs text-gray-900">{selectedUser.stripe_subscription_id}</p>
                    </div>
                  )}
                  {selectedUser.stripe_subscription_status && (
                    <div>
                      <p className="text-gray-600">Subscription Status</p>
                      <Badge variant={getSubscriptionStatusBadgeVariant(selectedUser.stripe_subscription_status)}>
                        <span className="flex items-center gap-1">
                          {getSubscriptionStatusIcon(selectedUser.stripe_subscription_status)}
                          {selectedUser.stripe_subscription_status}
                        </span>
                      </Badge>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Account Dates */}
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Account Timeline</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-600">Account Created</p>
                  <p className="font-medium text-gray-900">{formatDate(selectedUser.createdAt)}</p>
                </div>
                <div>
                  <p className="text-gray-600">Last Updated</p>
                  <p className="font-medium text-gray-900">{formatDate(selectedUser.updatedAt)}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminSubscriptions;
