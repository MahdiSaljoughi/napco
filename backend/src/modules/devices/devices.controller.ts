import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { RolesGuard } from '../../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DevicesService } from './devices.service';
import { CreateDeviceDto } from './dto/create-device.dto';
import { ListDevicesDto } from './dto/list-devices.dto';
import { ListUploadsDto } from './dto/list-uploads.dto';
import { UpdateDeviceDto } from './dto/update-device.dto';
import { StorageService } from './storage.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.OPERATOR)
@Controller('devices')
export class DevicesController {
  constructor(
    private readonly devicesService: DevicesService,
    private readonly storage: StorageService,
  ) {}

  @Post()
  create(@Body() dto: CreateDeviceDto) {
    return this.devicesService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListDevicesDto) {
    return this.devicesService.findAll(query);
  }

  @Get(':uid')
  findOne(@Param('uid', ParseUUIDPipe) uid: string) {
    return this.devicesService.findOne(uid);
  }

  @Patch(':uid')
  update(
    @Param('uid', ParseUUIDPipe) uid: string,
    @Body() dto: UpdateDeviceDto,
  ) {
    return this.devicesService.update(uid, dto);
  }

  @Delete(':uid')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('uid', ParseUUIDPipe) uid: string) {
    return this.devicesService.remove(uid);
  }

  @Get(':uid/uploads')
  listUploads(
    @Param('uid', ParseUUIDPipe) uid: string,
    @Query() query: ListUploadsDto,
  ) {
    return this.devicesService.listUploads(uid, query);
  }

  @Get(':uid/uploads/:uploadUid')
  async findUpload(
    @Param('uid', ParseUUIDPipe) uid: string,
    @Param('uploadUid', ParseUUIDPipe) uploadUid: string,
  ) {
    const upload = await this.devicesService.findUpload(uid, uploadUid);
    const { text, truncated } = await this.storage.readHead(
      upload.storageKey,
      this.devicesService.previewBytes,
    );
    return { ...upload, preview: text, truncated };
  }

  @Get(':uid/uploads/:uploadUid/download')
  async download(
    @Param('uid', ParseUUIDPipe) uid: string,
    @Param('uploadUid', ParseUUIDPipe) uploadUid: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const upload = await this.devicesService.findUpload(uid, uploadUid);
    res.set({
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${upload.uid}.txt"`,
      'Content-Length': String(upload.sizeBytes),
    });
    return new StreamableFile(this.storage.openRead(upload.storageKey));
  }
}
