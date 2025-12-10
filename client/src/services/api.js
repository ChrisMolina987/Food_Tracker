import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
});

// Add token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth endpoints
export const authAPI = {
  register: (username, email, password) =>
    api.post('/users/register', { username, email, password }),
  login: (email, password) =>
    api.post('/users/login', { email, password }),
  getProfile: () =>
    api.get('/users/profile'),
  updateProfile: (data) =>
    api.put(`/users/${localStorage.getItem('userId')}`, data),
};

// Food endpoints
export const foodAPI = {
  getAllFoods: (search = '', category = '') =>
    api.get('/foods', { params: { search, category } }),
  getFoodById: (id) =>
    api.get(`/foods/${id}`),
  createFood: (data) =>
    api.post('/foods', data),
};

// Food Log endpoints
export const logAPI = {
  createLog: (foodId, quantity, notes = '') =>
    api.post('/logs', { foodId, quantity, notes }),
  getUserLogs: () =>
    api.get('/logs/user'),
  getLogsByDate: (date) =>
    api.get(`/logs/user/date/${date}`),
  updateLog: (id, data) =>
    api.put(`/logs/${id}`, data),
  deleteLog: (id) =>
    api.delete(`/logs/${id}`),
};

// Goals endpoints
export const goalsAPI = {
  createGoal: (type, target, startDate, endDate, notes) =>
    api.post('/goals', { type, target, startDate, endDate, notes }),
  getUserGoals: () =>
    api.get('/goals'),
  getGoalById: (id) =>
    api.get(`/goals/${id}`),
  updateGoal: (id, data) =>
    api.put(`/goals/${id}`, data),
  deleteGoal: (id) =>
    api.delete(`/goals/${id}`),
};

// Meals endpoints
export const mealsAPI = {
  createMeal: (name, foods) =>
    api.post('/meals', { name, foods }),
  getUserMeals: () =>
    api.get('/meals'),
  getMealsByDate: (date) =>
    api.get(`/meals/date/${date}`),
  getMealById: (id) =>
    api.get(`/meals/${id}`),
  updateMeal: (id, data) =>
    api.put(`/meals/${id}`, data),
  deleteMeal: (id) =>
    api.delete(`/meals/${id}`),
};

export default api;