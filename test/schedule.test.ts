import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getBroadcast, getDelay } from '../public/schedule.ts';

const station = {
  tracks: [
    { duration: 100, title: 'First', artist: 'A' },
    { duration: 150, title: 'Second', artist: 'B' },
    { duration: 50, title: 'Third', artist: 'C' },
  ],
};
const at = (seconds: number) => getBroadcast(station, seconds * 1000);

test('finds the song on air and how far into it the station is', () => {
  const broadcast = at(120);
  assert.equal(broadcast.current.title, 'Second');
  assert.equal(broadcast.startsAt, 100_000);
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

test('keeps the same start time for as long as a song is on', () => {
  const start = at(1_767_000_100.123).startsAt;
  assert.equal(at(1_767_000_101.456).startsAt, start);
});

test('gives a station with a single recording a new start time on every loop', () => {
  const talk = { tracks: [{ duration: 300, title: 'Show', artist: null }] };
  assert.equal(getBroadcast(talk, 299_000).startsAt, 0);
  assert.equal(getBroadcast(talk, 301_000).startsAt, 300_000);
});

test('puts a song at the chosen position and carries on from there', () => {
  const now = 170_000;
  const { startsAt } = getBroadcast(station, now);
  const delay = getDelay(now, startsAt, 0);
  assert.equal(getBroadcast(station, now - delay).current.title, 'Second');
  assert.equal(getBroadcast(station, now - delay).elapsed, 0);
  assert.equal(getBroadcast(station, now + 150_000 - delay).current.title, 'Third');
});

test('can move ahead of the live position too', () => {
  const delay = getDelay(120_000, 100_000, 90);
  assert.equal(getBroadcast(station, 120_000 - delay).elapsed, 90);
});
