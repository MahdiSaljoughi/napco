import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "crypto";
import { normalizeIranMobile, toEnglishDigits } from "./mobile";
import type {
  AuthTokens,
  DeviceItem,
  DeviceStatus,
  DeviceType,
  LoginResult,
  SessionInfo,
  UserProfile,
} from "./types";

const AUTH_CONFIG = {
  OTP_LENGTH: 6,
  OTP_TTL_SECONDS: 120,
  OTP_RESEND_COOLDOWN_SECONDS: 60,
  OTP_MAX_ATTEMPTS: 5,
  CHALLENGE_TTL_SECONDS: 300,
  CHALLENGE_MAX_ATTEMPTS: 5,
} as const;

type OtpPurpose = "login" | "reset";

interface StoredUser extends UserProfile {
  passwordHash: string | null;
}

interface StoredOtp {
  hash: string;
  attempts: number;
  expiresAt: number;
}

interface StoredChallenge {
  uid: string;
  attempts: number;
  expiresAt: number;
}

interface StoredSession {
  id: string;
  uid: string;
  jti: string;
  deviceName: string;
  ip: string;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: number;
}

interface ServerStore {
  usersByUid: Map<string, StoredUser>;
  uidByMobile: Map<string, string>;
  otps: Map<string, StoredOtp>;
  otpCooldowns: Map<string, number>;
  challenges: Map<string, StoredChallenge>;
  sessions: Map<string, StoredSession>;
  devices: Map<number, DeviceItem>;
  nextDeviceId: number;
}

declare global {
  var __napcoServerStore: ServerStore | undefined;
}

function getStore(): ServerStore {
  if (!globalThis.__napcoServerStore) {
    const now = new Date().toISOString();
    const initialDevices = new Map<number, DeviceItem>([
      [
        1,
        {
          id: 1,
          name: "کنترلر مرکزی واحد A",
          serialNumber: "NPC-CTRL-8421",
          type: "controller",
          status: "online",
          location: "تهران - طبقه سوم",
          firmwareVersion: "v2.4.1",
          lastSeenAt: now,
          createdAt: now,
        },
      ],
      [
        2,
        {
          id: 2,
          name: "درگاه شبکه اصلی",
          serialNumber: "NPC-GTW-1094",
          type: "gateway",
          status: "online",
          location: "اتاق سرور مرکزی",
          firmwareVersion: "v3.1.0",
          lastSeenAt: now,
          createdAt: now,
        },
      ],
      [
        3,
        {
          id: 3,
          name: "سنسور محیطی سالن غربی",
          serialNumber: "NPC-SNS-5530",
          type: "sensor",
          status: "maintenance",
          location: "انبار شماره ۲",
          firmwareVersion: "v1.9.8",
          lastSeenAt: new Date(Date.now() - 3600_000).toISOString(),
          createdAt: now,
        },
      ],
    ]);

    globalThis.__napcoServerStore = {
      usersByUid: new Map(),
      uidByMobile: new Map(),
      otps: new Map(),
      otpCooldowns: new Map(),
      challenges: new Map(),
      sessions: new Map(),
      devices: initialDevices,
      nextDeviceId: 4,
    };
  }
  return globalThis.__napcoServerStore;
}

const ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || "dev-access-secret";
const REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || "dev-refresh-secret";
const ACCESS_TTL = Number(process.env.JWT_ACCESS_TTL_SECONDS || 900);
const REFRESH_TTL = Number(process.env.JWT_REFRESH_TTL_SECONDS || 2_592_000);

function base64UrlEncode(data: Buffer | string): string {
  return Buffer.from(data)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(str: string): string {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLen), "base64").toString("utf8");
}

function signJwt(payload: Record<string, unknown>, secret: string, ttlSeconds: number): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64UrlEncode(
    JSON.stringify({ ...payload, iat: now, exp: now + ttlSeconds }),
  );
  const signature = base64UrlEncode(
    createHmac("sha256", secret).update(`${header}.${body}`).digest(),
  );
  return `${header}.${body}.${signature}`;
}

function verifyJwt<T extends Record<string, unknown>>(token: string, secret: string): T | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;
  const expected = base64UrlEncode(
    createHmac("sha256", secret).update(`${header}.${body}`).digest(),
  );
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as T & { exp?: number };
    if (typeof parsed.exp === "number" && Date.now() / 1000 >= parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  return derived.length === keyBuf.length && timingSafeEqual(derived, keyBuf);
}

