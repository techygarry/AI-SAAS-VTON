import { useState, useEffect } from 'react';
import { Users, Search, Edit2, CreditCard, Activity, X } from 'lucide-react';
import { adminService } from '../../api/services';
import { PLAN_TYPES } from '../../constants';
import { formatDate } from '../../utils/formatters';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import { usePagination } from '../../hooks/usePagination';
import toast from 'react-hot-toast';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const pagination = usePagination();

  // Edit forms
  const [creditOperation, setCreditOperation] = useState('add');
  const [creditAmount, setCreditAmount] = useState('');
  const [newPlan, setNewPlan] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, [pagination.page, searchTerm]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm || undefined
      };

      const { data } = await adminService.getOwners(params);
      setUsers(data.owners || []);
      pagination.setTotal(data.count || 0);
    } catch (error) {
      toast.error('Failed to load users');
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (user) => {
    try {
      const { data } = await adminService.getOwner(user.user_id);
      setSelectedUser(data.owner || data.data);
      setShowDetailsModal(true);
    } catch (error) {
      toast.error('Failed to load user details');
    }
  };

  const handleEditUser = (user) => {
    setSelectedUser(user);
    setCreditOperation('add');
    setCreditAmount('');
    setNewPlan(user.plan_type);
    setNewStatus(user.status);
    setShowEditModal(true);
  };

  const handleAdjustCredits = async () => {
    if (!creditAmount || isNaN(creditAmount)) {
      toast.error('Please enter a valid credit amount');
      return;
    }

    setSubmitting(true);
    try {
      await adminService.adjustCredits(selectedUser.user_id, {
        operation: creditOperation,
        amount: parseInt(creditAmount)
      });

      toast.success('Credits adjusted successfully');
      fetchUsers();
      setCreditAmount('');
    } catch (error) {
      toast.error(error.message || 'Failed to adjust credits');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePlan = async () => {
    if (!newPlan) {
      toast.error('Please select a plan');
      return;
    }

    setSubmitting(true);
    try {
      await adminService.changePlan(selectedUser.user_id, {
        new_plan_type: newPlan
      });

      toast.success('Plan changed successfully');
      fetchUsers();
      setShowEditModal(false);
    } catch (error) {
      toast.error(error.message || 'Failed to change plan');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeStatus = async () => {
    if (!newStatus) {
      toast.error('Please select a status');
      return;
    }

    setSubmitting(true);
    try {
      await adminService.updateStatus(selectedUser.user_id, {
        status: newStatus
      });

      toast.success('Status updated successfully');
      fetchUsers();
      setShowEditModal(false);
    } catch (error) {
      toast.error(error.message || 'Failed to update status');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelSubscription = async (user) => {
    if (!user.stripe_subscription_id) {
      toast.error('No active Stripe subscription for this user');
      return;
    }
    const confirmText = 'Cancel this subscription at period end? Click OK to confirm.';
    if (!window.confirm(confirmText)) return;
    try {
      setSubmitting(true);
      await adminService.cancelSubscription(user.user_id, { immediately: false });
      toast.success('Subscription set to cancel at period end');
      fetchUsers();
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Failed to cancel subscription');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePauseResumeSubscription = async (user) => {
    if (!user.stripe_subscription_id) {
      toast.error('No active Stripe subscription for this user');
      return;
    }
    const isPaused = user.stripe_subscription_status === 'paused';
    const nextAction = isPaused ? 'resume' : 'pause';
    const confirmText = isPaused
      ? 'Resume Stripe subscription billing for this user?'
      : 'Pause Stripe subscription billing for this user?';
    if (!window.confirm(confirmText)) return;
    try {
      setSubmitting(true);
      await adminService.pauseSubscription(user.user_id, { action: nextAction });
      toast.success(isPaused ? 'Subscription resumed' : 'Subscription paused');
      fetchUsers();
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Failed to update subscription');
    } finally {
      setSubmitting(false);
    }
  };

  const getPlanBadgeVariant = (plan) => {
    switch (plan) {
      case PLAN_TYPES.PRO_PLUS:
        return 'success';
      case PLAN_TYPES.PRO:
        return 'primary';
      default:
        return 'default';
    }
  };

  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'Active':
        return 'success';
      case 'Paused':
        return 'warning';
      case 'Deleted':
        return 'danger';
      default:
        return 'default';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-7 h-7" />
            User Management
          </h1>
          <p className="text-sm text-gray-600 mt-1">Manage all platform users and their subscriptions</p>
        </div>
      </div>

      {/* Search */}
      <div className="card">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-sm text-gray-600">No users found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Plan
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Credits
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Joined
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {users.map((user) => (
                    <tr key={user.user_id} className="hover:bg-gray-50">
                      <td className="px-4 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{user.name}</p>
                          {user.business_name && (
                            <p className="text-xs text-gray-500">{user.business_name}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-xs">
                          <p className="text-gray-900">{user.email}</p>
                          <p className="text-gray-500">{user.phone}</p>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={getPlanBadgeVariant(user.plan_type)}>
                          {user.plan_type}
                        </Badge>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-sm font-medium text-primary-600">
                          {user.credits_remaining}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={getStatusBadgeVariant(user.status)}>
                          {user.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-xs text-gray-500">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleViewDetails(user)}
                            className="btn btn-outline text-xs py-1 px-2"
                            title="View Details"
                          >
                            <Activity className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleEditUser(user)}
                            className="btn btn-outline text-xs py-1 px-2"
                            title="Edit User"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                        {user.stripe_subscription_id && (
                          <>
                            <button
                              onClick={() => handlePauseResumeSubscription(user)}
                              className="btn btn-outline text-xs py-1 px-2"
                              title={user.stripe_subscription_status === 'paused' ? 'Resume Subscription' : 'Pause Subscription'}
                            >
                              <Activity className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => handleCancelSubscription(user)}
                              className="btn btn-outline text-xs py-1 px-2"
                              title="Cancel Subscription"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </>
                        )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-gray-200 p-4">
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={pagination.goToPage}
                hasNextPage={pagination.hasNextPage}
                hasPrevPage={pagination.hasPrevPage}
              />
            </div>
          </>
        )}
      </div>

      {/* User Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="User Details"
        size="lg"
      >
        {selectedUser && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Name</label>
                <p className="text-sm text-gray-900">{selectedUser.name}</p>
              </div>
              <div>
                <label className="label">Business Name</label>
                <p className="text-sm text-gray-900">{selectedUser.business_name || 'N/A'}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Email</label>
                <p className="text-sm text-gray-900">{selectedUser.email}</p>
              </div>
              <div>
                <label className="label">Phone</label>
                <p className="text-sm text-gray-900">{selectedUser.phone}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="label">Plan Type</label>
                <Badge variant={getPlanBadgeVariant(selectedUser.plan_type)}>
                  {selectedUser.plan_type}
                </Badge>
              </div>
              <div>
                <label className="label">Credits</label>
                <p className="text-sm font-medium text-primary-600">
                  {selectedUser.credits_remaining}
                </p>
              </div>
              <div>
                <label className="label">Status</label>
                <Badge variant={getStatusBadgeVariant(selectedUser.status)}>
                  {selectedUser.status}
                </Badge>
              </div>
            </div>

            {selectedUser.stats && (
              <div className="grid grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="text-center">
                  <p className="text-xs text-gray-500">Products</p>
                  <p className="text-lg font-bold text-gray-900">
                    {selectedUser.stats.total_products || 0}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500">Fabrics</p>
                  <p className="text-lg font-bold text-gray-900">
                    {selectedUser.stats.total_fabrics || 0}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500">Styles</p>
                  <p className="text-lg font-bold text-gray-900">
                    {selectedUser.stats.total_styles || 0}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500">Generations</p>
                  <p className="text-lg font-bold text-gray-900">
                    {selectedUser.stats.total_generations || 0}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <label className="label">Stripe Customer ID</label>
                <p className="text-gray-600 font-mono">{selectedUser.stripe_customer_id || 'N/A'}</p>
              </div>
              <div>
                <label className="label">Subscription ID</label>
                <p className="text-gray-600 font-mono">
                  {selectedUser.stripe_subscription_id || 'N/A'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <label className="label">Created At</label>
                <p className="text-gray-900">{formatDate(selectedUser.createdAt)}</p>
              </div>
              <div>
                <label className="label">Last Updated</label>
                <p className="text-gray-900">{formatDate(selectedUser.updatedAt)}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit User Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit User"
        size="md"
      >
        {selectedUser && (
          <div className="space-y-6">
            {/* Adjust Credits */}
            <div className="border-b pb-4">
              <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                Adjust Credits
              </h4>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <select
                    value={creditOperation}
                    onChange={(e) => setCreditOperation(e.target.value)}
                    className="input flex-shrink-0"
                  >
                    <option value="add">Add</option>
                    <option value="subtract">Subtract</option>
                    <option value="set">Set To</option>
                  </select>
                  <input
                    type="number"
                    value={creditAmount}
                    onChange={(e) => setCreditAmount(e.target.value)}
                    placeholder="Amount"
                    className="input"
                    min="0"
                  />
                  <button
                    onClick={handleAdjustCredits}
                    disabled={submitting}
                    className="btn btn-primary whitespace-nowrap"
                  >
                    Apply
                  </button>
                </div>
                <p className="text-xs text-gray-500">
                  Current credits: {selectedUser.credits_remaining}
                </p>
              </div>
            </div>

            {/* Change Plan */}
            <div className="border-b pb-4">
              <h4 className="font-medium text-gray-900 mb-3">Change Plan</h4>
              <div className="space-y-3">
                <select
                  value={newPlan}
                  onChange={(e) => setNewPlan(e.target.value)}
                  className="input"
                >
                  <option value={PLAN_TYPES.BASIC}>{PLAN_TYPES.BASIC}</option>
                  <option value={PLAN_TYPES.PRO}>{PLAN_TYPES.PRO}</option>
                  <option value={PLAN_TYPES.PRO_PLUS}>{PLAN_TYPES.PRO_PLUS}</option>
                </select>
                <button
                  onClick={handleChangePlan}
                  disabled={submitting}
                  className="btn btn-primary w-full"
                >
                  Update Plan
                </button>
              </div>
            </div>

            {/* Change Status */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Change Status</h4>
              <div className="space-y-3">
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="input"
                >
                  <option value="Active">Active</option>
                  <option value="Paused">Paused</option>
                  <option value="Deleted">Deleted</option>
                </select>
                <button
                  onClick={handleChangeStatus}
                  disabled={submitting}
                  className="btn btn-primary w-full"
                >
                  Update Status
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminUsers;
