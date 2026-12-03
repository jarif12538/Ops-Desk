import apiRequest from './api.js';

const departmentService = {
  getAll: () => apiRequest('/departments'),
  getById: (id) => apiRequest(`/departments/${id}`),
  create: (data) => apiRequest('/departments', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => apiRequest(`/departments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => apiRequest(`/departments/${id}`, { method: 'DELETE' }),
};

export default departmentService;
