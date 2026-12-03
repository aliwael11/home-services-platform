import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { toUserResponse, UserResponse } from '../users/user.response';
import { UsersRepository } from '../users/users.repository';
import {
  AccountDisabledError,
  InvalidCredentialsError,
  AccountLockedError,
} from './auth.errors';
import {
  ADMIN_LOGIN_POLICY,
  hashPassword,
  verifyPassword,
} from './domain/password';
import { AuthTokens, TokensService } from './tokens.service';

export interface AdminLoginResult extends AuthTokens {
  user: UserResponse;
}

/** US-12: admin login with email + password. */
@Injectable()
export class AdminAuthService implements OnModuleInit {
  private readonly logger = new Logger(AdminAuthService.name);
  /** Verified against when the email is unknown, so both cases take the same time. */
  private dummyHash = '';

  constructor(
    private readonly users: UsersRepository,
    private readonly tokens: TokensService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.dummyHash = await hashPassword('timing-equalizer-not-a-real-password');
  }

  async login(email: string, password: string): Promise<AdminLoginResult> {
    const now = new Date();
    const admin = await this.users.findAdminByEmail(email);

    if (!admin?.passwordHash) {
      await verifyPassword(this.dummyHash, password);
      throw new InvalidCredentialsError();
    }
    if (admin.lockedUntil && admin.lockedUntil > now) {
      throw new AccountLockedError(admin.lockedUntil.getTime() - now.getTime());
    }

    if (!(await verifyPassword(admin.passwordHash, password))) {
      const { locked } = await this.users.registerFailedLogin(
        admin.id,
        ADMIN_LOGIN_POLICY.maxFailedAttempts,
        new Date(now.getTime() + ADMIN_LOGIN_POLICY.lockMs),
      );
      if (locked) {
        this.logger.warn(
          { userId: admin.id },
          'Admin account locked after failed logins',
        );
        throw new AccountLockedError(ADMIN_LOGIN_POLICY.lockMs);
      }
      throw new InvalidCredentialsError();
    }

    if (!admin.isActive) throw new AccountDisabledError();
    if (admin.failedLoginAttempts > 0 || admin.lockedUntil) {
      await this.users.clearFailedLogins(admin.id);
    }

    const tokens = await this.tokens.issueForNewSession(admin);
    this.logger.log({ userId: admin.id }, 'Admin logged in');
    return { ...tokens, user: toUserResponse(admin) };
  }
}
