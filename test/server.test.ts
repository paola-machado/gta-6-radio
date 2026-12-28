import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { request, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { createRadioServer } from '../server.ts';

interface Answer {
  status: number | undefined;
  headers: IncomingHttpHeaders;
  body: string;
}

const publicFolder = join(import.meta.dirname, '../public');

let server: Server;
let port: number;

before(async () => {
  server = createRadioServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  ({ port } = server.address() as AddressInfo);
});

after(() => server.close());

const get = (path: string, method = 'GET') =>
  new Promise<Answer>((resolve, reject) => {
    request({ host: '127.0.0.1', port, path, method }, (response) => {
      let body = '';
      response.on('data', (chunk) => (body += chunk));
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body }));
    })
      .on('error', reject)
      .end();
  });

test('serves the page at the root', async () => {
  const response = await get('/');
  assert.equal(response.status, 200);
  assert.match(response.headers['content-type'] ?? '', /^text\/html/);
  assert.match(response.body, /<!doctype html>/i);
});

test('serves TypeScript as JavaScript that the browser can run', async () => {
  const response = await get('/tuning.ts');
  assert.equal(response.status, 200);
  assert.match(response.headers['content-type'] ?? '', /^text\/javascript/);
  const script = await import(`data:text/javascript,${encodeURIComponent(response.body)}`);
  assert.equal(script.getNeighbor([{ id: 'low' }, { id: 'high' }], 'low', 1).id, 'high');
  assert.doesNotMatch(response.body, /: string/);
});

test('serves every script of the page', async () => {
  const scripts = (await readdir(publicFolder)).filter((name) => name.endsWith('.ts'));
  assert.ok(scripts.includes('app.ts'));
  for (const name of scripts) assert.equal((await get(`/${name}`)).status, 200, name);
});

test('only allows YouTube and Google sign-in as outside sources', async () => {
  const { headers } = await get('/');
  const policy = String(headers['content-security-policy']).split('; ');
  assert.ok(policy.includes("default-src 'self'"));
  assert.ok(policy.includes("script-src 'self' https://www.youtube.com https://accounts.google.com/gsi/client"));
  assert.ok(policy.includes('frame-src https://www.youtube.com https://accounts.google.com/gsi/'));
  assert.ok(
    policy.includes("connect-src 'self' https://accounts.google.com/gsi/ https://youtube.googleapis.com/youtube/v3/"),
  );
});

test('lets the Google sign-in window answer the page', async () => {
  const { headers } = await get('/');
  assert.equal(headers['cross-origin-opener-policy'], 'same-origin-allow-popups');
});

test('answers 404 for unknown files and folders', async () => {
  assert.equal((await get('/missing.js')).status, 404);
  assert.equal((await get('/%')).status, 404);
});

for (const path of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json', '/..%5cpackage.json']) {
  test(`does not leave the public folder for ${path}`, async () => {
    const response = await get(path);
    assert.equal(response.status, 404);
    assert.doesNotMatch(response.body, /gta-6-radio/);
  });
}

test('rejects methods other than GET and HEAD', async () => {
  assert.equal((await get('/', 'POST')).status, 405);
  assert.equal((await get('/', 'HEAD')).status, 200);
});
