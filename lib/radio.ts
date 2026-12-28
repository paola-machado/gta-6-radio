import type { Player, PlayerEvents } from './player.ts';
import { getBroadcast, getDelay, type Broadcast } from './schedule.ts';
import { loadSettings, saveSettings } from './settings.ts';
import type { Station, Track } from './stations.ts';
import { addListening, loadStatistics, saveStatistics, type Statistics } from './statistics.ts';
import { getNeighbor } from './tuning.ts';
import { alignDelay, getStationVersion, isAligned, type PlayableTrack, type Version } from './versions.ts';

const tickInterval = 1000;
const maxDrift = 5;
const syncInterval = 15_000;
const tuneDelay = 250;
const longestGap = 5000;
const unavailableCodes = [100, 101, 150];

export interface RadioState {
  station: Station;
  version: Version;
  volume: number;
  isPlaying: boolean;
  isLive: boolean;
  broadcast: Broadcast<PlayableTrack>;
  position: number;
  onAir: Record<string, string>;
  statistics: Statistics;
  announcement: string;
  message: string;
}

interface RadioOptions {
  stations: readonly Station[];
  defaultStationId: string;
  createPlayer: (screen: HTMLElement, events: PlayerEvents) => Promise<Player>;
}

export type Radio = ReturnType<typeof createRadio>;

const describeTrack = ({ title, artist }: Track) => (artist ? `${title} by ${artist}` : title);

