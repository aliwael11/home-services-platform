import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { DevicesController } from './devices.controller';
import { DevicesRepository } from './devices.repository';
import { FcmPushSender } from './fcm-push-sender';
import { NoopPushSender } from './noop-push-sender';
import { NotificationsService } from './notifications.service';
import { PUSH_SENDER } from './push-sender';

@Module({
  controllers: [DevicesController],
  providers: [
    DevicesRepository,
    NotificationsService,
    {
      provide: PUSH_SENDER,
      inject: [ConfigService],
      // env.ts guarantees the FCM settings exist when PUSH_PROVIDER=fcm.
      useFactory: (config: ConfigService<Env, true>) =>
        config.get('PUSH_PROVIDER', { infer: true }) === 'fcm'
          ? new FcmPushSender({
              projectId: config.get('FCM_PROJECT_ID', { infer: true }),
              clientEmail: config.get('FCM_CLIENT_EMAIL', { infer: true }),
              privateKey: config.get('FCM_PRIVATE_KEY', { infer: true }),
            })
          : new NoopPushSender(),
    },
  ],
  exports: [NotificationsService, DevicesRepository],
})
export class NotificationsModule {}
