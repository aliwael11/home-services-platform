/**
 * Port for sending SMS (architecture §3.2: ports & adapters).
 * The auth service depends on this interface, never on a provider SDK,
 * so the provider can change without touching business code.
 */
export interface SmsSender {
  send(toE164: string, message: string): Promise<void>;
}

export const SMS_SENDER = Symbol('SMS_SENDER');
