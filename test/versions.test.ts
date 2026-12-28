import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getBroadcast } from '../public/schedule.ts';
import type { Track } from '../public/stations.ts';
import { alignDelay, getStationVersion, getVersionIds, isAligned } from '../public/versions.ts';

const station: { id: string; tracks: Track[] } = {
  id: 'test-fm',
  tracks: [
    { videoId: 'first-song', duration: 100, title: 'First', artist: 'A' },
    { videoId: 'second-song', duration: 150, title: 'Second', artist: 'B', video: { videoId: 'second-video', duration: 200 } },
    { videoId: 'third-song', duration: 90, title: 'Third', artist: 'C', video: { videoId: 'third-video', duration: 40 } },
  ],
};
const songs = getStationVersion(station, 'song');
const videos = getStationVersion(station, 'video');

function switchAt(seconds: number, from: typeof songs, to: typeof songs) {
  const now = seconds * 1000;
  return getBroadcast(to, now - alignDelay(from, to, now, 0));
}

test('plays the song version by default', () => {
  assert.deepEqual(songs.tracks.map(({ videoId }) => videoId), ['first-song', 'second-song', 'third-song']);
});

test('plays the videos that exist and the songs for the rest', () => {
  assert.deepEqual(videos.tracks.map(({ videoId }) => videoId), ['first-song', 'second-video', 'third-video']);
  assert.deepEqual(videos.tracks.map(({ duration }) => duration), [100, 200, 40]);
  assert.equal(videos.tracks[1].title, 'Second');
});

test('stays at the same moment of the same song when the version changes', () => {
  const { current, elapsed } = switchAt(130, songs, videos);
  assert.equal(current.videoId, 'second-video');
  assert.equal(elapsed, 30);
});

test('starts from the beginning when the other version is too short for that moment', () => {
  const { current, elapsed } = switchAt(320, songs, videos);
  assert.equal(current.videoId, 'third-video');
  assert.equal(elapsed, 0);
});

test('returns to the same moment after switching there and back', () => {
  const now = 1_767_000_130_250;
  const live = getBroadcast(songs, now);
  const toVideo = alignDelay(songs, videos, now, 0);
  const toSong = alignDelay(videos, songs, now, toVideo);
  const back = getBroadcast(songs, now - toSong);
  assert.equal(back.current, live.current);
  assert.ok(Math.abs(back.elapsed - live.elapsed) < 0.01);
});

test('plays a longer video to its end before the next song', () => {
  const delay = alignDelay(songs, videos, 130_000, 0);
  assert.equal(getBroadcast(videos, 299_000 - delay).current.title, 'Second');
  assert.equal(getBroadcast(videos, 301_000 - delay).current.title, 'Third');
});

test('knows when the station is at the live moment', () => {
  const live = getBroadcast(songs, 130_000);
  assert.ok(isAligned(switchAt(130, songs, videos), live));
  assert.ok(!isAligned(getBroadcast(songs, 125_000), live));
  assert.ok(!isAligned(getBroadcast(songs, 30_000), live));
});

test('lists both versions of a song, with the playing one first', () => {
  assert.deepEqual(getVersionIds(songs.tracks[1]), ['second-song', 'second-video']);
  assert.deepEqual(getVersionIds(videos.tracks[1]), ['second-video', 'second-song']);
  assert.deepEqual(getVersionIds(songs.tracks[0]), ['first-song']);
});
