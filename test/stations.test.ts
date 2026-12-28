import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultStationId, stations } from '../public/stations.ts';

const selectedText = '#2a1735';
const sliderTrack = '#33203f';

const luminance = (hex: string) => {
  const [r, g, b] = (hex.match(/[0-9a-f]{2}/gi) ?? [])
    .map((pair) => parseInt(pair, 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const getContrast = (first: string, second: string) => {
  const [darker, lighter] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
};

test('has the 21 music stations, the two talk stations and The Sniper of La Perle', () => {
  assert.equal(stations.length, 24);
  assert.equal(stations.filter(({ tracks }) => tracks.length === 1).length, 2);
});

test('numbers the stations in order', () => {
  assert.deepEqual(stations.map(({ channel }) => channel), stations.map((_, index) => index + 1));
});

test('has unique ids and colors', () => {
  assert.equal(new Set(stations.map(({ id }) => id)).size, stations.length);
  assert.equal(new Set(stations.map(({ color }) => color)).size, stations.length);
});

test('has a default station that exists', () => {
  assert.ok(stations.some(({ id }) => id === defaultStationId));
});

for (const station of stations) {
  test(`${station.name} has playable songs`, () => {
    for (const { videoId, duration, title } of station.tracks) {
      assert.match(videoId, /^[\w-]{11}$/, title);
      assert.ok(Number.isInteger(duration) && duration > 30, title);
      assert.ok(title);
    }
  });

  test(`${station.name} has playable videos that differ from their songs`, () => {
    for (const { videoId, title, video } of station.tracks) {
      if (!video) continue;
      assert.match(video.videoId, /^[\w-]{11}$/, title);
      assert.notEqual(video.videoId, videoId, title);
      assert.ok(Number.isInteger(video.duration) && video.duration > 30, title);
    }
  });

  test(`${station.name} never plays the same recording twice in a row`, () => {
    const { tracks } = station;
    if (tracks.length === 1) return;
    tracks.forEach(({ videoId, title }, index) => {
      assert.notEqual(videoId, tracks[(index + 1) % tracks.length].videoId, title);
    });
  });

  test(`${station.name} has a color that works behind selected text and on the sliders`, () => {
    assert.ok(getContrast(station.color, selectedText) >= 4.5);
    assert.ok(getContrast(station.color, sliderTrack) >= 3);
  });
}
