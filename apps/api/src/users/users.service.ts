import { Injectable, Logger } from '@nestjs/common';
import { UnauthenticatedError } from '../auth/auth.errors';
import { ValidationFailedError } from '../common/errors/app-error';
import { AccountDeletionRepository } from './account-deletion.repository';
import { UpdateMeDto } from './dto/update-me.dto';
import { toUserResponse, UserResponse } from './user.response';
import { AccountHasOpenOrdersError } from './users.errors';
import { UsersRepository } from './users.repository';

/** US-02 / US-23: the current user's own profile and account. */
@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly users: UsersRepository,
    private readonly deletion: AccountDeletionRepository,
  ) {}

  async getMe(userId: string): Promise<UserResponse> {
    const user = await this.users.findById(userId);
    // A valid token for a deleted user: treat like an invalid session.
    if (!user) throw new UnauthenticatedError();
    return toUserResponse(user);
  }

  async updateMe(userId: string, dto: UpdateMeDto): Promise<UserResponse> {
    if (dto.fullName === undefined && dto.preferredLocale === undefined) {
      throw new ValidationFailedError([
        {
          field: 'body',
          code: 'REQUIRED',
          message: 'Send fullName and/or preferredLocale',
        },
      ]);
    }
    const user = await this.users.updateProfile(userId, {
      fullName: dto.fullName,
      preferredLocale: dto.preferredLocale,
    });
    if (!user) throw new UnauthenticatedError();
    return toUserResponse(user);
  }

  /** US-23: can't be undone. */
  async deleteMe(userId: string): Promise<void> {
    const result = await this.deletion.deleteCustomer(userId, new Date());
    if (result === 'HAS_OPEN_ORDERS') throw new AccountHasOpenOrdersError();
    // A parallel request deleted it first.
    if (result === 'NOT_FOUND') throw new UnauthenticatedError();
    this.logger.log({ userId }, 'Customer account deleted');
  }
}
