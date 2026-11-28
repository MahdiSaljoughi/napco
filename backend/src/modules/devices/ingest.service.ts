import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Request } from 'express';
import { Repository } from 'typeorm';
import { DevicesService } from './devices.service';
import { DeviceUpload } from './entities/device-upload.entity';
import { PayloadTooLargeError, StorageService } from './storage.service';

export interface IngestResult {
  uid: string;
  sizeBytes: number;
  receivedAt: Date;
}

@Injectable()
export class IngestService {
  private readonly logger = new Logger(IngestService.name);

  constructor(
    private readonly devices: DevicesService,
    private readonly storage: StorageService,
    @InjectRepository(DeviceUpload)
    private readonly uploads: Repository<DeviceUpload>,
  ) {}

  async receive(code: string, req: Request): Promise<IngestResult> {
    const device = await this.devices.findByCode(code);
    if (!device) throw new NotFoundException('دستگاه پیدا نشد');
    if (!device.isActive) throw new ForbiddenException('دستگاه غیرفعال است');

    const declared = Number(req.headers['content-length']);
    if (Number.isFinite(declared) && declared > this.storage.maxBytes) {
      throw new PayloadTooLargeException('حجم فایل بیش از حد مجاز است');
    }

    let stored;
    try {
      stored = await this.storage.save(req);
    } catch (error) {
      if (error instanceof PayloadTooLargeError) {
        throw new PayloadTooLargeException('حجم فایل بیش از حد مجاز است');
      }
      this.logger.warn(
        `Upload from ${code} aborted: ${(error as Error).message}`,
      );
      throw new BadRequestException('دریافت فایل ناقص بود');
    }

    if (stored.sizeBytes === 0) {
      await this.storage.discard(stored.storageKey);
      throw new BadRequestException('فایل خالی است');
    }

    const now = new Date();
    try {
      const saved = await this.uploads.save(
        this.uploads.create({
          deviceId: device.id,
          storageKey: stored.storageKey,
          sizeBytes: stored.sizeBytes,
          contentType:
            (req.headers['content-type'] ?? '').slice(0, 255) || null,
          sourceIp: (req.ip ?? '').slice(0, 64) || null,
        }),
      );
      await this.devices.touch(device.id, now);
      return {
        uid: saved.uid,
        sizeBytes: stored.sizeBytes,
        receivedAt: saved.createdAt,
      };
    } catch (error) {
      await this.storage.discard(stored.storageKey);
      throw error;
    }
  }
}
