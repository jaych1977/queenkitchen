import axios, { AxiosInstance } from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_URL = 'http://localhost:3000/api';

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
});

// Add token to requests
api.interceptors.request.use(async (config) => {
  try {
    const token = await SecureStore.getItemAsync('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (error) {
    console.error('Error getting token:', error);
  }
  return config;
});

// Auth API
export const authAPI = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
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
  getBankAccount: () => api.get('/seller/bank-account'),
  addBankAccount: (data: any) => api.post('/seller/bank-account', data),
};

export default api;
