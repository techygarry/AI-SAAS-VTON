import { useState, useEffect } from 'react';
import { Plus, Users as UsersIcon, Edit2, Trash2, X, Upload, Phone, User } from 'lucide-react';
import { customerService } from '../../api/services';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { usePagination } from '../../hooks/usePagination';
import { validateImage, validatePhone } from '../../utils/validators';
import { formatPhoneNumber } from '../../utils/formatters';
import toast from 'react-hot-toast';

const CustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const pagination = usePagination();

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, id: null });

  const [formData, setFormData] = useState({ name: '', phone: '' });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCustomers();
  }, [pagination.page]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const { data } = await customerService.getAll({
        page: pagination.page,
        limit: pagination.limit,
      });
      setCustomers(data.customers || []);
      pagination.setTotal(data.pagination?.total || 0);
    } catch (error) {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validation = validateImage(file);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const resetForm = () => {
    setFormData({ name: '', phone: '' });
    setPhotoFile(null);
    setPhotoPreview(null);
    setEditingCustomer(null);
  };

  const handleAdd = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('Name is required');
      return;
    }

    if (!formData.phone || !validatePhone(formData.phone)) {
      toast.error('Valid phone number is required');
      return;
    }

    if (!photoFile) {
      toast.error('Customer photo is required');
      return;
    }

    setSubmitting(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('phone', formData.phone);
      formDataToSend.append('photo', photoFile);

      await customerService.create(formDataToSend);
      toast.success('Customer added successfully');
      setShowAddModal(false);
      resetForm();
      fetchCustomers();
    } catch (error) {
      toast.error(error.message || 'Failed to add customer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('Name is required');
      return;
    }

    if (!formData.phone || !validatePhone(formData.phone)) {
      toast.error('Valid phone number is required');
      return;
    }

    setSubmitting(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('phone', formData.phone);
      if (photoFile) {
        formDataToSend.append('photo', photoFile);
      }

      await customerService.update(editingCustomer.customer_id, formDataToSend);
      toast.success('Customer updated successfully');
      setShowEditModal(false);
      resetForm();
      fetchCustomers();
    } catch (error) {
      toast.error(error.message || 'Failed to update customer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);

    try {
      await customerService.delete(deleteConfirm.id);
      toast.success('Customer deleted successfully');
      setDeleteConfirm({ show: false, id: null });
      fetchCustomers();
    } catch (error) {
      toast.error('Failed to delete customer');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (customer) => {
    setEditingCustomer(customer);
    setFormData({ name: customer.name, phone: customer.phone });
    setPhotoPreview(customer.photo_thumbnail_url || customer.photo_url);
    setShowEditModal(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customer Management</h1>
          <p className="text-sm text-gray-600 mt-1">Manage your customer database</p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="btn btn-primary">
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : customers.length === 0 ? (
          <EmptyState
            icon={UsersIcon}
            title="No customers yet"
            description="Add your first customer to get started"
            action={
              <button onClick={() => setShowAddModal(true)} className="btn btn-primary text-sm">
                <Plus className="w-4 h-4" />
                Add Customer
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {customers.map((customer) => (
                <div key={customer.customer_id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-3">
                    <img
                      src={customer.photo_thumbnail_url || customer.photo_url}
                      alt={customer.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{customer.name}</p>
                      <p className="text-xs text-gray-500">{formatPhoneNumber(customer.phone)}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => openEditModal(customer)} className="flex-1 btn btn-outline text-xs py-1.5">
                      <Edit2 className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteConfirm({ show: true, id: customer.customer_id })}
                      className="flex-1 btn btn-outline text-xs py-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={pagination.goToPage}
              hasNextPage={pagination.hasNextPage}
              hasPrevPage={pagination.hasPrevPage}
            />
          </>
        )}
      </div>

      {/* Add Modal */}
      <Modal isOpen={showAddModal} onClose={() => { setShowAddModal(false); resetForm(); }} title="Add New Customer" size="md">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="label"><User className="w-3.5 h-3.5 inline mr-1" />Customer Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., John Doe"
              className="input"
              required
            />
          </div>

          <div>
            <label className="label"><Phone className="w-3.5 h-3.5 inline mr-1" />Phone Number</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">Customer Photo</label>
            {photoPreview ? (
              <div className="relative">
                <img src={photoPreview} alt="Preview" className="w-full h-48 object-cover rounded-lg" />
                <button
                  type="button"
                  onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}
                  className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="block cursor-pointer">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-500 transition-colors">
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">Click to upload photo</p>
                  <p className="text-xs text-gray-500">PNG, JPG up to 10MB</p>
                </div>
                <input type="file" accept="image/*" onChange={handlePhotoSelect} className="hidden" required />
              </label>
            )}
          </div>

          <div className="flex gap-2 pt-4">
            <button type="button" onClick={() => { setShowAddModal(false); resetForm(); }} className="flex-1 btn btn-outline" disabled={submitting}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="flex-1 btn btn-primary">
              {submitting ? 'Adding...' : 'Add Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={showEditModal} onClose={() => { setShowEditModal(false); resetForm(); }} title="Edit Customer" size="md">
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="label"><User className="w-3.5 h-3.5 inline mr-1" />Customer Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., John Doe"
              className="input"
              required
            />
          </div>

          <div>
            <label className="label"><Phone className="w-3.5 h-3.5 inline mr-1" />Phone Number</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">Customer Photo (optional - keep existing if not changed)</label>
            {photoPreview && (
              <div className="relative mb-2">
                <img src={photoPreview} alt="Preview" className="w-full h-48 object-cover rounded-lg" />
                {photoFile && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoFile(null);
                      setPhotoPreview(editingCustomer?.photo_thumbnail_url || editingCustomer?.photo_url);
                    }}
                    className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
            <label className="block cursor-pointer">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-primary-500 transition-colors">
                <Upload className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                <p className="text-xs text-gray-600">Click to change photo</p>
              </div>
              <input type="file" accept="image/*" onChange={handlePhotoSelect} className="hidden" />
            </label>
          </div>

          <div className="flex gap-2 pt-4">
            <button type="button" onClick={() => { setShowEditModal(false); resetForm(); }} className="flex-1 btn btn-outline" disabled={submitting}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="flex-1 btn btn-primary">
              {submitting ? 'Updating...' : 'Update Customer'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteConfirm.show}
        onClose={() => setDeleteConfirm({ show: false, id: null })}
        onConfirm={handleDelete}
        title="Delete Customer"
        message="Are you sure you want to delete this customer? This action cannot be undone."
        confirmText="Delete"
        type="danger"
        loading={submitting}
      />
    </div>
  );
};

export default CustomersPage;
