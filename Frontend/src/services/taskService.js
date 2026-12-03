import apiRequest from './api.js';

const taskService = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/tasks${query ? `?${query}` : ''}`);
  },
  getById: (id) => apiRequest(`/tasks/${id}`),
  create: (data) => apiRequest('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => apiRequest(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateStatus: (id, status) => apiRequest(`/tasks/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  delete: (id) => apiRequest(`/tasks/${id}`, { method: 'DELETE' }),
};

export default taskService;
