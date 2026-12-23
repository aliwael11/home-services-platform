import pino from 'pino';
import { REDACTED_PATHS, withoutQueryString } from './request-log';

describe('request log (NFR-PRV-02)', () => {
  const log = (req: { url: string; query: Record<string, unknown> }) => {
    const lines: string[] = [];
    pino(
      { redact: REDACTED_PATHS, serializers: { req: withoutQueryString } },
      { write: (line: string) => lines.push(line) },
    ).info({ req });
    return lines.join('');
  };

  it('never holds a phone number an admin searched for', () => {
    const line = log({
      url: '/api/v1/admin/orders?q=0551234567&status=NEW',
      query: { q: '0551234567', status: 'NEW' },
    });
    expect(line).not.toContain('0551234567');
    expect(line).toContain('"url":"/api/v1/admin/orders"');
    expect(line).toContain('"status":"NEW"'); // the other filters stay useful
  });

  it('keeps a URL without a query as it is', () => {
    expect(log({ url: '/api/v1/cities', query: {} })).toContain(
      '"url":"/api/v1/cities"',
    );
  });
});
