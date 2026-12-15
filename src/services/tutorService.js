import { apiRequest } from '../lib/apiClient';

export const tutorService = {
  getStatus: () => apiRequest('/tutor/status'),
  chat: (payload) => apiRequest('/tutor/chat', { method: 'POST', body: payload }),
  sendMessage: (payload) => apiRequest('/tutor/chat', { method: 'POST', body: payload }),
  listHistory: () => apiRequest('/tutor/history'),
  listSessions: () => apiRequest('/tutor/history'),
  getSession: (sessionId) => apiRequest(`/tutor/history/${sessionId}`),
  deleteSession: (sessionId) =>
    apiRequest(`/tutor/history/${sessionId}`, { method: 'DELETE' }),
};
