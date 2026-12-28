import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Station } from '../public/stations.ts';
import {
  addListening,
  formatListening,
  loadStatistics,
  saveStatistics,
  summarize,
  type RankingEntry,
} from '../public/statistics.ts';
import { getStationVersion } from '../public/versions.ts';

type TestStation = Pick<Station, 'id' | 'name' | 'tracks'>;

const minute = 60_000;
const now = Date.parse('2026-12-28T12:00:00Z');

const rock = {
  id: 'rock',
  name: 'Rock FM',
  tracks: [
    { videoId: 'one-song', duration: 200, title: 'One', artist: 'Band', video: { videoId: 'one-video', duration: 220 } },
    { videoId: 'two-song', duration: 200, title: 'Two', artist: 'Band' },
    { videoId: 'three-song', duration: 200, title: 'Three', artist: 'Singer' },
  ],
};
const pop = {
  id: 'pop',
  name: 'Pop FM',
  tracks: [
    { videoId: 'one-elsewhere', duration: 190, title: 'One', artist: 'Band' },
    { videoId: 'four-song', duration: 200, title: 'Four', artist: 'Singer' },
  ],
};
const talk = { id: 'talk', name: 'Talk FM', tracks: [{ videoId: 'show', duration: 3600, title: 'Show', artist: 'Host' }] };
const stations = [rock, pop, talk];

function createStorage(value: string | null = null) {
  return { localStorage: { getItem: () => value, setItem: (_: string, text: string) => void (value = text) } };
}

function listen(...entries: [TestStation, number, number][]) {
  return entries.reduce(
    (statistics, [station, index, minutes]) =>
      addListening(statistics, { station, track: station.tracks[index], milliseconds: minutes * minute, now }),
    loadStatistics(createStorage()),
  );
}

const names = (ranking: RankingEntry[]) => ranking.map(({ name }) => name);

test('starts empty', () => {
  assert.deepEqual(summarize(loadStatistics(createStorage()), stations), {
    since: undefined,
    total: 0,
    songs: [],
    stations: [],
    artists: [],
  });
});

test('adds up the listening time and remembers when it started', () => {
  const first = listen([rock, 0, 2]);
  const second = addListening(first, { station: pop, track: pop.tracks[1], milliseconds: minute, now: now + minute });
  const { total, since } = summarize(second, stations);
  assert.equal(total, 3 * minute);
  assert.equal(since, now);
});

test('puts the most listened first', () => {
  const summary = summarize(listen([rock, 0, 1], [rock, 1, 3], [pop, 1, 7]), stations);
  assert.deepEqual(names(summary.songs), ['Four', 'Two', 'One']);
  assert.deepEqual(names(summary.stations), ['Pop FM', 'Rock FM']);
  assert.deepEqual(names(summary.artists), ['Singer', 'Band']);
  assert.deepEqual(summary.songs[0], { name: 'Four', artist: 'Singer', time: 7 * minute });
});

test('counts the song and its video as the same song', () => {
  const videos = getStationVersion(rock, 'video');
  const { songs } = summarize(listen([rock, 0, 1], [videos, 0, 2]), stations);
  assert.deepEqual(songs, [{ name: 'One', artist: 'Band', time: 3 * minute }]);
});

test('counts a song played by two stations as the same song', () => {
  const { songs } = summarize(listen([rock, 0, 1], [pop, 0, 2]), stations);
  assert.deepEqual(songs, [{ name: 'One', artist: 'Band', time: 3 * minute }]);
});

test('counts a talk show for its station only', () => {
  const summary = summarize(listen([talk, 0, 30]), stations);
  assert.deepEqual(names(summary.stations), ['Talk FM']);
  assert.deepEqual(summary.songs, []);
  assert.deepEqual(summary.artists, []);
});

test('shows only the first five', () => {
  const many = Array.from({ length: 6 }, (_, index) => ({ ...rock, id: `rock-${index}`, name: `Rock ${index}` }));
  const summary = summarize(listen(...many.map((station, index): [TestStation, number, number] => [station, 0, index + 1])), many);
  assert.deepEqual(names(summary.stations), ['Rock 5', 'Rock 4', 'Rock 3', 'Rock 2', 'Rock 1']);
});

test('leaves out a station that no longer exists', () => {
  assert.deepEqual(names(summarize(listen([rock, 0, 1], [pop, 1, 2]), [rock]).stations), ['Rock FM']);
});

test('keeps the statistics for the next visit', () => {
  const storage = createStorage();
  const statistics = listen([rock, 0, 2]);
  saveStatistics(statistics, storage);
  assert.deepEqual(loadStatistics(storage), statistics);
});

for (const damaged of ['not json', 'null', '[]', '{"since":1}', '{"songs":null,"stations":{}}']) {
  test(`starts again when the saved statistics are ${damaged}`, () => {
    assert.equal(summarize(loadStatistics(createStorage(damaged)), stations).total, 0);
  });
}

test('carries on when the browser does not allow saving', () => {
  const blocked = {
    get localStorage(): Storage {
      throw new Error('blocked');
    },
  };
  assert.equal(summarize(loadStatistics(blocked), stations).total, 0);
  assert.doesNotThrow(() => saveStatistics(listen([rock, 0, 1]), blocked));
});

test('writes the time in words', () => {
  assert.equal(formatListening(30_000), 'under 1 min');
  assert.equal(formatListening(minute), '1 min');
  assert.equal(formatListening(59.9 * minute), '59 min');
  assert.equal(formatListening(60 * minute), '1 h');
  assert.equal(formatListening(125 * minute), '2 h 5 min');
});
