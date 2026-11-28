import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateDeviceDto {
  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'نام دستگاه معتبر نیست' })
  @MinLength(2, { message: 'نام دستگاه حداقل ۲ کاراکتر باشد' })
  @MaxLength(120, { message: 'نام دستگاه حداکثر ۱۲۰ کاراکتر باشد' })
  name?: string;

  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'کد دستگاه معتبر نیست' })
  @Matches(/^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/, {
    message:
      'کد دستگاه ۲ تا ۶۴ کاراکتر و فقط شامل حروف انگلیسی، عدد، خط تیره و زیرخط باشد',
  })
  code?: string;

  @IsOptional()
  @IsBoolean({ message: 'وضعیت دستگاه معتبر نیست' })
  isActive?: boolean;
}
