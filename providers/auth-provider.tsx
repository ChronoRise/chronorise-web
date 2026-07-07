"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { authApi, setTokens, clearTokens, getRefreshToken } from "@/lib/api";
import type { AuthSession } from "@/types";

interface AuthContextValue {
  session: AuthSession | null;
  isConnected: boolean;
  isLoading: boolean;
  /** Step 1: get challenge nonce + message from backend */
  challenge: (walletAddress: string) => Promise<{ nonce: string; message: string }>;
  /** Step 2: verify wallet signature → establish session */
  verify: (walletAddress: string, signature: string) => Promise<void>;
  disconnect: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleRefresh = useCallback((expiresAt: number) => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    const msLeft = expiresAt - Date.now() - 60_000;
    if (msLeft <= 0) return;
    refreshTimer.current = setTimeout(async () => {
      const rt = getRefreshToken();
      if (!rt) return;
      try {
        const res = await authApi.refresh(rt);
        const newExpiresAt = Date.now() + res.expires_in * 1000;
        setSession((prev) =>
          prev ? { ...prev, access_token: res.access_token, expires_at: newExpiresAt } : null
        );
        setTokens(res.access_token, rt);
        scheduleRefresh(newExpiresAt);
      } catch {
        clearTokens();
        setSession(null);
      }
    }, msLeft);
  }, []);

  useEffect(() => () => { if (refreshTimer.current) clearTimeout(refreshTimer.current); }, []);

  const challenge = useCallback(async (walletAddress: string) => {
    setIsLoading(true);
    try {
      return await authApi.challenge(walletAddress);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const verify = useCallback(async (walletAddress: string, signature: string) => {
    setIsLoading(true);
    try {
      const res = await authApi.verify(walletAddress, signature);
      const expiresAt = Date.now() + res.expires_in * 1000;
      const newSession: AuthSession = {
        wallet_address: walletAddress,
        player_id: res.player_id,
        access_token: res.access_token,
        refresh_token: res.refresh_token,
        expires_at: expiresAt,
      };
      setTokens(res.access_token, res.refresh_token);
      setSession(newSession);
      scheduleRefresh(expiresAt);
    } finally {
      setIsLoading(false);
    }
  }, [scheduleRefresh]);

  const disconnect = useCallback(async () => {
    const rt = getRefreshToken();
    try { if (rt) await authApi.logout(rt); } catch { /* best-effort */ }
    clearTokens();
    setSession(null);
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
  }, []);

  return (
    <AuthContext.Provider value={{ session, isConnected: !!session, isLoading, challenge, verify, disconnect }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
