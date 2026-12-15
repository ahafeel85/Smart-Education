const API_BASE =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1';
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  '';

const TOKEN_STORAGE_KEY = 'edumind_access_token';
const REFRESH_TOKEN_STORAGE_KEY = 'edumind_refresh_token';
let refreshInProgress = null;

export function getStoredAccessToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAccessToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function getStoredRefreshToken() {
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredRefreshToken(token) {
  try {
    if (token) window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function clearStoredSession() {
  setStoredAccessToken('');
  setStoredRefreshToken('');
}

async function refreshAccessToken() {
  if (refreshInProgress) return refreshInProgress;
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken || !SUPABASE_URL || !SUPABASE_KEY) return null;

  refreshInProgress = (async () => {
    let response;
    try {
      response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
    } catch {
      throw new Error('Could not reach Supabase to refresh your session. Check your connection and try again.');
    }

    const session = await response.json().catch(() => ({}));
    if (!response.ok || !session.access_token || !session.refresh_token) {
      clearStoredSession();
      return null;
    }

    setStoredAccessToken(session.access_token);
    setStoredRefreshToken(session.refresh_token);
    return session.access_token;
  })();

  try {
    return await refreshInProgress;
  } finally {
    refreshInProgress = null;
  }
}

async function sendRequest(path, { method, body, isFormData, token, timeoutMs }) {
  const headers = {};
  if (!isFormData) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(`The request took too long. Check that the API is running at ${API_BASE}.`);
    }
    throw new Error(`Could not reach the API at ${API_BASE}. Check that the backend is running.`);
  } finally {
    window.clearTimeout(timeout);
  }
  const payload = await response.json().catch(() => ({}));
  return { response, payload };
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, isFormData = false, token, timeoutMs = 45000 } = options;
  let authToken = token ?? getStoredAccessToken();
  let { response, payload } = await sendRequest(path, { method, body, isFormData, token: authToken, timeoutMs });
  if (response.status === 401 && authToken && token === undefined) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      authToken = refreshedToken;
      ({ response, payload } = await sendRequest(path, { method, body, isFormData, token: authToken, timeoutMs }));
    } else {
      clearStoredSession();
      window.dispatchEvent(new Event('edumind:auth-expired'));
      throw new Error('Your sign-in session expired. Please sign in again.');
    }
  }
  if (!response.ok) {
    const message =
      payload?.error?.message ||
      payload?.detail ||
      `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload?.data ?? payload;
}
