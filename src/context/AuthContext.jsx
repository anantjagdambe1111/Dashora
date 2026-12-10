import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session', { credentials: 'same-origin' })
      .then(async (response) => {
        if (!response.ok) throw new Error('The sign-in service is unavailable.');
        return response.json();
      })
      .then((result) => {
        if (active) setUser(result.user);
      })
      .catch(() => {
        if (active) setAuthError('Could not reach Dashora sign-in. Start the app with npm.cmd run dev and try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const request = useCallback(async (path, method, body) => {
    setAuthError('');
    let response;
    try {
      const options = {
        method,
        credentials: 'same-origin',
      };
      if (body !== undefined) {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(body);
      }
      response = await fetch(path, options);
    } catch {
      const error = new Error('Could not reach Dashora sign-in. Start the app with npm.cmd run dev and try again.');
      setAuthError(error.message);
      throw error;
    }

    let result;
    try {
      result = await response.json();
    } catch {
      const error = new Error('The sign-in service returned an unexpected response.');
      setAuthError(error.message);
      throw error;
    }

    if (!response.ok) {
      const error = new Error(result.error || 'The request could not be completed.');
      setAuthError(error.message);
      throw error;
    }
    if (Object.hasOwn(result, 'user')) setUser(result.user);
    return result;
  }, []);

  const signIn = useCallback((credentials) => request('/api/auth/sign-in', 'POST', credentials), [request]);
  const register = useCallback((details) => request('/api/auth/register', 'POST', details), [request]);
  const signOut = useCallback(() => request('/api/auth/sign-out', 'POST'), [request]);
  const updateProfile = useCallback((details) => request('/api/auth/profile', 'PATCH', details), [request]);

  const value = useMemo(() => ({
    user,
    loading,
    authError,
    signIn,
    register,
    signOut,
    updateProfile,
  }), [user, loading, authError, signIn, register, signOut, updateProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
