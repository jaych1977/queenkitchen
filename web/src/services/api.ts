import axios, { AxiosInstance } from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
};

// Admin API
export const adminAPI = {
  getUsers: () => api.get('/admin/users'),
  updateUserStatus: (userId: number, isActive: boolean) =>
    api.patch(`/admin/users/${userId}/status`, { is_active: isActive }),
  getKitchens: () => api.get('/admin/kitchens'),
  updateKitchenStatus: (kitchenId: number, isActive: boolean) =>
    api.patch(`/admin/kitchens/${kitchenId}/status`, { is_active: isActive }),
  getBankAccounts: () => api.get('/admin/bank-accounts'),
  verifyBankAccount: (accountId: number) =>
    api.patch(`/admin/bank-accounts/${accountId}/verify`),
};

// Seller API
export const sellerAPI = {
  createKitchen: (data: any) => api.post('/seller/kitchens', data),
  getKitchens: () => api.get('/seller/kitchens'),
  updateKitchen: (kitchenId: number, data: any) =>
    api.patch(`/seller/kitchens/${kitchenId}`, data),
  addMenuItem: (data: any) => api.post('/seller/menu-items', data),
  getMenuItems: (kitchenId: number) => api.get(`/seller/menu-items/${kitchenId}`),
  updateMenuItem: (itemId: number, data: any) =>
    api.patch(`/seller/menu-items/${itemId}`, data),
  addBankAccount: (data: any) => api.post('/seller/bank-account', data),
  getBankAccount: () => api.get('/seller/bank-account'),
};

// Buyer API
export const buyerAPI = {
  getKitchens: () => api.get('/buyer/kitchens'),
  getMenu: (kitchenId: number) => api.get(`/buyer/kitchens/${kitchenId}/menu`),
  createOrder: (data: any) => api.post('/buyer/orders', data),
  getOrders: () => api.get('/buyer/orders'),
  getOrderDetails: (orderId: number) => api.get(`/buyer/orders/${orderId}`),
  payOrder: (orderId: number, data: any) =>
    api.post(`/buyer/orders/${orderId}/pay`, data),
};

export default api;
