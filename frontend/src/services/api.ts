import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const authApi = {
  getMe: () => api.get('/auth/me'),
  getGoogleLoginUrl: () => `${API_URL}/auth/google`,
};

// Menu
export const menuApi = {
  getItems: (availableOnly = true) => 
    api.get('/menu', { params: { available_only: availableOnly } }),
  getCategories: () => api.get('/menu/categories'),
  getItem: (id: string) => api.get(`/menu/${id}`),
  createItem: (data: MenuItemCreate) => api.post('/menu', data),
  updateItem: (id: string, data: MenuItemUpdate) => api.put(`/menu/${id}`, data),
  deleteItem: (id: string) => api.delete(`/menu/${id}`),
};

// Orders
export const ordersApi = {
  create: (data: OrderCreate) => api.post('/orders', data),
  getMyOrders: () => api.get('/orders/my'),
  getOrder: (id: string) => api.get(`/orders/${id}`),
};

// Admin
export const adminApi = {
  getOrders: (activeOnly = true) => 
    api.get('/admin/orders', { params: { active_only: activeOnly } }),
  updateItemStatus: (orderId: string, itemId: string, status: string) =>
    api.patch(`/admin/orders/${orderId}/items/${itemId}`, { status }),
  getStats: () => api.get('/admin/stats'),
};

// Types
export interface User {
  id: string;
  email: string;
  name: string;
  picture: string | null;
  role: 'admin' | 'customer';
  created_at: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  is_available: boolean;
  created_at: string;
}

export interface MenuItemCreate {
  name: string;
  description?: string;
  price: number;
  category: string;
  image_url?: string;
  is_available?: boolean;
}

export interface MenuItemUpdate {
  name?: string;
  description?: string;
  price?: number;
  category?: string;
  image_url?: string;
  is_available?: boolean;
}

export interface OrderItem {
  id: string;
  menu_item_id: string;
  menu_item: MenuItem;
  quantity: number;
  status: 'pending' | 'completed';
  created_at: string;
}

export interface Order {
  id: string;
  user_id: string;
  table_number: string;
  items: OrderItem[];
  created_at: string;
}

export interface OrderCreate {
  table_number: string;
  items: { menu_item_id: string; quantity: number }[];
}

export default api;

