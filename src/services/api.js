import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Ajouter le token à chaque requête
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Services d'authentification
export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
};

// Services Produits
export const productService = {
  getAll: (boutiqueId) => api.get(`/products/${boutiqueId}`),
  create: (productData) => api.post('/products', productData),
  update: (id, productData) => api.put(`/products/${id}`, productData),
  delete: (id) => api.delete(`/products/${id}`),
  getLowStock: (boutiqueId) => api.get(`/products/alerts/${boutiqueId}`)  // AJOUTER CETTE LIGNE
};

// Services Ventes
// Services Ventes
export const saleService = {
  create: (saleData) => api.post('/sales', saleData),
  getAll: (boutiqueId) => api.get(`/sales/${boutiqueId}`),
  getStats: (boutiqueId) => api.get(`/sales/stats/${boutiqueId}`),
  payDebt: (saleId, montant) => api.post(`/sales/pay-debt/${saleId}`, { montant })  // AJOUTER CETTE LIGNE
};


export default api;