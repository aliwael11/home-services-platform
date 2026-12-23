import type { ErrorEvent } from '@sentry/node';
import { cleanEvent, createThrottle, maskText } from './clean-event';

const event = (
  type: string,
  value: string,
  extra: Partial<ErrorEvent> = {},
): ErrorEvent => ({
  type: undefined,
  exception: { values: [{ type, value }] },
  ...extra,
});
const messageOf = (e: ErrorEvent) => cleanEvent(e).exception?.values?.[0].value;

describe('maskText', () => {
  it.each([
    ['failed for +966551234567', 'failed for [number]'],
    ['failed for 055 123 4567', 'failed for [number]'],
    ['code 123456 refused', 'code [number] refused'],
    ['no user sara@example.com', 'no user [email]'],
    ['bad name سارة أحمد here', 'bad name [text] here'],
    ['Unexpected token in "Sara, Abha"', 'Unexpected token in "…"'],
    ['jwt eyJhbGciOiJI.eyJzdWIiOiIx.abc-def', 'jwt [token]'],
  ])('%s', (text, masked) => {
    expect(maskText(text)).toBe(masked);
  });

  it('keeps what a developer needs', () => {
    const text = "Cannot read properties of undefined (reading 'priceHalalas')";
    expect(maskText(text)).toBe(text);
  });
});

describe('cleanEvent', () => {
  it('keeps only the last line of a Prisma error, not the query', () => {
    const value = `
Invalid \`prisma.user.update()\` invocation in
/app/src/users.ts:10:5

  data: { fullName: "Sara", notes: 'behind the mosque' }

Unique constraint failed on the fields: (\`phone\`)`;
    expect(messageOf(event('PrismaClientKnownRequestError', value))).toBe(
      'Unique constraint failed on the fields: (`phone`)',
    );
  });

  it('drops every field that is not on the list', () => {
    const clean = cleanEvent(
      event('Error', 'boom', {
        user: { ip_address: '203.0.113.7' },
        request: { url: '/x?q=1', cookies: { a: 'b' }, data: 'body' },
        extra: { secret: 1 },
        breadcrumbs: [{ message: 'typed something' }],
        server_name: 'host',
        contexts: { app: { app_name: 'x' } },
        tags: { requestId: 'req_1', phone: '0551234567' },
      }),
    );
    const sent = Object.entries(clean).filter(([, v]) => v !== undefined);
    expect(Object.fromEntries(sent)).toEqual({
      tags: { requestId: 'req_1' },
      exception: { values: [{ type: 'Error', value: 'boom' }] },
    });
  });
});

describe('createThrottle', () => {
  it('sends the same error once in ten minutes', () => {
    let now = 0;
    const isNew = createThrottle(() => now);
    const down = event('Error', 'database is down', { tags: { route: '/a' } });
    expect(isNew(down)).toBe(true);
    expect(isNew(down)).toBe(false);
    expect(isNew({ ...down, tags: { route: '/b' } })).toBe(true);
    now = 10 * 60_000;
    expect(isNew(down)).toBe(true);
  });
});
