const storageKey = 'gta-6-radio-statistics';
const rankingLength = 5;

const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

const createStatistics = () => ({ songs: {}, stations: {} });

export function loadStatistics(browser = globalThis) {
  try {
    const saved = JSON.parse(browser.localStorage.getItem(storageKey));
    if (isRecord(saved?.songs) && isRecord(saved.stations)) return saved;
    return createStatistics();
  } catch {
    return createStatistics();
  }
}

export function saveStatistics(statistics, browser = globalThis) {
  try {
    browser.localStorage.setItem(storageKey, JSON.stringify(statistics));
  } catch {
    return;
  }
}

const addTime = (times, key, milliseconds) => ({ ...times, [key]: (times[key] ?? 0) + milliseconds });

export function addListening({ since, songs, stations }, { station, track, milliseconds, now }) {
  const isTalk = station.tracks.length === 1;
  return {
    since: since ?? now,
    songs: isTalk ? songs : addTime(songs, JSON.stringify([track.title, track.artist]), milliseconds),
    stations: addTime(stations, station.id, milliseconds),
  };
}

const rank = (entries) => entries.toSorted((a, b) => b.time - a.time).slice(0, rankingLength);

export function summarize(statistics, stations) {
  const songs = Object.entries(statistics.songs).map(([key, time]) => {
    const [name, artist] = JSON.parse(key);
    return { name, artist, time };
  });
  const artists = songs.reduce((times, { artist, time }) => addTime(times, artist, time), {});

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

export function formatListening(milliseconds) {
  const minutes = Math.floor(milliseconds / 60_000);
  if (minutes < 1) return 'under 1 min';
  const parts = [[Math.floor(minutes / 60), 'h'], [minutes % 60, 'min']];
  return parts.filter(([amount]) => amount > 0).map((part) => part.join(' ')).join(' ');
}
