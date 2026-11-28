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
  expiresIn: number;
}

export type LoginResult =
  | ({ requiresPassword: false } & AuthTokens)
  | { requiresPassword: true; challengeToken: string; expiresIn: number };

export interface OtpResponse {
  expiresIn: number;
  resendAfter: number;
  code?: string;
}

export interface Device {
  uid: string;
  code: string;
  name: string;
  isActive: boolean;
  lastSeenAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeviceUpload {
  uid: string;
  sizeBytes: number;
  contentType: string | null;
  sourceIp: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeviceUploadDetail extends DeviceUpload {
  preview: string;
  truncated: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Session {
  id: string;
  deviceName: string;
  ip: string;
  createdAt: string | null;
  lastUsedAt: string | null;
  current: boolean;
}
