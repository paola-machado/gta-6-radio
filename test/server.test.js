import assert from 'node:assert/strict';
import { request } from 'node:http';
import { after, before, test } from 'node:test';
import { createRadioServer } from '../server.js';

let server;
let port;

before(async () => {
  server = createRadioServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  ({ port } = server.address());
});

after(() => server.close());

const get = (path, method = 'GET') =>
  new Promise((resolve, reject) => {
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
  assert.match(response.headers['content-type'], /^text\/html/);
  assert.match(response.body, /<!doctype html>/i);
});

test('serves scripts with a JavaScript content type', async () => {
  const response = await get('/app.js');
  assert.equal(response.status, 200);
  assert.match(response.headers['content-type'], /^text\/javascript/);
});

test('only allows YouTube and Google sign-in as outside sources', async () => {
  const policy = (await get('/')).headers['content-security-policy'].split('; ');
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
