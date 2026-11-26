import { IsIranMobile } from '../../../common/decorators/is-iran-mobile.decorator';

export class RequestOtpDto {
  @IsIranMobile()
  mobile!: string;
}
