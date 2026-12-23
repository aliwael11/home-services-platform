import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { maskPhone, toE164 } from '../common/phone';
import { toUserResponse, UserResponse } from '../users/user.response';
import { UsersRepository } from '../users/users.repository';
import {
  AccountDisabledError,
  InvalidOtpError,
  AccountLockedError,
  OtpRateLimitedError,
} from './auth.errors';
import {
  OTP_POLICY,
  generateOtp,
  hashOtp,
  otpMatches,
  resendWaitMs,
} from './domain/otp-policy';
import { OtpCodesRepository } from './otp-codes.repository';
import { SMS_SENDER, type SmsSender } from './sms/sms-sender';
import { AuthTokens, TokensService } from './tokens.service';

const HOUR_MS = 60 * 60_000;

export interface OtpLoginResult extends AuthTokens {
  user: UserResponse;
  isNewUser: boolean;
}

/** US-01: customer login with phone number + one-time code. */
@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);
  private readonly pepper: string;
  /** Staging demo only (env.ts refuses these anywhere else). */
  private readonly demoPhones: ReadonlySet<string>;
  private readonly demoCode: string | undefined;

  constructor(
    private readonly otpCodes: OtpCodesRepository,
    private readonly users: UsersRepository,
    private readonly tokens: TokensService,
    @Inject(SMS_SENDER) private readonly sms: SmsSender,
    config: ConfigService<Env, true>,
  ) {
    this.pepper = config.get('OTP_PEPPER', { infer: true });
    this.demoPhones = new Set(config.get('DEMO_OTP_PHONES', { infer: true }));
    this.demoCode = config.get('DEMO_OTP_CODE', { infer: true });
  }

  async requestCode(rawPhone: string): Promise<void> {
    const phone = toE164(rawPhone);
    const now = new Date();

    const latest = await this.otpCodes.findLatest(phone);
    if (latest?.lockedUntil && latest.lockedUntil > now) {
      throw new AccountLockedError(
        latest.lockedUntil.getTime() - now.getTime(),
      );
    }

    const wait = resendWaitMs(latest?.createdAt ?? null, now);
    if (wait > 0) throw new OtpRateLimitedError(wait);

    const lastHour = await this.otpCodes.findSentSince(
      phone,
      new Date(now.getTime() - HOUR_MS),
    );
    if (lastHour.length >= OTP_POLICY.maxRequestsPerHour) {
      const oldest = lastHour[0].createdAt.getTime();
      throw new OtpRateLimitedError(oldest + HOUR_MS - now.getTime());
    }

    await this.otpCodes.deleteSentBefore(
      new Date(now.getTime() - OTP_POLICY.keepMs),
    );

    const demoCode =
      this.demoCode && this.demoPhones.has(phone) ? this.demoCode : undefined;
    const isDemo = demoCode !== undefined;
    const code = demoCode ?? generateOtp();
    await this.otpCodes.create({
      phone,
      codeHash: hashOtp(phone, code, this.pepper),
      expiresAt: new Date(now.getTime() + OTP_POLICY.ttlMs),
    });
    await this.sms.send(
      phone,
      `رمز الدخول إلى التميز: ${code}\nAL TAMAYOZ login code: ${code}`,
    );
    this.logger.log(
      { phone: maskPhone(phone), demo: isDemo || undefined },
      'OTP sent',
    );
  }

  async verifyCode(rawPhone: string, code: string): Promise<OtpLoginResult> {
    const phone = toE164(rawPhone);
    const now = new Date();

    const otp = await this.otpCodes.findLatest(phone);
    if (!otp) throw new InvalidOtpError();
    if (otp.lockedUntil && otp.lockedUntil > now) {
      throw new AccountLockedError(otp.lockedUntil.getTime() - now.getTime());
    }
    if (otp.consumedAt || otp.expiresAt <= now) throw new InvalidOtpError();

    const attempt = await this.otpCodes.takeAttempt(
      otp.id,
      OTP_POLICY.maxAttempts,
      new Date(now.getTime() + OTP_POLICY.lockMs),
    );
    if (!attempt.taken) throw new AccountLockedError(OTP_POLICY.lockMs);

    if (!otpMatches(phone, code, otp.codeHash, this.pepper)) {
      if (attempt.isLast) {
        this.logger.warn(
          { phone: maskPhone(phone) },
          'OTP locked after too many attempts',
        );
        throw new AccountLockedError(OTP_POLICY.lockMs);
      }
      throw new InvalidOtpError();
    }

    if (!(await this.otpCodes.consume(otp.id, now)))
      throw new InvalidOtpError();

    const { user, created } = await this.users.findOrCreateCustomer(phone);
    if (!user.isActive || user.deletedAt) throw new AccountDisabledError();

    const tokens = await this.tokens.issueForNewSession(user);
    this.logger.log(
      { userId: user.id, isNewUser: created },
      'Customer logged in',
    );
    return { ...tokens, user: toUserResponse(user), isNewUser: created };
  }
}
