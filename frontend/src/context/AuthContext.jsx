/**
 * Signed-in user state. The browser never sees the session token (HttpOnly cookie); this context
 * only mirrors what /auth/session reports, and drops back to sign-in when any call returns 401.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/authApi.js';
import { UNAUTHORIZED_EVENT } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null, registrationOpen: false, error: null });

  const refresh = useCallback(async (signal) => {
    try {
      const { user, registrationOpen } = await authApi.getSession(signal);
      setState({ status: user ? 'signedIn' : 'signedOut', user, registrationOpen, error: null });
    } catch (err) {
      if (err.name !== 'AbortError') setState((s) => ({ ...s, status: 'signedOut', user: null, error: err.message }));
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal);
    const onUnauthorized = () => setState((s) => ({ ...s, status: 'signedOut', user: null }));
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => {
      controller.abort();
      window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    };
  }, [refresh]);

  const signIn = useCallback(async (email, password, { create = false } = {}) => {
    const { user } = await (create ? authApi.register(email, password) : authApi.signIn(email, password));
    setState((s) => ({ ...s, status: 'signedIn', user, error: null }));
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.signOut();
    } finally {
      setState((s) => ({ ...s, status: 'signedOut', user: null }));
    }
  }, []);

  const value = useMemo(() => ({ ...state, signIn, signOut, refresh }), [state, signIn, signOut, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
