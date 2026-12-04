import { createVerify, generateKeyPairSync } from 'node:crypto';
import { FcmPushSender } from './fcm-push-sender';

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const config = {
  projectId: 'altamayoz-test',
  clientEmail: 'push@altamayoz-test.iam.gserviceaccount.com',
  privateKey,
};
const message = {
  title: 'التميز · TM-1005',
  body: 'الفريق في الطريق إليك.',
  data: { type: 'ORDER_STATUS', orderId: 'o1', status: 'ON_THE_WAY' },
};

interface Call {
  url: string;
  init: RequestInit;
}

/** A fake `fetch`: the token endpoint, then FCM answers per device token. */
function fakeFetch(fcm: Record<string, { status: number; body?: object }>) {
  const calls: Call[] = [];
  const http: typeof fetch = (input, init = {}) => {
    const url = input instanceof Request ? input.url : input.toString();
    calls.push({ url, init });
    if (url === 'https://oauth2.googleapis.com/token') {
      return Promise.resolve(
        Response.json({ access_token: 'ya29.test', expires_in: 3600 }),
      );
    }
    const { message: m } = JSON.parse(init.body as string) as {
      message: { token: string };
    };
    const answer = fcm[m.token] ?? { status: 200, body: { name: 'ok' } };
    return Promise.resolve(Response.json(answer.body ?? {}, answer));
  };
  return { http, calls };
}

const sends = (calls: Call[]) => calls.filter((c) => c.url.includes('fcm.'));

describe('FcmPushSender', () => {
  it('signs a service-account JWT and sends one FCM v1 message per device', async () => {
    const { http, calls } = fakeFetch({});
    const sender = new FcmPushSender(config, http);

    await expect(sender.send(['t1', 't2'], message)).resolves.toEqual({
      invalidTokens: [],
    });

    // The OAuth grant carries a JWT signed with the service account key.
    const assertion = new URLSearchParams(
      calls[0].init.body as URLSearchParams,
    ).get('assertion')!;
    const [header, claims, signature] = assertion.split('.');
    expect(
      createVerify('RSA-SHA256')
        .update(`${header}.${claims}`)
        .verify(publicKey, signature, 'base64url'),
    ).toBe(true);
    expect(
      JSON.parse(Buffer.from(claims, 'base64url').toString()),
    ).toMatchObject({
      iss: config.clientEmail,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
    });

    const [first] = sends(calls);
    expect(first.url).toBe(
      'https://fcm.googleapis.com/v1/projects/altamayoz-test/messages:send',
    );
    expect(first.init.headers).toMatchObject({
      authorization: 'Bearer ya29.test',
    });
    expect(JSON.parse(first.init.body as string)).toEqual({
      message: {
        token: 't1',
        notification: { title: message.title, body: message.body },
        data: message.data,
        apns: { payload: { aps: { sound: 'default' } } },
      },
    });
    expect(sends(calls)).toHaveLength(2);
  });

  it('reports tokens FCM says are gone, and ignores other errors', async () => {
    const { http } = fakeFetch({
      gone: {
        status: 404,
        body: {
          error: {
            status: 'NOT_FOUND',
            details: [{ errorCode: 'UNREGISTERED' }],
          },
        },
      },
      bad: { status: 400, body: { error: { status: 'INVALID_ARGUMENT' } } },
      busy: { status: 503, body: { error: { status: 'UNAVAILABLE' } } },
    });
    const sender = new FcmPushSender(config, http);
    await expect(
      sender.send(['ok', 'gone', 'bad', 'busy'], message),
    ).resolves.toEqual({ invalidTokens: ['gone', 'bad'] });
  });

  it('reuses the access token until shortly before it expires', async () => {
    let now = 0;
    const { http, calls } = fakeFetch({});
    const sender = new FcmPushSender(config, http, () => now);
    const grants = () => calls.filter((c) => c.url.includes('oauth2')).length;

    await sender.send(['t1'], message);
    now = 3_000_000; // 50 minutes later: still valid
    await sender.send(['t1'], message);
    expect(grants()).toBe(1);
    now = 3_550_000; // under a minute left
    await sender.send(['t1'], message);
    expect(grants()).toBe(2);
  });

  it('no devices: no requests at all', async () => {
    const { http, calls } = fakeFetch({});
    await new FcmPushSender(config, http).send([], message);
    expect(calls).toHaveLength(0);
  });
});
