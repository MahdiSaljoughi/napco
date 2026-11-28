import { DataSourceOptions } from 'typeorm';
import { DeviceUpload } from '../modules/devices/entities/device-upload.entity';
import { Device } from '../modules/devices/entities/device.entity';
import { User } from '../modules/users/entities/user.entity';

export const buildTypeOrmOptions = (
  env: Record<string, string | undefined>,
): DataSourceOptions => ({
  type: 'postgres',
  host: env.DB_HOST,
  port: Number(env.DB_PORT ?? 5432),
  username: env.DB_USERNAME,
  password: env.DB_PASSWORD,
  database: env.DB_DATABASE,
  synchronize: false,
  logging: false,
  entities: [User, Device, DeviceUpload],
  migrationsRun: env.DB_RUN_MIGRATIONS === 'true',
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
});
