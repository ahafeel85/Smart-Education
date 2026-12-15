import { apiRequest } from '../lib/apiClient';

export const examService = {
  evaluate: (formData) =>
    apiRequest('/exams/evaluate', {
      method: 'POST',
      body: formData,
      isFormData: true,
    }),
  listResults: () => apiRequest('/exams/results'),
  getResult: (id) => apiRequest(`/exams/results/${id}`),
  reviewResult: (id, payload) =>
    apiRequest(`/exams/results/${id}/review`, {
      method: 'PATCH',
      body: payload,
    }),
  generatePaper: (payload) =>
    apiRequest('/questions/generate', { method: 'POST', body: payload }),
  listPapers: () => apiRequest('/questions/papers'),
  getPaper: (id) => apiRequest(`/questions/papers/${id}`),
  deletePaper: (id) =>
    apiRequest(`/questions/papers/${id}`, { method: 'DELETE' }),
};
