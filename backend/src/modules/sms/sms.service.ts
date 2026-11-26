import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type SmsDriver = 'dev' | 'smsir';

const SMSIR_VERIFY_URL = 'https://api.sms.ir/v1/send/verify';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly driver: SmsDriver;

  constructor(private readonly config: ConfigService) {
    this.driver = config.get<SmsDriver>('SMS_DRIVER', 'dev');

    if (this.driver === 'dev' && config.get('NODE_ENV') === 'production') {
      // در حالت dev کد در پاسخ API برمی‌گردد؛ در production یعنی دور زدن کامل احراز هویت
      throw new Error('SMS_DRIVER=dev is not allowed in production');
    }
    if (this.driver === 'smsir') {
      config.getOrThrow('SMSIR_API_KEY');
      config.getOrThrow('SMSIR_TEMPLATE_ID');
    }
  }

  /** در حالت dev کد باید در پاسخ API برگردد */
  get returnsCodeInResponse(): boolean {
    return this.driver === 'dev';
  }

  async sendOtp(mobile: string, code: string): Promise<void> {
    if (this.driver === 'dev') {
      this.logger.warn(`[DEV] OTP for ${mobile}: ${code}`);
      return;
    }
    await this.sendViaSmsIr(mobile, code);
  }

  /** ارسال با قالب «وریفای» sms.ir؛ قالب باید پارامتری به نام Code داشته باشد (#Code#) */
  private async sendViaSmsIr(mobile: string, code: string): Promise<void> {
    const response = await fetch(SMSIR_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'x-api-key': this.config.getOrThrow<string>('SMSIR_API_KEY'),
      },
      body: JSON.stringify({
        mobile,
        templateId: Number(this.config.getOrThrow('SMSIR_TEMPLATE_ID')),
        parameters: [{ name: 'Code', value: code }],
      }),
      signal: AbortSignal.timeout(10_000),
    });

    const body = (await response.json().catch(() => null)) as {
      status?: number;
      message?: string;
    } | null;

    if (!response.ok || body?.status !== 1) {
      this.logger.error(
        `sms.ir failed: http=${response.status} message=${body?.message}`,
      );
      throw new Error('SMS_SEND_FAILED');
    }
  }
}
