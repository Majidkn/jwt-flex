# jwt-flex

[![npm](https://img.shields.io/npm/v/jwt-flex)](https://www.npmjs.com/package/jwt-flex)
[![CI](https://github.com/majidkn/jwt-flex/actions/workflows/ci.yml/badge.svg)](https://github.com/majidkn/jwt-flex/actions/workflows/ci.yml)

Sign and verify JSON Web Tokens in NestJS, Express, Fastify and plain Node.js, with the same options everywhere. Built on [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken).

It's small: a 10 kB download with two dependencies, `jsonwebtoken` and `fastify-plugin`.

The API may still change before 1.0. See the [changelog](CHANGELOG.md).

## Install

```bash
npm install jwt-flex
```

Needs Node.js 18 or later. Works with NestJS 10 to 12, Express 4 and 5, and Fastify 4 and 5, some of which need a newer Node.js.

## Sign and verify

```typescript
import { signToken, verifyToken } from 'jwt-flex';

const token = await signToken({ userId: 1 }, { secret: 'your-secret', expiresIn: '15m' });

const payload = await verifyToken<{ userId: number }>(token, { secret: 'your-secret' });
console.log(payload.userId);
```

Tokens expire after one hour unless you set `expiresIn`.

To use a key pair, pass the PEM-encoded key as `secret` and name the algorithm:

```typescript
const token = await signToken({ userId: 1 }, { secret: privateKey, algorithm: 'RS256' });
const payload = await verifyToken(token, { secret: publicKey, algorithms: ['RS256'] });
```

## Protect routes

Each integration has its own import, so you only load the framework you use. All of them read the token from the `Authorization: Bearer` header by default.

### NestJS

```typescript
import { Controller, Get, Req } from '@nestjs/common';
import { UseJwtAuth } from 'jwt-flex/nest';

@Controller('profile')
@UseJwtAuth({ secret: 'your-secret' })
export class ProfileController {
  @Get()
  getProfile(@Req() req: any) {
    return req.user;
  }
}
```

`@UseJwtAuth` works on a controller or a single route. It is short for `@UseGuards(new JwtAuthGuard(options))`, and you can use `JwtAuthGuard` anywhere NestJS takes a guard.

### Express

```typescript
import express from 'express';
import { expressMiddleware } from 'jwt-flex/express';

const app = express();

app.get('/profile', expressMiddleware({ secret: 'your-secret' }), (req, res) => {
  res.json(req.user);
});
```

### Fastify

The plugin protects every route of the instance you register it on.

```typescript
import Fastify from 'fastify';
import { fastifyPlugin } from 'jwt-flex/fastify';

const app = Fastify();

await app.register(fastifyPlugin, { secret: 'your-secret' });

app.get('/profile', async (request) => request.user);
```

### Plain Node.js

`verifyRequest` returns a result instead of sending a response.

```typescript
import { createServer } from 'node:http';
import { verifyRequest } from 'jwt-flex/node';

const server = createServer(async (req, res) => {
  const result = await verifyRequest(req, { secret: 'your-secret' });

  if (!result.isAuthenticated) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: result.error }));
    return;
  }

  res.end(JSON.stringify(result.payload));
});
```

`result.error.code` is `TOKEN_MISSING`, `TOKEN_EXPIRED`, `TOKEN_INVALID` or `TOKEN_MALFORMED`.

## Options

All four integrations take the same options:

| Option                | Default                 | Description                                                                          |
| --------------------- | ----------------------- | ------------------------------------------------------------------------------------ |
| `secret`              | required                | Secret, or PEM-encoded public key                                                    |
| `algorithms`          | `['HS256']`             | Algorithms to accept                                                                 |
| `algorithm`           |                         | Shorthand for `algorithms` with one entry                                            |
| `credentialsRequired` | `true`                  | Set to `false` to let requests without a token through. Bad tokens are still refused |
| `extractors`          | `Authorization: Bearer` | Where to look for the token                                                          |

## Read the token from somewhere else

Extractors run in order until one finds a token. An extractor is a function that takes the request and returns the token or `null`, so you can add your own:

```typescript
import { fromAuthHeaderAsBearerToken, fromCookie, type TokenExtractor } from 'jwt-flex';
import { expressMiddleware } from 'jwt-flex/express';

const fromCustomHeader: TokenExtractor = (req) => {
  const value = req.headers?.['x-access-token'];
  return typeof value === 'string' ? value : null;
};

app.use(
  expressMiddleware({
    secret: 'your-secret',
    extractors: [fromAuthHeaderAsBearerToken(), fromCookie('access_token'), fromCustomHeader],
  }),
);
```

There is also `fromQueryParameter('token')`. Prefer a header or cookie where you can, because URLs often end up in logs.

With NestJS on Fastify, `fromCookie` needs the `@fastify/cookie` plugin.

## Errors

`verifyToken` throws one of these:

- `TokenExpiredError`: the token has expired.
- `MalformedTokenError`: the token can't be parsed.
- `InvalidTokenError`: the signature is wrong, or the token can't be verified for another reason. Its `cause` is the original error.

NestJS, Express and Fastify answer 401 for all three, and when there is no token. In NestJS and Fastify, the exception's `cause` is the error above.

### Every token is refused

The secret is probably missing, or the key doesn't fit `algorithms`. Clients only see "Invalid token signature", but the `cause` of `InvalidTokenError` has the reason:

- **NestJS**: read `exception.cause.cause` in an exception filter.
- **Fastify**: turn on the logger, or read `error.cause.cause` in an `onError` hook.
- **Express and plain Node.js**: call `verifyToken` yourself with the same options, and log the error's `cause`.

## Contributing

Issues and pull requests are welcome. You need [Bun](https://bun.sh) to work on the library:

```bash
bun install
bun run lint
bun run test
bun run build
bun run test:package
```

`test:package` installs the built library into small NestJS, Express, Fastify and Node.js apps and sends them real requests. To run only some of them, add a name: `node tests/package/run.mjs nest`.

## License

[MIT](LICENSE)
