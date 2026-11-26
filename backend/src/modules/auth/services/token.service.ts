import {
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { RedisService } from '../../redis/redis.service';
import { User } from '../../users/entities/user.entity';
import { redisKeys } from '../auth.constants';
import {
  AccessTokenPayload,
  AuthTokens,
  RefreshRotation,
  RefreshTokenPayload,
} from '../auth.types';

@Injectable()
export class TokenService {
  private readonly logger = new Logger(TokenService.name);
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private readonly accessTtl: number;
  private readonly refreshTtl: number;

  constructor(
    private readonly jwt: JwtService,
    private readonly redis: RedisService,
    config: ConfigService,
  ) {
    this.accessSecret = config.getOrThrow<string>('JWT_ACCESS_SECRET');
    this.refreshSecret = config.getOrThrow<string>('JWT_REFRESH_SECRET');
    this.accessTtl = Number(config.get('JWT_ACCESS_TTL_SECONDS', 900));
    this.refreshTtl = Number(config.get('JWT_REFRESH_TTL_SECONDS', 2_592_000));
  }

  async issueTokens(
    user: User,
    rotation?: Pick<RefreshRotation, 'familyId' | 'nextJti'>,
  ): Promise<AuthTokens> {
    const familyId = rotation?.familyId ?? randomUUID();
    const jti = rotation?.nextJti ?? randomUUID();

    if (!rotation) {
      await this.redis.set(redisKeys.session(familyId), jti, this.refreshTtl);
      await this.redis.addToSet(
        redisKeys.userSessions(user.uid),
        familyId,
        this.refreshTtl,
      );
    }

    const accessPayload: AccessTokenPayload = {
      sub: user.uid,
      sid: familyId,
      role: user.role,
    };
    const refreshPayload: RefreshTokenPayload = {
      sub: user.uid,
      jti,
      fid: familyId,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(accessPayload, {
        secret: this.accessSecret,
        expiresIn: this.accessTtl,
      }),
      this.jwt.signAsync(refreshPayload, {
        secret: this.refreshSecret,
        expiresIn: this.refreshTtl,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.accessTtl,
    };
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    let payload: AccessTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<AccessTokenPayload>(token, {
        secret: this.accessSecret,
      });
    } catch {
      throw new UnauthorizedException('توکن نامعتبر یا منقضی است');
    }

    const sessionAlive =
      payload.sid && (await this.redis.get(redisKeys.session(payload.sid)));
    if (!sessionAlive) {
      throw new UnauthorizedException('نشست شما پایان یافته است');
    }
    return payload;
  }

  async consumeRefreshToken(token: string): Promise<RefreshRotation> {
    const payload = await this.verifyRefreshToken(token);
    const nextJti = randomUUID();

    const rotated = await this.redis.compareAndSet(
      redisKeys.session(payload.fid),
      payload.jti,
      nextJti,
      this.refreshTtl,
    );

    if (!rotated) {
      const sessionStillExists = await this.redis.get(
        redisKeys.session(payload.fid),
      );
      if (sessionStillExists) {
        this.logger.warn(`Refresh token reuse detected for user ${payload.sub}`);
        await this.revokeAllSessions(payload.sub);
      }
      throw new UnauthorizedException('توکن نامعتبر یا منقضی است');
    }

    return {uid: payload.sub, familyId: payload.fid, nextJti};
  }

  async revokeRefreshToken(token: string): Promise<void> {
    try {
      const payload = await this.verifyRefreshToken(token);
      await this.redis.del(redisKeys.session(payload.fid));
      await this.redis.removeFromSet(
        redisKeys.userSessions(payload.sub),
        payload.fid,
      );
    } catch {
    }
  }

  async revokeAllSessions(uid: string): Promise<void> {
    const familyIds = await this.redis.setMembers(redisKeys.userSessions(uid));
    const keys = familyIds.map((id) => redisKeys.session(id));
    await this.redis.del(...keys, redisKeys.userSessions(uid));
  }

  private async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    try {
      const payload = await this.jwt.verifyAsync<RefreshTokenPayload>(token, {
        secret: this.refreshSecret,
      });
      if (!payload.fid || !payload.jti) throw new Error('malformed');
      return payload;
    } catch {
      throw new UnauthorizedException('توکن نامعتبر یا منقضی است');
    }
  }
}
