export type UserRole = "user" | "admin";

export interface UserProfile {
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

export interface SessionInfo {
  id: string;
  deviceName: string;
  ip: string;
  createdAt: string | null;
  lastUsedAt: string | null;
  current: boolean;
}

export type DeviceStatus = "online" | "offline" | "maintenance";
export type DeviceType = "controller" | "sensor" | "gateway" | "panel";

export interface DeviceItem {
  id: number;
  name: string;
  serialNumber: string;
  type: DeviceType;
  status: DeviceStatus;
  location: string;
  firmwareVersion: string;
  lastSeenAt: string;
  createdAt: string;
}

export interface CreateDevicePayload {
  name: string;
  serialNumber: string;
  type: DeviceType;
  status: DeviceStatus;
  location: string;
  firmwareVersion: string;
}

export type UpdateDevicePayload = Partial<CreateDevicePayload>;
