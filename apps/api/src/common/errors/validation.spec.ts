import { ValidationError } from '@nestjs/common';
import { findNulFields, flattenValidationErrors } from './validation';

function error(
  property: string,
  constraints?: Record<string, string>,
  children: ValidationError[] = [],
): ValidationError {
  return { property, constraints, children };
}

describe('flattenValidationErrors', () => {
  it('maps constraints to stable codes', () => {
    const result = flattenValidationErrors([
      error('phone', { matches: 'phone must be a Saudi mobile number' }),
      error('name', { isNotEmpty: 'name should not be empty' }),
      error('extra', {
        whitelistValidation: 'property extra should not exist',
      }),
    ]);
    expect(result.map((e) => [e.field, e.code])).toEqual([
      ['phone', 'INVALID_FORMAT'],
      ['name', 'REQUIRED'],
      ['extra', 'UNKNOWN_FIELD'],
    ]);
  });

  it('converts unknown constraints to UPPER_SNAKE_CASE', () => {
    const [e] = flattenValidationErrors([
      error('n', { maxLength: 'too long' }),
    ]);
    expect(e.code).toBe('MAX_LENGTH');
  });

  it('uses dotted paths for nested fields', () => {
    const result = flattenValidationErrors([
      error('address', undefined, [error('city', { isNotEmpty: 'x' })]),
    ]);
    expect(result).toEqual([
      { field: 'address.city', code: 'REQUIRED', message: 'x' },
    ]);
  });
});

describe('findNulFields', () => {
  it('finds the character at any depth', () => {
    const body = { ok: 'text', q: 'a\0b', items: [{ note: '\0' }], n: null };
    expect(findNulFields(body)).toEqual(['q', 'items.0.note']);
  });

  it('accepts everything else, Arabic and new lines included', () => {
    expect(findNulFields({ note: 'سطر\nثاني', count: 0 })).toEqual([]);
  });
});
