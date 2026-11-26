import { Transform } from 'class-transformer';
import { Matches } from 'class-validator';
import { IsIranMobile } from '../../../common/decorators/is-iran-mobile.decorator';
import { toEnglishDigits } from '../../../common/utils/mobile.util';

export class VerifyOtpDto {
  @IsIranMobile()
  mobile!: string;

  @Transform(({ value }) => toEnglishDigits(value))
  @Matches(/^\d{6}$/, { message: 'کد باید ۶ رقم باشد' })
  code!: string;
}
