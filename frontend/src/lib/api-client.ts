import {
  AuthTokens,
  CreateDevicePayload,
  DeviceItem,
  LoginResult,
  OtpResponse,
  SessionInfo,
  UpdateDevicePayload,
  UserProfile,
} from "./types";

const ACCESS_KEY = "napco_access_token";
const REFRESH_KEY = "napco_refresh_token";

export class ApiClientError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

export function getStoredTokens(): {
  accessToken: string | null;
  refreshToken: string | null;
} {
  if (typeof window === "undefined") {
    return { accessToken: null, refreshToken: null };
  }
  return {
    accessToken: window.localStorage.getItem(ACCESS_KEY),
    refreshToken: window.localStorage.getItem(REFRESH_KEY),
  };
}

export function setStoredTokens(tokens: Pick<AuthTokens, "accessToken" | "refreshToken">) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCESS_KEY, tokens.accessToken);
  window.localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
}

export function clearStoredTokens() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
}

function extractErrorMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const record = body as { message?: unknown; error?: unknown };
  if (Array.isArray(record.message) && record.message.length > 0) {
    return String(record.message[0]);
  }
  if (typeof record.message === "string" && record.message.trim()) {
    return record.message;
  }
  if (typeof record.error === "string" && record.error.trim()) {
    return record.error;
  }
  return fallback;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "/api/v1";

let inflightRefresh: Promise<AuthTokens | null> | null = null;

async function refreshTokensFlow(): Promise<AuthTokens | null> {
  if (inflightRefresh) return inflightRefresh;

  inflightRefresh = (async () => {
    const { refreshToken } = getStoredTokens();
    if (!refreshToken) return null;

    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        clearStoredTokens();
        return null;
      }
      const tokens = (await res.json()) as AuthTokens;
      setStoredTokens(tokens);
      return tokens;
    } catch {
      return null;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

async function request<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    auth?: boolean;
    retryOn401?: boolean;
  } = {},
): Promise<T> {
  const { method = "GET", body, auth = true, retryOn401 = true } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (auth) {
    const { accessToken } = getStoredTokens();
    if (accessToken) {
      headers["Authorization"] = `Bearer ${accessToken}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && auth && retryOn401) {
    const refreshed = await refreshTokensFlow();
    if (refreshed) {
      return request<T>(path, { ...options, retryOn401: false });
    }
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiClientError(
      extractErrorMessage(data, "خطایی در ارتباط با سرور رخ داد"),
      res.status,
    );
  }
  return data as T;
}

export const api = {
  // Auth
  requestOtp(mobile: string) {
    return request<OtpResponse>("/auth/otp/request", {
      method: "POST",
      body: { mobile },
      auth: false,
    });
  },

  verifyOtp(mobile: string, code: string) {
    return request<LoginResult>("/auth/otp/verify", {
      method: "POST",
      body: { mobile, code },
      auth: false,
    });
  },

  verifyPassword(challengeToken: string, password: string) {
    return request<LoginResult>("/auth/password/verify", {
      method: "POST",
      body: { challengeToken, password },
      auth: false,
    });
  },

  async refreshSession() {
    const { refreshToken } = getStoredTokens();
    if (!refreshToken) {
      throw new ApiClientError("توکن بازیابی وجود ندارد", 401);
    }
    const tokens = await request<AuthTokens>("/auth/refresh", {
      method: "POST",
      body: { refreshToken },
      auth: false,
    });
    setStoredTokens(tokens);
    return tokens;
  },

  async logout() {
    const { refreshToken } = getStoredTokens();
    try {
      if (refreshToken) {
        await request<void>("/auth/logout", {
          method: "POST",
          body: { refreshToken },
          auth: false,
        });
      }
    } finally {
      clearStoredTokens();
    }
  },

  async logoutAll() {
    try {
      await request<void>("/auth/logout-all", { method: "POST" });
    } finally {
      clearStoredTokens();
    }
  },

  getMe() {
    return request<UserProfile>("/auth/me");
  },

  listSessions() {
    return request<SessionInfo[]>("/auth/sessions");
  },

  revokeSession(id: string) {
    return request<void>(`/auth/sessions/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  revokeOtherSessions() {
    return request<void>("/auth/sessions/revoke-others", { method: "POST" });
  },

  enableTwoFactor(password: string) {
    return request<void>("/auth/two-factor/enable", {
      method: "POST",
      body: { password },
    });
  },

  disableTwoFactor(password: string) {
    return request<void>("/auth/two-factor/disable", {
      method: "POST",
      body: { password },
    });
  },

  changePassword(currentPassword: string, newPassword: string) {
    return request<void>("/auth/password/change", {
      method: "POST",
      body: { currentPassword, newPassword },
    });
  },

  forgotPassword(mobile: string) {
    return request<OtpResponse>("/auth/password/forgot", {
      method: "POST",
      body: { mobile },
      auth: false,
    });
  },

  resetPassword(mobile: string, code: string, newPassword: string) {
    return request<void>("/auth/password/reset", {
      method: "POST",
      body: { mobile, code, newPassword },
      auth: false,
    });
  },

  // Devices
  listDevices() {
    return request<DeviceItem[]>("/devices");
  },

  createDevice(payload: CreateDevicePayload) {
    return request<DeviceItem>("/devices", {
      method: "POST",
      body: payload,
    });
  },

  updateDevice(id: number, payload: UpdateDevicePayload) {
    return request<DeviceItem>(`/devices/${id}`, {
      method: "PATCH",
      body: payload,
    });
  },

  deleteDevice(id: number) {
    return request<void>(`/devices/${id}`, {
      method: "DELETE",
    });
  },
};
