import { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { hashPassword } from '../src/auth/domain/password';
import { SMS_SENDER, SmsSender } from '../src/auth/sms/sms-sender';
import { NotificationsService } from '../src/notifications/notifications.service';
import {
  PUSH_SENDER,
  PushMessage,
  PushResult,
  PushSender,
} from '../src/notifications/push-sender';
import { CLOCK, Clock } from '../src/orders/clock';
import { PrismaService } from '../src/prisma/prisma.service';

/** Captures SMS instead of sending them, so tests can read the code. */
export class FakeSmsSender implements SmsSender {
  readonly sent: { to: string; message: string }[] = [];
  send(to: string, message: string): Promise<void> {
    this.sent.push({ to, message });
    return Promise.resolve();
  }
  lastCode(): string {
    const match = this.sent.at(-1)?.message.match(/\d{6}/);
    if (!match) throw new Error('No SMS with a code was sent');
    return match[0];
  }
}

/** Records push notifications instead of sending them (US-20). */
export class FakePushSender implements PushSender {
  sent: { tokens: string[]; message: PushMessage }[] = [];
  /** Tokens to report as dead on the next sends. */
  deadTokens = new Set<string>();
  /** Makes every send fail, to check that a status change still succeeds. */
  failing = false;

  send(tokens: string[], message: PushMessage): Promise<PushResult> {
    if (this.failing) return Promise.reject(new Error('push provider down'));
    this.sent.push({ tokens, message });
    return Promise.resolve({
      invalidTokens: tokens.filter((t) => this.deadTokens.has(t)),
    });
  }

  reset(): void {
    this.sent = [];
    this.deadTokens.clear();
    this.failing = false;
  }
}

export interface TestApp {
  app: INestApplication<App>;
  prisma: PrismaService;
  sms: FakeSmsSender;
  push: FakePushSender;
  /** Waits for notifications sent in the background (US-20). */
  notificationsSent: () => Promise<void>;
}

/**
 * The real app with the same global setup as production, plus a fake SMS sender.
 * `clock` fixes "now" for the booking rules.
 */
export async function createTestApp(
  extraControllers: Type[] = [],
  options: { clock?: Clock } = {},
): Promise<TestApp> {
  const sms = new FakeSmsSender();
  const push = new FakePushSender();
  let builder = Test.createTestingModule({
    imports: [AppModule],
    controllers: extraControllers,
  })
    .overrideProvider(SMS_SENDER)
    .useValue(sms)
    .overrideProvider(PUSH_SENDER)
    .useValue(push);
  if (options.clock) {
    builder = builder.overrideProvider(CLOCK).useValue(options.clock);
  }
  const moduleRef = await builder.compile();
  const app = configureApp(
    moduleRef.createNestApplication({ bufferLogs: true }),
  ) as INestApplication<App>;
  await app.init();
  const notifications = app.get(NotificationsService);
  return {
    app,
    prisma: app.get(PrismaService),
    sms,
    push,
    notificationsSent: () => notifications.idle(),
  };
}

/** Empties the tables. Refuses to run on anything but a `*_test` database. */
export async function resetDatabase(prisma: PrismaService): Promise<void> {
  const [{ name }] = await prisma.$queryRaw<
    { name: string }[]
  >`SELECT current_database() AS name`;
  if (!name.endsWith('_test')) {
    throw new Error(
      `Refusing to wipe database "${name}": not a *_test database`,
    );
  }
  await prisma.$executeRaw`TRUNCATE device_tokens, ratings, order_status_history, orders, teams, refresh_tokens, otp_codes, users, service_options, services, cities CASCADE`;
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: { id: string; phone: string };
}

/** Full OTP login for a customer; returns the tokens. */
export async function loginCustomer(
  { app, sms }: TestApp,
  phone = '0551234567',
): Promise<LoginResult> {
  const http = request(app.getHttpServer());
  await http.post('/api/v1/auth/otp/request').send({ phone }).expect(204);
  const res = await request(app.getHttpServer())
    .post('/api/v1/auth/otp/verify')
    .send({ phone, code: sms.lastCode() })
    .expect(200);
  return res.body as LoginResult;
}

/** Creates an admin and logs in with email + password; returns the access token. */
export async function loginAdmin(
  { app, prisma }: TestApp,
  email = 'ops@altamayoz.test',
): Promise<string> {
  const password = 'an-admin-password-for-tests';
  await prisma.user.create({
    data: {
      role: 'ADMIN',
      email,
      fullName: 'Ops Admin',
      passwordHash: await hashPassword(password),
    },
  });
  const res = await request(app.getHttpServer())
    .post('/api/v1/admin/auth/login')
    .send({ email, password })
    .expect(200);
  return (res.body as { accessToken: string }).accessToken;
}