function hashOtp(mobile: string, purpose: OtpPurpose, code: string): string {
  return createHash("sha256")
    .update(`${purpose}:${mobile}:${code}`)
    .digest("hex");
}

function parseDeviceName(userAgent: string): string {
  const ua = userAgent.trim();
  if (!ua) return "دستگاه ناشناس";

  const os = /iPhone|iPad|iPod/i.test(ua)
    ? "iOS"
    : /Android/i.test(ua)
      ? "Android"
      : /Windows/i.test(ua)
        ? "Windows"
        : /Mac OS X|Macintosh/i.test(ua)
          ? "macOS"
          : /Linux|X11/i.test(ua)
            ? "Linux"
            : null;

  const browser = /Edg(e|A|iOS)?\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /Firefox\/|FxiOS\//.test(ua)
        ? "Firefox"
        : /Chrome\/|CriOS\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : null;

  if (browser && os) return `${browser} روی ${os}`;
  if (browser) return browser;
  if (os) return os;
  return ua.slice(0, 60);
}

function toPublicUser(user: StoredUser): UserProfile {
  const { passwordHash: _ignored, ...rest } = user;
  void _ignored;
  return rest;
}

function issueTokens(
  user: StoredUser,
  client: { ip: string; deviceName: string },
  existingSession?: StoredSession,
): AuthTokens {
  const store = getStore();
  const familyId = existingSession?.id ?? randomUUID();
  const jti = randomUUID();
  const now = new Date().toISOString();
  const expiresAt = Date.now() + REFRESH_TTL * 1000;

  if (!existingSession) {
    store.sessions.set(familyId, {
      id: familyId,
      uid: user.uid,
      jti,
      deviceName: client.deviceName,
      ip: client.ip,
      createdAt: now,
      lastUsedAt: now,
      expiresAt,
    });
  } else {
    existingSession.jti = jti;
    existingSession.deviceName = client.deviceName;
    existingSession.ip = client.ip;
    existingSession.lastUsedAt = now;
    existingSession.expiresAt = expiresAt;
    store.sessions.set(familyId, existingSession);
  }

  const accessToken = signJwt(
    { sub: user.uid, sid: familyId, role: user.role },
    ACCESS_SECRET,
    ACCESS_TTL,
  );
  const refreshToken = signJwt(
    { sub: user.uid, jti, fid: familyId },
    REFRESH_SECRET,
    REFRESH_TTL,
  );

  return {
    accessToken,
    refreshToken,
    tokenType: "Bearer",
    expiresIn: ACCESS_TTL,
  };
}

function revokeAllUserSessions(uid: string) {
  const store = getStore();
  for (const [sid, session] of store.sessions.entries()) {
    if (session.uid === uid) store.sessions.delete(sid);
  }
}

function revokeOtherUserSessions(uid: string, keepSessionId: string) {
  const store = getStore();
  for (const [sid, session] of store.sessions.entries()) {
    if (session.uid === uid && sid !== keepSessionId) {
      store.sessions.delete(sid);
    }
  }
}

function apiError(status: number, message: string) {
  return Response.json({ statusCode: status, message }, { status });
}

function sendOtp(mobileRaw: unknown, purpose: OtpPurpose, deliver = true) {
  const mobile = normalizeIranMobile(String(mobileRaw ?? ""));
  if (!/^09\d{9}$/.test(mobile)) {
    return apiError(400, "شماره موبایل معتبر نیست");
  }

  const store = getStore();
  const cooldownKey = `${purpose}:${mobile}`;
  const cooldownUntil = store.otpCooldowns.get(cooldownKey);
  if (cooldownUntil && Date.now() < cooldownUntil) {
    const wait = Math.max(1, Math.ceil((cooldownUntil - Date.now()) / 1000));
    return apiError(429, `لطفاً ${wait} ثانیه دیگر دوباره تلاش کنید`);
  }

  store.otpCooldowns.set(
    cooldownKey,
    Date.now() + AUTH_CONFIG.OTP_RESEND_COOLDOWN_SECONDS * 1000,
  );

  const base = {
    expiresIn: AUTH_CONFIG.OTP_TTL_SECONDS,
    resendAfter: AUTH_CONFIG.OTP_RESEND_COOLDOWN_SECONDS,
  };
  if (!deliver) {
    return Response.json(base, { status: 200 });
  }

  const code = randomInt(0, 10 ** AUTH_CONFIG.OTP_LENGTH)
    .toString()
    .padStart(AUTH_CONFIG.OTP_LENGTH, "0");

  store.otps.set(cooldownKey, {
    hash: hashOtp(mobile, purpose, code),
    attempts: 0,
    expiresAt: Date.now() + AUTH_CONFIG.OTP_TTL_SECONDS * 1000,
  });

  const includeCode = process.env.SMS_DRIVER !== "smsir";
  return Response.json(
    { ...base, ...(includeCode ? { code } : {}) },
    { status: 200 },
  );
}

