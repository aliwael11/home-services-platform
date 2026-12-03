import { ValidationError, ValidationPipe } from '@nestjs/common';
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

/** Global validation: unknown fields are rejected, payloads are converted to DTO classes. */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) =>
      new ValidationFailedError(flattenValidationErrors(errors)),
  });
}
