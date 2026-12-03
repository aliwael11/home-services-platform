import { maskPhone, toE164 } from './phone';

describe('toE164', () => {
  it.each([
    ['0551234567', '+966551234567'],
    ['+966551234567', '+966551234567'],
  ])('%s -> %s', (input, expected) => {
    expect(toE164(input)).toBe(expected);
  });

  it.each(['0451234567', '055123456', '+966451234567', '966551234567'])(
    'rejects %s',
    (input) => {
      expect(() => toE164(input)).toThrow();
    },
  );
});

describe('maskPhone', () => {
  it('keeps only the prefix and last two digits', () => {
    expect(maskPhone('+966551234567')).toBe('+96655*****67');
  });
});
