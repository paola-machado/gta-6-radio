import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import type { PlayerEvents } from '../lib/player.ts';
import { createRadio } from '../lib/radio.ts';
import type { Station } from '../lib/stations.ts';

const second = 1000;
const start = 1_200_000 * second;

const rock: Station = {
  id: 'rock',
  name: 'Rock FM',
  channel: 1,
  genre: 'Rock',
  color: '#ffffff',
  tracks: [
    { videoId: 'one', duration: 100, title: 'One', artist: 'Band', video: { videoId: 'one-video', duration: 120 } },
    { videoId: 'two', duration: 200, title: 'Two', artist: 'Singer' },
  ],
};
const pop: Station = {
  ...rock,
  id: 'pop',
  name: 'Pop FM',
  channel: 2,
  tracks: [
    { videoId: 'three', duration: 150, title: 'Three', artist: 'Band' },
    { videoId: 'four', duration: 150, title: 'Four', artist: 'Band' },
  ],
};
const talk: Station = {
  ...rock,
  id: 'talk',
  name: 'Talk FM',
  channel: 3,
  tracks: [{ videoId: 'show', duration: 300, title: 'Show', artist: 'Host' }],
};

let saved: Map<string, string>;
let stop: () => void;

beforeEach(() => {
  saved = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
    },
  });
  mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now: start });
});

afterEach(() => {
  stop();
  mock.timers.reset();
});

function wait(seconds: number) {
  for (let passed = 0; passed < seconds; passed += 1) mock.timers.tick(second);
}

function turnOn({ isReachable = true } = {}) {
  const calls: (string | number)[][] = [];
  const events: Partial<PlayerEvents> = {};
  const deck = { time: 0, isPlaying: true };
  const radio = createRadio({
    stations: [rock, pop, talk],
    defaultStationId: 'rock',
    createPlayer: async (_, playerEvents) => {
      if (!isReachable) throw new Error('offline');
      Object.assign(events, playerEvents);
      return {
        play: (videoId, seconds) => void calls.push(['play', videoId, seconds]),
        stop: () => void calls.push(['stop']),
        seek: (seconds) => void calls.push(['seek', seconds]),
        setVolume: (volume) => void calls.push(['volume', volume]),
        getTime: () => deck.time,
        isPlaying: () => deck.isPlaying,
      };
    },
  });
  radio.setScreen({} as HTMLElement);
  stop = radio.start();
  return { radio, calls, events, deck };
}

test('shows what is on air before anything plays', () => {
  const { radio, calls } = turnOn();
  const state = radio.getState();
  assert.equal(state.station.name, 'Rock FM');
  assert.equal(state.broadcast.current.title, 'One');
  assert.equal(state.isPlaying, false);
  assert.equal(state.isLive, true);
  assert.deepEqual(state.onAir, { rock: 'One', pop: 'Three', talk: 'Show' });
  assert.equal(state.announcement, 'Rock FM. One by Band.');
  assert.deepEqual(calls, []);
});

test('keeps the same state object until something changes', () => {
  const { radio } = turnOn();
  assert.equal(radio.getState(), radio.getState());
});

test('moves on by the clock and tells its listeners', () => {
  const { radio } = turnOn();
  const listener = mock.fn();
  const unsubscribe = radio.subscribe(listener);
  wait(160);
  const { broadcast, onAir } = radio.getState();
  assert.equal(broadcast.current.title, 'Two');
  assert.equal(onAir.pop, 'Four');
  const { length } = listener.mock.calls;
  assert.ok(length > 0);
  unsubscribe();
  wait(1);
  assert.equal(listener.mock.calls.length, length);
});

test('joins a song at the live position', async () => {
  const { radio, calls } = turnOn();
  wait(30);
  await radio.play();
  assert.equal(radio.getState().isPlaying, true);
  assert.deepEqual(calls, [['volume', 60], ['play', 'one', 30]]);
});

test('starts a song that has only just begun from the beginning', async () => {
  const { radio, calls } = turnOn();
  wait(3);
  await radio.play();
  assert.deepEqual(calls.at(-1), ['play', 'one', 0]);
});

test('loads the next song when its time comes', async () => {
  const { radio, calls } = turnOn();
  await radio.play();
  wait(100);
  assert.deepEqual(calls.at(-1), ['play', 'two', 0]);
});

test('catches up when the player falls behind', async () => {
  const { radio, calls, deck } = turnOn();
  await radio.play();
  deck.time = 2;
  wait(14);
  assert.equal(calls.filter(([name]) => name === 'seek').length, 0);
  wait(1);
  assert.deepEqual(calls.at(-1), ['seek', 15]);
});

test('waits for a pause in tuning before it loads a station', async () => {
  const { radio, calls } = turnOn();
  await radio.play();
  calls.length = 0;
  radio.selectStation('pop');
  mock.timers.tick(100);
  radio.selectStation('talk');
  mock.timers.tick(249);
  assert.deepEqual(calls, []);
  mock.timers.tick(1);
  assert.deepEqual(calls, [['play', 'show', 0]]);
});

