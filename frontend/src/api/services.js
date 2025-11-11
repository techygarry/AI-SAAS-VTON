import apiClient from './client';

// Authentication Services
export const authService = {
  signup: (data) => apiClient.post('/auth/signup', data),
  preSignup: (data) => apiClient.post('/auth/pre-signup', data),
  completeSignup: (data) => apiClient.post('/auth/complete-signup', data),
  login: (data) => apiClient.post('/auth/login', data),
  getMe: () => apiClient.get('/auth/me'),
  forgotPassword: (email) => apiClient.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => apiClient.post(`/auth/reset-password/${token}`, { password }),
  logout: () => apiClient.post('/auth/logout'),
};

// User Services
export const userService = {
  getProfile: () => apiClient.get('/users/profile'),
  updateProfile: (data) => apiClient.patch('/users/profile', data),
  changePassword: (data) => apiClient.patch('/users/change-password', data),
  uploadProfilePicture: (formData) => apiClient.patch('/users/profile-picture', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getCredits: () => apiClient.get('/users/credits'),
};

// Product Services
export const productService = {
  getAll: (params) => apiClient.get('/products', { params }),
  getOne: (id) => apiClient.get(`/products/${id}`),
  create: (formData) => apiClient.post('/products', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  update: (id, data) => apiClient.patch(`/products/${id}`, data),
  delete: (id) => apiClient.delete(`/products/${id}`),
  incrementUsage: (id) => apiClient.post(`/products/${id}/increment-usage`),
};

// Fabric Services
export const fabricService = {
  getAll: (params) => apiClient.get('/fabrics', { params }),
  getOne: (id) => apiClient.get(`/fabrics/${id}`),
  create: (formData) => apiClient.post('/fabrics', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  update: (id, data) => apiClient.patch(`/fabrics/${id}`, data),
  delete: (id) => apiClient.delete(`/fabrics/${id}`),
};

// Style Services
export const styleService = {
  getAll: (params) => apiClient.get('/styles', { params }),
  getOne: (id) => apiClient.get(`/styles/${id}`),
  create: (formData) => apiClient.post('/styles', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  update: (id, data) => apiClient.patch(`/styles/${id}`, data),
  delete: (id) => apiClient.delete(`/styles/${id}`),
};

// Customer Services
export const customerService = {
  getAll: (params) => apiClient.get('/customers', { params }),
  getOne: (id) => apiClient.get(`/customers/${id}`),
  create: (formData) => apiClient.post('/customers', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  update: (id, formData) => apiClient.patch(`/customers/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  delete: (id) => apiClient.delete(`/customers/${id}`),
};

// Generation Services
export const generationService = {
  getWorkflowOptions: () => apiClient.get('/generations/workflow-options'),
  generate: (data) => apiClient.post('/generations/generate', data),
  getAll: (params) => apiClient.get('/generations', { params }),
  getOne: (id) => apiClient.get(`/generations/${id}`),
  delete: (id) => apiClient.delete(`/generations/${id}`),
};

// Subscription Services
export const subscriptionService = {
  create: (planType) => apiClient.post('/subscriptions/create', { plan_type: planType }),
  upgrade: (newPlanType) => apiClient.post('/subscriptions/upgrade', { new_plan_type: newPlanType }),
  downgrade: (newPlanType) => apiClient.post('/subscriptions/downgrade', { new_plan_type: newPlanType }),
  cancel: (immediately = false) => apiClient.post('/subscriptions/cancel', { immediately }),
  getStatus: () => apiClient.get('/subscriptions/status'),
  topUp: (credits) => apiClient.post('/subscriptions/top-up', { credits }),
  getInvoices: (params) => apiClient.get('/subscriptions/invoices', { params }),
  getPayments: (params) => apiClient.get('/subscriptions/payments', { params }),
  updateGSTNumber: (gstNumber) => apiClient.put('/subscriptions/gst-number', { gst_tax_id: gstNumber }),
};

// Sharing Services
export const sharingService = {
  getOptions: () => apiClient.get('/sharing/options'),
  shareViaWhatsApp: (data) => apiClient.post('/sharing/whatsapp', data),
};

// Admin Services
export const adminService = {
  getOwners: (params) => apiClient.get('/admin/owners', { params }),
  getOwner: (id) => apiClient.get(`/admin/owners/${id}`),
  createUser: (data) => apiClient.post('/admin/owners', data),
  deleteUser: (id) => apiClient.delete(`/admin/owners/${id}`),
  adjustCredits: (id, data) => apiClient.patch(`/admin/owners/${id}/credits`, data),
  changePlan: (id, data) => apiClient.patch(`/admin/owners/${id}/plan`, data),
  updateStatus: (id, data) => apiClient.patch(`/admin/owners/${id}/status`, data),
  cancelSubscription: (id, data) => apiClient.post(`/admin/owners/${id}/cancel-subscription`, data),
  pauseSubscription: (id, data) => apiClient.post(`/admin/owners/${id}/pause-subscription`, data),
  // Categories
  listCategories: (params) => apiClient.get('/categories', { params }),
  createCategory: (data) => apiClient.post('/categories', data),
  updateCategory: (id, data) => apiClient.patch(`/categories/${id}`, data),
  deleteCategory: (id) => apiClient.delete(`/categories/${id}`),
  uploadDefaultProduct: (formData) => apiClient.post('/admin/defaults/products', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  uploadDefaultFabric: (formData) => apiClient.post('/admin/defaults/fabrics', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  uploadDefaultStyle: (formData) => apiClient.post('/admin/defaults/styles', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getStats: () => apiClient.get('/admin/stats'),
};

export default {
  auth: authService,
  user: userService,
  products: productService,
  fabrics: fabricService,
  styles: styleService,
  customers: customerService,
  generations: generationService,
  subscriptions: subscriptionService,
  sharing: sharingService,
  admin: adminService,
};
