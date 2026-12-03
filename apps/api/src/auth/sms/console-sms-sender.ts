import { Injectable, Logger } from '@nestjs/common';
import { maskPhone } from '../../common/phone';
import { SmsSender } from './sms-sender';

/** Development adapter: writes the message to the log instead of sending it. Refused in production (see env.ts). */
@Injectable()
export class ConsoleSmsSender implements SmsSender {
  private readonly logger = new Logger('SMS');

  send(toE164: string, message: string): Promise<void> {
    this.logger.warn(`[dev] SMS to ${maskPhone(toE164)}: ${message}`);
    return Promise.resolve();
  }
}
