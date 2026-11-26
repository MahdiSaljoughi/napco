import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { User } from '../users/entities/user.entity';
import { AUTH_THROTTLE } from './auth.constants';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RequestOtpDto } from './dto/request-otp.dto';
import { DisableTwoFactorDto, EnableTwoFactorDto } from './dto/two-factor.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { VerifyPasswordDto } from './dto/verify-password.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Throttle(AUTH_THROTTLE.REQUEST_OTP)
  @Post('otp/request')
  @HttpCode(HttpStatus.OK)
  requestOtp(@Body() dto: RequestOtpDto) {
    return this.authService.requestOtp(dto.mobile);
  }

  @Throttle(AUTH_THROTTLE.VERIFY_OTP)
  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto.mobile, dto.code);
  }

  @Throttle(AUTH_THROTTLE.VERIFY_PASSWORD)
  @Post('password/verify')
  @HttpCode(HttpStatus.OK)
  verifyPassword(@Body() dto: VerifyPasswordDto) {
    return this.authService.verifyPassword(dto.challengeToken, dto.password);
  }

  @Throttle(AUTH_THROTTLE.REFRESH)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Body() dto: RefreshTokenDto) {
    return this.authService.logout(dto.refreshToken);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  logoutAll(@CurrentUser() user: User) {
    return this.authService.logoutAll(user.uid);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: User) {
    return user;
  }

  @UseGuards(JwtAuthGuard)
  @Post('two-factor/enable')
  @HttpCode(HttpStatus.NO_CONTENT)
  enableTwoFactor(@CurrentUser() user: User, @Body() dto: EnableTwoFactorDto) {
    return this.authService.enableTwoFactor(user, dto.password);
  }

  @UseGuards(JwtAuthGuard)
  @Post('two-factor/disable')
  @HttpCode(HttpStatus.NO_CONTENT)
  disableTwoFactor(
    @CurrentUser() user: User,
    @Body() dto: DisableTwoFactorDto,
  ) {
    return this.authService.disableTwoFactor(user, dto.password);
  }
}
