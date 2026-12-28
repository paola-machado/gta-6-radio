import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSecurityPolicy } from '../lib/security-policy.ts';

const policy = createSecurityPolicy('bm9uY2U=').split('; ');

test('only allows YouTube and Google sign-in as outside sources', () => {
  assert.ok(policy.includes("default-src 'self'"));
  assert.ok(policy.includes('frame-src https://www.youtube.com https://accounts.google.com/gsi/'));
  assert.ok(
    policy.includes("connect-src 'self' https://accounts.google.com/gsi/ https://youtube.googleapis.com/youtube/v3/"),
  );
});

test('only runs inline scripts that carry the nonce of the response', () => {
  assert.ok(
    policy.includes(
      "script-src 'self' 'nonce-bm9uY2U=' https://www.youtube.com https://accounts.google.com/gsi/client",
    ),
  );
  assert.doesNotMatch(policy.join(), /unsafe/);
});

test('keeps other sites from framing the radio', () => {
  assert.ok(policy.includes("frame-ancestors 'none'"));
});

test('only loosens the policy for the development server', () => {
  assert.match(createSecurityPolicy('bm9uY2U=', true), /unsafe-eval/);
});
