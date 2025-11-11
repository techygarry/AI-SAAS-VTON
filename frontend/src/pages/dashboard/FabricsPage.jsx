import { useState, useEffect } from 'react';
import { Plus, Shirt, Edit2, Trash2, X, Upload } from 'lucide-react';
import { fabricService, adminService } from '../../api/services';
import { useAuth } from '../../contexts/AuthContext';
import { PLAN_TYPES, PRODUCT_CATEGORIES } from '../../constants';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { usePagination } from '../../hooks/usePagination';
import { validateImage } from '../../utils/validators';
import toast from 'react-hot-toast';

const FabricsPage = () => {
  const { user } = useAuth();
  const [fabrics, setFabrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const pagination = usePagination();

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingFabric, setEditingFabric] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, id: null });

  // Form states
  const [formData, setFormData] = useState({ name: '', category: 'Suits' });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [categories, setCategories] = useState([]);

  const canManageFabrics = user?.plan_type !== PLAN_TYPES.BASIC;

  useEffect(() => {
    fetchFabrics();
  }, [pagination.page, filter]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const { data } = await adminService.listCategories({ type: 'fabric' });
        const serverCats = (data.data?.categories || []).map((c) => c.name);
        setCategories(serverCats.length ? serverCats : PRODUCT_CATEGORIES);
        if (filter !== 'all' && !serverCats.includes(filter)) {
          setFilter('all');
        }
      } catch {
        setCategories(PRODUCT_CATEGORIES);
      }
    };
    loadCategories();
  }, []);

  const fetchFabrics = async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: pagination.limit };
      if (filter !== 'all') params.category = filter;

      const { data } = await fabricService.getAll(params);
      console.log("fabrics data", data);
      setFabrics(data?.fabrics || []);
      pagination.setTotal(data?.pagination?.total || 0);
    } catch (error) {
      toast.error('Failed to load fabrics');
    } finally {
      setLoading(false);
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validation = validateImage(file);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const resetForm = () => {
    const defaultCat = categories[0] || 'Suits';
    setFormData({ name: '', category: defaultCat });
    setImageFile(null);
    setImagePreview(null);
    setEditingFabric(null);
  };

  const handleAdd = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('Name is required');
      return;
    }

    if (!imageFile) {
      toast.error('Image is required');
      return;
    }

    setSubmitting(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('category', formData.category);
      formDataToSend.append('image', imageFile);

      await fabricService.create(formDataToSend);
      toast.success('Fabric added successfully');
      setShowAddModal(false);
      resetForm();
      fetchFabrics();
    } catch (error) {
      toast.error(error.message || 'Failed to add fabric');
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

    setSubmitting(true);

    try {
      if (imageFile) {
        const formDataToSend = new FormData();
        formDataToSend.append('name', formData.name);
        formDataToSend.append('category', formData.category);
        formDataToSend.append('image', imageFile);

        await fabricService.update(editingFabric.fabric_id, formDataToSend);
      } else {
        await fabricService.update(editingFabric.fabric_id, {
          name: formData.name,
          category: formData.category,
        });
      }

      toast.success('Fabric updated successfully');
      setShowEditModal(false);
      resetForm();
      fetchFabrics();
    } catch (error) {
      toast.error(error.message || 'Failed to update fabric');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);

    try {
      await fabricService.delete(deleteConfirm.id);
      toast.success('Fabric deleted successfully');
      setDeleteConfirm({ show: false, id: null });
      fetchFabrics();
    } catch (error) {
      toast.error('Failed to delete fabric');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (fabric) => {
    setEditingFabric(fabric);
    setFormData({ name: fabric.name, category: fabric.category });
    setImagePreview(fabric.thumbnail_url || fabric.image_url);
    setShowEditModal(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fabric Library</h1>
          <p className="text-sm text-gray-600 mt-1">Manage your custom fabric collection</p>
        </div>
        {canManageFabrics && (
          <button
            onClick={() => setShowAddModal(true)}
            className="btn btn-primary"
          >
            <Plus className="w-4 h-4" />
            Add Fabric
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 text-xs rounded-lg whitespace-nowrap ${
            filter === 'all'
              ? 'bg-primary-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          All
        </button>
        {(categories.length ? categories : PRODUCT_CATEGORIES).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 text-xs rounded-lg whitespace-nowrap ${
              filter === cat
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Fabrics Grid */}
      <div className="card">
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : fabrics.length === 0 ? (
          <EmptyState
            icon={Shirt}
            title="No fabrics yet"
            description="Add your first custom fabric to get started"
            action={
              <button
                onClick={() => setShowAddModal(true)}
                className="btn btn-primary text-sm"
              >
                <Plus className="w-4 h-4" />
                Add Fabric
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {fabrics.map((fabric) => (
                <div
                  key={fabric.fabric_id}
                  className="border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow"
                >
                  <img
                    src={fabric.image_url}
                    alt={fabric.name}
                    className="w-full h-32 object-contain rounded-lg mb-2 bg-gray-50"
                  />
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {fabric.name}
                  </p>
                  <p className="text-xs text-gray-500 mb-2">{fabric.category}</p>
                  {!fabric.is_admin_default && canManageFabrics && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => openEditModal(fabric)}
                        className="flex-1 btn btn-outline text-xs py-1"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirm({ show: true, id: fabric.fabric_id })}
                        className="flex-1 btn btn-outline text-xs py-1 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  {fabric.is_admin_default && (
                    <span className="text-xs text-gray-400">Default</span>
                  )}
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
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          resetForm();
        }}
        title="Add New Fabric"
        size="md"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="label">Fabric Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Premium Cotton Blue"
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">Category</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="input"
            >
              {(categories.length ? categories : PRODUCT_CATEGORIES).map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Fabric Image</label>
            {imagePreview ? (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-full h-48 object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(null);
                  }}
                  className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="block cursor-pointer">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-500 transition-colors">
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">Click to upload image</p>
                  <p className="text-xs text-gray-500">PNG, JPG up to 10MB</p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                  required
                />
              </label>
            )}
          </div>

          <div className="flex gap-2 pt-4">
            <button
              type="button"
              onClick={() => {
                setShowAddModal(false);
                resetForm();
              }}
              className="flex-1 btn btn-outline"
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 btn btn-primary"
            >
              {submitting ? 'Adding...' : 'Add Fabric'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          resetForm();
        }}
        title="Edit Fabric"
        size="md"
      >
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="label">Fabric Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Premium Cotton Blue"
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">Category</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="input"
            >
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Fabric Image (optional - keep existing if not changed)</label>
            {imagePreview && (
              <div className="relative mb-2">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-full h-48 object-cover rounded-lg"
                />
                {imageFile && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(editingFabric?.thumbnail_url || editingFabric?.image_url);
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
                <p className="text-xs text-gray-600">Click to change image</p>
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex gap-2 pt-4">
            <button
              type="button"
              onClick={() => {
                setShowEditModal(false);
                resetForm();
              }}
              className="flex-1 btn btn-outline"
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 btn btn-primary"
            >
              {submitting ? 'Updating...' : 'Update Fabric'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={deleteConfirm.show}
        onClose={() => setDeleteConfirm({ show: false, id: null })}
        onConfirm={handleDelete}
        title="Delete Fabric"
        message="Are you sure you want to delete this fabric? This action cannot be undone."
        confirmText="Delete"
        type="danger"
        loading={submitting}
      />
    </div>
  );
};

export default FabricsPage;
