import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getView } from '../public/parallax.js';

const size = { width: 1000, height: 500 };

test('looks straight ahead with the mouse in the center and a station in the middle', () => {
  assert.deepEqual(getView({ x: 500, y: 250 }, size, 0.5), { x: 0, y: 0 });
});

test('turns toward the mouse and toward the station', () => {
  const center = { x: 500, y: 250 };
  assert.ok(getView({ x: 900, y: 250 }, size, 0.5).x > 0);
  assert.ok(getView({ x: 100, y: 250 }, size, 0.5).x < 0);
  assert.ok(getView(center, size, 0.9).x > 0);
  assert.ok(getView(center, size, 0.1).x < 0);
  assert.ok(getView({ x: 500, y: 400 }, size, 0.5).y > 0);
});

test('never turns further than one step in any direction', () => {
  assert.deepEqual(getView({ x: 1000, y: 500 }, size, 1), { x: 1, y: 1 });
  assert.deepEqual(getView({ x: 0, y: 0 }, size, 0), { x: -1, y: -1 });
});
