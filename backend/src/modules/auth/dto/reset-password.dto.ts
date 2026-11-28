import { Transform } from 'class-transformer';
import { Matches, IsString, MaxLength, MinLength } from 'class-validator';
import { IsIranMobile } from '../../../common/decorators/is-iran-mobile.decorator';
import { toEnglishDigits } from '../../../common/utils/mobile.util';

export class ResetPasswordDto {
  @IsIranMobile()
  mobile!: string;

  @Transform(({ value }) => toEnglishDigits(value))
  @Matches(/^\d{6}$/, { message: 'کد باید ۶ رقم باشد' })
  code!: string;

  @IsString()
  @MinLength(8, { message: 'رمز عبور حداقل ۸ کاراکتر باشد' })
  @MaxLength(72)
  newPassword!: string;
}
