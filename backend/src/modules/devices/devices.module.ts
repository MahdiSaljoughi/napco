import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { DevicesController } from './devices.controller';
import { DevicesService } from './devices.service';
import { DeviceUpload } from './entities/device-upload.entity';
import { Device } from './entities/device.entity';
import { IngestController } from './ingest.controller';
import { IngestService } from './ingest.service';
import { StorageService } from './storage.service';

@Module({
  imports: [TypeOrmModule.forFeature([Device, DeviceUpload]), AuthModule],
  controllers: [DevicesController, IngestController],
  providers: [DevicesService, IngestService, StorageService],
  exports: [DevicesService],
})
export class DevicesModule {}
