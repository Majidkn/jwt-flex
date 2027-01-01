# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2027-01-01

### Security

- `@UseJwtAuth` on a NestJS controller now protects its routes. In 0.1.x it let every request through, with or without a token. If you used it on a controller, upgrade, or use `@UseGuards(new JwtAuthGuard(...))` instead.

### Fixed

- `@UseJwtAuth` on a single route no longer answers 500 to every request
- `JwtAuthGuard` answers 401 instead of 500 when the token is missing, expired or not valid
- A token whose payload is not JSON, or whose ES256, ES384 or ES512 signature has the wrong length, is refused as malformed. It caused a 500 in NestJS and Fastify, and could crash a plain Node.js server.
- A token is refused as invalid when `algorithms` allows its algorithm but the key doesn't fit it. It caused the same failures.
- `require('jwt-flex')` works, and `import` works on Node.js 18 and early Node.js 20
- The package includes its TypeScript declarations
- The `algorithms` option of the middleware is in the types, and the `algorithm` option is no longer ignored

### Added

- Support for NestJS 11 and 12, Express 5 and Fastify 5
- `HttpError` and `TokenErrorCode` are exported
- Tests that run the packed library in real apps

### Changed

- `verifyToken` throws `InvalidTokenError` for any unexpected error while verifying. The original error is the `cause` of every `InvalidTokenError`, and the Fastify plugin's `HttpError` has a `cause` too.
- `JwtAuthGuard` throws NestJS's `UnauthorizedException`. The original error, such as `TokenExpiredError`, is its `cause`. Exception filters that catch the original errors need to change.
- `UseJwtAuth` no longer takes a type argument
- The middleware options no longer include `expiresIn`, which had no effect
- The package is compiled with TypeScript instead of bundled, and uses your installed `jsonwebtoken`

## [0.1.1] - 2025-09-13

### Added

- Added repository, bugs, and homepage fields to package.json for better GitHub integration

## [0.1.0] - 2025-09-13

### Added

- Initial release of JWT Flex
- Core JWT functionality with `signToken` and `verifyToken`
- Framework integrations:
  - Express middleware
  - Fastify plugin
  - NestJS guard
  - Pure Node.js request verifier
- Built-in token extractors:
  - Bearer token from Authorization header
  - Query parameter
  - Cookie
- TypeScript support with generic payload types
- Comprehensive test coverage
- ESM and CommonJS support
- Code splitting for optimized bundle sizes

### Security

- Secure JWT token generation and verification
- Configurable token extraction strategies
- Support for multiple signing algorithms

[0.2.0]: https://github.com/majidkn/jwt-flex/releases/tag/v0.2.0
[0.1.1]: https://github.com/majidkn/jwt-flex/releases/tag/v0.1.1
[0.1.0]: https://github.com/majidkn/jwt-flex/releases/tag/v0.1.0
