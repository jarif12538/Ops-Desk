import apiRequest from './api.js';

const announcementService = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/announcements${query ? `?${query}` : ''}`);
  },
  getById: (id) => apiRequest(`/announcements/${id}`),
  create: (data) => apiRequest('/announcements', { method: 'POST', body: JSON.stringify(data) }),
  togglePin: (id) => apiRequest(`/announcements/${id}/pin`, { method: 'PATCH' }),
  delete: (id) => apiRequest(`/announcements/${id}`, { method: 'DELETE' }),
};

export default announcementService;
