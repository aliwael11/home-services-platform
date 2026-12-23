import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { User } from '../generated/prisma/client';
import { UsersRepository } from '../users/users.repository';
import { InvalidRefreshTokenError } from './auth.errors';
import { RefreshTokensRepository } from './refresh-tokens.repository';

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60_000;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AccessTokenPayload {
  sub: string;
  role: User['role'];
}

/** Refresh tokens are 256 random bits, so plain SHA-256 is enough (no pepper or slow hash needed). */
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

/**
 * Sessions per ADR-0004: short-lived JWT access token + opaque refresh token
 * that rotates on every use. Reusing an old refresh token means it was probably stolen,
 * so the whole session family is revoked.
 */
@Injectable()
export class TokensService {
  private readonly logger = new Logger(TokensService.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly refreshTokens: RefreshTokensRepository,
    private readonly users: UsersRepository,
  ) {}

  /** Starts a new session (new family). */
  async issueForNewSession(user: User): Promise<AuthTokens> {
    await this.refreshTokens.deleteExpired(new Date());
    return this.issue(user, randomUUID());
  }

  async rotate(refreshToken: string): Promise<AuthTokens> {
    const now = new Date();
    const stored = await this.refreshTokens.findByHash(sha256(refreshToken));
    if (!stored) throw new InvalidRefreshTokenError();

    if (stored.revokedAt) {
      this.logger.warn(
        { familyId: stored.familyId, userId: stored.userId },
        'Refresh token reuse detected; revoking the session family',
      );
      await this.refreshTokens.revokeFamily(stored.familyId, now);
      throw new InvalidRefreshTokenError();
    }
    if (stored.expiresAt <= now) throw new InvalidRefreshTokenError();

    // Atomic: if two requests rotate the same token, only one wins; the other is treated as reuse.
    if (!(await this.refreshTokens.revoke(stored.id, now))) {
      await this.refreshTokens.revokeFamily(stored.familyId, now);
      throw new InvalidRefreshTokenError();
    }

    const user = await this.users.findById(stored.userId);
    if (!user || !user.isActive) {
      await this.refreshTokens.revokeFamily(stored.familyId, now);
      throw new InvalidRefreshTokenError();
    }
    return this.issue(user, stored.familyId);
  }

  /**
   * Logout: revokes every token of this session (family).
   * Idempotent, and it ignores tokens of other users, so it never reveals whether a token exists.
   */
  async revokeSession(userId: string, refreshToken: string): Promise<void> {
    const stored = await this.refreshTokens.findByHash(sha256(refreshToken));
    if (!stored || stored.userId !== userId) return;
    await this.refreshTokens.revokeFamily(stored.familyId, new Date());
  }

  private async issue(user: User, familyId: string): Promise<AuthTokens> {
    const payload: AccessTokenPayload = { sub: user.id, role: user.role };
    const accessToken = await this.jwt.signAsync(payload);
    const refreshToken = randomBytes(32).toString('base64url');
    await this.refreshTokens.create({
      userId: user.id,
      tokenHash: sha256(refreshToken),
      familyId,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    });
    return { accessToken, refreshToken, expiresIn: ACCESS_TOKEN_TTL_SECONDS };
  }
}
