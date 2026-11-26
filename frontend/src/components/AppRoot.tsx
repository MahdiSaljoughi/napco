"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Skeleton, Toast } from "@heroui/react";
import {
  api,
  clearStoredTokens,
  getStoredTokens,
} from "@/lib/api-client";
import type { UserProfile } from "@/lib/types";
import { AuthPortal } from "./auth/AuthPortal";
import { DashboardShell } from "./dashboard/DashboardShell";

const THEME_KEY = "napco_theme";

export function AppRoot() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [user, setUser] = useState<UserProfile | null>(null);
  const [hydrating, setHydrating] = useState(true);

  useEffect(() => {
    let active = true;
    const saved = window.localStorage.getItem(THEME_KEY);
    const preferred =
      saved === "dark" ||
      (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)
        ? "dark"
        : "light";
    document.documentElement.classList.toggle("dark", preferred === "dark");
    queueMicrotask(() => {
      if (active) setTheme(preferred);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      window.localStorage.setItem(THEME_KEY, next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  const fetchCurrentUser = useCallback(async () => {
    const { accessToken, refreshToken } = getStoredTokens();
    if (!accessToken && !refreshToken) {
      setUser(null);
      setHydrating(false);
      return;
    }

    try {
      const me = await api.getMe();
      setUser(me);
    } catch {
      clearStoredTokens();
      setUser(null);
    } finally {
      setHydrating(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const { accessToken, refreshToken } = getStoredTokens();
    if (!accessToken && !refreshToken) {
      queueMicrotask(() => {
        if (active) {
          setUser(null);
          setHydrating(false);
        }
      });
      return () => {
        active = false;
      };
    }

    api
      .getMe()
      .then((me) => {
        if (active) setUser(me);
      })
      .catch(() => {
        clearStoredTokens();
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setHydrating(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (hydrating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-(--canvas) px-4">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-(--border-hairline) bg-(--surface) p-6">
          <Skeleton className="h-7 w-40 rounded-lg" />
          <Skeleton className="h-4 w-64 rounded-md" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <>
      <Toast.Provider placement="top" />
      {user ? (
        <DashboardShell
          user={user}
          theme={theme}
          onToggleTheme={toggleTheme}
          onRefreshUser={fetchCurrentUser}
          onLoggedOut={() => setUser(null)}
        />
      ) : (
        <AuthPortal
          theme={theme}
          onToggleTheme={toggleTheme}
          onAuthenticated={fetchCurrentUser}
        />
      )}
    </>
  );
}
