import { apiRequest } from '../lib/apiClient';

export const dashboardService = {
  getStudent: () => apiRequest('/dashboard/student', { timeoutMs: 20000 }),
  getTeacher: () => apiRequest('/dashboard/teacher'),
  getTeacherClasses: () => apiRequest('/dashboard/teacher/classes'),
  getTeacherStudents: () => apiRequest('/dashboard/teacher/students'),
  getAdmin: () => apiRequest('/dashboard/admin'),
  getAdminUsers: () => apiRequest('/dashboard/admin/users'),
  getAdminCourses: () => apiRequest('/dashboard/admin/courses'),
  createAdminCourse: (payload) =>
    apiRequest('/dashboard/admin/courses', { method: 'POST', body: payload }),
  getAdminExaminations: () => apiRequest('/dashboard/admin/examinations'),
  getAdminAnalytics: () => apiRequest('/dashboard/admin/analytics'),
  getAdminAIMonitoring: () => apiRequest('/dashboard/admin/ai-monitoring'),
  updateAdminAIConfig: (payload) =>
    apiRequest('/dashboard/admin/ai-config', { method: 'PATCH', body: payload }),
};
