export const AUTH_CONFIG = {
  OTP_LENGTH: 6,
  OTP_TTL_SECONDS: 120,
  OTP_RESEND_COOLDOWN_SECONDS: 60,
  OTP_MAX_ATTEMPTS: 5,

  CHALLENGE_TTL_SECONDS: 300,
  CHALLENGE_MAX_ATTEMPTS: 5,

  BCRYPT_ROUNDS: 12,
} as const;

export const AUTH_THROTTLE = {
  REQUEST_OTP: { default: { limit: 5, ttl: 60_000 } },
  VERIFY_OTP: { default: { limit: 10, ttl: 60_000 } },
  VERIFY_PASSWORD: { default: { limit: 10, ttl: 60_000 } },
  REFRESH: { default: { limit: 30, ttl: 60_000 } },
} as const;

export const redisKeys = {
  otp: (mobile: string) => `auth:otp:${mobile}`,
  otpAttempts: (mobile: string) => `auth:otp:attempts:${mobile}`,
  otpCooldown: (mobile: string) => `auth:otp:cooldown:${mobile}`,
  challenge: (token: string) => `auth:challenge:${token}`,
  challengeAttempts: (token: string) => `auth:challenge:attempts:${token}`,
  session: (familyId: string) => `auth:session:${familyId}`,
  userSessions: (uid: string) => `auth:user-sessions:${uid}`,
};
