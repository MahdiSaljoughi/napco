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

/** وضعیت بعدی را از روی توکن ذخیره‌شده می‌سازد؛ خودش setState نمی‌کند. */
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
    // شبکه/سرور: نشست را نگه می‌داریم و اجازه‌ی تلاش دوباره می‌دهیم
    return { status: "error", user: null };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: "loading", user: null });

  // اگر کاربر قبلاً لود شده و فقط رفرش ناموفق بوده، وضعیت فعلی را خراب نکن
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

  // خروج در تب دیگر یا باطل شدن نشست → این تب هم خارج شود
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
    tokenStore.clear(); // اول UI را خارج کن، بعد سرور را خبر کن
    setState({ status: "anonymous", user: null });
    if (tokens) {
      try {
        await publicRequest("/auth/logout", { refreshToken: tokens.refreshToken });
      } catch {
        /* اهمیتی ندارد؛ توکن محلی پاک شده است */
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
