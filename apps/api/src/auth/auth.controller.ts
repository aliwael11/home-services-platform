import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { RefreshTokenDto, RequestOtpDto, VerifyOtpDto } from './dto/auth.dto';
import { OtpLoginResult, OtpService } from './otp.service';
import { Public } from './public.decorator';
import { AuthTokens, TokensService } from './tokens.service';

/** Customer authentication (US-01). Per-IP rate limit on every route (NFR-SEC-06). */
@Public()
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  constructor(
    private readonly otp: OtpService,
    private readonly tokens: TokensService,
  ) {}

  @Post('otp/request')
  @HttpCode(HttpStatus.NO_CONTENT)
  async requestOtp(@Body() body: RequestOtpDto): Promise<void> {
    await this.otp.requestCode(body.phone);
  }

  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  verifyOtp(@Body() body: VerifyOtpDto): Promise<OtpLoginResult> {
    return this.otp.verifyCode(body.phone, body.code);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() body: RefreshTokenDto): Promise<AuthTokens> {
    return this.tokens.rotate(body.refreshToken);
  }
}
