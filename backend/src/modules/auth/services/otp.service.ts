import {
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomInt, timingSafeEqual } from 'crypto';
import { RedisService } from '../../redis/redis.service';
import { SmsService } from '../../sms/sms.service';
import { AUTH_CONFIG, redisKeys } from '../auth.constants';

@Injectable()
export class OtpService {
  constructor(
    private readonly redis: RedisService,
    private readonly sms: SmsService,
  ) {}

  async send(mobile: string) {
    const acquired = await this.redis.setIfAbsent(
      redisKeys.otpCooldown(mobile),
      '1',
      AUTH_CONFIG.OTP_RESEND_COOLDOWN_SECONDS,
    );
    if (!acquired) {
      const wait = await this.redis.ttl(redisKeys.otpCooldown(mobile));
      throw new HttpException(
        `لطفاً ${Math.max(wait, 1)} ثانیه دیگر دوباره تلاش کنید`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const code = this.generateCode();
    await this.redis.set(
      redisKeys.otp(mobile),
      this.hash(mobile, code),
      AUTH_CONFIG.OTP_TTL_SECONDS,
    );
    await this.redis.del(redisKeys.otpAttempts(mobile));

    try {
      await this.sms.sendOtp(mobile, code);
    } catch {
      await this.redis.del(
        redisKeys.otp(mobile),
        redisKeys.otpCooldown(mobile),
      );
      throw new ServiceUnavailableException('ارسال پیامک ناموفق بود');
    }

    return {
      expiresIn: AUTH_CONFIG.OTP_TTL_SECONDS,
      resendAfter: AUTH_CONFIG.OTP_RESEND_COOLDOWN_SECONDS,
      ...(this.sms.returnsCodeInResponse && { code }),
    };
  }

  async verify(mobile: string, code: string): Promise<void> {
    const stored = await this.redis.get(redisKeys.otp(mobile));
    if (!stored) {
      throw new UnauthorizedException('کد منقضی شده یا درخواست نشده است');
    }

    const attempts = await this.redis.incr(redisKeys.otpAttempts(mobile));
    if (attempts === 1) {
      await this.redis.expire(
        redisKeys.otpAttempts(mobile),
        AUTH_CONFIG.OTP_TTL_SECONDS,
      );
    }
    if (attempts > AUTH_CONFIG.OTP_MAX_ATTEMPTS) {
      await this.redis.del(
        redisKeys.otp(mobile),
        redisKeys.otpAttempts(mobile),
      );
      throw new HttpException(
        'تعداد تلاش‌ها زیاد بود. کد جدید دریافت کنید',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (!this.safeEqual(stored, this.hash(mobile, code))) {
      throw new UnauthorizedException('کد وارد شده صحیح نیست');
    }

    const removed = await this.redis.del(redisKeys.otp(mobile));
    if (removed !== 1) {
      throw new UnauthorizedException('کد منقضی شده یا درخواست نشده است');
    }
    await this.redis.del(redisKeys.otpAttempts(mobile));
  }

  private generateCode(): string {
    const max = 10 ** AUTH_CONFIG.OTP_LENGTH;
    return randomInt(0, max).toString().padStart(AUTH_CONFIG.OTP_LENGTH, '0');
  }

  private hash(mobile: string, code: string): string {
    return createHash('sha256').update(`${mobile}:${code}`).digest('hex');
  }

  private safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
  }
}
