import { apiRequest } from '../lib/apiClient';
import {
  clearSession,
  extractSessionFromHash,
  getGoogleOAuthUrl,
  isSupabaseClientConfigured,
  requestPasswordReset,
  signInWithPassword,
  updateUserPassword,
} from '../lib/supabase';

export const authService = {
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: payload }),
  login: (email, password) => signInWithPassword(email, password),
  logout: () => clearSession(),
  getMe: () => apiRequest('/auth/me'),
  getProfile: () => apiRequest('/auth/profile'),
  requestPasswordReset,
  updatePassword: updateUserPassword,
  extractSessionFromHash,
  isSupabaseClientConfigured,
  getGoogleOAuthUrl,
};
