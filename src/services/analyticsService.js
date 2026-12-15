import { apiRequest } from '../lib/apiClient';

export const analyticsService = {
  getStudentAnalytics: (studentId) =>
    apiRequest(studentId ? `/analytics/student/${studentId}` : '/analytics/student'),
  getSubjects: () => apiRequest('/analytics/subjects'),
  getTopics: () => apiRequest('/analytics/topics'),
};
