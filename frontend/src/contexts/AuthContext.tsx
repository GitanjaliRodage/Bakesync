import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getErrorMessage, setAuthToken } from '../services/api';
import { authService } from '../services/authService';
import type { RegisterRequest, UserResponse } from '../types';

export interface AuthContextValue {
  user: UserResponse | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<UserResponse>;
  register: (data: RegisterRequest) => Promise<UserResponse>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('bakesync_token'));
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(localStorage.getItem('bakesync_token')));

  const clearSession = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    const onUnauthorized = () => {
      if (active) {
        clearSession();
      }
    };
    window.addEventListener('bakesync:unauthorized', onUnauthorized);

    const initialToken = localStorage.getItem('bakesync_token');
    if (initialToken) {
      authService.me()
        .then((profile) => {
          if (active) {
            setUser(profile);
          }
        })
        .catch(() => {
          if (active) {
            clearSession();
          }
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
      window.removeEventListener('bakesync:unauthorized', onUnauthorized);
    };
  }, [clearSession]);

  const login = useCallback(async (email: string, password: string): Promise<UserResponse> => {
    try {
      const result = await authService.login(email, password);
      setAuthToken(result.token);
      setToken(result.token);
      setUser(result.user);
      return result.user;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  }, []);

  const register = useCallback(async (data: RegisterRequest): Promise<UserResponse> => {
    try {
      const result = await authService.register(data);
      setAuthToken(result.token);
      setToken(result.token);
      setUser(result.user);
      return result.user;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.logout();
    } catch {
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const refresh = useCallback(async (): Promise<void> => {
    const currentToken = localStorage.getItem('bakesync_token');
    if (!currentToken) {
      clearSession();
      return;
    }
    try {
      const profile = await authService.me();
      setUser(profile);
      setToken(currentToken);
    } catch (error) {
      clearSession();
      throw new Error(getErrorMessage(error));
    }
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    token,
    loading,
    isAuthenticated: Boolean(token),
    isAdmin: user?.role === 'ADMIN',
    login,
    register,
    logout,
    refresh,
  }), [user, token, loading, login, register, logout, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
