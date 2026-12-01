"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ApiError,
  authApi,
  getStoredToken,
  setStoredToken,
} from "@/lib/api";
import type {
  AuthUser,
  LoginRequest,
  RegisterRequest,
} from "@/types/auth";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginRequest) => Promise<AuthUser>;
  register: (payload: RegisterRequest) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      clearSession();
      return null;
    }

    try {
      const res = await authApi.me(activeToken);
      const fetchedUser = res.data.user;
      setToken(activeToken);
      setUser(fetchedUser);
      return fetchedUser;
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        clearSession();
      }
      return null;
    }
  }, [clearSession]);

  useEffect(() => {
    let mounted = true;

    async function hydrateSession() {
      const savedToken = getStoredToken();
      if (!savedToken) {
        if (mounted) setIsLoading(false);
        return;
      }

      try {
        const res = await authApi.me(savedToken);
        if (mounted) {
          setToken(savedToken);
          setUser(res.data.user);
        }
      } catch {
        if (mounted) {
          clearSession();
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    hydrateSession();

    return () => {
      mounted = false;
    };
  }, [clearSession]);

  const login = useCallback(async (payload: LoginRequest): Promise<AuthUser> => {
    const res = await authApi.login(payload);
    const { token: newToken, user: loggedInUser } = res.data;
    setStoredToken(newToken);
    setToken(newToken);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(
    async (payload: RegisterRequest): Promise<AuthUser> => {
      const res = await authApi.register(payload);
      const { token: newToken, user: createdUser } = res.data;
      setStoredToken(newToken);
      setToken(newToken);
      setUser(createdUser);
      return createdUser;
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    const activeToken = getStoredToken();
    try {
      if (activeToken) {
        await authApi.logout(activeToken);
      }
    } catch {
      // Clear local session regardless of server logout response
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
      refreshUser,
      setUser,
    }),
    [user, token, isLoading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
