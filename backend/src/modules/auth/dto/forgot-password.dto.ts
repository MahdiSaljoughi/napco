import { IsIranMobile } from '../../../common/decorators/is-iran-mobile.decorator';

export class ForgotPasswordDto {
  @IsIranMobile()
  mobile!: string;
}
