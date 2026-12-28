import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getNeighbor } from '../public/tuning.ts';

const stations = [{ id: 'low' }, { id: 'middle' }, { id: 'high' }];

test('moves up and down the dial', () => {
  assert.equal(getNeighbor(stations, 'middle', 1).id, 'high');
  assert.equal(getNeighbor(stations, 'middle', -1).id, 'low');
});

test('wraps around at both ends of the dial', () => {
  assert.equal(getNeighbor(stations, 'high', 1).id, 'low');
  assert.equal(getNeighbor(stations, 'low', -1).id, 'high');
});
