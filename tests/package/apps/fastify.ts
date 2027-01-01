import Fastify, { type FastifyInstance } from 'fastify';
import { type FastifyJwtOptions, fastifyPlugin } from 'jwt-flex/fastify';
import { checkEs256, checkProtected, checkRs256, ec, rsa, secret } from './check.js';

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

async function main() {
  await withApp({ secret }, checkProtected);
  await withApp({ secret: rsa.publicKey, algorithm: 'RS256' }, checkRs256);
  await withApp({ secret: ec.publicKey, algorithm: 'ES256' }, checkEs256);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
