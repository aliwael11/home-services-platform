/**
 * Port for push notifications (architecture §3.2: ports & adapters).
 * Notifications depend on this interface, never on the Firebase API, so tests and
 * local runs use a fake and production uses FCM.
 */
export interface PushMessage {
  title: string;
  body: string;
  /** Read by the app when the notification is tapped. FCM data values must be strings. */
  data: Record<string, string>;
}

export interface PushResult {
  /** Tokens the provider says no longer exist (app removed, token rotated). Delete them. */
  invalidTokens: string[];
}

export interface PushSender {
  send(tokens: string[], message: PushMessage): Promise<PushResult>;
}

export const PUSH_SENDER = Symbol('PUSH_SENDER');
