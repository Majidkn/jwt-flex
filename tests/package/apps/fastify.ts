import Fastify, { type FastifyInstance } from 'fastify';
import { InvalidTokenError, signToken } from 'jwt-flex';
import { type FastifyJwtOptions, fastifyPlugin } from 'jwt-flex/fastify';
import assert from 'node:assert/strict';
import { checkEs256, checkProtected, checkRs256, ec, es256Options, rsa, secret } from './check.js';

async function withApp(options: FastifyJwtOptions, check: (url: string) => Promise<void>) {
  const app: FastifyInstance = Fastify();
  await app.register(fastifyPlugin, options);
  app.get('/protected', async (request) => ({ user: request.user }));
  const url = await app.listen({ port: 0, host: '127.0.0.1' });
  try {
    await check(`${url}/protected`);
  } finally {
    await app.close();
  }
}

/** With a key that doesn't fit, hooks can read the reason and the client can't. */
async function checkCause() {
  const app: FastifyInstance = Fastify();
  let seen: any;
  app.addHook('onError', async (_request, _reply, error) => {
    seen = error;
  });
  await app.register(fastifyPlugin, { secret: rsa.publicKey, algorithm: 'ES256' });
  app.get('/', async () => ({}));
  const token = await signToken({ id: 1 }, { secret: ec.privateKey, algorithm: 'ES256' });
  const response = await app.inject({ url: '/', headers: { authorization: `Bearer ${token}` } });
  await app.close();

  assert.equal(response.statusCode, 401);
  assert.equal(response.json().message, 'Invalid token signature');
  assert.ok(!response.body.includes('key type'), response.body);
  assert.ok(seen.cause instanceof InvalidTokenError);
  assert.match((seen.cause as any).cause.message, /key type/);
}

async function main() {
  await checkCause();
  await withApp({ secret }, checkProtected);
  await withApp({ secret: rsa.publicKey, algorithm: 'RS256' }, checkRs256);
  await withApp(es256Options, checkEs256);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
