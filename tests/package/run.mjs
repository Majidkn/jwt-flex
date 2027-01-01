// Installs the packed library into small real apps and runs them.
// Run `bun run build` first. Usage: node tests/package/run.mjs [filter]
import { execFile } from 'node:child_process';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const tsc = join(root, 'node_modules/typescript/bin/tsc');

const nest = (version, express) => ({
  '@nestjs/common': version,
  '@nestjs/core': version,
  '@nestjs/platform-express': version,
  '@types/express': express,
  'reflect-metadata': '^0.2.0',
  rxjs: '^7.8.0',
});

// Apps with esm: false load the library with require(), the others with import.
const cases = [
  { name: 'nest 10', app: 'nest', esm: false, deps: nest('^10.0.0', '^4.17.0') },
  { name: 'nest 11', app: 'nest', esm: false, deps: nest('^11.0.0', '^5.0.0'), minNode: 20 },
  { name: 'nest 12', app: 'nest', esm: true, deps: nest('^12.0.0', '^5.0.0'), minNode: 20.19 },
  {
    name: 'express 4',
    app: 'express',
    esm: false,
    deps: { express: '^4.17.0', '@types/express': '^4.17.0' },
  },
  {
    name: 'express 5',
    app: 'express',
    esm: true,
    deps: { express: '^5.0.0', '@types/express': '^5.0.0' },
  },
  { name: 'fastify 4', app: 'fastify', esm: false, deps: { fastify: '^4.0.0' } },
  { name: 'fastify 5', app: 'fastify', esm: true, deps: { fastify: '^5.0.0' }, minNode: 20 },
  { name: 'node require', app: 'node', esm: false, deps: {} },
  { name: 'node import', app: 'node', esm: true, deps: {} },
];

const run = async (cwd, file, ...args) => {
  try {
    return await exec(file, args, { cwd });
  } catch (error) {
    throw new Error([error.message, error.stdout, error.stderr].filter(Boolean).join('\n'));
  }
};

const work = await mkdtemp(join(tmpdir(), 'jwt-flex-'));

const runCase = async ({ name, app, esm, deps }, tarball) => {
  const dir = join(work, name.replaceAll(' ', '-'));
  await cp(join(here, 'apps'), dir, { recursive: true });
  await writeFile(
    join(dir, 'package.json'),
    JSON.stringify({
      private: true,
      type: esm ? 'module' : 'commonjs',
      dependencies: { ...deps, '@types/node': '^20.0.0', 'jwt-flex': `file:${tarball}` },
    }),
  );
  await writeFile(
    join(dir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2021',
        // CommonJS apps use the older lookup, which does not read "exports".
        ...(esm
          ? { module: 'NodeNext', moduleResolution: 'NodeNext' }
          : { module: 'CommonJS', moduleResolution: 'Node' }),
        types: ['node'],
        strict: true,
        esModuleInterop: true,
        experimentalDecorators: true,
        emitDecoratorMetadata: true,
        // With no framework installed, also check the library's own type files.
        skipLibCheck: app !== 'node',
        outDir: 'out',
      },
      files: [`${app}.ts`],
    }),
  );
  await run(dir, 'npm', 'install', '--no-audit', '--no-fund', '--loglevel=error');
  await run(dir, process.execPath, tsc);
  await run(dir, process.execPath, `out/${app}.js`);
};

try {
  const { stdout } = await run(root, 'npm', 'pack', '--json', '--pack-destination', work);
  const tarball = join(work, JSON.parse(stdout)[0].filename);

  const [major, minor] = process.versions.node.split('.');
  const node = Number(`${major}.${minor.padStart(2, '0')}`);
  const selected = cases.filter(({ name }) => name.includes(process.argv[2] ?? ''));
  const runnable = selected.filter(({ minNode = 18 }) => node >= minNode);
  for (const { name } of selected.filter((c) => !runnable.includes(c))) {
    console.log(`skip ${name}: needs a newer Node.js`);
  }

  const results = await Promise.allSettled(runnable.map((c) => runCase(c, tarball)));
  results.forEach((result, i) => {
    const ok = result.status === 'fulfilled';
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${runnable[i].name}${ok ? '' : `\n${result.reason}`}`);
    if (!ok) process.exitCode = 1;
  });
  if (!runnable.length) {
    console.log('No app to run');
    process.exitCode = 1;
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
