"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authedRequest, hasStoredSession, publicRequest } from "./api";
import { ApiError } from "./errors";
import { tokenStore } from "./token-store";
import type { AuthTokens, User } from "./types";

type Status = "loading" | "authenticated" | "anonymous" | "error";

interface AuthState {
  status: Status;
  user: User | null;
}

interface AuthContextValue extends AuthState {
  signIn: (tokens: AuthTokens) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  retry: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchAuthState(): Promise<AuthState> {
  if (!hasStoredSession()) return { status: "anonymous", user: null };
  try {
    const user = await authedRequest<User>("/auth/me");
    return { status: "authenticated", user };
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      tokenStore.clear();
      return { status: "anonymous", user: null };
    }
    return { status: "error", user: null };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: "loading", user: null });

  const apply = useCallback(
    (next: AuthState) => setState((s) => (next.status === "error" && s.user ? s : next)),
    [],
  );

  const loadUser = useCallback(async () => apply(await fetchAuthState()), [apply]);

  useEffect(() => {
    let cancelled = false;
    fetchAuthState().then((next) => {
      if (!cancelled) apply(next);
    });
    return () => {
      cancelled = true;
    };
  }, [apply]);

  useEffect(
    () =>
      tokenStore.subscribe(() => {
        if (!tokenStore.read()) setState({ status: "anonymous", user: null });
      }),
    [],
  );

  const signIn = useCallback(async (tokens: AuthTokens) => {
    tokenStore.write(tokens);
    try {
      const user = await authedRequest<User>("/auth/me");
      setState({ status: "authenticated", user });
    } catch (e) {
      tokenStore.clear();
      throw e;
    }
  }, []);

  const signOut = useCallback(async () => {
    const tokens = tokenStore.read();
    tokenStore.clear();
    setState({ status: "anonymous", user: null });
    if (tokens) {
      try {
        await publicRequest("/auth/logout", { refreshToken: tokens.refreshToken });
      } catch {
      }
    }
  }, []);

  const retry = useCallback(() => {
    setState({ status: "loading", user: null });
    void loadUser();
  }, [loadUser]);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, signIn, signOut, refreshUser: loadUser, retry }),
    [state, signIn, signOut, loadUser, retry],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth باید داخل AuthProvider استفاده شود");
  return ctx;
}
