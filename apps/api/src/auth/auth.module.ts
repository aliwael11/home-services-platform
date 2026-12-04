import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Env } from '../config/env';
import { NotificationsModule } from '../notifications/notifications.module';
import { UsersModule } from '../users/users.module';
import { AdminAuthController } from './admin-auth.controller';
import { AdminAuthService } from './admin-auth.service';
import { AuthController } from './auth.controller';
import { JwtAuthGuard } from './jwt-auth.guard';
import { OtpCodesRepository } from './otp-codes.repository';
import { OtpService } from './otp.service';
import { RefreshTokensRepository } from './refresh-tokens.repository';
import { RolesGuard } from './roles.guard';
import { ConsoleSmsSender } from './sms/console-sms-sender';
import { SMS_SENDER } from './sms/sms-sender';
import { ACCESS_TOKEN_TTL_SECONDS, TokensService } from './tokens.service';

@Module({
  imports: [
    UsersModule,
    NotificationsModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
        signOptions: {
          algorithm: 'HS256',
          expiresIn: ACCESS_TOKEN_TTL_SECONDS,
        },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => [
        {
          ttl: 15 * 60_000,
          limit: config.get('AUTH_RATE_LIMIT_PER_IP', { infer: true }),
        },
      ],
    }),
  ],
  controllers: [AuthController, AdminAuthController],
  providers: [
    OtpService,
    AdminAuthService,
    TokensService,
    OtpCodesRepository,
    RefreshTokensRepository,
    { provide: SMS_SENDER, useClass: ConsoleSmsSender },
    // Order matters: authenticate first (401), then check the role (403).
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [TokensService],
})
export class AuthModule {}