export function createRadio({ stations, defaultStationId, createPlayer }: RadioOptions) {
  const listeners = new Set<() => void>();
  let state = createInitialState();
  let tuned = getStationVersion(state.station, state.version);
  let delay = getLiveDelay();
  let screen: HTMLElement | null = null;
  let playerPromise: Promise<Player> | undefined;
  let player: Player | undefined;
  let loadedAiring: string | undefined;
  let announcedAiring: string | undefined;
  let scrubbedStart: number | undefined;
  let tuneTimer: ReturnType<typeof setTimeout> | undefined;
  let lastSync = 0;
  let lastRecord = Date.now();

  function getStation(id: unknown) {
    return stations.find((station) => station.id === id);
  }

  function createInitialState(): RadioState {
    const saved = loadSettings();
    const station = getStation(saved.stationId) ?? getStation(defaultStationId);
    if (!station) throw new Error(`There is no station with the id ${defaultStationId}`);
    return {
      station,
      version: saved.version === 'video' ? 'video' : 'song',
      volume: typeof saved.volume === 'number' ? Math.min(100, Math.max(0, saved.volume)) : 60,
      isPlaying: false,
      isLive: true,
      broadcast: getBroadcast(station, Date.now()),
      position: 0,
      onAir: {},
      statistics: loadStatistics(),
      announcement: '',
      message: '',
    };
  }

  function update(changes: Partial<RadioState>) {
    state = { ...state, ...changes };
    for (const listener of listeners) listener();
  }

  function getLiveDelay() {
    return state.version === 'song' ? 0 : alignDelay(state.station, tuned, Date.now(), 0);
  }

  const getCurrentBroadcast = () => getBroadcast(tuned, Date.now() - delay);
  const getAiring = ({ startsAt, current }: Broadcast<PlayableTrack>) =>
    `${state.station.id}-${current.videoId}-${startsAt}`;

  function save() {
    const { station, volume, version } = state;
    saveSettings({ stationId: station.id, volume, version });
  }

  function refresh() {
    if (scrubbedStart !== undefined) return;
    const { station } = state;
    const now = Date.now();
    const broadcast = getCurrentBroadcast();
    const airing = getAiring(broadcast);
    const isNewAiring = airing !== announcedAiring;
    announcedAiring = airing;
    update({
      broadcast,
      position: broadcast.elapsed,
      isLive: isAligned(broadcast, getBroadcast(station, now)),
      onAir: Object.fromEntries(
        stations.map((other) => [
          other.id,
          (other === station ? broadcast : getBroadcast(other, now)).current.title,
        ]),
      ),
      ...(isNewAiring && { announcement: `${station.name}. ${describeTrack(broadcast.current)}.` }),
    });
  }

  function tune(station: Station) {
    state = { ...state, station };
    tuned = getStationVersion(station, state.version);
    delay = getLiveDelay();
  }

  function playLive() {
    if (!state.isPlaying || !player) return;
    clearTimeout(tuneTimer);
    showMessage();
    lastSync = Date.now();
    const broadcast = getCurrentBroadcast();
    const { current, elapsed } = broadcast;
    loadedAiring = getAiring(broadcast);
    player.play(current.videoId, elapsed > maxDrift ? elapsed : 0);
  }

  function keepLive() {
    if (!state.isPlaying || !player || scrubbedStart !== undefined) return;
    const now = Date.now();
    const broadcast = getCurrentBroadcast();
    if (getAiring(broadcast) !== loadedAiring) {
      playLive();
      return;
    }
    if (!player.isPlaying() || now - lastSync < syncInterval) return;
    if (Math.abs(broadcast.elapsed - player.getTime()) > maxDrift) {
      lastSync = now;
      player.seek(broadcast.elapsed);
    }
  }

  function recordListening() {
    const now = Date.now();
    const milliseconds = Math.min(now - lastRecord, longestGap);
    lastRecord = now;
    if (!state.isPlaying || !player?.isPlaying() || milliseconds <= 0) return;
    const { station } = state;
    const track = getCurrentBroadcast().current;
    const statistics = addListening(loadStatistics(), { station, track, milliseconds, now });
    saveStatistics(statistics);
    update({ statistics });
  }

  function handleError(code: number) {
    const { station } = state;
    const { title } = getCurrentBroadcast().current;
    const isUnavailable = unavailableCodes.includes(code);
    if (isUnavailable && station.tracks.length > 1) {
      showMessage(`YouTube does not allow "${title}" here. The next song starts when its time is up.`);
      return;
    }
    update({
      isPlaying: false,
      message: isUnavailable
        ? `YouTube no longer allows ${station.name} to play here. Choose another station.`
        : `YouTube could not play "${title}" (error ${code}). Press Play to try again.`,
    });
  }

  function handleBlocked() {
    update({ isPlaying: false, message: 'Your browser blocked the sound. Press Play again.' });
  }

  function loadPlayer() {
    if (!screen) throw new Error('The radio has no screen to play on');
    return createPlayer(screen, { onPause: pause, onError: handleError, onBlocked: handleBlocked });
  }

  function moveTo(newDelay: number) {
    delay = newDelay;
    refresh();
    if (!state.isPlaying || !player) return;
    const broadcast = getCurrentBroadcast();
    if (getAiring(broadcast) === loadedAiring) {
      lastSync = Date.now();
      player.seek(broadcast.elapsed);
    } else {
      playLive();
    }
  }

  function start() {
    lastRecord = Date.now();
    refresh();
    const timer = setInterval(() => {
      refresh();
      recordListening();
      keepLive();
    }, tickInterval);
    return () => {
      clearInterval(timer);
      clearTimeout(tuneTimer);
    };
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  }

  function setScreen(element: HTMLElement | null) {
    screen = element;
  }

  function announce(announcement: string) {
    update({ announcement });
  }

  function showMessage(message = '') {
    if (message !== state.message) update({ message });
  }

  async function play() {
    update({ isPlaying: true, message: '' });
    try {
      playerPromise ??= loadPlayer();
      player = await playerPromise;
      player.setVolume(state.volume);
      playLive();
    } catch {
      playerPromise = undefined;
      update({
        isPlaying: false,
        message: 'YouTube could not be reached. Check your connection and press Play again.',
      });
    }
  }

  function pause() {
    clearTimeout(tuneTimer);
    update({ isPlaying: false });
    player?.stop();
  }

  function selectStation(id: string) {
    const station = getStation(id);
    if (!station || (state.isPlaying && station === state.station)) return;
    scrubbedStart = undefined;
    if (station !== state.station) tune(station);
    lastSync = Date.now();
    showMessage();
    refresh();
    save();
    clearTimeout(tuneTimer);
    if (state.isPlaying) tuneTimer = setTimeout(playLive, tuneDelay);
    else play();
  }

  function step(distance: number) {
    selectStation(getNeighbor(stations, state.station.id, distance).id);
  }

  function scrub(position: number) {
    scrubbedStart ??= getCurrentBroadcast().startsAt;
    update({ position });
  }

  function finishScrub() {
    if (scrubbedStart === undefined) return;
    const newDelay = getDelay(Date.now(), scrubbedStart, state.position);
    scrubbedStart = undefined;
    moveTo(newDelay);
  }

  function goLive() {
    moveTo(getLiveDelay());
  }

  function changeVersion(version: Version) {
    if (version === state.version) return;
    scrubbedStart = undefined;
    const previous = tuned;
    tuned = getStationVersion(state.station, version);
    delay = alignDelay(previous, tuned, Date.now(), delay);
    update({ version });
    save();
    refresh();
    playLive();
  }

  function changeVolume(volume: number) {
    update({ volume });
    player?.setVolume(volume);
    save();
  }

  function reloadStatistics() {
    update({ statistics: loadStatistics() });
  }

  refresh();

  return {
    getState: () => state,
    subscribe,
    start,
    setScreen,
    announce,
    showMessage,
    play,
    pause,
    selectStation,
    step,
    scrub,
    finishScrub,
    goLive,
    changeVersion,
    changeVolume,
    reloadStatistics,
  };
}
