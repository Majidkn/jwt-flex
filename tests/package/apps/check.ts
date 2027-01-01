import { signToken } from 'jwt-flex';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';

export const secret = 'test-secret';

export const rsa = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

export const ec = generateKeyPairSync('ec', {
  namedCurve: 'P-256',
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const base64url = (text: string) => Buffer.from(text).toString('base64url');

const get = async (url: string, token?: string) => {
  const res = await fetch(url, { headers: token ? { authorization: `Bearer ${token}` } : {} });
  return { status: res.status, body: await res.json() };
};

/** The route must answer 401 without a valid token, and `{ user }` with one. */
export async function checkProtected(url: string) {
  const good = await signToken({ id: 1 }, { secret });
  const refused = {
    missing: undefined,
    malformed: 'nope',
    // Needs no secret: the payload is parsed before the signature is checked.
    'not JSON in the payload': `${base64url('{"alg":"HS256","typ":"JWT"}')}.${base64url('nope')}.AAAA`,
    expired: await signToken({ id: 1 }, { secret, expiresIn: -10 }),
    'signed with another secret': await signToken({ id: 1 }, { secret: 'other' }),
  };
  for (const [name, token] of Object.entries(refused)) {
    assert.equal((await get(url, token)).status, 401, `${url}: ${name} token`);
  }
  const { status, body } = await get(url, good);
  assert.equal(status, 200, `${url}: valid token`);
  assert.equal(body.user.id, 1, `${url}: user`);
}

/** The route must accept RS256 tokens only. */
export async function checkRs256(url: string) {
  const rs256 = await signToken({ id: 1 }, { secret: rsa.privateKey, algorithm: 'RS256' });
  const hs256 = await signToken({ id: 1 }, { secret });
  assert.equal((await get(url, rs256)).status, 200, `${url}: RS256 token`);
  assert.equal((await get(url, hs256)).status, 401, `${url}: HS256 token`);
}

/** Options for `checkEs256`. ES384 does not fit the P-256 key, which is a setup mistake. */
export const es256Options = {
  secret: ec.publicKey,
  algorithms: ['ES256' as const, 'ES384' as const],
};

/** The route must answer 401, not fail, to crafted tokens that make jsonwebtoken throw raw errors. */
export async function checkEs256(url: string) {
  const good = await signToken({ id: 1 }, { secret: ec.privateKey, algorithm: 'ES256' });
  const [header, payload, signature] = good.split('.');
  const es384Header = base64url('{"alg":"ES384","typ":"JWT"}');
  const refused = {
    'wrong-length signature': `${header}.${payload}.AAAA`,
    "algorithm that doesn't fit the key": `${es384Header}.${payload}.${signature}`,
  };
  assert.equal((await get(url, good)).status, 200, `${url}: ES256 token`);
  for (const [name, token] of Object.entries(refused)) {
    assert.equal((await get(url, token)).status, 401, `${url}: ${name}`);
  }
}
