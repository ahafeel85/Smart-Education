import { apiRequest } from '../lib/apiClient';

export const roadmapService = {
  generate: (payload) =>
    apiRequest('/roadmap/generate', { method: 'POST', body: payload }),
  list: () => apiRequest('/roadmap'),
  get: (id) => apiRequest(`/roadmap/${id}`),
  updateTask: (taskId, status) =>
    apiRequest(`/roadmap/tasks/${taskId}`, {
      method: 'PATCH',
      body: { status },
    }),
};
