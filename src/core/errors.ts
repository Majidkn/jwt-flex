export class TokenExpiredError extends Error {
  constructor() {
    super('Token has expired');
    this.name = 'TokenExpiredError';
  }
}

export class InvalidTokenError extends Error {
  /** @param options - `cause` is the original error, which shows if the setup is wrong */
  constructor(options?: { cause?: unknown }) {
    super('Invalid token signature', options);
    this.name = 'InvalidTokenError';
  }
}

export class MalformedTokenError extends Error {
  constructor() {
    super('Malformed token');
    this.name = 'MalformedTokenError';
  }
}

export class NoTokenError extends Error {
  constructor() {
    super('No authorization token was found');
    this.name = 'NoTokenError';
  }
}

/**
 * Error with an HTTP status code. The Fastify plugin throws it for requests it refuses.
 */
export class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'HttpError';
  }
}
