import { apiRequest } from '../lib/apiClient';

export const lmsService = {
  listCategories: () => apiRequest('/lms/categories'),
  listCourses: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== false) {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/lms/courses${suffix}`);
  },
  getCourseDetail: (courseId) => apiRequest(`/lms/courses/${courseId}`),
  enroll: (courseId) =>
    apiRequest(`/lms/courses/${courseId}/enroll`, { method: 'POST' }),
  getMyLearning: () => apiRequest('/lms/my-learning'),
  saveLessonProgress: (lessonId, payload) =>
    apiRequest(`/lms/lessons/${lessonId}/progress`, {
      method: 'POST',
      body: payload,
    }),
  saveLessonNote: (lessonId, payload) =>
    apiRequest(`/lms/lessons/${lessonId}/notes`, {
      method: 'POST',
      body: payload,
    }),
  toggleBookmark: (courseId, lessonId) =>
    apiRequest(`/lms/courses/${courseId}/bookmark`, {
      method: 'POST',
      body: { lesson_id: lessonId },
    }),
  submitReview: (courseId, payload) =>
    apiRequest(`/lms/courses/${courseId}/reviews`, {
      method: 'POST',
      body: payload,
    }),
  getQuiz: (quizId) => apiRequest(`/lms/quizzes/${quizId}`),
  submitQuizAttempt: (quizId, answers) =>
    apiRequest(`/lms/quizzes/${quizId}/attempt`, {
      method: 'POST',
      body: { answers },
    }),
  issueCertificate: (courseId) =>
    apiRequest(`/lms/courses/${courseId}/certificate`, { method: 'POST' }),
  verifyCertificate: (code) => apiRequest(`/lms/certificates/verify/${code}`),
  // Teacher authoring
  createCourse: (payload) =>
    apiRequest('/lms/teacher/courses', { method: 'POST', body: payload }),
  updateCourse: (courseId, payload) =>
    apiRequest(`/lms/teacher/courses/${courseId}`, {
      method: 'PATCH',
      body: payload,
    }),
  deleteCourse: (courseId) =>
    apiRequest(`/lms/teacher/courses/${courseId}`, { method: 'DELETE' }),
  createModule: (courseId, payload) =>
    apiRequest(`/lms/teacher/courses/${courseId}/modules`, {
      method: 'POST',
      body: payload,
    }),
  createLesson: (moduleId, payload) =>
    apiRequest(`/lms/teacher/modules/${moduleId}/lessons`, {
      method: 'POST',
      body: payload,
    }),
  createQuiz: (courseId, payload) =>
    apiRequest(`/lms/teacher/courses/${courseId}/quizzes`, {
      method: 'POST',
      body: payload,
    }),
  // Admin moderation
  moderateCourse: (courseId, payload) =>
    apiRequest(`/lms/admin/courses/${courseId}/moderate`, {
      method: 'PATCH',
      body: payload,
    }),
};
