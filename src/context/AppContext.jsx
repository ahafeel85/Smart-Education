import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getStoredAccessToken } from '../lib/apiClient';
import { authService } from '../services/authService';

const AppContext = createContext(null);

const VALID_ROUTES = new Set([
  'home',
  'login',
  'roles',
  'signup-student',
  'signup-teacher',
  'forgot-password',
  'reset-password',
  'student',
  'courses',
  'course-player',
  'tutor',
  'evaluator',
  'results',
  'weakness',
  'roadmap',
  'teacher',
  'classes',
  'students',
  'teacher-studio',
  'generator',
  'admin',
  'users',
  'admin-courses',
  'admin-exams',
  'admin-analytics',
]);

function getInitialRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  return VALID_ROUTES.has(hash) ? hash : 'home';
}

export function AppProvider({ children }) {
  const [route, setRoute] = useState(getInitialRoute);
  const [role, setRole] = useState('student');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStoredAccessToken()));
  const [darkMode, setDarkMode] = useState(false);
  const [period, setPeriod] = useState('This week');
  const [activeOverlay, setActiveOverlay] = useState(null);
  const [toast, setToast] = useState(null);
  const [lastEvaluation, setLastEvaluation] = useState(null);
  const [activeCourseId, setActiveCourseId] = useState(null);

  const navigate = useCallback((nextRoute, nextRole) => {
    if (nextRole) setRole(nextRole);
    setRoute(nextRoute);
    setActiveOverlay(null);
    window.location.hash = nextRoute === 'home' ? '' : `#/${nextRoute}`;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(window.__edumindToastTimer);
    window.__edumindToastTimer = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const refreshSession = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setUser(null);
      return null;
    }
    setAuthLoading(true);
    try {
      const me = await authService.getMe();
      setUser(me);
      if (me?.role) setRole(me.role);
      return me;
    } catch {
      authService.logout();
      setUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
    showToast('Signed out of EduMind AI+.');
    navigate('login');
  }, [navigate, showToast]);

  useEffect(() => {
    const handleExpiredSession = () => {
      authService.logout();
      setUser(null);
      navigate('login');
      showToast('Your sign-in session expired. Please sign in again.');
    };
    window.addEventListener('edumind:auth-expired', handleExpiredSession);
    return () => window.removeEventListener('edumind:auth-expired', handleExpiredSession);
  }, [navigate, showToast]);

  useEffect(() => {
    const oauthSession = authService.extractSessionFromHash();
    if (oauthSession) {
      if (oauthSession.type === 'recovery') {
        navigate('reset-password');
      } else {
        refreshSession().then((me) => {
          if (me?.role) navigate(me.role, me.role);
        });
      }
    } else if (getStoredAccessToken()) {
      refreshSession();
    }
  }, [navigate, refreshSession]);

  useEffect(() => {
    const onHashChange = () => {
      const next = getInitialRoute();
      setRoute(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return (
    <AppContext.Provider
      value={{
        route,
        role,
        setRole,
        user,
        setUser,
        isAuthenticated: Boolean(user),
        authLoading,
        refreshSession,
        logout,
        lastEvaluation,
        setLastEvaluation,
        activeCourseId,
        setActiveCourseId,
        darkMode,
        setDarkMode,
        toggleDarkMode: () => setDarkMode((d) => !d),
        period,
        setPeriod,
        activeOverlay,
        setActiveOverlay,
        navigate,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
