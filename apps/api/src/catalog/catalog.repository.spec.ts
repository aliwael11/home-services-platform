import { escapeLike } from './catalog.repository';

describe('escapeLike', () => {
  it('escapes LIKE wildcards and the escape character', () => {
    expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\');
  });

  it('leaves normal Arabic and English text alone', () => {
    expect(escapeLike('تنظيف tank')).toBe('تنظيف tank');
  });
});