function verifyOtpRecord(
  mobileRaw: unknown,
  codeRaw: unknown,
  purpose: OtpPurpose,
): { mobile: string } | { error: Response } {
  const mobile = normalizeIranMobile(String(mobileRaw ?? ""));
  if (!/^09\d{9}$/.test(mobile)) {
    return { error: apiError(400, "شماره موبایل معتبر نیست") };
  }
  const code = toEnglishDigits(String(codeRaw ?? ""));
  if (!/^\d{6}$/.test(code)) {
    return { error: apiError(400, "کد باید ۶ رقم باشد") };
  }

  const store = getStore();
  const key = `${purpose}:${mobile}`;
  const stored = store.otps.get(key);
  if (!stored || Date.now() >= stored.expiresAt) {
    store.otps.delete(key);
    return { error: apiError(401, "کد منقضی شده یا درخواست نشده است") };
  }

  stored.attempts += 1;
  if (stored.attempts > AUTH_CONFIG.OTP_MAX_ATTEMPTS) {
    store.otps.delete(key);
    return { error: apiError(429, "تعداد تلاش‌ها زیاد بود. کد جدید دریافت کنید") };
  }

  const expected = hashOtp(mobile, purpose, code);
  const a = Buffer.from(stored.hash);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { error: apiError(401, "کد وارد شده صحیح نیست") };
  }

  store.otps.delete(key);
  return { mobile };
}

function authenticateRequest(req: Request):
  | { user: StoredUser; sessionId: string }
  | { error: Response } {
  const auth = req.headers.get("authorization") || "";
  const [scheme, token] = auth.split(" ");
  if (scheme !== "Bearer" || !token) {
    return { error: apiError(401, "توکن ارسال نشده است") };
  }

  const payload = verifyJwt<{ sub: string; sid: string; role: string }>(
    token,
    ACCESS_SECRET,
  );
  if (!payload) {
    return { error: apiError(401, "توکن نامعتبر یا منقضی است") };
  }

  const store = getStore();
  const session = payload.sid ? store.sessions.get(payload.sid) : undefined;
  if (!session || Date.now() >= session.expiresAt) {
    if (payload.sid) store.sessions.delete(payload.sid);
    return { error: apiError(401, "نشست شما پایان یافته است") };
  }

  const user = store.usersByUid.get(payload.sub);
  if (!user || !user.isActive) {
    return { error: apiError(401, "کاربر نامعتبر است") };
  }

  return { user, sessionId: payload.sid };
}

