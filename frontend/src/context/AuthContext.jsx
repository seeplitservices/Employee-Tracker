import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../services/api';

const AuthContext = createContext(null);
const STORAGE_KEY = 'saravanan_work_tracker_auth_v1';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.token && parsed?.user) {
          setToken(parsed.token);
          setUser(parsed.user);
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setInitializing(false);
    }
  }, []);

  const login = useCallback(async (username, password) => {
    const res = await apiRequest('login', { username, password });
    setToken(res.token);
    setUser(res.user);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: res.token, user: res.user }));
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const callApi = useCallback(
    async (action, payload = {}) => {
      try {
        return await apiRequest(action, payload, token);
      } catch (err) {
        if (err.code === 'UNAUTHORIZED') {
          logout();
        }
        throw err;
      }
    },
    [token, logout]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        initializing,
        isAuthenticated: Boolean(token && user),
        login,
        logout,
        callApi,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
