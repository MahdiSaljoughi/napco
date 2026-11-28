export type UserRole = "admin" | "operator" | "user";

export interface User {
  uid: string;
  mobile: string;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  twoFactorEnabled: boolean;
  isActive: boolean;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  /** ثانیه تا انقضای accessToken */
  expiresIn: number;
}

export type LoginResult =
  | ({ requiresPassword: false } & AuthTokens)
  | { requiresPassword: true; challengeToken: string; expiresIn: number };

export interface OtpResponse {
  expiresIn: number;
  resendAfter: number;
  /** فقط وقتی SMS_DRIVER=dev باشد برمی‌گردد */
  code?: string;
}

export interface Session {
  id: string;
  deviceName: string;
  ip: string;
  createdAt: string | null;
  lastUsedAt: string | null;
  current: boolean;
}
