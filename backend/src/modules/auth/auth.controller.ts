import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { User } from '../users/entities/user.entity';
import { AUTH_THROTTLE } from './auth.constants';
import { AuthService } from './auth.service';
import { ClientInfo } from './auth.types';
import { CurrentSessionId } from './decorators/current-session.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { GetClientInfo } from './decorators/get-client-info.decorator';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RequestOtpDto } from './dto/request-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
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
  verifyOtp(@Body() dto: VerifyOtpDto, @GetClientInfo() client: ClientInfo) {
    return this.authService.verifyOtp(dto.mobile, dto.code, client);
  }

  @Throttle(AUTH_THROTTLE.VERIFY_PASSWORD)
  @Post('password/verify')
  @HttpCode(HttpStatus.OK)
  verifyPassword(
    @Body() dto: VerifyPasswordDto,
    @GetClientInfo() client: ClientInfo,
  ) {
    return this.authService.verifyPassword(
      dto.challengeToken,
      dto.password,
      client,
    );
  }

  @Throttle(AUTH_THROTTLE.REFRESH)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenDto, @GetClientInfo() client: ClientInfo) {
    return this.authService.refresh(dto.refreshToken, client);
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
  @Get('sessions')
  sessions(@CurrentUser() user: User, @CurrentSessionId() sid: string) {
    return this.authService.listSessions(user.uid, sid);
  }

  @UseGuards(JwtAuthGuard)
  @Post('sessions/revoke-others')
  @HttpCode(HttpStatus.NO_CONTENT)
  revokeOtherSessions(
    @CurrentUser() user: User,
    @CurrentSessionId() sid: string,
  ) {
    return this.authService.revokeOtherSessions(user.uid, sid);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('sessions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  revokeSession(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.authService.revokeSession(user.uid, id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('two-factor/enable')
  @HttpCode(HttpStatus.NO_CONTENT)
  enableTwoFactor(
    @CurrentUser() user: User,
    @CurrentSessionId() sid: string,
    @Body() dto: EnableTwoFactorDto,
  ) {
    return this.authService.enableTwoFactor(user, dto.password, sid);
  }

  @UseGuards(JwtAuthGuard)
  @Post('two-factor/disable')
  @HttpCode(HttpStatus.NO_CONTENT)
  disableTwoFactor(
    @CurrentUser() user: User,
    @CurrentSessionId() sid: string,
    @Body() dto: DisableTwoFactorDto,
  ) {
    return this.authService.disableTwoFactor(user, dto.password, sid);
  }

  @Throttle(AUTH_THROTTLE.CHANGE_PASSWORD)
  @UseGuards(JwtAuthGuard)
  @Post('password/change')
  @HttpCode(HttpStatus.NO_CONTENT)
  changePassword(
    @CurrentUser() user: User,
    @CurrentSessionId() sid: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(
      user,
      sid,
      dto.currentPassword,
      dto.newPassword,
    );
  }

  @Throttle(AUTH_THROTTLE.FORGOT_PASSWORD)
  @Post('password/forgot')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.requestPasswordReset(dto.mobile);
  }

  @Throttle(AUTH_THROTTLE.RESET_PASSWORD)
  @Post('password/reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(
      dto.mobile,
      dto.code,
      dto.newPassword,
    );
  }
}
