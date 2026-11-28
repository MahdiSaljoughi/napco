import { ApiError, parseNestMessage } from "./errors";
import { tokenStore, type StoredTokens } from "./token-store";
import type { AuthTokens } from "./types";

const BASE = process.env.NEXT_PUBLIC_API_BASE ?? "/api/v1";
const REFRESH_LOCK = "app-auth-refresh";
/** چند ثانیه قبل از انقضا، توکن را پیشاپیش رفرش می‌کنیم */
const EXPIRY_SKEW_MS = 20_000;

interface RequestOptions {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  accessToken?: string;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.accessToken) headers.Authorization = `Bearer ${opts.accessToken}`;

  const res = await fetch(`${BASE}${path}`, {
    method: opts.method ?? "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
  });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      /* پاسخ غیر JSON (مثلاً خطای پروکسی) */
    }
  }

  if (!res.ok) throw new ApiError(res.status, parseNestMessage(json, res.status));
  return json as T;
}

/* -------------------------------------------------------------------------- */
/* رفرش توکن                                                                    */
/* -------------------------------------------------------------------------- */
/*
 * بک‌اند refresh token را rotate می‌کند و اگر یک توکن دو بار استفاده شود فرض
 * می‌کند دزدیده شده و «همه‌ی نشست‌های کاربر» را می‌بندد. پس دو تب نباید هم‌زمان
 * با یک refresh token رفرش کنند: داخل یک Web Lock سراسری، اول دوباره storage را
 * می‌خوانیم و اگر تب دیگری قبلاً رفرش کرده، همان نتیجه را برمی‌داریم.
 */
let inflight: Promise<StoredTokens | null> | null = null;

async function doRefresh(staleRefreshToken: string): Promise<StoredTokens | null> {
  const current = tokenStore.read();
  if (!current) return null;
  if (current.refreshToken !== staleRefreshToken) return current;

  try {
    const next = await request<AuthTokens>("/auth/refresh", {
      method: "POST",
      body: { refreshToken: current.refreshToken },
    });
    return tokenStore.write(next);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      tokenStore.clear();
      return null;
    }
    throw e; // خطای شبکه/سرور: نشست را پاک نمی‌کنیم
  }
}

function refreshTokens(stale: StoredTokens): Promise<StoredTokens | null> {
  if (inflight) return inflight;
  const run = () => doRefresh(stale.refreshToken);
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  // typings of LockManager.request don't unwrap async callbacks, hence the cast
  const attempt = (locks ? locks.request(REFRESH_LOCK, run) : run()) as Promise<StoredTokens | null>;
  const shared = attempt.finally(() => {
    inflight = null;
  });
  inflight = shared;
  return shared;
}

async function freshTokens(): Promise<StoredTokens> {
  const tokens = tokenStore.read();
  if (!tokens) throw new ApiError(401, "برای ادامه وارد شوید.");
  if (tokens.accessExpiresAt - Date.now() > EXPIRY_SKEW_MS) return tokens;
  const next = await refreshTokens(tokens);
  if (!next) throw new ApiError(401, "نشست شما پایان یافته است. دوباره وارد شوید.");
  return next;
}

/* -------------------------------------------------------------------------- */
/* API عمومی                                                                    */
/* -------------------------------------------------------------------------- */

export function publicRequest<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, { method: "POST", body });
}

interface AuthedOptions {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  /**
   * برای endpointهایی که رمز عبور را چک می‌کنند و خودشان ۴۰۱ برمی‌گردانند
   * (رمز اشتباه). در این حالت روی ۴۰۱ رفرش+تکرار نمی‌کنیم، چون هر تکرار یک تلاش
   * اضافه از سهمیه‌ی throttle مصرف می‌کند؛ فقط با `/auth/me` بررسی می‌کنیم که
   * نشست هنوز زنده است یا نه.
   */
  passwordCheck?: boolean;
}

export async function authedRequest<T>(
  path: string,
  opts: AuthedOptions = {},
): Promise<T> {
  const tokens = await freshTokens();
  const send = (accessToken: string) =>
    request<T>(path, { method: opts.method, body: opts.body, accessToken });

  try {
    return await send(tokens.accessToken);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;

    if (opts.passwordCheck) {
      // اگر نشست مرده باشد این فراخوانی خودش ApiError(401) می‌دهد و خروج انجام می‌شود
      await authedRequest("/auth/me");
      throw e;
    }

    const next = await refreshTokens(tokens);
    if (!next) throw e;
    return send(next.accessToken);
  }
}

export const hasStoredSession = () => tokenStore.read() !== null;
