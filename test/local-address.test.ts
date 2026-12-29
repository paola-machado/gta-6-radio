import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getLocalhostUrl } from '../lib/local-address.ts';

test('sends the numeric local address to localhost and keeps the port', () => {
  assert.equal(getLocalhostUrl('127.0.0.1:2026'), 'http://localhost:2026/');
  assert.equal(getLocalhostUrl('127.0.0.1'), 'http://localhost/');
});

test('leaves every other address alone', () => {
  for (const host of ['localhost:2026', 'gta-6-radio.vercel.app', '127.0.0.1.example.com:2026', null]) {
    assert.equal(getLocalhostUrl(host), null);
  }
});
