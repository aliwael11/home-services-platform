import { createSign } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { PushMessage, PushResult, PushSender } from './push-sender';

export interface FcmConfig {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

type Fetch = typeof fetch;

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';

/** FCM error codes that mean the token will never work again. */
const DEAD_TOKEN = new Set(['UNREGISTERED', 'INVALID_ARGUMENT']);

const base64url = (value: string | Buffer) =>
  Buffer.from(value).toString('base64url');

/**
 * Production adapter: FCM HTTP v1 API, one request per device.
 * Signs its own service-account JWT with node:crypto, so it needs no Firebase SDK.
 * The access token is cached until shortly before it expires.
 */
export class FcmPushSender implements PushSender {
  private readonly logger = new Logger('Push');
  private accessToken: { value: string; expiresAt: number } | null = null;

  constructor(
    private readonly config: FcmConfig,
    private readonly http: Fetch = fetch,
    private readonly now: () => number = Date.now,
  ) {}

  async send(tokens: string[], message: PushMessage): Promise<PushResult> {
    if (tokens.length === 0) return { invalidTokens: [] };
    const auth = await this.token();
    const url = `https://fcm.googleapis.com/v1/projects/${this.config.projectId}/messages:send`;
    const results = await Promise.all(
      tokens.map(async (token) => {
        const res = await this.http(url, {
          method: 'POST',
          headers: {
            authorization: `Bearer ${auth}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            message: {
              token,
              notification: { title: message.title, body: message.body },
              data: message.data,
              apns: { payload: { aps: { sound: 'default' } } },
            },
          }),
        });
        if (res.ok) return null;
        const code = await errorCode(res);
        if (code && DEAD_TOKEN.has(code)) return token;
        this.logger.error(`FCM send failed: ${res.status} ${code ?? ''}`);
        return null;
      }),
    );
    return { invalidTokens: results.filter((t): t is string => t !== null) };
  }

  /** OAuth access token for the service account (RFC 7523 JWT bearer grant). */
  private async token(): Promise<string> {
    const now = this.now();
    if (this.accessToken && this.accessToken.expiresAt > now + 60_000) {
      return this.accessToken.value;
    }
    const iat = Math.floor(now / 1000);
    const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claims = base64url(
      JSON.stringify({
        iss: this.config.clientEmail,
        scope: SCOPE,
        aud: TOKEN_URL,
        iat,
        exp: iat + 3600,
      }),
    );
    const signature = createSign('RSA-SHA256')
      .update(`${header}.${claims}`)
      .sign(this.config.privateKey, 'base64url');
    const res = await this.http(TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${header}.${claims}.${signature}`,
      }),
    });
    if (!res.ok) throw new Error(`FCM auth failed: ${res.status}`);
    const body = (await res.json()) as {
      access_token: string;
      expires_in: number;
    };
    this.accessToken = {
      value: body.access_token,
      expiresAt: now + body.expires_in * 1000,
    };
    return body.access_token;
  }
}

/** `error.details[].errorCode` (FCM v1), else `error.status`. */
async function errorCode(res: Response): Promise<string | null> {
  try {
    const body = (await res.json()) as {
      error?: { status?: string; details?: { errorCode?: string }[] };
    };
    return (
      body.error?.details?.find((d) => d.errorCode)?.errorCode ??
      body.error?.status ??
      null
    );
  } catch {
    return null;
  }
}
