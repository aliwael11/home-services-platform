import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AdminAuthService, AdminLoginResult } from './admin-auth.service';
import { AdminLoginDto } from './dto/admin-login.dto';
import { Public } from './public.decorator';

@UseGuards(ThrottlerGuard)
@Controller('admin/auth')
export class AdminAuthController {
  constructor(private readonly adminAuth: AdminAuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() body: AdminLoginDto): Promise<AdminLoginResult> {
    return this.adminAuth.login(body.email, body.password);
  }
}
