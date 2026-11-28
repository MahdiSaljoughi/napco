import type { AuthTokens } from "./types";

const KEY = "app.auth.v1";

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
  /** زمان انقضای accessToken به میلی‌ثانیه (epoch) */
  accessExpiresAt: number;
}

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  // همگام‌سازی بین تب‌ها (لاگین/لاگ‌اوت در تب دیگر)
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) emit();
  });
}

export const tokenStore = {
  read(): StoredTokens | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<StoredTokens>;
      if (
        typeof parsed.accessToken === "string" &&
        typeof parsed.refreshToken === "string" &&
        typeof parsed.accessExpiresAt === "number"
      ) {
        return parsed as StoredTokens;
      }
    } catch {
      /* خراب یا غیرقابل‌دسترس */
    }
    return null;
  },

  write(tokens: AuthTokens): StoredTokens {
    const stored: StoredTokens = {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessExpiresAt: Date.now() + tokens.expiresIn * 1000,
    };
    try {
      window.localStorage.setItem(KEY, JSON.stringify(stored));
    } catch {
      /* حالت private یا پر بودن storage */
    }
    emit();
    return stored;
  },

  clear() {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    emit();
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
