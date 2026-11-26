import type { Request } from 'express';
import { UserRole } from '../../common/enums/user-role.enum';
import { User } from '../users/entities/user.entity';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

export type LoginResult =
  | ({ requiresPassword: false } & AuthTokens)
  | { requiresPassword: true; challengeToken: string; expiresIn: number };

export interface AccessTokenPayload {
  sub: string;
  sid: string;
  role: UserRole;
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  fid: string;
}

export interface RefreshRotation {
  uid: string;
  familyId: string;
  nextJti: string;
}

export type AuthenticatedRequest = Request & { user: User };
