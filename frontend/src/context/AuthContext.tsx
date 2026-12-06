"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, setAccessToken } from "@/lib/api";
import { CartView, UserSummary } from "@/types";

interface AuthContextValue {
  user: UserSummary | null;
  loading: boolean;
  cartCount: number;
  refreshCart: () => Promise<void>;
  setSession: (token: string, user: UserSummary) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  const refreshCart = useCallback(async () => {
    try {
      const cart = await apiFetch<CartView>("/api/cart");
      setCartCount(cart.totalItems || 0);
    } catch {
      setCartCount(0);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiFetch<{ accessToken: string; user: UserSummary }>(
          "/api/auth/refresh",
          { method: "POST" },
          false
        );
        if (active && res?.accessToken) {
          setAccessToken(res.accessToken);
          setUser(res.user);
          const cart = await apiFetch<CartView>("/api/cart").catch(() => null);
          if (active && cart) setCartCount(cart.totalItems || 0);
        }
      } catch {
        // Guest session
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const setSession = useCallback(
    (token: string, u: UserSummary) => {
      setAccessToken(token);
      setUser(u);
      refreshCart();
    },
    [refreshCart]
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" }, false);
    } catch {
      // ignore
    }
    setAccessToken(null);
    setUser(null);
    setCartCount(0);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, cartCount, refreshCart, setSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
