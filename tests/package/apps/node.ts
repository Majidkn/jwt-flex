import { TokenExpiredError, signToken, verifyToken } from 'jwt-flex';
import { type NodeJwtOptions, TokenErrorCode, verifyRequest } from 'jwt-flex/node';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { checkEs256, checkProtected, checkRs256, ec, rsa, secret } from './check.js';

async function withServer(options: NodeJwtOptions, check: (url: string) => Promise<void>) {
  const server = createServer(async (req, res) => {
    const result = await verifyRequest(req, options);
    res.statusCode = result.isAuthenticated ? 200 : 401;
    res.end(JSON.stringify({ user: result.payload, error: result.error }));
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    await check(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
  } finally {
    server.close();
  }
}

async function main() {
  const expired = await signToken({ id: 1 }, { secret, expiresIn: -10 });
  await assert.rejects(verifyToken(expired, { secret }), TokenExpiredError);

  await withServer({ secret }, async (url) => {
    await checkProtected(url);
    const body = (await (await fetch(url)).json()) as { error: { code: string } };
    assert.equal(body.error.code, TokenErrorCode.MISSING);
  });
  await withServer({ secret: rsa.publicKey, algorithm: 'RS256' }, checkRs256);
  await withServer({ secret: ec.publicKey, algorithm: 'ES256' }, checkEs256);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
