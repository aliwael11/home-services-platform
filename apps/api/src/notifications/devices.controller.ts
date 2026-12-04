import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import type { AuthUser } from '../auth/current-user.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { DevicesRepository } from './devices.repository';
import { RegisterDeviceDto } from './dto/register-device.dto';

@Controller('me/devices')
export class DevicesController {
  constructor(private readonly devices: DevicesRepository) {}

  /** US-20: the app calls this after login and whenever FCM gives it a new token. Idempotent. */
  @Roles('CUSTOMER')
  @Post()
  @HttpCode(204)
  async register(
    @CurrentUser() user: AuthUser,
    @Body() body: RegisterDeviceDto,
  ): Promise<void> {
    await this.devices.register(user.id, body.token, body.platform);
  }
}
