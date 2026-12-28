import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getBroadcast } from '../public/schedule.js';

const station = {
  tracks: [
    { duration: 100, title: 'First', artist: 'A' },
    { duration: 150, title: 'Second', artist: 'B' },
    { duration: 50, title: 'Third', artist: 'C' },
  ],
};
const at = (seconds) => getBroadcast(station, seconds * 1000);

test('finds the song on air and how far into it the station is', () => {
  const broadcast = at(120);
  assert.equal(broadcast.current.title, 'Second');
  assert.equal(broadcast.elapsed, 20);
  assert.equal(broadcast.remaining, 130);
});

test('changes song exactly when the previous one ends', () => {
  assert.equal(at(99.999).current.title, 'First');
  assert.equal(at(100).current.title, 'Second');
});

test('loops back to the first song after the last one', () => {
  assert.equal(at(299).current.title, 'Third');
  assert.equal(at(300).current.title, 'First');
  assert.equal(at(300 * 1000 + 120).current.title, 'Second');
});

test('lists one full loop, starting with the song on air', () => {
  assert.deepEqual(at(120).program.map((entry) => entry.title), ['Second', 'Third', 'First']);
});

test('gives each program entry the clock time it starts at', () => {
  assert.deepEqual(at(420).program.map((entry) => entry.startsAt), [400_000, 550_000, 600_000]);
});

test('keeps the same start time for as long as a song is on', () => {
  const start = at(1_767_000_100.123).startsAt;
  assert.equal(at(1_767_000_101.456).startsAt, start);
});

test('gives a station with a single recording a new start time on every loop', () => {
  const talk = { tracks: [{ duration: 300, title: 'Show', artist: null }] };
  assert.equal(getBroadcast(talk, 299_000).startsAt, 0);
  assert.equal(getBroadcast(talk, 301_000).startsAt, 300_000);
});
