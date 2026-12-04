import { ValidationFailedError } from '../common/errors/app-error';
import { checkPeriod } from './stats.service';

const codeOf = (dateFrom: string, dateTo: string) => {
  try {
    checkPeriod({ dateFrom, dateTo });
    return 'ok';
  } catch (e) {
    return (e as ValidationFailedError).errors[0].code;
  }
};

describe('checkPeriod (US-22)', () => {
  it('accepts one day and a whole leap year', () => {
    expect(codeOf('2027-01-29', '2027-01-29')).toBe('ok');
    expect(codeOf('2028-01-01', '2028-12-31')).toBe('ok'); // 366 days
  });

  it('rejects dates that do not exist', () => {
    expect(codeOf('2027-02-29', '2027-03-01')).toBe('INVALID_DATE');
    expect(codeOf('2027-01-01', '2027-13-01')).toBe('INVALID_DATE');
  });

  it('rejects an end before the start', () => {
    expect(codeOf('2027-02-02', '2027-02-01')).toBe('BEFORE_DATE_FROM');
  });

  it('rejects more than 366 days', () => {
    expect(codeOf('2027-01-01', '2028-01-02')).toBe('PERIOD_TOO_LONG'); // 367
  });
});
