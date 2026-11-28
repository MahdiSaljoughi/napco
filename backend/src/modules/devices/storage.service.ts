import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { createReadStream, createWriteStream, ReadStream } from 'fs';
import { mkdir, open, rm } from 'fs/promises';
import { dirname, join, resolve, sep } from 'path';
import { Readable, Transform } from 'stream';
import { pipeline } from 'stream/promises';

export class PayloadTooLargeError extends Error {}

export interface StoredFile {
  storageKey: string;
  sizeBytes: number;
}

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private readonly root: string;
  readonly maxBytes: number;

  constructor(config: ConfigService) {
    this.root = resolve(config.get<string>('UPLOAD_DIR', './storage/uploads'));
    this.maxBytes = Number(config.get('MAX_UPLOAD_BYTES', 52_428_800));
  }

  async onModuleInit() {
    await mkdir(this.root, { recursive: true });
    this.logger.log(`Upload directory: ${this.root}`);
  }

  async save(source: Readable): Promise<StoredFile> {
    const now = new Date();
    const storageKey = [
      now.getUTCFullYear(),
      String(now.getUTCMonth() + 1).padStart(2, '0'),
      String(now.getUTCDate()).padStart(2, '0'),
      `${randomUUID()}.txt`,
    ].join('/');
    const target = this.resolveKey(storageKey);
    await mkdir(dirname(target), { recursive: true });

    let size = 0;
    const maxBytes = this.maxBytes;
    const limiter = new Transform({
      transform(chunk: Buffer, _encoding, callback) {
        size += chunk.length;
        if (size > maxBytes) {
          callback(new PayloadTooLargeError());
          return;
        }
        callback(null, chunk);
      },
    });

    try {
      await pipeline(
        source,
        limiter,
        createWriteStream(target, { flags: 'wx' }),
      );
    } catch (error) {
      await rm(target, { force: true });
      throw error;
    }

    return { storageKey, sizeBytes: size };
  }

  async discard(storageKey: string): Promise<void> {
    await rm(this.resolveKey(storageKey), { force: true });
  }

  async readHead(
    storageKey: string,
    maxBytes: number,
  ): Promise<{ text: string; truncated: boolean }> {
    const handle = await open(this.resolveKey(storageKey), 'r');
    try {
      const buffer = Buffer.alloc(maxBytes + 1);
      const { bytesRead } = await handle.read(buffer, 0, maxBytes + 1, 0);
      const truncated = bytesRead > maxBytes;
      const text = buffer
        .subarray(0, Math.min(bytesRead, maxBytes))
        .toString('utf8');
      return { text, truncated };
    } finally {
      await handle.close();
    }
  }

  openRead(storageKey: string): ReadStream {
    return createReadStream(this.resolveKey(storageKey));
  }

  private resolveKey(storageKey: string): string {
    const full = resolve(join(this.root, storageKey));
    if (!full.startsWith(this.root + sep)) {
      throw new Error('Invalid storage key');
    }
    return full;
  }
}
