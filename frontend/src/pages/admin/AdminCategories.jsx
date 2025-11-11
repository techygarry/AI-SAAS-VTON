import { useState, useEffect } from 'react';
import {
  Package,
  Upload,
  Shirt,
  Palette,
  ShoppingBag,
  Image as ImageIcon,
  X,
  Eye,
  Trash2,
  Plus,
  Search
} from 'lucide-react';
import { adminService, productService, fabricService, styleService } from '../../api/services';
import { PRODUCT_CATEGORIES } from '../../constants';
import { formatDate } from '../../utils/formatters';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';

const AdminCategories = () => {
  const [activeTab, setActiveTab] = useState('products');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Products
  const [products, setProducts] = useState([]);
  const [productForm, setProductForm] = useState({
    name: '',
    category: '',
    image: null
  });
  const [productPreview, setProductPreview] = useState(null);

  // Fabrics
  const [fabrics, setFabrics] = useState([]);
  const [fabricForm, setFabricForm] = useState({
    name: '',
    image: null
  });
  const [fabricPreview, setFabricPreview] = useState(null);

  // Styles
  const [styles, setStyles] = useState([]);
  const [styleForm, setStyleForm] = useState({
    name: '',
    image: null
  });
  const [stylePreview, setStylePreview] = useState(null);

  // Category management
  const [categories, setCategories] = useState({ product: [], fabric: [], style: [] });
  const [newCategory, setNewCategory] = useState({ product: '', fabric: '', style: '' });

  // Modal states
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);

  useEffect(() => {
    fetchDefaults();
    fetchCategories();
  }, [activeTab]);

  const fetchDefaults = async () => {
    setLoading(true);
    try {
      if (activeTab === 'products') {
        const { data } = await productService.getAll({ limit: 1000 });
        const list = (data.products || data.data?.products || []).filter((p) => p.is_admin_default);
        setProducts(list);
      } else if (activeTab === 'fabrics') {
        const { data } = await fabricService.getAll({ limit: 1000 });
        const list = (data.fabrics || data.data?.fabrics || []).filter((f) => f.is_admin_default);
        setFabrics(list);
      } else if (activeTab === 'styles') {
        const { data } = await styleService.getAll({ limit: 1000 });
        const list = (data.styles || data.data?.styles || []).filter((s) => s.is_admin_default);
        setStyles(list);
      }
    } catch (error) {
      console.error('Error fetching defaults:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data } = await adminService.listCategories();
      const items = data.data?.categories || [];
      setCategories({
        product: items.filter((c) => c.type === 'product'),
        fabric: items.filter((c) => c.type === 'fabric'),
        style: items.filter((c) => c.type === 'style'),
      });
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleAddCategory = async (type) => {
    const name = newCategory[type]?.trim();
    if (!name) {
      toast.error('Provide category name');
      return;
    }
    try {
      await adminService.createCategory({ type, name });
      toast.success('Category added');
      setNewCategory({ ...newCategory, [type]: '' });
      fetchCategories();
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Failed to add category');
    }
  };

  const handleDeleteCategory = async (category_id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await adminService.deleteCategory(category_id);
      toast.success('Category deleted');
      fetchCategories();
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Failed to delete category');
    }
  };

  const handleProductImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    setProductForm({ ...productForm, image: file });
    setProductPreview(URL.createObjectURL(file));
  };

  const handleFabricImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    setFabricForm({ ...fabricForm, image: file });
    setFabricPreview(URL.createObjectURL(file));
  };

  const handleStyleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    setStyleForm({ ...styleForm, image: file });
    setStylePreview(URL.createObjectURL(file));
  };

  const handleUploadProduct = async (e) => {
    e.preventDefault();

    if (!productForm.name || !productForm.category || !productForm.image) {
      toast.error('Please fill all fields');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('name', productForm.name);
      formData.append('category', productForm.category);
      formData.append('image', productForm.image);
      formData.append('is_default', 'true');

      await adminService.uploadDefaultProduct(formData);
      toast.success('Default product uploaded successfully');

      setProductForm({ name: '', category: '', image: null });
      setProductPreview(null);
      setShowUploadModal(false);
      fetchDefaults();
    } catch (error) {
      toast.error(error.message || 'Failed to upload product');
    } finally {
      setUploading(false);
    }
  };

  const handleUploadFabric = async (e) => {
    e.preventDefault();

    if (!fabricForm.name || !fabricForm.image) {
      toast.error('Please fill all fields');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('name', fabricForm.name);
      formData.append('image', fabricForm.image);
      formData.append('is_default', 'true');

      await adminService.uploadDefaultFabric(formData);
      toast.success('Default fabric uploaded successfully');

      setFabricForm({ name: '', image: null });
      setFabricPreview(null);
      setShowUploadModal(false);
      fetchDefaults();
    } catch (error) {
      toast.error(error.message || 'Failed to upload fabric');
    } finally {
      setUploading(false);
    }
  };

  const handleUploadStyle = async (e) => {
    e.preventDefault();

    if (!styleForm.name || !styleForm.image) {
      toast.error('Please fill all fields');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('name', styleForm.name);
      formData.append('image', styleForm.image);
      formData.append('is_default', 'true');

      await adminService.uploadDefaultStyle(formData);
      toast.success('Default style uploaded successfully');

      setStyleForm({ name: '', image: null });
      setStylePreview(null);
      setShowUploadModal(false);
      fetchDefaults();
    } catch (error) {
      toast.error(error.message || 'Failed to upload style');
    } finally {
      setUploading(false);
    }
  };

  const handleViewItem = (item) => {
    setPreviewItem(item);
    setShowPreviewModal(true);
  };

  const handleDeleteItem = async (id, type) => {
    if (!confirm('Are you sure you want to delete this item?')) return;

    try {
      if (type === 'product') {
        await productService.delete(id);
      } else if (type === 'fabric') {
        await fabricService.delete(id);
      } else if (type === 'style') {
        await styleService.delete(id);
      }

      toast.success('Item deleted successfully');
      fetchDefaults();
    } catch (error) {
      toast.error(error.message || 'Failed to delete item');
    }
  };

  const openUploadModal = () => {
    // Reset forms
    setProductForm({ name: '', category: '', image: null });
    setFabricForm({ name: '', image: null });
    setStyleForm({ name: '', image: null });
    setProductPreview(null);
    setFabricPreview(null);
    setStylePreview(null);
    setShowUploadModal(true);
  };

  const tabs = [
    { id: 'products', name: 'Default Products', icon: ShoppingBag, count: products.length },
    { id: 'fabrics', name: 'Default Fabrics', icon: Shirt, count: fabrics.length },
    { id: 'styles', name: 'Default Styles', icon: Palette, count: styles.length },
  ];

  return (
    <div className="max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Package className="w-7 h-7" />
            Items & Default Content
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Manage default products, fabrics, and styles visible to all users
          </p>
        </div>

        <button onClick={openUploadModal} className="btn btn-primary">
          <Plus className="w-4 h-4" />
          Upload New
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors
                  ${activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                {tab.name}
                <Badge variant={activeTab === tab.id ? 'primary' : 'default'} size="sm">
                  {tab.count}
                </Badge>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Category Management */}
      <div className="card">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">Manage Categories</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {['product', 'fabric', 'style'].map((type) => (
            <div key={type}>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-gray-900 capitalize">{type} categories</h4>
              </div>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={newCategory[type]}
                  onChange={(e) => setNewCategory({ ...newCategory, [type]: e.target.value })}
                  className="input"
                  placeholder={`Add ${type} category`}
                />
                <button onClick={() => handleAddCategory(type)} className="btn btn-primary whitespace-nowrap">
                  Add
                </button>
              </div>
              <div className="space-y-2 max-h-48 overflow-auto pr-1">
                {categories[type].length === 0 ? (
                  <p className="text-xs text-gray-500">No categories yet</p>
                ) : (
                  categories[type].map((cat) => (
                    <div key={cat.category_id} className="flex items-center justify-between text-sm border border-gray-200 rounded-md px-3 py-1.5">
                      <span>{cat.name}</span>
                      <button onClick={() => handleDeleteCategory(cat.category_id)} className="text-red-600 hover:text-red-800">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="card">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <>
            {/* Products Tab */}
            {activeTab === 'products' && (
              <div>
                {products.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No default products yet</p>
                    <button
                      onClick={openUploadModal}
                      className="btn btn-outline mt-4"
                    >
                      <Plus className="w-4 h-4" />
                      Upload First Product
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {products.map((product) => (
                      <div
                        key={product.product_id}
                        className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow"
                      >
                        <div className="aspect-square bg-gray-100 relative">
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 right-2 flex gap-1">
                            <button
                              onClick={() => handleViewItem(product)}
                              className="p-1.5 bg-white rounded-lg shadow-sm hover:bg-gray-50"
                            >
                              <Eye className="w-4 h-4 text-gray-600" />
                            </button>
                            <button
                              onClick={() => handleDeleteItem(product.product_id, 'product')}
                              className="p-1.5 bg-white rounded-lg shadow-sm hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </button>
                          </div>
                        </div>
                        <div className="p-3">
                          <h3 className="font-medium text-gray-900 truncate">{product.name}</h3>
                          <div className="flex items-center justify-between mt-2">
                            <Badge variant="info" size="sm">{product.category}</Badge>
                            <span className="text-xs text-gray-500">
                              {formatDate(product.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Fabrics Tab */}
            {activeTab === 'fabrics' && (
              <div>
                {fabrics.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <Shirt className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No default fabrics yet</p>
                    <button
                      onClick={openUploadModal}
                      className="btn btn-outline mt-4"
                    >
                      <Plus className="w-4 h-4" />
                      Upload First Fabric
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {fabrics.map((fabric) => (
                      <div
                        key={fabric.fabric_id}
                        className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow"
                      >
                        <div className="aspect-square bg-gray-100 relative">
                          <img
                            src={fabric.image_url}
                            alt={fabric.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 right-2 flex gap-1">
                            <button
                              onClick={() => handleViewItem(fabric)}
                              className="p-1.5 bg-white rounded-lg shadow-sm hover:bg-gray-50"
                            >
                              <Eye className="w-4 h-4 text-gray-600" />
                            </button>
                            <button
                              onClick={() => handleDeleteItem(fabric.fabric_id, 'fabric')}
                              className="p-1.5 bg-white rounded-lg shadow-sm hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </button>
                          </div>
                        </div>
                        <div className="p-3">
                          <h3 className="font-medium text-gray-900 truncate">{fabric.name}</h3>
                          <p className="text-xs text-gray-500 mt-2">
                            {formatDate(fabric.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Styles Tab */}
            {activeTab === 'styles' && (
              <div>
                {styles.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <Palette className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No default styles yet</p>
                    <button
                      onClick={openUploadModal}
                      className="btn btn-outline mt-4"
                    >
                      <Plus className="w-4 h-4" />
                      Upload First Style
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {styles.map((style) => (
                      <div
                        key={style.style_id}
                        className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow"
                      >
                        <div className="aspect-square bg-gray-100 relative">
                          <img
                            src={style.image_url}
                            alt={style.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 right-2 flex gap-1">
                            <button
                              onClick={() => handleViewItem(style)}
                              className="p-1.5 bg-white rounded-lg shadow-sm hover:bg-gray-50"
                            >
                              <Eye className="w-4 h-4 text-gray-600" />
                            </button>
                            <button
                              onClick={() => handleDeleteItem(style.style_id, 'style')}
                              className="p-1.5 bg-white rounded-lg shadow-sm hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </button>
                          </div>
                        </div>
                        <div className="p-3">
                          <h3 className="font-medium text-gray-900 truncate">{style.name}</h3>
                          <p className="text-xs text-gray-500 mt-2">
                            {formatDate(style.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Upload Modal */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        title={`Upload Default ${activeTab === 'products' ? 'Product' : activeTab === 'fabrics' ? 'Fabric' : 'Style'}`}
      >
        {/* Product Upload Form */}
        {activeTab === 'products' && (
          <form onSubmit={handleUploadProduct} className="space-y-4">
            <div>
              <label className="label">Product Name</label>
              <input
                type="text"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                className="input"
                placeholder="e.g., Classic Navy Suit"
                required
              />
            </div>

            <div>
              <label className="label">Category</label>
              <select
                value={productForm.category}
                onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                className="input"
                required
              >
                <option value="">Select category</option>
                {PRODUCT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Product Image</label>
              <div className="flex items-center gap-4">
                {productPreview && (
                  <div className="relative">
                    <img
                      src={productPreview}
                      alt="Preview"
                      className="w-24 h-24 rounded-lg object-cover border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setProductForm({ ...productForm, image: null });
                        setProductPreview(null);
                      }}
                      className="absolute -top-2 -right-2 p-1 bg-red-600 text-white rounded-full hover:bg-red-700"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <label className="btn btn-outline cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Choose Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProductImageSelect}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-4">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="btn btn-outline"
                disabled={uploading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={uploading}
              >
                {uploading ? 'Uploading...' : 'Upload Product'}
              </button>
            </div>
          </form>
        )}

        {/* Fabric Upload Form */}
        {activeTab === 'fabrics' && (
          <form onSubmit={handleUploadFabric} className="space-y-4">
            <div>
              <label className="label">Fabric Name</label>
              <input
                type="text"
                value={fabricForm.name}
                onChange={(e) => setFabricForm({ ...fabricForm, name: e.target.value })}
                className="input"
                placeholder="e.g., Cotton Blend"
                required
              />
            </div>

            <div>
              <label className="label">Fabric Image</label>
              <div className="flex items-center gap-4">
                {fabricPreview && (
                  <div className="relative">
                    <img
                      src={fabricPreview}
                      alt="Preview"
                      className="w-24 h-24 rounded-lg object-cover border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setFabricForm({ ...fabricForm, image: null });
                        setFabricPreview(null);
                      }}
                      className="absolute -top-2 -right-2 p-1 bg-red-600 text-white rounded-full hover:bg-red-700"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <label className="btn btn-outline cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Choose Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFabricImageSelect}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-4">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="btn btn-outline"
                disabled={uploading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={uploading}
              >
                {uploading ? 'Uploading...' : 'Upload Fabric'}
              </button>
            </div>
          </form>
        )}

        {/* Style Upload Form */}
        {activeTab === 'styles' && (
          <form onSubmit={handleUploadStyle} className="space-y-4">
            <div>
              <label className="label">Style Name</label>
              <input
                type="text"
                value={styleForm.name}
                onChange={(e) => setStyleForm({ ...styleForm, name: e.target.value })}
                className="input"
                placeholder="e.g., Modern Slim Fit"
                required
              />
            </div>

            <div>
              <label className="label">Style Image</label>
              <div className="flex items-center gap-4">
                {stylePreview && (
                  <div className="relative">
                    <img
                      src={stylePreview}
                      alt="Preview"
                      className="w-24 h-24 rounded-lg object-cover border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setStyleForm({ ...styleForm, image: null });
                        setStylePreview(null);
                      }}
                      className="absolute -top-2 -right-2 p-1 bg-red-600 text-white rounded-full hover:bg-red-700"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <label className="btn btn-outline cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Choose Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleStyleImageSelect}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-4">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="btn btn-outline"
                disabled={uploading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={uploading}
              >
                {uploading ? 'Uploading...' : 'Upload Style'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Preview Modal */}
      <Modal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        title="Item Preview"
        maxWidth="max-w-2xl"
      >
        {previewItem && (
          <div className="space-y-4">
            <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
              <img
                src={previewItem.image_url}
                alt={previewItem.name}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="space-y-2">
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-medium text-gray-900">{previewItem.name}</p>
              </div>
              {previewItem.category && (
                <div>
                  <p className="text-sm text-gray-600">Category</p>
                  <Badge variant="info">{previewItem.category}</Badge>
                </div>
              )}
              <div>
                <p className="text-sm text-gray-600">Created</p>
                <p className="text-sm text-gray-900">{formatDate(previewItem.createdAt)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">ID</p>
                <p className="text-xs font-mono text-gray-600">
                  {previewItem.product_id || previewItem.fabric_id || previewItem.style_id}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminCategories;
