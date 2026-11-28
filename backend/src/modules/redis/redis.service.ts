import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;

  constructor(config: ConfigService) {
    this.client = new Redis({
      host: config.get<string>('REDIS_HOST', 'localhost'),
      port: Number(config.get('REDIS_PORT', 6379)),
      password: config.get<string>('REDIS_PASSWORD') || undefined,
    });
    this.client.on('error', (err) =>
      this.logger.error(`Redis error: ${err.message}`),
    );
  }

  get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    await this.client.set(key, value, 'EX', ttlSeconds);
  }

  async setIfAbsent(key: string, value: string, ttlSeconds: number) {
    const result = await this.client.set(key, value, 'EX', ttlSeconds, 'NX');
    return result === 'OK';
  }

  del(...keys: string[]): Promise<number> {
    return this.client.del(...keys);
  }

  incr(key: string): Promise<number> {
    return this.client.incr(key);
  }

  async expire(key: string, ttlSeconds: number): Promise<void> {
    await this.client.expire(key, ttlSeconds);
  }

  ttl(key: string): Promise<number> {
    return this.client.ttl(key);
  }

  async compareAndSet(
    key: string,
    expected: string,
    next: string,
    ttlSeconds: number,
  ): Promise<boolean> {
    const script = `
      if redis.call('GET', KEYS[1]) == ARGV[1] then
        redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])
        return 1
      end
      return 0`;
    const result = await this.client.eval(
      script,
      1,
      key,
      expected,
      next,
      ttlSeconds,
    );
    return result === 1;
  }

  async addToSet(
    key: string,
    member: string,
    ttlSeconds: number,
  ): Promise<void> {
    await this.client.multi().sadd(key, member).expire(key, ttlSeconds).exec();
  }

  removeFromSet(key: string, ...members: string[]): Promise<number> {
    return this.client.srem(key, ...members);
  }

  setMembers(key: string): Promise<string[]> {
    return this.client.smembers(key);
  }

  async isSetMember(key: string, member: string): Promise<boolean> {
    return (await this.client.sismember(key, member)) === 1;
  }

  async setHash(
    key: string,
    fields: Record<string, string>,
    ttlSeconds: number,
  ): Promise<void> {
    await this.client.multi().hset(key, fields).expire(key, ttlSeconds).exec();
  }

  getHash(key: string): Promise<Record<string, string>> {
    return this.client.hgetall(key);
  }

  async onModuleDestroy() {
    await this.client.quit();
  }
}
