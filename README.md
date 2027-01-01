# JWT Flex

[![Coverage Status](https://coveralls.io/repos/github/majidkn/jwt-flex/badge.svg)](https://coveralls.io/github/majidkn/jwt-flex)

A flexible JWT authentication library for Node.js with support for Express, Fastify, NestJS, and pure Node.js applications.

> **Note**: This package is in pre-1.0 development. The API may change before the 1.0.0 release.

## Features

- 🔒 Secure JWT token generation and verification
- 🔄 Support for multiple frameworks:
  - Express middleware
  - Fastify plugin
  - NestJS guard
  - Pure Node.js request verifier
- 🎯 TypeScript support with generic payload types
- 🔌 Customizable token extractors
- ⚡ ESM and CommonJS support
- 🧪 Comprehensive test coverage

## Installation

```bash
# Using npm
npm install jwt-flex

# Using yarn
yarn add jwt-flex

# Using pnpm
pnpm add jwt-flex

# Using bun
bun add jwt-flex
```

## Requirements

- Node.js 18 or higher
- For the framework integrations: Express 4 or 5, Fastify 4 or 5, NestJS 10, 11 or 12

Some framework versions need a newer Node.js than 18.

## Usage

Each framework integration is a separate import, so you only load the framework you use:

```typescript
// Core JWT functionality
import { signToken, verifyToken } from 'jwt-flex';

// Framework-specific imports
import { expressMiddleware } from 'jwt-flex/express';
import { fastifyPlugin } from 'jwt-flex/fastify';
import { JwtAuthGuard, UseJwtAuth } from 'jwt-flex/nest';
import { verifyRequest } from 'jwt-flex/node';
```

### Core Functions

```typescript
import { signToken, verifyToken } from 'jwt-flex';

// Sign a token
const payload = { userId: 1, role: 'admin' };
const token = await signToken(payload, {
  secret: 'your-secret',
  expiresIn: '1h',
  algorithm: 'HS256', // optional, defaults to HS256
});

// Verify a token
const decoded = await verifyToken(token, {
  secret: 'your-secret',
  algorithms: ['HS256'], // optional
});
```

### Express Middleware

```typescript
import { expressMiddleware } from 'jwt-flex/express';

app.use(
  expressMiddleware({
    secret: 'your-secret',
    credentialsRequired: true, // optional, defaults to true
  }),
);

// Access the decoded payload in your route handlers
app.get('/protected', (req, res) => {
  console.log(req.user); // decoded token payload
  res.json({ message: 'Protected route' });
});
```

### Fastify Plugin

```typescript
import { fastifyPlugin } from 'jwt-flex/fastify';

await app.register(fastifyPlugin, {
  secret: 'your-secret',
  credentialsRequired: true, // optional, defaults to true
});

// Access the decoded payload in your route handlers
app.get('/protected', async (request, reply) => {
  console.log(request.user); // decoded token payload
  return { message: 'Protected route' };
});
```

### NestJS Guard

```typescript
import { JwtAuthGuard, UseJwtAuth } from 'jwt-flex/nest';

// Use as a guard
@UseGuards(new JwtAuthGuard({ secret: 'your-secret' }))
export class ProtectedController {
  @Get()
  getProtectedResource() {
    return 'Protected resource';
  }
}

// Or use as a decorator, on a controller or a single route
@UseJwtAuth({ secret: 'your-secret' })
export class ProtectedController {
  @Get()
  getProtectedResource() {
    return 'Protected resource';
  }
}
```

The guard answers 401 when the token is missing, expired or not valid. The exception's `cause` is the original error, such as `TokenExpiredError`.

### Pure Node.js

```typescript
import { verifyRequest } from 'jwt-flex/node';
import { createServer } from 'http';

const server = createServer(async (req, res) => {
  const result = await verifyRequest(req, {
    secret: 'your-secret',
    credentialsRequired: true, // optional, defaults to true
  });

  if (!result.isAuthenticated) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: result.error }));
    return;
  }

  // Access the decoded payload
  console.log(result.payload);
  res.end('Protected resource');
});
```

### Token Extractors

The library provides several built-in token extractors and supports custom extractors:

#### Built-in Extractors

1. **Bearer Token Extractor**

```typescript
import { fromAuthHeaderAsBearerToken } from 'jwt-flex';

app.use(
  expressMiddleware({
    secret: 'your-secret',
    extractors: [fromAuthHeaderAsBearerToken()],
  }),
);
```

2. **Query Parameter Extractor**

```typescript
import { fromQueryParameter } from 'jwt-flex';

app.use(
  expressMiddleware({
    secret: 'your-secret',
    extractors: [fromQueryParameter('access_token')],
  }),
);
```

3. **Cookie Extractor**

```typescript
import { fromCookie } from 'jwt-flex';

app.use(
  expressMiddleware({
    secret: 'your-secret',
    extractors: [fromCookie('auth_token')],
  }),
);
```

#### Custom Extractors

You can create your own token extractors by implementing the `TokenExtractor` interface:

```typescript
import { TokenExtractor } from 'jwt-flex';

// Create a custom token extractor
const customExtractor: TokenExtractor = (req) => {
  // Extract token from custom source
  return req.headers['x-custom-token'] || null;
};

// Use the custom extractor
app.use(
  expressMiddleware({
    secret: 'your-secret',
    extractors: [customExtractor],
  }),
);
```

#### Multiple Extractors

You can use multiple extractors with fallback:

```typescript
app.use(
  expressMiddleware({
    secret: 'your-secret',
    extractors: [
      fromAuthHeaderAsBearerToken(),
      fromCookie('auth_token'),
      fromQueryParameter('access_token'),
      customExtractor,
    ],
  }),
);
```

The extractors are tried in order until a token is found.

## API Reference

### Core

#### `signToken<T>(payload: T, options: JwtOptions): Promise<string>`

Signs a payload and returns a JWT token.

Options:

- `secret: string` - Secret key for signing
- `expiresIn?: string | number` - Token expiration time
- `algorithm?: string` - Signing algorithm (default: 'HS256')

#### `verifyToken<T>(token: string, options: VerifyOptions): Promise<T>`

Verifies a token and returns the decoded payload.

Options:

- `secret: string` - Secret key for verification
- `algorithms?: string[]` - Allowed algorithms (default: ['HS256'])

### Middleware Options

All middleware adapters (Express, Fastify, NestJS, Node.js) accept these options:

- `secret: string` - Secret key for token verification
- `credentialsRequired?: boolean` - Whether to require authentication (default: true)
- `extractors?: TokenExtractor[]` - Custom token extractors
- `algorithms?: string[]` - Allowed algorithms (default: ['HS256'])
- `algorithm?: string` - Shorthand for `algorithms` with one entry

## Error Handling

The library provides specific error classes for better error handling:

### Error Types

- `TokenExpiredError` - Thrown when the token has expired
- `InvalidTokenError` - Thrown when the token signature is invalid, or when the token can't be verified for another reason. Its `cause` is the original error
- `MalformedTokenError` - Thrown when the token format is invalid
- `HttpError` - Used in Fastify middleware for HTTP-specific errors (includes status code). Its `cause` is the original error, such as `TokenExpiredError`

### Error Handling Example

```typescript
import { verifyToken, TokenExpiredError, InvalidTokenError, MalformedTokenError } from 'jwt-flex';

try {
  const decoded = await verifyToken(token, { secret: 'your-secret' });
  // Token is valid, use decoded payload
} catch (error) {
  if (error instanceof TokenExpiredError) {
    console.error('Token has expired');
    // Handle expired token
  } else if (error instanceof InvalidTokenError) {
    console.error('Invalid token signature');
    // Handle invalid signature
  } else if (error instanceof MalformedTokenError) {
    console.error('Malformed token');
    // Handle malformed token
  } else {
    console.error('Unknown error:', error);
    // Handle other errors
  }
}
```

### When Every Token Is Refused

The secret or key may be missing, or may not fit `algorithms`. Clients only see a refused token, but the `cause` of `InvalidTokenError` tells you what is wrong:

- **NestJS**: read `exception.cause.cause` in an exception filter
- **Fastify**: turn on the logger, which prints the whole chain, or read `error.cause.cause` in an `onError` hook or error handler
- **Express and pure Node.js**: call `verifyToken` directly with the same options and a token that should work, and log the `cause`

```typescript
try {
  await verifyToken(token, { secret: publicKey, algorithms: ['RS256'] });
} catch (error) {
  if (error instanceof InvalidTokenError) {
    console.error(error.cause);
  }
}
```

## Development

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)

### Setup

1. Clone the repository

```bash
git clone https://github.com/majidkn/jwt-flex.git
cd jwt-flex
```

2. Install dependencies

```bash
bun install
```

### Scripts

- `bun run build` - Build the library and its TypeScript declarations
- `bun run test` - Run the unit tests
- `bun run test:package` - Test the built package in real apps (run the build first)
- `bun run lint` - Run ESLint
- `bun run format` - Format code with Prettier
- `bun run format:check` - Check code formatting
- `bun run clean` - Clean build directory

### Building

`bun run build` compiles `src` to `dist` with TypeScript. The output is CommonJS with type declarations, which works with both `require` and `import`.

`bun run test:package` packs the built library, installs it into small NestJS, Express, Fastify and plain Node.js apps, and sends them real requests. Add a name to run only some of them, such as `node tests/package/run.mjs nest`.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Development Requirements

- [Bun](https://bun.sh/) (latest version) - Used for development tasks (building, testing, linting)
- [ESLint](https://eslint.org/) - For code linting (installed via bun)
- [Prettier](https://prettier.io/) - For code formatting (installed via bun)

Before submitting a PR:

1. Make sure all tests pass: `bun run test`
2. Run the linter: `bun run lint`
3. Check code formatting: `bun run format:check`
4. Build the project and test the package: `bun run build && bun run test:package`

## License

MIT
