import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { APP_CONFIG, isBackendConfigured } from '../config/appConfig';
import { apiClient, setUnauthorizedListener } from '../services/apiClient';
import type { ApiResponse, AuthSessionResponse, User } from '../types';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isCustomer: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<ApiResponse<AuthSessionResponse>>;
  register: (payload: {
    fullName: string;
    companyName: string;
    email: string;
    phone: string;
    password: string;
    serviceAreaDefault: string;
    referredByCode?: string;
  }) => Promise<ApiResponse<AuthSessionResponse>>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateLocalUser: (updated: User) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredUser(): User | null {
  try {
    const raw = sessionStorage.getItem(APP_CONFIG.userStorageKey);
    const token = sessionStorage.getItem(APP_CONFIG.sessionStorageKey);
    if (!raw || !token) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

function persistSession(sessionToken: string, user: User): void {
  try {
    sessionStorage.setItem(APP_CONFIG.sessionStorageKey, sessionToken);
    sessionStorage.setItem(APP_CONFIG.userStorageKey, JSON.stringify(user));
  } catch {
    // Storage may be restricted in private frames; in-memory state still tracks session
  }
}

function clearStoredSession(): void {
  try {
    sessionStorage.removeItem(APP_CONFIG.sessionStorageKey);
    sessionStorage.removeItem(APP_CONFIG.userStorageKey);
  } catch {
    // Ignore storage errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => readStoredUser());
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const handleClearSession = useCallback(() => {
    clearStoredSession();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedListener(handleClearSession);
    return () => setUnauthorizedListener(null);
  }, [handleClearSession]);

  const refreshUser = useCallback(async () => {
    const token = sessionStorage.getItem(APP_CONFIG.sessionStorageKey);
    if (!token || !isBackendConfigured()) {
      if (!token) setUser(null);
      setIsLoading(false);
      return;
    }

    const res = await apiClient.validateSession();
    if (res.ok && res.data?.user) {
      setUser(res.data.user);
      try {
        sessionStorage.setItem(APP_CONFIG.userStorageKey, JSON.stringify(res.data.user));
      } catch {
        // Ignore storage errors
      }
    } else if (res.code === 'AUTH_REQUIRED' || res.code === 'FORBIDDEN') {
      handleClearSession();
    }
    setIsLoading(false);
  }, [handleClearSession]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string): Promise<ApiResponse<AuthSessionResponse>> => {
      const res = await apiClient.login({ email, password });
      if (res.ok && res.data) {
        persistSession(res.data.sessionToken, res.data.user);
        setUser(res.data.user);
      }
      return res;
    },
    []
  );

  const register = useCallback(
    async (payload: {
      fullName: string;
      companyName: string;
      email: string;
      phone: string;
      password: string;
      serviceAreaDefault: string;
      referredByCode?: string;
    }): Promise<ApiResponse<AuthSessionResponse>> => {
      const res = await apiClient.register(payload);
      if (res.ok && res.data) {
        persistSession(res.data.sessionToken, res.data.user);
        setUser(res.data.user);
      }
      return res;
    },
    []
  );

  const logout = useCallback(async () => {
    if (isBackendConfigured() && sessionStorage.getItem(APP_CONFIG.sessionStorageKey)) {
      await apiClient.logout();
    }
    handleClearSession();
  }, [handleClearSession]);

  const updateLocalUser = useCallback((updated: User) => {
    setUser(updated);
    try {
      sessionStorage.setItem(APP_CONFIG.userStorageKey, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value: AuthContextValue = {
    user,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'ADMIN',
    isCustomer: user?.role === 'CUSTOMER',
    isLoading,
    login,
    register,
    logout,
    refreshUser,
    updateLocalUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
