import apiRequest from './api.js';

const userService = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/user-management${query ? `?${query}` : ''}`);
  },
  getById: (id) => apiRequest(`/user-management/${id}`),
  getByUsername: (username) => apiRequest(`/user-management/username/${username}`),
  create: (data) => apiRequest('/user-management', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => apiRequest(`/user-management/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  toggleActive: (id) => apiRequest(`/user-management/${id}/toggle-active`, { method: 'PATCH' }),
  delete: (id) => apiRequest(`/user-management/${id}`, { method: 'DELETE' }),
  // Fetches full Department objects from the Department model
  getDepartments: () => apiRequest('/departments'),
};

export default userService;

