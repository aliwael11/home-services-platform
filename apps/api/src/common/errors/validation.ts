import {
  ArgumentMetadata,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';
import { FieldError, ValidationFailedError } from './app-error';

/** class-validator constraint names -> stable error codes for clients. */
const CODE_BY_CONSTRAINT: Record<string, string> = {
  isNotEmpty: 'REQUIRED',
  isDefined: 'REQUIRED',
  matches: 'INVALID_FORMAT',
  isEmail: 'INVALID_FORMAT',
  isUuid: 'INVALID_FORMAT',
  isEnum: 'INVALID_VALUE',
  isIn: 'INVALID_VALUE',
  whitelistValidation: 'UNKNOWN_FIELD',
};

function toCode(constraint: string): string {
  return (
    CODE_BY_CONSTRAINT[constraint] ??
    constraint.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()
  );
}

/** Flattens nested class-validator errors into `{ field, code, message }`, with dotted field paths. */
export function flattenValidationErrors(
  errors: ValidationError[],
  parent = '',
): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const own = Object.entries(error.constraints ?? {}).map(
      ([constraint, message]) => ({ field, code: toCode(constraint), message }),
    );
    return [...own, ...flattenValidationErrors(error.children ?? [], field)];
  });
}

/** The paths of the texts that hold a NUL character (U+0000). Postgres can't store or search one. */
export function findNulFields(value: unknown, path = ''): string[] {
  if (typeof value === 'string') return value.includes('\0') ? [path] : [];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, child]) =>
    findNulFields(child, path ? `${path}.${key}` : key),
  );
}

class RequestValidationPipe extends ValidationPipe {
  override async transform(
    value: unknown,
    metadata: ArgumentMetadata,
  ): Promise<unknown> {
    // Without this check the database refuses the text, and the client gets a 500.
    if (metadata.type !== 'custom') {
      const fields = findNulFields(value, metadata.data);
      if (fields.length > 0) {
        throw new ValidationFailedError(
          fields.map((field) => ({
            field,
            code: 'INVALID_FORMAT',
            message: `${field} must not contain a NUL character`,
          })),
        );
      }
    }
    return super.transform(value, metadata) as Promise<unknown>;
  }
}

/** Global validation: unknown fields are rejected, payloads are converted to DTO classes. */
export function createValidationPipe(): ValidationPipe {
  return new RequestValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) =>
      new ValidationFailedError(flattenValidationErrors(errors)),
  });
}
