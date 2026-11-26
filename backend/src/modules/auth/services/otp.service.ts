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
import { AUTH_CONFIG, OtpPurpose, redisKeys } from '../auth.constants';

@Injectable()
export class OtpService {
  constructor(
    private readonly redis: RedisService,
    private readonly sms: SmsService,
  ) {}

  async send(mobile: string, purpose: OtpPurpose = 'login', deliver = true) {
    const acquired = await this.redis.setIfAbsent(
      redisKeys.otpCooldown(mobile, purpose),
      '1',
      AUTH_CONFIG.OTP_RESEND_COOLDOWN_SECONDS,
    );
    if (!acquired) {
      const wait = await this.redis.ttl(redisKeys.otpCooldown(mobile, purpose));
      throw new HttpException(
        `لطفاً ${Math.max(wait, 1)} ثانیه دیگر دوباره تلاش کنید`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const response = {
      expiresIn: AUTH_CONFIG.OTP_TTL_SECONDS,
      resendAfter: AUTH_CONFIG.OTP_RESEND_COOLDOWN_SECONDS,
    };
    if (!deliver) return response;

    const code = this.generateCode();
    await this.redis.set(
      redisKeys.otp(mobile, purpose),
      this.hash(mobile, purpose, code),
      AUTH_CONFIG.OTP_TTL_SECONDS,
    );
    await this.redis.del(redisKeys.otpAttempts(mobile, purpose));

    try {
      await this.sms.sendOtp(mobile, code);
    } catch {
      await this.redis.del(
        redisKeys.otp(mobile, purpose),
        redisKeys.otpCooldown(mobile, purpose),
      );
      throw new ServiceUnavailableException('ارسال پیامک ناموفق بود');
    }

    return {
      ...response,
      ...(this.sms.returnsCodeInResponse && { code }),
    };
  }

  async verify(
    mobile: string,
    code: string,
    purpose: OtpPurpose = 'login',
  ): Promise<void> {
    const stored = await this.redis.get(redisKeys.otp(mobile, purpose));
    if (!stored) {
      throw new UnauthorizedException('کد منقضی شده یا درخواست نشده است');
    }

    const attempts = await this.redis.incr(
      redisKeys.otpAttempts(mobile, purpose),
    );
    if (attempts === 1) {
      await this.redis.expire(
        redisKeys.otpAttempts(mobile, purpose),
        AUTH_CONFIG.OTP_TTL_SECONDS,
      );
    }
    if (attempts > AUTH_CONFIG.OTP_MAX_ATTEMPTS) {
      await this.redis.del(
        redisKeys.otp(mobile, purpose),
        redisKeys.otpAttempts(mobile, purpose),
      );
      throw new HttpException(
        'تعداد تلاش‌ها زیاد بود. کد جدید دریافت کنید',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (!this.safeEqual(stored, this.hash(mobile, purpose, code))) {
      throw new UnauthorizedException('کد وارد شده صحیح نیست');
    }

    const removed = await this.redis.del(redisKeys.otp(mobile, purpose));
    if (removed !== 1) {
      throw new UnauthorizedException('کد منقضی شده یا درخواست نشده است');
    }
    await this.redis.del(redisKeys.otpAttempts(mobile, purpose));
  }

  private generateCode(): string {
    const max = 10 ** AUTH_CONFIG.OTP_LENGTH;
    return randomInt(0, max).toString().padStart(AUTH_CONFIG.OTP_LENGTH, '0');
  }

  private hash(mobile: string, purpose: OtpPurpose, code: string): string {
    return createHash('sha256')
      .update(`${purpose}:${mobile}:${code}`)
      .digest('hex');
  }

  private safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
  }
}