function getClientInfo(req: Request) {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "127.0.0.1";
  const ua = req.headers.get("user-agent") || "";
  return { ip, deviceName: parseDeviceName(ua) };
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const parsed = await req.json();
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export async function handleApiRequest(
  req: Request,
  pathSegments: string[],
): Promise<Response> {
  const route = `/${pathSegments.join("/")}`;
  const method = req.method.toUpperCase();

  // Optional proxy to external NestJS backend when configured
  const backendUrl = process.env.BACKEND_URL?.replace(/\/$/, "");
  if (backendUrl) {
    const target = `${backendUrl}/api/v1${route}`;
    const headers = new Headers();
    const authHeader = req.headers.get("authorization");
    const contentType = req.headers.get("content-type");
    const userAgent = req.headers.get("user-agent");
    if (authHeader) headers.set("authorization", authHeader);
    if (contentType) headers.set("content-type", contentType);
    if (userAgent) headers.set("user-agent", userAgent);
    const bodyText =
      method !== "GET" && method !== "HEAD" ? await req.text() : undefined;
    const proxied = await fetch(target, {
      method,
      headers,
      body: bodyText,
    });
    return new Response(proxied.body, {
      status: proxied.status,
      headers: {
        "content-type":
          proxied.headers.get("content-type") || "application/json",
      },
    });
  }

  const store = getStore();
  const client = getClientInfo(req);

  // AUTH ROUTES
  if (route === "/auth/otp/request" && method === "POST") {
    const body = await readJson(req);
    return sendOtp(body.mobile, "login", true);
  }

  if (route === "/auth/otp/verify" && method === "POST") {
    const body = await readJson(req);
    const verified = verifyOtpRecord(body.mobile, body.code, "login");
    if ("error" in verified) return verified.error;

    let uid = store.uidByMobile.get(verified.mobile);
    let user = uid ? store.usersByUid.get(uid) : undefined;
    if (!user) {
      const now = new Date().toISOString();
      uid = randomUUID();
      user = {
        uid,
        mobile: verified.mobile,
        username: null,
        firstName: null,
        lastName: null,
        email: null,
        twoFactorEnabled: false,
        isActive: true,
        role: "user",
        passwordHash: null,
        createdAt: now,
        updatedAt: now,
      };
      store.usersByUid.set(uid, user);
      store.uidByMobile.set(verified.mobile, uid);
    }

    if (!user.isActive) {
      return apiError(403, "حساب کاربری غیرفعال است");
    }

    if (user.twoFactorEnabled && user.passwordHash) {
      const challengeToken = randomBytes(32).toString("hex");
      store.challenges.set(challengeToken, {
        uid: user.uid,
        attempts: 0,
        expiresAt: Date.now() + AUTH_CONFIG.CHALLENGE_TTL_SECONDS * 1000,
      });
      const result: LoginResult = {
        requiresPassword: true,
        challengeToken,
        expiresIn: AUTH_CONFIG.CHALLENGE_TTL_SECONDS,
      };
      return Response.json(result, { status: 200 });
    }

    const tokens = issueTokens(user, client);
    const result: LoginResult = { requiresPassword: false, ...tokens };
    return Response.json(result, { status: 200 });
  }

  if (route === "/auth/password/verify" && method === "POST") {
    const body = await readJson(req);
    const challengeToken = String(body.challengeToken ?? "");
    const password = String(body.password ?? "");

    const challenge = store.challenges.get(challengeToken);
    if (!challenge || Date.now() >= challenge.expiresAt) {
      store.challenges.delete(challengeToken);
      return apiError(401, "مهلت ورود تمام شده، دوباره کد دریافت کنید");
    }

    challenge.attempts += 1;
    if (challenge.attempts > AUTH_CONFIG.CHALLENGE_MAX_ATTEMPTS) {
      store.challenges.delete(challengeToken);
      return apiError(429, "تعداد تلاش‌ها زیاد بود. دوباره کد دریافت کنید");
    }

    const user = store.usersByUid.get(challenge.uid);
    if (!user?.passwordHash) {
      return apiError(401, "درخواست نامعتبر است");
    }
    if (!user.isActive) {
      return apiError(403, "حساب کاربری غیرفعال است");
    }
    if (!verifyPasswordHash(password, user.passwordHash)) {
      return apiError(401, "رمز عبور صحیح نیست");
    }

    store.challenges.delete(challengeToken);
    const tokens = issueTokens(user, client);
    const result: LoginResult = { requiresPassword: false, ...tokens };
    return Response.json(result, { status: 200 });
  }

  if (route === "/auth/refresh" && method === "POST") {
    const body = await readJson(req);
    const refreshToken = String(body.refreshToken ?? "");
    const payload = verifyJwt<{ sub: string; jti: string; fid: string }>(
      refreshToken,
      REFRESH_SECRET,
    );
    if (!payload?.fid || !payload?.jti) {
      return apiError(401, "توکن نامعتبر یا منقضی است");
    }

    const session = store.sessions.get(payload.fid);
    if (!session || Date.now() >= session.expiresAt) {
      store.sessions.delete(payload.fid);
      return apiError(401, "توکن نامعتبر یا منقضی است");
    }

    if (session.jti !== payload.jti) {
      revokeAllUserSessions(payload.sub);
      return apiError(401, "توکن نامعتبر یا منقضی است");
    }

    const user = store.usersByUid.get(payload.sub);
    if (!user || !user.isActive) {
      revokeAllUserSessions(payload.sub);
      return apiError(401, "کاربر نامعتبر است");
    }

    const tokens = issueTokens(user, client, session);
    return Response.json(tokens, { status: 200 });
  }

  if (route === "/auth/logout" && method === "POST") {
    const body = await readJson(req);
    const refreshToken = String(body.refreshToken ?? "");
    const payload = verifyJwt<{ fid?: string }>(refreshToken, REFRESH_SECRET);
    if (payload?.fid) {
      store.sessions.delete(payload.fid);
    }
    return new Response(null, { status: 204 });
  }

  if (route === "/auth/logout-all" && method === "POST") {
    const auth = authenticateRequest(req);
    if ("error" in auth) return auth.error;
    revokeAllUserSessions(auth.user.uid);
    return new Response(null, { status: 204 });
  }

  if (route === "/auth/me" && method === "GET") {
    const auth = authenticateRequest(req);
    if ("error" in auth) return auth.error;
    return Response.json(toPublicUser(auth.user), { status: 200 });
  }

  if (route === "/auth/sessions" && method === "GET") {
    const auth = authenticateRequest(req);
    if ("error" in auth) return auth.error;

    const list: SessionInfo[] = [];
    for (const [id, session] of store.sessions.entries()) {
      if (Date.now() >= session.expiresAt) {
        store.sessions.delete(id);
        continue;
      }
      if (session.uid === auth.user.uid) {
        list.push({
          id: session.id,
          deviceName: session.deviceName,
          ip: session.ip,
          createdAt: session.createdAt,
          lastUsedAt: session.lastUsedAt,
          current: session.id === auth.sessionId,
        });
      }
    }
    list.sort((a, b) =>
      (b.lastUsedAt ?? "").localeCompare(a.lastUsedAt ?? ""),
    );
    return Response.json(list, { status: 200 });
  }

  if (route === "/auth/sessions/revoke-others" && method === "POST") {
    const auth = authenticateRequest(req);
    if ("error" in auth) return auth.error;
    revokeOtherUserSessions(auth.user.uid, auth.sessionId);
    return new Response(null, { status: 204 });
  }

  if (route.startsWith("/auth/sessions/") && method === "DELETE") {
    const auth = authenticateRequest(req);
    if ("error" in auth) return auth.error;
    const targetId = pathSegments[2];
    const session = targetId ? store.sessions.get(targetId) : undefined;
    if (!session || session.uid !== auth.user.uid) {
      return apiError(404, "نشست پیدا نشد");
    }
    store.sessions.delete(targetId);
    return new Response(null, { status: 204 });
  }

  if (route === "/auth/two-factor/enable" && method === "POST") {
    const auth = authenticateRequest(req);
    if ("error" in auth) return auth.error;
    const body = await readJson(req);
    const password = String(body.password ?? "");
    if (password.length < 8 || password.length > 72) {
      return apiError(400, "رمز عبور حداقل ۸ کاراکتر باشد");
    }
    if (auth.user.twoFactorEnabled) {
      return apiError(409, "احراز هویت دو مرحله‌ای قبلاً فعال شده است");
    }
    auth.user.twoFactorEnabled = true;
    auth.user.passwordHash = hashPassword(password);
    auth.user.updatedAt = new Date().toISOString();
    revokeOtherUserSessions(auth.user.uid, auth.sessionId);
    return new Response(null, { status: 204 });
  }

  if (route === "/auth/two-factor/disable" && method === "POST") {
    const auth = authenticateRequest(req);
    if ("error" in auth) return auth.error;
    const body = await readJson(req);
    const password = String(body.password ?? "");
    if (!auth.user.twoFactorEnabled || !auth.user.passwordHash) {
      return apiError(400, "احراز هویت دو مرحله‌ای فعال نیست");
    }
    if (!verifyPasswordHash(password, auth.user.passwordHash)) {
      return apiError(401, "رمز عبور صحیح نیست");
    }
    auth.user.twoFactorEnabled = false;
    auth.user.passwordHash = null;
    auth.user.updatedAt = new Date().toISOString();
    revokeOtherUserSessions(auth.user.uid, auth.sessionId);
    return new Response(null, { status: 204 });
  }

  if (route === "/auth/password/change" && method === "POST") {
    const auth = authenticateRequest(req);
    if ("error" in auth) return auth.error;
    const body = await readJson(req);
    const currentPassword = String(body.currentPassword ?? "");
    const newPassword = String(body.newPassword ?? "");

    if (!auth.user.twoFactorEnabled || !auth.user.passwordHash) {
      return apiError(400, "رمز عبوری برای حساب شما تنظیم نشده است");
    }
    if (!verifyPasswordHash(currentPassword, auth.user.passwordHash)) {
      return apiError(401, "رمز عبور فعلی صحیح نیست");
    }
    if (newPassword.length < 8 || newPassword.length > 72) {
      return apiError(400, "رمز عبور حداقل ۸ کاراکتر باشد");
    }
    if (currentPassword === newPassword) {
      return apiError(400, "رمز جدید نباید با رمز فعلی یکسان باشد");
    }
    auth.user.passwordHash = hashPassword(newPassword);
    auth.user.updatedAt = new Date().toISOString();
    revokeOtherUserSessions(auth.user.uid, auth.sessionId);
    return new Response(null, { status: 204 });
  }

  if (route === "/auth/password/forgot" && method === "POST") {
    const body = await readJson(req);
    const mobile = normalizeIranMobile(String(body.mobile ?? ""));
    const uid = store.uidByMobile.get(mobile);
    const user = uid ? store.usersByUid.get(uid) : undefined;
    const eligible = Boolean(
      user && user.isActive && user.twoFactorEnabled && user.passwordHash,
    );
    return sendOtp(body.mobile, "reset", eligible);
  }

  if (route === "/auth/password/reset" && method === "POST") {
    const body = await readJson(req);
    const verified = verifyOtpRecord(body.mobile, body.code, "reset");
    if ("error" in verified) return verified.error;

    const newPassword = String(body.newPassword ?? "");
    if (newPassword.length < 8 || newPassword.length > 72) {
      return apiError(400, "رمز عبور حداقل ۸ کاراکتر باشد");
    }

    const uid = store.uidByMobile.get(verified.mobile);
    const user = uid ? store.usersByUid.get(uid) : undefined;
    if (!user || !user.isActive || !user.twoFactorEnabled || !user.passwordHash) {
      return apiError(400, "امکان بازیابی رمز عبور برای این حساب وجود ندارد");
    }

    user.passwordHash = hashPassword(newPassword);
    user.updatedAt = new Date().toISOString();
    revokeAllUserSessions(user.uid);
    return new Response(null, { status: 204 });
  }

  // DEVICES ROUTES
  if (route === "/devices" && method === "GET") {
    const list = Array.from(store.devices.values()).sort((a, b) => b.id - a.id);
    return Response.json(list, { status: 200 });
  }

  if (route === "/devices" && method === "POST") {
    const body = await readJson(req);
    const name = String(body.name ?? "").trim();
    const serialNumber = String(body.serialNumber ?? "").trim();
    if (!name) return apiError(400, "نام دستگاه الزامی است");
    if (!serialNumber) return apiError(400, "شماره سریال الزامی است");

    const now = new Date().toISOString();
    const id = store.nextDeviceId++;
    const device: DeviceItem = {
      id,
      name,
      serialNumber,
      type: (body.type as DeviceType) || "controller",
      status: (body.status as DeviceStatus) || "online",
      location: String(body.location ?? "").trim() || "ثبت نشده",
      firmwareVersion: String(body.firmwareVersion ?? "").trim() || "v1.0.0",
      lastSeenAt: now,
      createdAt: now,
    };
    store.devices.set(id, device);
    return Response.json(device, { status: 201 });
  }

  if (route.startsWith("/devices/")) {
    const id = Number(pathSegments[1]);
    const existing = store.devices.get(id);
    if (!existing) {
      return apiError(404, "دستگاه پیدا نشد");
    }
    if (method === "GET") {
      return Response.json(existing, { status: 200 });
    }
    if (method === "PATCH") {
      const body = await readJson(req);
      const updated: DeviceItem = {
        ...existing,
        ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
        ...(body.serialNumber !== undefined
          ? { serialNumber: String(body.serialNumber).trim() }
          : {}),
        ...(body.type !== undefined ? { type: body.type as DeviceType } : {}),
        ...(body.status !== undefined
          ? { status: body.status as DeviceStatus }
          : {}),
        ...(body.location !== undefined
          ? { location: String(body.location).trim() }
          : {}),
        ...(body.firmwareVersion !== undefined
          ? { firmwareVersion: String(body.firmwareVersion).trim() }
          : {}),
        lastSeenAt: new Date().toISOString(),
      };
      store.devices.set(id, updated);
      return Response.json(updated, { status: 200 });
    }
    if (method === "DELETE") {
      store.devices.delete(id);
      return new Response(null, { status: 204 });
    }
  }

  return apiError(404, "مسیر مورد نظر یافت نشد");
}
