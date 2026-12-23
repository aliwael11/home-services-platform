import { Body, Controller, Delete, Get, HttpCode, Patch } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { UpdateMeDto } from './dto/update-me.dto';
import { UserResponse } from './user.response';
import { UsersService } from './users.service';

/** Profile of the logged-in user (customer or admin). Protected by the global JWT guard. */
@Controller('me')
export class MeController {
  constructor(private readonly users: UsersService) {}

  @Get()
  getMe(@CurrentUser() user: AuthUser): Promise<UserResponse> {
    return this.users.getMe(user.id);
  }

  @Patch()
  updateMe(
    @CurrentUser() user: AuthUser,
    @Body() body: UpdateMeDto,
  ): Promise<UserResponse> {
    return this.users.updateMe(user.id, body);
  }

  /** US-23: customers only; admin accounts are managed by the company. */
  @Roles('CUSTOMER')
  @Delete()
  @HttpCode(204)
  deleteMe(@CurrentUser() user: AuthUser): Promise<void> {
    return this.users.deleteMe(user.id);
  }
}
