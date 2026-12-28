import type { Station, Track } from './stations.ts';

type Times = Record<string, number>;

export interface Statistics {
  since?: number;
  songs: Times;
  stations: Times;
}

export interface RankingEntry {
  name: string;
  artist?: string;
  time: number;
}

export interface Summary {
  since: number | undefined;
  total: number;
  songs: RankingEntry[];
  stations: RankingEntry[];
  artists: RankingEntry[];
}

export interface Listening {
  station: Pick<Station, 'id' | 'tracks'>;
  track: Pick<Track, 'title' | 'artist'>;
}

interface TimedListening extends Listening {
  milliseconds: number;
  now: number;
}

interface Browser {
  localStorage: Pick<Storage, 'getItem' | 'setItem'>;
}

const storageKey = 'gta-6-radio-statistics';
const rankingLength = 5;

const isRecord = (value: unknown) => typeof value === 'object' && value !== null && !Array.isArray(value);

const createStatistics = (): Statistics => ({ songs: {}, stations: {} });

export function loadStatistics(browser: Browser = globalThis): Statistics {
  try {
    const saved = JSON.parse(browser.localStorage.getItem(storageKey) ?? 'null');
    if (isRecord(saved?.songs) && isRecord(saved.stations)) return saved;
    return createStatistics();
  } catch {
    return createStatistics();
  }
}

export function saveStatistics(statistics: Statistics, browser: Browser = globalThis) {
  try {
    browser.localStorage.setItem(storageKey, JSON.stringify(statistics));
  } catch {
    return;
  }
}

const addTime = (times: Times, key: string, milliseconds: number): Times => ({
  ...times,
  [key]: (times[key] ?? 0) + milliseconds,
});

export function addListening(
  { since, songs, stations }: Statistics,
  { station, track, milliseconds, now }: TimedListening,
): Statistics {
  const isTalk = station.tracks.length === 1;
  return {
    since: since ?? now,
    songs: isTalk ? songs : addTime(songs, JSON.stringify([track.title, track.artist]), milliseconds),
    stations: addTime(stations, station.id, milliseconds),
  };
}

const rank = (entries: RankingEntry[]) =>
  entries.toSorted((a, b) => b.time - a.time).slice(0, rankingLength);

export function summarize(statistics: Statistics, stations: Pick<Station, 'id' | 'name'>[]): Summary {
  const songs = Object.entries(statistics.songs).map(([key, time]) => {
    const [name, artist]: [string, string] = JSON.parse(key);
    return { name, artist, time };
  });
  const artists = songs.reduce<Times>((times, { artist, time }) => addTime(times, artist, time), {});

  return {
    since: statistics.since,
    total: Object.values(statistics.stations).reduce((total, time) => total + time, 0),
    songs: rank(songs),
    stations: rank(
      stations
        .filter(({ id }) => statistics.stations[id])
        .map(({ id, name }) => ({ name, time: statistics.stations[id] })),
    ),
    artists: rank(Object.entries(artists).map(([name, time]) => ({ name, time }))),
  };
}

export function formatListening(milliseconds: number) {
  const minutes = Math.floor(milliseconds / 60_000);
  if (minutes < 1) return 'under 1 min';
  const parts: [number, string][] = [[Math.floor(minutes / 60), 'h'], [minutes % 60, 'min']];
  return parts.filter(([amount]) => amount > 0).map((part) => part.join(' ')).join(' ');
}
