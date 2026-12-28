import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatDuration } from '../lib/duration.ts';

test('writes a duration in minutes and seconds, rounded up', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(59.2), '1:00');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(3600), '60:00');
});
