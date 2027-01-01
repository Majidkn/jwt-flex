import express from 'express';
import { expressMiddleware } from 'jwt-flex/express';
import type { AddressInfo } from 'node:net';
import { checkEs256, checkProtected, checkRs256, ec, rsa, secret } from './check.js';

const app = express();
app.get('/protected', expressMiddleware({ secret }), (req, res) => {
  res.json({ user: req.user });
});
app.get(
  '/rs256',
  expressMiddleware({ secret: rsa.publicKey, algorithms: ['RS256'] }),
  (req, res) => {
    res.json({ user: req.user });
  },
);
app.get(
  '/es256',
  expressMiddleware({ secret: ec.publicKey, algorithms: ['ES256'] }),
  (req, res) => {
    res.json({ user: req.user });
  },
);

const server = app.listen(0, '127.0.0.1', async () => {
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    await checkProtected(`${url}/protected`);
    await checkRs256(`${url}/rs256`);
    await checkEs256(`${url}/es256`);
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
});
