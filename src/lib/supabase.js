import {
  clearStoredSession,
  getStoredAccessToken,
  setStoredAccessToken,
  setStoredRefreshToken,
} from './apiClient';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
// Prefer modern Supabase Publishable key; keep VITE_SUPABASE_ANON_KEY as legacy fallback.
// NEVER put SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY in frontend env vars.
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  '';

export function isSupabaseClientConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
}

export async function signInWithPassword(email, password) {
  if (!isSupabaseClientConfigured()) {
    throw new Error('Supabase frontend env vars (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY) are not configured.');
  }
  const resp = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: 'POST',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    },
  );
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data?.error_description || data?.msg || 'Invalid email or password.');
  }
  if (data.access_token) {
    setStoredAccessToken(data.access_token);
    setStoredRefreshToken(data.refresh_token);
  }
  return data;
}

export async function requestPasswordReset(email, redirectTo = `${window.location.origin}/#/reset-password`) {
  if (!isSupabaseClientConfigured()) {
    throw new Error('Supabase frontend env vars (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY) are not configured.');
  }
  const resp = await fetch(`${SUPABASE_URL}/auth/v1/recover`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, redirect_to: redirectTo }),
  });
  if (!resp.ok) {
    const data = await resp.json().catch(() => ({}));
    throw new Error(data?.error_description || data?.msg || 'Could not send reset email.');
  }
  return { sent: true };
}

export async function updateUserPassword(newPassword) {
  if (!isSupabaseClientConfigured()) {
    throw new Error('Supabase frontend env vars (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY) are not configured.');
  }
  const token = getStoredAccessToken();
  if (!token) {
    throw new Error('Active recovery session not found. Please open the reset link from your email.');
  }
  const resp = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    method: 'PUT',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password: newPassword }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data?.error_description || data?.msg || 'Could not update password.');
  }
  return data;
}

export function extractSessionFromHash() {
  const rawHash = window.location.hash || '';
  if (!rawHash.includes('access_token=')) return null;
  const queryPart = rawHash.replace(/^#\/?/, '');
  const params = new URLSearchParams(queryPart);
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  const type = params.get('type') || 'oauth';
  if (accessToken) {
    setStoredAccessToken(accessToken);
    if (refreshToken) setStoredRefreshToken(refreshToken);
    return { accessToken, refreshToken, type };
  }
  return null;
}

export function getGoogleOAuthUrl(redirectTo = window.location.origin) {
  if (!isSupabaseClientConfigured()) return '';
  const params = new URLSearchParams({
    provider: 'google',
    redirect_to: redirectTo,
  });
  return `${SUPABASE_URL}/auth/v1/authorize?${params.toString()}`;
}

export function clearSession() {
  clearStoredSession();
}
