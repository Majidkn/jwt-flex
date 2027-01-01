import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { applyDecorators, UnauthorizedException, UseGuards } from '@nestjs/common';
import {
  InvalidTokenError,
  MalformedTokenError,
  NoTokenError,
  TokenExpiredError,
} from '../core/errors';
import { extractToken } from '../core/extractors';
import { verifyToken } from '../core/token';
import { NestJwtOptions } from '../types/middleware';
import { toVerifyOptions } from './options';

export type { NestJwtOptions };

const isTokenError = (error: unknown): error is Error =>
  error instanceof NoTokenError ||
  error instanceof TokenExpiredError ||
  error instanceof InvalidTokenError ||
  error instanceof MalformedTokenError;

/**
 * Guard that verifies the request's JWT and sets the payload on `request.user`.
 * Answers 401 when the token is missing or not valid. The original error is the exception's `cause`.
 */
export class JwtAuthGuard<T extends object> implements CanActivate {
  constructor(private readonly options: NestJwtOptions) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { credentialsRequired = true } = this.options;
    const request = context.switchToHttp().getRequest();

    try {
      const token = extractToken(request, this.options);

      if (!token) {
        if (credentialsRequired) {
          throw new NoTokenError();
        }
        return true;
      }

      request.user = await verifyToken<T>(token, toVerifyOptions(this.options));
      return true;
    } catch (error) {
      if (isTokenError(error)) {
        throw new UnauthorizedException(error.message, { cause: error });
      }
      throw error;
    }
  }
}

/**
 * Protects a controller or a single route handler with `JwtAuthGuard`.
 */
export function UseJwtAuth(options: NestJwtOptions): ClassDecorator & MethodDecorator {
  return applyDecorators(UseGuards(new JwtAuthGuard(options)));
}
