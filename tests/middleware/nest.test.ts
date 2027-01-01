import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { NoTokenError } from '../../src/core/errors';
import { signToken } from '../../src/core/token';
import { JwtAuthGuard, UseJwtAuth } from '../../src/middleware/nest';

describe('NestJS Guard', () => {
  const secret = 'test-secret';
  const payload = { userId: 1, role: 'admin' };
  let token: string;
  let guard: JwtAuthGuard<typeof payload>;

  beforeEach(async () => {
    token = await signToken(payload, { secret });
    guard = new JwtAuthGuard({ secret });
  });

  const mockExecutionContext = (headers = {}): ExecutionContext => {
    const request = {
      headers,
      user: undefined,
    };

    return {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({}),
        getNext: () => () => {},
      }),
      getClass: () => class {},
      getHandler: () => function () {},
      getArgs: () => [],
      getArgByIndex: () => null,
      switchToRpc: () => ({
        getContext: () => ({}),
        getData: () => ({}),
      }),
      switchToWs: () => ({
        getClient: () => ({}),
        getData: () => ({}),
      }),
      getType: () => 'http',
    } as unknown as ExecutionContext;
  };

  it('should allow requests with valid tokens', async () => {
    const context = mockExecutionContext({
      authorization: `Bearer ${token}`,
    });

    const result = await guard.canActivate(context);
    const request = context.switchToHttp().getRequest();

    expect(result).toBe(true);
    expect(request.user).toMatchObject(payload);
  });

  it('should reject requests without token when required', async () => {
    const context = mockExecutionContext({});

    await expect(guard.canActivate(context)).rejects.toThrow('No authorization token was found');
  });

  it('should allow requests without token when not required', async () => {
    const optionalGuard = new JwtAuthGuard({ secret, credentialsRequired: false });
    const context = mockExecutionContext({});

    const result = await optionalGuard.canActivate(context);

    expect(result).toBe(true);
  });

  it('should reject expired tokens', async () => {
    const expiredToken = await signToken(payload, { secret, expiresIn: '0s' });
    const context = mockExecutionContext({
      authorization: `Bearer ${expiredToken}`,
    });

    await expect(guard.canActivate(context)).rejects.toThrow('Token has expired');
  });

  it('should support custom token extractors', async () => {
    const customExtractor = (req: any) => req.headers['x-custom-token'];
    const guardWithCustomExtractor = new JwtAuthGuard({
      secret,
      extractors: [customExtractor],
    });

    const context = mockExecutionContext({
      'x-custom-token': token,
    });

    const result = await guardWithCustomExtractor.canActivate(context);
    const request = context.switchToHttp().getRequest();

    expect(result).toBe(true);
    expect(request.user).toMatchObject(payload);
  });

  it.each([
    ['missing', () => ({})],
    ['malformed', () => ({ authorization: 'Bearer nope' })],
    ['wrongly signed', () => ({ authorization: `Bearer ${token.slice(0, -4)}AAAA` })],
  ])('should answer 401 when the token is %s', async (_name, headers) => {
    await expect(guard.canActivate(mockExecutionContext(headers()))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('should keep the original error as the cause', async () => {
    await expect(guard.canActivate(mockExecutionContext({}))).rejects.toMatchObject({
      cause: expect.any(NoTokenError),
    });
  });

  // tests/package checks the decorator over HTTP in a running NestJS app.
  describe('UseJwtAuth decorator', () => {
    it('should put the guard on a class', () => {
      @UseJwtAuth({ secret })
      class TestController {}

      expect(Reflect.getMetadata('__guards__', TestController)).toEqual([expect.any(JwtAuthGuard)]);
    });

    it('should put the guard on a method', () => {
      class TestController {
        @UseJwtAuth({ secret })
        handler() {}
      }

      expect(Reflect.getMetadata('__guards__', TestController.prototype.handler)).toEqual([
        expect.any(JwtAuthGuard),
      ]);
    });
  });
});
