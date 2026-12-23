import {
  addDays,
  businessNow,
  isBookable,
  isCalendarDate,
  monthOf,
  slotsForDate,
  slotTimes,
} from './booking-rules';

const CONFIG = { startHour: 8, endHour: 20, slotHours: 2 };
/** A UTC instant. Riyadh is UTC+3. */
const at = (iso: string) => new Date(iso);

describe('booking rules', () => {
  it('monthOf: first and last day, leap years and December included', () => {
    expect(monthOf('2027-02-14')).toEqual({
      from: '2027-02-01',
      to: '2027-02-28',
    });
    expect(monthOf('2028-02-29').to).toBe('2028-02-29');
    expect(monthOf('2026-12-31')).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    });
  });

  it('slotTimes: 8 AM – 8 PM in 2-hour steps gives 6 slots', () => {
    expect(slotTimes(CONFIG)).toEqual([
      '08:00',
      '10:00',
      '12:00',
      '14:00',
      '16:00',
      '18:00',
    ]);
    expect(slotTimes({ startHour: 9, endHour: 17, slotHours: 3 })).toEqual([
      '09:00',
      '12:00',
    ]);
  });

  it('businessNow uses Riyadh time, not the server zone', () => {
    // 22:30 UTC on Dec 4 is 01:30 on Dec 5 in Riyadh.
    expect(businessNow(at('2026-12-04T22:30:00Z'))).toEqual({
      date: '2026-12-05',
      minutes: 90,
    });
  });

  it('isCalendarDate rejects impossible dates and other formats', () => {
    expect(isCalendarDate('2026-12-31')).toBe(true);
    expect(isCalendarDate('2027-02-29')).toBe(false);
    expect(isCalendarDate('2026-13-01')).toBe(false);
    expect(isCalendarDate('5/12/2026')).toBe(false);
  });

  it('addDays crosses months and years', () => {
    expect(addDays('2026-12-25', 14)).toBe('2027-01-08');
  });

  describe('BR-01: today + 14 days', () => {
    const now = at('2026-12-04T09:00:00Z'); // 12:00 in Riyadh

    it('accepts today and the 14th day, refuses yesterday and the 15th', () => {
      expect(slotsForDate('2026-12-04', now, CONFIG)).not.toBeNull();
      expect(slotsForDate('2026-12-18', now, CONFIG)).not.toBeNull();
      expect(slotsForDate('2026-12-03', now, CONFIG)).toBeNull();
      expect(slotsForDate('2026-12-19', now, CONFIG)).toBeNull();
    });

    it('"today" follows Riyadh: just after 21:00 UTC is already tomorrow', () => {
      const lateUtc = at('2026-12-04T21:05:00Z'); // 00:05 Dec 5 in Riyadh
      expect(slotsForDate('2026-12-04', lateUtc, CONFIG)).toBeNull();
      expect(slotsForDate('2026-12-19', lateUtc, CONFIG)).not.toBeNull();
    });
  });

  describe('BR-02: today needs 2 hours notice', () => {
    it('at 12:00 Riyadh, 14:00 is the first free slot', () => {
      const slots = slotsForDate(
        '2026-12-04',
        at('2026-12-04T09:00:00Z'),
        CONFIG,
      );
      expect(slots?.filter((s) => s.available).map((s) => s.time)).toEqual([
        '14:00',
        '16:00',
        '18:00',
      ]);
    });

    it('at 12:01, 14:00 is gone', () => {
      expect(
        isBookable('2026-12-04', '14:00', at('2026-12-04T09:01:00Z'), CONFIG),
      ).toBe(false);
    });

    it('after 16:00 nothing is left today, but tomorrow is fully open', () => {
      const evening = at('2026-12-04T13:30:00Z'); // 16:30 Riyadh
      expect(
        slotsForDate('2026-12-04', evening, CONFIG)?.some((s) => s.available),
      ).toBe(false);
      expect(
        slotsForDate('2026-12-05', evening, CONFIG)?.every((s) => s.available),
      ).toBe(true);
    });
  });

  it('isBookable refuses times that are not a slot', () => {
    const now = at('2026-12-04T09:00:00Z');
    expect(isBookable('2026-12-05', '08:00', now, CONFIG)).toBe(true);
    expect(isBookable('2026-12-05', '09:00', now, CONFIG)).toBe(false);
    expect(isBookable('2026-12-05', '20:00', now, CONFIG)).toBe(false);
  });
});