test('turns on when a station is picked, even the current one', async () => {
  const { radio, calls } = turnOn();
  radio.selectStation('rock');
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(radio.getState().isPlaying, true);
  assert.deepEqual(calls.at(-1), ['play', 'one', 0]);
});

test('steps to the station next to this one', () => {
  const { radio } = turnOn();
  radio.step(-1);
  assert.equal(radio.getState().station.id, 'talk');
  radio.step(1);
  assert.equal(radio.getState().station.id, 'rock');
});

test('stops on pause and does not load the station that was being tuned', async () => {
  const { radio, calls } = turnOn();
  await radio.play();
  radio.selectStation('pop');
  radio.pause();
  wait(1);
  assert.equal(radio.getState().isPlaying, false);
  assert.deepEqual(calls.at(-1), ['stop']);
});

test('holds the display while the listener drags, then carries on from there', async () => {
  const { radio, calls } = turnOn();
  await radio.play();
  radio.scrub(70);
  wait(40);
  assert.equal(radio.getState().position, 70);
  radio.finishScrub();
  assert.equal(radio.getState().position, 70);
  assert.equal(radio.getState().isLive, false);
  assert.deepEqual(calls.at(-1), ['seek', 70]);
  wait(5);
  assert.equal(radio.getState().position, 75);
  radio.goLive();
  assert.equal(radio.getState().position, 45);
  assert.equal(radio.getState().isLive, true);
});

test('ignores the end of a drag that never started', async () => {
  const { radio, calls } = turnOn();
  await radio.play();
  calls.length = 0;
  radio.finishScrub();
  assert.deepEqual(calls, []);
});

test('switches between the song and the video at the same moment', async () => {
  const { radio, calls } = turnOn();
  wait(40);
  await radio.play();
  radio.changeVersion('video');
  assert.deepEqual(calls.at(-1), ['play', 'one-video', 40]);
  assert.equal(radio.getState().version, 'video');
  assert.equal(radio.getState().isLive, true);
});

test('remembers the station, volume and version for the next visit', () => {
  const { radio } = turnOn();
  radio.selectStation('pop');
  radio.changeVolume(25);
  radio.changeVersion('video');
  stop();
  const { station, volume, version } = turnOn().radio.getState();
  assert.deepEqual([station.id, volume, version], ['pop', 25, 'video']);
  assert.deepEqual(JSON.parse(saved.get('gta-6-radio') ?? ''), { stationId: 'pop', volume: 25, version: 'video' });
});

test('falls back to the defaults when the saved settings make no sense', () => {
  saved.set('gta-6-radio', JSON.stringify({ stationId: 'gone', volume: 900, version: 'tape' }));
  const { station, volume, version } = turnOn().radio.getState();
  assert.deepEqual([station.id, volume, version], ['rock', 100, 'song']);
});

test('adds up listening time only while the player plays', async () => {
  const { radio, deck } = turnOn();
  wait(10);
  assert.equal(radio.getState().statistics.stations.rock, undefined);
  await radio.play();
  wait(20);
  deck.isPlaying = false;
  wait(20);
  assert.equal(radio.getState().statistics.stations.rock, 20 * second);
  assert.equal(JSON.parse(saved.get('gta-6-radio-statistics') ?? '').stations.rock, 20 * second);
});

test('keeps the statistics that were already saved', async () => {
  saved.set('gta-6-radio-statistics', JSON.stringify({ since: 1, songs: { '["One","Band"]': 5000 }, stations: { rock: 5000 } }));
  const { radio } = turnOn();
  assert.equal(radio.getState().statistics.stations.rock, 5000);
  await radio.play();
  wait(1);
  assert.equal(radio.getState().statistics.songs['["One","Band"]'], 6000);
  assert.equal(radio.getState().statistics.since, 1);
});

test('stays on when one song of several is not available', async () => {
  const { radio, events } = turnOn();
  await radio.play();
  events.onError?.(150);
  assert.equal(radio.getState().isPlaying, true);
  assert.match(radio.getState().message, /does not allow "One"/);
});

test('turns off when the only recording of a station is not available', async () => {
  const { radio, events } = turnOn();
  radio.selectStation('talk');
  await Promise.resolve();
  await Promise.resolve();
  events.onError?.(100);
  assert.equal(radio.getState().isPlaying, false);
  assert.match(radio.getState().message, /Talk FM/);
});

test('says so when the browser blocks the sound', async () => {
  const { radio, events } = turnOn();
  await radio.play();
  events.onBlocked?.();
  assert.equal(radio.getState().isPlaying, false);
  assert.match(radio.getState().message, /blocked the sound/);
});

test('says so when YouTube cannot be reached', async () => {
  const { radio } = turnOn({ isReachable: false });
  await radio.play();
  assert.equal(radio.getState().isPlaying, false);
  assert.match(radio.getState().message, /could not be reached/);
});
