import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { RedisService } from '../redis/redis.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AUTH_CONFIG, redisKeys } from './auth.constants';
import { ClientInfo, LoginResult } from './auth.types';
import { OtpService } from './services/otp.service';
import { TokenService } from './services/token.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly otpService: OtpService,
    private readonly tokenService: TokenService,
    private readonly redis: RedisService,
  ) {}

  requestOtp(mobile: string) {
    return this.otpService.send(mobile, 'login');
  }

  async verifyOtp(
    mobile: string,
    code: string,
    client: ClientInfo,
  ): Promise<LoginResult> {
    await this.otpService.verify(mobile, code, 'login');

    const user =
      (await this.usersService.findByMobile(mobile)) ??
      (await this.usersService.createByMobile(mobile));

    this.assertCanLogin(user);

    if (user.twoFactorEnabled && user.passwordHash) {
      return this.startPasswordChallenge(user);
    }

    return {
      requiresPassword: false,
      ...(await this.tokenService.issueTokens(user, client)),
    };
  }

  async verifyPassword(
    challengeToken: string,
    password: string,
    client: ClientInfo,
  ): Promise<LoginResult> {
    const uid = await this.redis.get(redisKeys.challenge(challengeToken));
    if (!uid) {
      throw new UnauthorizedException(
        'مهلت ورود تمام شده، دوباره کد دریافت کنید',
      );
    }

    const attempts = await this.redis.incr(
      redisKeys.challengeAttempts(challengeToken),
    );
    if (attempts === 1) {
      await this.redis.expire(
        redisKeys.challengeAttempts(challengeToken),
        AUTH_CONFIG.CHALLENGE_TTL_SECONDS,
      );
    }
    if (attempts > AUTH_CONFIG.CHALLENGE_MAX_ATTEMPTS) {
      await this.redis.del(
        redisKeys.challenge(challengeToken),
        redisKeys.challengeAttempts(challengeToken),
      );
      throw new HttpException(
        'تعداد تلاش‌ها زیاد بود. دوباره کد دریافت کنید',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const user = await this.usersService.findByUid(uid);
    if (!user?.passwordHash) {
      throw new UnauthorizedException('درخواست نامعتبر است');
    }
    this.assertCanLogin(user);

    if (!(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('رمز عبور صحیح نیست');
    }

    const removed = await this.redis.del(redisKeys.challenge(challengeToken));
    if (removed !== 1) {
      throw new UnauthorizedException(
        'مهلت ورود تمام شده، دوباره کد دریافت کنید',
      );
    }
    await this.redis.del(redisKeys.challengeAttempts(challengeToken));

    return {
      requiresPassword: false,
      ...(await this.tokenService.issueTokens(user, client)),
    };
  }

  async refresh(refreshToken: string, client: ClientInfo) {
    const rotation = await this.tokenService.consumeRefreshToken(refreshToken);
    const user = await this.usersService.findByUid(rotation.uid);
    if (!user || !user.isActive) {
      await this.tokenService.revokeAllSessions(rotation.uid);
      throw new UnauthorizedException('کاربر نامعتبر است');
    }
    return this.tokenService.issueTokens(user, client, rotation);
  }

  logout(refreshToken: string) {
    return this.tokenService.revokeRefreshToken(refreshToken);
  }

  logoutAll(uid: string) {
    return this.tokenService.revokeAllSessions(uid);
  }

  listSessions(uid: string, currentSessionId: string) {
    return this.tokenService.listSessions(uid, currentSessionId);
  }

  revokeSession(uid: string, sessionId: string) {
    return this.tokenService.revokeSession(uid, sessionId);
  }

  revokeOtherSessions(uid: string, currentSessionId: string) {
    return this.tokenService.revokeOtherSessions(uid, currentSessionId);
  }

  async enableTwoFactor(
    user: User,
    password: string,
    currentSessionId: string,
  ) {
    if (user.twoFactorEnabled) {
      throw new ConflictException('احراز هویت دو مرحله‌ای قبلاً فعال شده است');
    }
    const passwordHash = await bcrypt.hash(password, AUTH_CONFIG.BCRYPT_ROUNDS);
    await this.usersService.setTwoFactor(user, { enabled: true, passwordHash });
    await this.tokenService.revokeOtherSessions(user.uid, currentSessionId);
  }

  async disableTwoFactor(
    user: User,
    password: string,
    currentSessionId: string,
  ) {
    if (!user.twoFactorEnabled || !user.passwordHash) {
      throw new BadRequestException('احراز هویت دو مرحله‌ای فعال نیست');
    }
    if (!(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('رمز عبور صحیح نیست');
    }
    await this.usersService.setTwoFactor(user, {
      enabled: false,
      passwordHash: null,
    });
    await this.tokenService.revokeOtherSessions(user.uid, currentSessionId);
  }

  async changePassword(
    user: User,
    currentSessionId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    if (!user.twoFactorEnabled || !user.passwordHash) {
      throw new BadRequestException('رمز عبوری برای حساب شما تنظیم نشده است');
    }
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new UnauthorizedException('رمز عبور فعلی صحیح نیست');
    }
    if (currentPassword === newPassword) {
      throw new BadRequestException('رمز جدید نباید با رمز فعلی یکسان باشد');
    }

    const passwordHash = await bcrypt.hash(
      newPassword,
      AUTH_CONFIG.BCRYPT_ROUNDS,
    );
    await this.usersService.setPassword(user, passwordHash);
    await this.tokenService.revokeOtherSessions(user.uid, currentSessionId);
  }

  async requestPasswordReset(mobile: string) {
    const user = await this.usersService.findByMobile(mobile);
    const eligible = Boolean(user && this.canResetPassword(user));
    return this.otpService.send(mobile, 'reset', eligible);
  }

  async resetPassword(mobile: string, code: string, newPassword: string) {
    await this.otpService.verify(mobile, code, 'reset');

    const user = await this.usersService.findByMobile(mobile);
    if (!user || !this.canResetPassword(user)) {
      throw new BadRequestException(
        'امکان بازیابی رمز عبور برای این حساب وجود ندارد',
      );
    }

    const passwordHash = await bcrypt.hash(
      newPassword,
      AUTH_CONFIG.BCRYPT_ROUNDS,
    );
    await this.usersService.setPassword(user, passwordHash);
    await this.tokenService.revokeAllSessions(user.uid);
  }

  private canResetPassword(user: User): boolean {
    return (
      user.isActive &&
      !user.deletedAt &&
      user.twoFactorEnabled &&
      Boolean(user.passwordHash)
    );
  }

  private assertCanLogin(user: User) {
    if (!user.isActive || user.deletedAt) {
      throw new ForbiddenException('حساب کاربری غیرفعال است');
    }
  }

  private async startPasswordChallenge(user: User): Promise<LoginResult> {
    const challengeToken = randomBytes(32).toString('hex');
    await this.redis.set(
      redisKeys.challenge(challengeToken),
      user.uid,
      AUTH_CONFIG.CHALLENGE_TTL_SECONDS,
    );
    return {
      requiresPassword: true,
      challengeToken,
      expiresIn: AUTH_CONFIG.CHALLENGE_TTL_SECONDS,
    };
  }
}
