import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

// Create axios instance with default config
const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add auth token
api.interceptors.request.use(
    (config) => {
        const tokens = localStorage.getItem('tokens');
        if (tokens) {
            const { access } = JSON.parse(tokens);
            config.headers.Authorization = `Bearer ${access}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;
            
            try {
                const tokens = localStorage.getItem('tokens');
                if (tokens) {
                    const { refresh } = JSON.parse(tokens);
                    const response = await axios.post(`${API_URL}/auth/refresh/`, {
                        refresh: refresh
                    });
                    
                    if (response.data.success) {
                        const newTokens = {
                            ...JSON.parse(tokens),
                            access: response.data.access
                        };
                        localStorage.setItem('tokens', JSON.stringify(newTokens));
                        originalRequest.headers.Authorization = `Bearer ${response.data.access}`;
                        return api(originalRequest);
                    }
                }
            } catch (refreshError) {
                // Refresh token failed, logout user
                localStorage.removeItem('tokens');
                localStorage.removeItem('user');
                window.location.href = '/login';
                return Promise.reject(refreshError);
            }
        }
        
        return Promise.reject(error);
    }
);

// Auth API calls
export const authAPI = {
    register: (data) => api.post('/auth/register/', data),
    login: (data) => api.post('/auth/login/', data),
    logout: (data) => api.post('/auth/logout/', data),
    refreshToken: (data) => api.post('/auth/refresh/', data),
};

// User API calls
export const userAPI = {
    getProfile: () => api.get('/user/profile/'),
    updateProfile: (data) => api.put('/user/profile/', data),
    changePassword: (data) => api.post('/user/change-password/', data),
    getDashboard: () => api.get('/user/dashboard/'),
    // User Todo APIs
    getTodos: (params) => api.get('/user/todos/', { params }),
    getKanban: (params) => api.get('/user/todos/kanban/', { params }),
    updateTodoStatus: (todoId, status) => api.patch(`/user/todos/${todoId}/status/`, { status }),
};

// Admin API calls
export const adminAPI = {
    getDashboard: () => api.get('/admin/dashboard/'),
    getAllUsers: () => api.get('/admin/users/'),
    getUser: (userId) => api.get(`/admin/users/${userId}/`),
    updateUser: (userId, data) => api.put(`/admin/users/${userId}/`, data),
    deleteUser: (userId) => api.delete(`/admin/users/${userId}/`),
    // Admin Todo APIs
    getTodos: (params) => api.get('/admin/todos/', { params }),
    createTodo: (data) => api.post('/admin/todos/', data),
    getTodo: (todoId) => api.get(`/admin/todos/${todoId}/`),
    updateTodo: (todoId, data) => api.put(`/admin/todos/${todoId}/`, data),
    deleteTodo: (todoId) => api.delete(`/admin/todos/${todoId}/`),
    getAssignableUsers: () => api.get('/admin/users/assignable/'),
};


export default api;
