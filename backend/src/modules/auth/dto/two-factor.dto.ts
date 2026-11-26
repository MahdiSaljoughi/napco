import { IsString, MaxLength, MinLength } from 'class-validator';

export class EnableTwoFactorDto {
  @IsString()
  @MinLength(8, { message: 'رمز عبور حداقل ۸ کاراکتر باشد' })
  @MaxLength(72)
  password!: string;
}

export class DisableTwoFactorDto {
  @IsString()
  @MaxLength(72)
  password!: string;
}
