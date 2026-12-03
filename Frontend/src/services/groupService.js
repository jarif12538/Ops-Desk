import apiRequest from './api.js';

const groupService = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/groups${query ? `?${query}` : ''}`);
  },
  getById: (id) => apiRequest(`/groups/${id}`),
  create: (data) => apiRequest('/groups', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => apiRequest(`/groups/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  assignTeamLeader: (groupId, userId) =>
    apiRequest(`/groups/${groupId}/team-leader`, { method: 'PATCH', body: JSON.stringify({ userId }) }),
  addMember: (groupId, userId) =>
    apiRequest(`/groups/${groupId}/members`, { method: 'POST', body: JSON.stringify({ userId }) }),
  removeMember: (groupId, userId) =>
    apiRequest(`/groups/${groupId}/members/${userId}`, { method: 'DELETE' }),
  delete: (id) => apiRequest(`/groups/${id}`, { method: 'DELETE' }),
};

export default groupService;
