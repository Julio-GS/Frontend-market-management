"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { authApi, tokenStore } from "@/src/lib/api/client-foundation";
import type { AuthLoginResponse, LoginDto, UsuarioAuth } from "@/src/lib/api/auth-api";
import { hydrateUsuarioFromStorage } from "./auth-context.utils";

interface AuthContextType {
  user: UsuarioAuth | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginDto) => Promise<void>;
  logout: () => Promise<void>;
  refetchUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UsuarioAuth | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasInitialized, setHasInitialized] = useState(false);
  const router = useRouter();

  const isAuthenticated = !!user;

  const fetchUser = useCallback(async () => {
    const accessToken = tokenStore.getAccessToken();
    const storedUser = typeof window === "undefined" ? null : localStorage.getItem("user");
    const hydrated = hydrateUsuarioFromStorage(accessToken, storedUser);

    if (!hydrated) {
      tokenStore.clear();
      if (typeof window !== "undefined") localStorage.removeItem("user");
      setUser(null);
      setIsLoading(false);
      setHasInitialized(true);
      return;
    }

    setUser(hydrated);
    setIsLoading(false);
    setHasInitialized(true);
  }, []);

  useEffect(() => {
    if (!hasInitialized) {
      fetchUser();
    }
  }, [fetchUser, hasInitialized]);

  const login = async (credentials: LoginDto) => {
    setIsLoading(true);
    try {
      const response: AuthLoginResponse = await authApi.login(credentials);
      tokenStore.setTokens(response.access_token, response.refresh_token);

      if (typeof window !== "undefined") {
        localStorage.setItem("user", JSON.stringify(response.user));
      }

      setUser({
        id: response.user.id,
        username: response.user.username,
        nombre_completo: response.user.nombre_completo,
        rol: response.user.rol,
        activo: true,
        created_at: new Date(),
        updated_at: new Date(),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      tokenStore.clear();
      if (typeof window !== "undefined") localStorage.removeItem("user");
      setUser(null);
      router.push("/login");
    }
  }, [router]);

  const refetchUser = useCallback(async () => {
    await fetchUser();
  }, [fetchUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
        login,
        logout,
        refetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
