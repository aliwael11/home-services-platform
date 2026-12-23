import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { reportError } from '../error-tracking/error-tracking';
import {
  AppError,
  ErrorCode,
  FieldError,
  ValidationFailedError,
} from './app-error';

export const PROBLEM_CONTENT_TYPE = 'application/problem+json';
const TYPE_BASE = 'https://altamayoz.dev/errors/';

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  code: string;
  detail?: string;
  instance?: string;
  requestId?: string;
  errors?: FieldError[];
}

const CODE_BY_STATUS: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: ErrorCode.MALFORMED_REQUEST,
  [HttpStatus.UNAUTHORIZED]: ErrorCode.UNAUTHORIZED,
  [HttpStatus.FORBIDDEN]: ErrorCode.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ErrorCode.NOT_FOUND,
  [HttpStatus.CONFLICT]: ErrorCode.CONFLICT,
  [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.RATE_LIMITED,
};

const TITLE_BY_STATUS: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'Malformed request',
  [HttpStatus.UNAUTHORIZED]: 'Unauthorized',
  [HttpStatus.FORBIDDEN]: 'Forbidden',
  [HttpStatus.NOT_FOUND]: 'Not found',
  [HttpStatus.CONFLICT]: 'Conflict',
  [HttpStatus.TOO_MANY_REQUESTS]: 'Too many requests',
};

/** Turns an error code into the `type` URI: VALIDATION_FAILED -> .../validation-failed */
function typeUri(code: string): string {
  return TYPE_BASE + code.toLowerCase().replace(/_/g, '-');
}

/** Errors raised by Express' JSON body parser (e.g. invalid JSON) carry a status and a type. */
function isBodyParserError(
  e: unknown,
): e is { status: number; type: string; message: string } {
  return (
    typeof e === 'object' &&
    e !== null &&
    'type' in e &&
    typeof e.type === 'string' &&
    'status' in e
  );
}

/**
 * Converts every error into one response format: RFC 9457 Problem Details.
 * Unexpected errors are logged with their stack and reported (ADR-0011), and the client gets a generic 500
 * with no internal details.
 */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request & { id?: string | number }>();
    const res = ctx.getResponse<Response>();

    const { problem, headers } = this.toProblem(exception);
    problem.instance = req.originalUrl;
    if (req.id !== undefined) problem.requestId = String(req.id);

    if (problem.status >= 500) {
      this.logger.error(
        { err: exception, requestId: problem.requestId },
        'Unhandled error',
      );
      // The route's pattern (/orders/:id), not the address the customer opened.
      const route = (req.route as { path?: string } | undefined)?.path;
      reportError(exception, {
        requestId: problem.requestId,
        method: req.method,
        route,
      });
    }

    res.status(problem.status).set(headers).type(PROBLEM_CONTENT_TYPE);
    res.send(JSON.stringify(problem));
  }

  private toProblem(exception: unknown): {
    problem: ProblemDetails;
    headers: Record<string, string>;
  } {
    if (exception instanceof AppError) {
      const problem: ProblemDetails = {
        type: typeUri(exception.code),
        title: exception.title,
        status: exception.status,
        code: exception.code,
      };
      if (exception.detail) problem.detail = exception.detail;
      if (exception instanceof ValidationFailedError) {
        problem.errors = exception.errors;
      }
      return { problem, headers: exception.headers };
    }

    if (exception instanceof HttpException) {
      return { problem: this.fromStatus(exception.getStatus()), headers: {} };
    }

    if (isBodyParserError(exception) && exception.status < 500) {
      const problem = this.fromStatus(exception.status);
      if (exception.status === 400) {
        problem.detail = 'The request body is not valid JSON.';
      }
      return { problem, headers: {} };
    }

    const problem: ProblemDetails = {
      type: typeUri(ErrorCode.INTERNAL_ERROR),
      title: 'Internal server error',
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_ERROR,
    };
    return { problem, headers: {} };
  }

  private fromStatus(status: number): ProblemDetails {
    const code =
      CODE_BY_STATUS[status] ??
      (status >= 500 ? ErrorCode.INTERNAL_ERROR : 'HTTP_' + status);
    return {
      type: typeUri(code),
      title: TITLE_BY_STATUS[status] ?? 'Error',
      status,
      code,
    };
  }
}
