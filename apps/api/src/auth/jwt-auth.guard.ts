import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService, TokenExpiredError } from '@nestjs/jwt';
import { UsersRepository } from '../users/users.repository';
import { AccessTokenExpiredError, UnauthenticatedError } from './auth.errors';
import type { AuthenticatedRequest } from './current-user.decorator';
import { IS_PUBLIC_KEY } from './public.decorator';
import type { AccessTokenPayload } from './tokens.service';

/**
 * Global guard: every route needs `Authorization: Bearer <accessToken>` unless marked @Public().
 * Secure by default: forgetting a decorator closes a route instead of opening it.
 *
 * The token alone is not enough: the account must still exist and be active, so a deleted
 * account (US-23) is out at once and not up to 15 minutes later. One primary-key lookup.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly users: UsersRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthenticatedError();

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<AccessTokenPayload>(token);
    } catch (e) {
      if (e instanceof TokenExpiredError) throw new AccessTokenExpiredError();
      throw new UnauthenticatedError();
    }
    if (!(await this.users.isActive(payload.sub))) {
      throw new UnauthenticatedError();
    }
    req.user = { id: payload.sub, role: payload.role };
    return true;
  }
}
