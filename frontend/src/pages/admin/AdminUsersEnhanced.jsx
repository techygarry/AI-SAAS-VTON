import { useState, useEffect } from 'react';
import { Users, Search, Edit2, CreditCard, Activity, X, Plus, Trash2, Ban, Eye, UserPlus } from 'lucide-react';
import { adminService } from '../../api/services';
import { PLAN_TYPES } from '../../constants';
import { formatDate } from '../../utils/formatters';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import { usePagination } from '../../hooks/usePagination';
import toast from 'react-hot-toast';

const AdminUsersEnhanced = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);

  // Modals
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCancelSubModal, setShowCancelSubModal] = useState(false);

  const pagination = usePagination();

  // Edit forms
  const [creditOperation, setCreditOperation] = useState('add');
  const [creditAmount, setCreditAmount] = useState('');
  const [newPlan, setNewPlan] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Create form
  const [createForm, setCreateForm] = useState({
    name: '',
    business_name: '',
    email: '',
    password: '',
    phone: '',
    plan_type: 'Basic',
    credits_remaining: '300'
  });

  // Cancel subscription
  const [cancelImmediately, setCancelImmediately] = useState(false);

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

  const handleCreateUser = () => {
    setCreateForm({
      name: '',
      business_name: '',
      email: '',
      password: '',
      phone: '',
      plan_type: 'Basic',
      credits_remaining: '300'
    });
    setShowCreateModal(true);
  };

  const handleSubmitCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await adminService.createUser({
        ...createForm,
        credits_remaining: parseInt(createForm.credits_remaining)
      });

      toast.success('User created successfully');
      setShowCreateModal(false);
      fetchUsers();
    } catch (error) {
      toast.error(error.message || 'Failed to create user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = (user) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    setSubmitting(true);
    try {
      await adminService.deleteUser(selectedUser.user_id);
      toast.success('User deleted successfully');
      setShowDeleteModal(false);
      fetchUsers();
    } catch (error) {
      toast.error(error.message || 'Failed to delete user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelSubscription = (user) => {
    setSelectedUser(user);
    setCancelImmediately(false);
    setShowCancelSubModal(true);
  };

  const handlePauseResumeSubscription = async (user) => {
    const isPaused = user.stripe_subscription_status === 'paused';
    const nextAction = isPaused ? 'resume' : 'pause';
    const confirmText = isPaused
      ? 'Resume Stripe subscription billing for this user?'
      : 'Pause Stripe subscription billing for this user?';
    if (!window.confirm(confirmText)) return;

    try {
      setSubmitting(true);
      await adminService.pauseSubscription(user.user_id, {
        action: nextAction,
      });
      toast.success(isPaused ? 'Subscription resumed' : 'Subscription paused');
      fetchUsers();
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Failed to update subscription');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCancelSubscription = async () => {
    setSubmitting(true);
    try {
      await adminService.cancelSubscription(selectedUser.user_id, {
        immediately: cancelImmediately
      });

      toast.success(`Subscription cancelled ${cancelImmediately ? 'immediately' : 'at period end'}`);
      setShowCancelSubModal(false);
      fetchUsers();
    } catch (error) {
      toast.error(error.message || 'Failed to cancel subscription');
    } finally {
      setSubmitting(false);
    }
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
        plan_type: newPlan
      });

      toast.success('Plan changed successfully');
      fetchUsers();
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
      setShowEditModal(false);
      fetchUsers();
    } catch (error) {
      toast.error(error.message || 'Failed to update status');
    } finally {
      setSubmitting(false);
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

  return (
    <div className="max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-7 h-7" />
            User Management
          </h1>
          <p className="text-sm text-gray-600 mt-1">Manage users, credits, plans, and subscriptions</p>
        </div>

        <button onClick={handleCreateUser} className="btn btn-primary">
          <UserPlus className="w-4 h-4" />
          Create User
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, email, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <LoadingSpinner size="lg" />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No users found</p>
            <button onClick={handleCreateUser} className="btn btn-outline mt-4">
              <UserPlus className="w-4 h-4" />
              Create First User
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plan</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Credits</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Joined</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {users.map((user) => (
                    <tr key={user.user_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{user.name}</div>
                          <div className="text-xs text-gray-500">{user.business_name}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm text-gray-900">{user.email}</div>
                          <div className="text-xs text-gray-500">{user.phone || 'N/A'}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant={getPlanBadgeVariant(user.plan_type)}>
                          {user.plan_type}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-primary-600">
                        {user.credits_remaining}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant={getStatusBadgeVariant(user.status)}>
                          {user.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleViewDetails(user)}
                            className="text-blue-600 hover:text-blue-900"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEditUser(user)}
                            className="text-green-600 hover:text-green-900"
                            title="Edit User"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {user.stripe_subscription_id && (
                            <button
                              onClick={() => handleCancelSubscription(user)}
                              className="text-orange-600 hover:text-orange-900"
                              title="Cancel Subscription"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                          {user.stripe_subscription_id && (
                            <button
                              onClick={() => handlePauseResumeSubscription(user)}
                              className="text-gray-600 hover:text-gray-900"
                              title={user.stripe_subscription_status === 'paused' ? 'Resume Subscription' : 'Pause Subscription'}
                            >
                              <Activity className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteUser(user)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete User"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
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

      {/* Create User Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New User"
      >
        <form onSubmit={handleSubmitCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name *</label>
              <input
                type="text"
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                className="input"
                required
              />
            </div>

            <div>
              <label className="label">Business Name</label>
              <input
                type="text"
                value={createForm.business_name}
                onChange={(e) => setCreateForm({ ...createForm, business_name: e.target.value })}
                className="input"
              />
            </div>
          </div>

          <div>
            <label className="label">Email *</label>
            <input
              type="email"
              value={createForm.email}
              onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">Password *</label>
            <input
              type="password"
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              className="input"
              required
              minLength={8}
            />
            <p className="text-xs text-gray-500 mt-1">Minimum 8 characters</p>
          </div>

          <div>
            <label className="label">Phone</label>
            <input
              type="tel"
              value={createForm.phone}
              onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
              className="input"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Plan Type</label>
              <select
                value={createForm.plan_type}
                onChange={(e) => setCreateForm({ ...createForm, plan_type: e.target.value })}
                className="input"
              >
                <option value="Basic">Basic</option>
                <option value="Pro">Pro</option>
                <option value="Pro Plus">Pro Plus</option>
              </select>
            </div>

            <div>
              <label className="label">Initial Credits</label>
              <input
                type="number"
                value={createForm.credits_remaining}
                onChange={(e) => setCreateForm({ ...createForm, credits_remaining: e.target.value })}
                className="input"
                min="0"
              />
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="btn btn-outline"
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Details, Edit, Delete, and Cancel Subscription Modals remain the same as before */}
      {/* I'll continue in the next part... */}
    </div>
  );
};

export default AdminUsersEnhanced;
