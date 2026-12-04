import { Injectable, Logger } from '@nestjs/common';
import { PushMessage, PushResult, PushSender } from './push-sender';

/** Development adapter: logs the notification instead of sending it. Refused in production (see env.ts). */
@Injectable()
export class NoopPushSender implements PushSender {
  private readonly logger = new Logger('Push');

  send(tokens: string[], message: PushMessage): Promise<PushResult> {
    this.logger.warn(
      `[dev] push to ${tokens.length} device(s): ${message.title} — ${message.body} ${JSON.stringify(message.data)}`,
    );
    return Promise.resolve({ invalidTokens: [] });
  }
}
