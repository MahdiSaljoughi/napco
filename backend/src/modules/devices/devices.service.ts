import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { CreateDeviceDto } from './dto/create-device.dto';
import { ListDevicesDto } from './dto/list-devices.dto';
import { ListUploadsDto } from './dto/list-uploads.dto';
import { UpdateDeviceDto } from './dto/update-device.dto';
import { DeviceUpload } from './entities/device-upload.entity';
import { Device } from './entities/device.entity';

const UNIQUE_VIOLATION = '23505';
const PREVIEW_BYTES = 64 * 1024;

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

const isUniqueViolation = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  (error as { code?: string }).code === UNIQUE_VIOLATION;

const escapeLike = (value: string) => value.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class DevicesService {
  constructor(
    @InjectRepository(Device)
    private readonly devices: Repository<Device>,
    @InjectRepository(DeviceUpload)
    private readonly uploads: Repository<DeviceUpload>,
  ) {}

  async create(dto: CreateDeviceDto): Promise<Device> {
    await this.assertCodeFree(dto.code);
    try {
      return await this.devices.save(
        this.devices.create({
          name: dto.name,
          code: dto.code,
          isActive: dto.isActive ?? true,
          lastSeenAt: null,
        }),
      );
    } catch (error) {
      if (isUniqueViolation(error)) throw this.codeTaken();
      throw error;
    }
  }

  async findAll(query: ListDevicesDto): Promise<Page<Device>> {
    const term = query.search ? `%${escapeLike(query.search)}%` : null;
    const where = term
      ? [{ name: ILike(term) }, { code: ILike(term) }]
      : undefined;

    const [items, total] = await this.devices.findAndCount({
      where,
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return { items, total, page: query.page, limit: query.limit };
  }

  async findOne(uid: string): Promise<Device> {
    const device = await this.devices.findOne({ where: { uid } });
    if (!device) throw new NotFoundException('دستگاه پیدا نشد');
    return device;
  }

  findByCode(code: string): Promise<Device | null> {
    return this.devices.findOne({ where: { code } });
  }

  async update(uid: string, dto: UpdateDeviceDto): Promise<Device> {
    const device = await this.findOne(uid);
    if (dto.code !== undefined && dto.code !== device.code) {
      await this.assertCodeFree(dto.code);
    }

    if (dto.name !== undefined) device.name = dto.name;
    if (dto.code !== undefined) device.code = dto.code;
    if (dto.isActive !== undefined) device.isActive = dto.isActive;

    try {
      return await this.devices.save(device);
    } catch (error) {
      if (isUniqueViolation(error)) throw this.codeTaken();
      throw error;
    }
  }

  async remove(uid: string): Promise<void> {
    const device = await this.findOne(uid);
    await this.devices.softDelete(device.id);
  }

  async touch(deviceId: number, at: Date): Promise<void> {
    await this.devices.update(deviceId, { lastSeenAt: at });
  }

  async listUploads(
    deviceUid: string,
    query: ListUploadsDto,
  ): Promise<Page<DeviceUpload>> {
    const device = await this.findOne(deviceUid);
    const [items, total] = await this.uploads.findAndCount({
      where: { deviceId: device.id },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return { items, total, page: query.page, limit: query.limit };
  }

  async findUpload(
    deviceUid: string,
    uploadUid: string,
  ): Promise<DeviceUpload> {
    const device = await this.findOne(deviceUid);
    const upload = await this.uploads.findOne({
      where: { uid: uploadUid, deviceId: device.id },
    });
    if (!upload) throw new NotFoundException('فایل پیدا نشد');
    return upload;
  }

  get previewBytes(): number {
    return PREVIEW_BYTES;
  }

  private async assertCodeFree(code: string): Promise<void> {
    const exists = await this.devices.exists({ where: { code } });
    if (exists) throw this.codeTaken();
  }

  private codeTaken() {
    return new ConflictException('این کد قبلاً برای دستگاه دیگری ثبت شده است');
  }
}
