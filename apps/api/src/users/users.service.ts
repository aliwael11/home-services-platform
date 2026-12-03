import { Injectable } from '@nestjs/common';
import { UnauthenticatedError } from '../auth/auth.errors';
import { ValidationFailedError } from '../common/errors/app-error';
import { UpdateMeDto } from './dto/update-me.dto';
import { toUserResponse, UserResponse } from './user.response';
import { UsersRepository } from './users.repository';

/** US-02: the current user's own profile. */
@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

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
}
