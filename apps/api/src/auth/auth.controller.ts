import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser } from './current-user.decorator';
import type { AuthUser } from './current-user.decorator';
import { DevicesRepository } from '../notifications/devices.repository';
import {
  LogoutDto,
  RefreshTokenDto,
  RequestOtpDto,
  VerifyOtpDto,
} from './dto/auth.dto';
import { OtpLoginResult, OtpService } from './otp.service';
import { Public } from './public.decorator';
import { AuthTokens, TokensService } from './tokens.service';

/** Customer authentication (US-01, US-03). Per-IP rate limit on every route (NFR-SEC-06). */
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  constructor(
    private readonly otp: OtpService,
    private readonly tokens: TokensService,
    private readonly devices: DevicesRepository,
  ) {}

  @Public()
  @Post('otp/request')
  @HttpCode(HttpStatus.NO_CONTENT)
  async requestOtp(@Body() body: RequestOtpDto): Promise<void> {
    await this.otp.requestCode(body.phone);
  }

  @Public()
  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  verifyOtp(@Body() body: VerifyOtpDto): Promise<OtpLoginResult> {
    return this.otp.verifyCode(body.phone, body.code);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() body: RefreshTokenDto): Promise<AuthTokens> {
    return this.tokens.rotate(body.refreshToken);
  }

  /**
   * US-03: ends this device's session. The access token expires on its own within 15 minutes.
   * With `deviceToken`, this phone also stops getting the user's order pushes (US-20).
   */
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @CurrentUser() user: AuthUser,
    @Body() body: LogoutDto,
  ): Promise<void> {
    await this.tokens.revokeSession(user.id, body.refreshToken);
    if (body.deviceToken) {
      await this.devices.removeForUser(user.id, body.deviceToken);
    }
  }
}
