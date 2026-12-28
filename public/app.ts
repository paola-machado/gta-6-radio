import { createPlayer, type Player } from './player.ts';
import { createPlaylistButton } from './playlist-button.ts';
import { getBroadcast, getDelay, type Broadcast } from './schedule.ts';
import { loadSettings, saveSettings } from './settings.ts';
import { defaultStationId, stations, type Station, type Track } from './stations.ts';
import { createStatisticsPanel } from './statistics-panel.ts';
import { getNeighbor } from './tuning.ts';
import { alignDelay, getStationVersion, isAligned, type PlayableTrack, type Version } from './versions.ts';

const maxDrift = 5;
const syncInterval = 15_000;
const tuneDelay = 250;
const unavailableCodes = [100, 101, 150];

function getElement(id: string) {
  const element = document.getElementById(id);
  if (!element) throw new Error(`The page has no element with the id ${id}`);
  return element;
}

function getInput(id: string) {
  const element = getElement(id);
  if (!(element instanceof HTMLInputElement)) throw new Error(`The element with the id ${id} is not an input`);
  return element;
}

function getStation(id: string) {
  const found = stations.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`There is no station with the id ${id}`);
  return found;
}

function checkInput(selector: string) {
  const input = document.querySelector<HTMLInputElement>(selector);
  if (input) input.checked = true;
}

const presetList = getElement('presets');
const positionInput = getInput('position');
const remaining = getElement('remaining');
const stationGenre = getElement('station-genre');
const stationName = getElement('station-name');
const trackTitle = getElement('track-title');
const trackArtist = getElement('track-artist');
const announcement = getElement('announcement');
const versionSwitch = getElement('versions');
const liveButton = getElement('live');
const message = getElement('message');
const playlistToggle = getElement('playlist');
const playlistLabel = getElement('playlist-label');
const menuButton = getElement('menu-button');
const stationList = getElement('stations');
const statisticsSection = getElement('statistics');
const statisticsSummary = getElement('statistics-summary');
const rankings = getElement('rankings');
const topSongs = getElement('top-songs');
const topStations = getElement('top-stations');
const topArtists = getElement('top-artists');
const playLabel = getElement('play-label');
const playerElement = getElement('player');
const volumeValue = getElement('volume-value');
const volumeInput = getInput('volume');
const playButton = getElement('play');
const backButton = getElement('back');
const nextButton = getElement('next');
const scene = getElement('scene');

const saved = loadSettings();
let station = stations.find(({ id }) => id === saved.stationId) ?? getStation(defaultStationId);
let volume = typeof saved.volume === 'number' ? Math.min(100, Math.max(0, saved.volume)) : 60;
let version: Version = saved.version === 'video' ? 'video' : 'song';
let tuned: Station & { tracks: PlayableTrack[] };
let isPlaying = false;
let playerPromise: Promise<Player> | undefined;
let player: Player | undefined;
let lastSync = 0;
let loadedAiring: string | undefined;
let delay = 0;
let scrubbedStart: number | undefined;
let tuneTimer: ReturnType<typeof setTimeout> | undefined;
let shownTrack: string | undefined;

const describeTrack = (track: Track) =>
  track.artist ? `${track.title} by ${track.artist}` : track.title;

function formatDuration(seconds: number) {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

const getCurrentBroadcast = () => getBroadcast(tuned, Date.now() - delay);
const getAiring = ({ startsAt, current }: Broadcast<PlayableTrack>) =>
  `${station.id}-${current.videoId}-${startsAt}`;
const getLiveDelay = () => (version === 'song' ? 0 : alignDelay(station, tuned, Date.now(), 0));
const save = () => saveSettings({ stationId: station.id, volume, version });

function setText(element: HTMLElement, text: string) {
  if (element.textContent !== text) element.textContent = text;
}

function createElement<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function renderFill(range: HTMLInputElement) {
  range.style.setProperty('--fill', `${(range.valueAsNumber / Number(range.max)) * 100}%`);
}

function buildPresets() {
  for (const { id, name, channel, genre, color } of stations) {
    const preset = createElement('label', 'preset');
    preset.style.setProperty('--own-color', color);
    const input = createElement('input', 'preset-input');
    input.type = 'radio';
    input.name = 'station';
    input.value = id;
    input.checked = id === station.id;
    const onAir = createElement('span', 'preset-track');
    onAir.id = `on-air-${id}`;
    input.setAttribute('aria-describedby', onAir.id);
    const heading = createElement('span', 'preset-name', name);
    const label = createElement('span', 'preset-label');
    label.id = `label-${id}`;
    label.append(
      createElement('span', 'preset-channel', String(channel)),
      ' ',
      heading,
      ' ',
      createElement('span', 'preset-genre', genre),
    );
    input.setAttribute('aria-labelledby', label.id);
    preset.append(input, label, onAir);
    presetList.append(preset);
  }
}

function renderPosition(position: number, duration: number) {
  renderFill(positionInput);
  positionInput.setAttribute(
    'aria-valuetext',
    `${formatDuration(position)} of ${formatDuration(duration)}`,
  );
  setText(remaining, `${formatDuration(duration - position)} left`);
}

function render() {
  if (scrubbedStart !== undefined) return;
  const broadcast = getCurrentBroadcast();
  const { current, elapsed } = broadcast;
  const trackKey = getAiring(broadcast);

  if (trackKey !== shownTrack) {
    shownTrack = trackKey;
    document.documentElement.style.setProperty('--station', station.color);
    setText(stationGenre, `${station.genre}, channel ${station.channel}`);
    setText(stationName, station.name);
    positionInput.max = String(current.duration);
    setText(trackTitle, current.title);
    setText(trackArtist, current.artist ?? '');
    setText(announcement, `${station.name}. ${describeTrack(current)}.`);
    versionSwitch.hidden = !current.video;
    document.title = `${current.title}, ${station.name}`;
  }

  positionInput.value = String(elapsed);
  renderPosition(elapsed, current.duration);
  liveButton.hidden = isAligned(broadcast, getBroadcast(station, Date.now()));
  playlistButton.render();

  for (const preset of stations) {
    const onAir = preset === station ? broadcast : getBroadcast(preset, Date.now());
    setText(getElement(`on-air-${preset.id}`), onAir.current.title);
  }
}

function showMessage(text = '') {
  setText(message, text);
}

const playlistButton = createPlaylistButton({
  button: playlistToggle,
  label: playlistLabel,
  getTrack: () => getCurrentBroadcast().current,
  announce: (text) => setText(announcement, text),
  showMessage,
});

const statisticsPanel = createStatisticsPanel({
  stations,
  button: menuButton,
  stationList,
  panel: statisticsSection,
  summary: statisticsSummary,
  rankings,
  lists: { songs: topSongs, stations: topStations, artists: topArtists },
});

function getListening() {
  if (!isPlaying || !player?.isPlaying()) return undefined;
  return { station, track: getCurrentBroadcast().current };
}

function setPlaying(value: boolean) {
  isPlaying = value;
  document.body.classList.toggle('is-playing', isPlaying);
  setText(playLabel, isPlaying ? 'Pause' : 'Play');
}

function playLive() {
  if (!isPlaying || !player) return;
  clearTimeout(tuneTimer);
  showMessage();
  lastSync = Date.now();
  const broadcast = getCurrentBroadcast();
  const { current, elapsed } = broadcast;
  loadedAiring = getAiring(broadcast);
  player.play(current.videoId, elapsed > maxDrift ? elapsed : 0);
}

function keepLive() {
  if (!isPlaying || !player || scrubbedStart !== undefined) return;
  const now = Date.now();
  const broadcast = getCurrentBroadcast();
  const { elapsed } = broadcast;
  if (getAiring(broadcast) !== loadedAiring) {
    playLive();
    return;
  }
  if (!player.isPlaying() || now - lastSync < syncInterval) return;
  if (Math.abs(elapsed - player.getTime()) > maxDrift) {
    lastSync = now;
    player.seek(elapsed);
  }
}

function handleError(code: number) {
  const { current } = getCurrentBroadcast();
  if (unavailableCodes.includes(code) && station.tracks.length > 1) {
    showMessage(`YouTube does not allow "${current.title}" here. The next song starts when its time is up.`);
    return;
  }
  setPlaying(false);
  showMessage(
    unavailableCodes.includes(code)
      ? `YouTube no longer allows ${station.name} to play here. Choose another station.`
      : `YouTube could not play "${current.title}" (error ${code}). Press Play to try again.`,
  );
}

async function play() {
  setPlaying(true);
  showMessage();
  try {
    playerPromise ??= createPlayer({
      element: playerElement,
      onPause: pause,
      onError: handleError,
      onBlocked: () => {
        setPlaying(false);
        showMessage('Your browser blocked the sound. Press Play again.');
      },
    });
    player = await playerPromise;
    player.setVolume(volume);
    playLive();
  } catch {
    playerPromise = undefined;
    setPlaying(false);
    showMessage('YouTube could not be reached. Check your connection and press Play again.');
  }
}

function pause() {
  clearTimeout(tuneTimer);
  setPlaying(false);
  player?.stop();
}

function tune(id: string) {
  station = getStation(id);
  tuned = getStationVersion(station, version);
  delay = getLiveDelay();
}

function selectStation(id: string) {
  if (isPlaying && id === station.id) return;
  scrubbedStart = undefined;
  if (id !== station.id) tune(id);
  checkInput(`.preset-input[value="${id}"]`);
  lastSync = Date.now();
  showMessage();
  render();
  save();
  clearTimeout(tuneTimer);
  if (isPlaying) tuneTimer = setTimeout(playLive, tuneDelay);
  else play();
}

function moveTo(newDelay: number) {
  delay = newDelay;
  render();
  if (!isPlaying || !player) return;
  const broadcast = getCurrentBroadcast();
  if (getAiring(broadcast) === loadedAiring) {
    lastSync = Date.now();
    player.seek(broadcast.elapsed);
  } else {
    playLive();
  }
}

function scrub() {
  scrubbedStart ??= getCurrentBroadcast().startsAt;
  renderPosition(positionInput.valueAsNumber, Number(positionInput.max));
}

function finishScrub() {
  if (scrubbedStart === undefined) return;
  const newDelay = getDelay(Date.now(), scrubbedStart, positionInput.valueAsNumber);
  scrubbedStart = undefined;
  moveTo(newDelay);
}

function goLive() {
  positionInput.focus();
  moveTo(getLiveDelay());
}

function changeVersion(value: Version) {
  if (value === version) return;
  scrubbedStart = undefined;
  version = value;
  const previous = tuned;
  tuned = getStationVersion(station, version);
  delay = alignDelay(previous, tuned, Date.now(), delay);
  save();
  render();
  playLive();
}

function changeVolume(value: number) {
  volume = value;
  setText(volumeValue, `${volume}%`);
  renderFill(volumeInput);
  player?.setVolume(volume);
  save();
}

tune(station.id);
buildPresets();
checkInput(`[name="version"][value="${version}"]`);
volumeInput.value = String(volume);
setText(volumeValue, `${volume}%`);
renderFill(volumeInput);
render();

playButton.addEventListener('click', () => (isPlaying ? pause() : play()));
backButton.addEventListener('click', () => selectStation(getNeighbor(stations, station.id, -1).id));
nextButton.addEventListener('click', () => selectStation(getNeighbor(stations, station.id, 1).id));
presetList.addEventListener('click', ({ target }) => {
  if (target instanceof HTMLInputElement) selectStation(target.value);
});
versionSwitch.addEventListener('change', ({ target }) => {
  if (target instanceof HTMLInputElement) changeVersion(target.value === 'video' ? 'video' : 'song');
});
positionInput.addEventListener('input', scrub);
for (const type of ['change', 'pointerup', 'pointercancel', 'blur']) {
  positionInput.addEventListener(type, finishScrub);
}
liveButton.addEventListener('click', goLive);
volumeInput.addEventListener('input', () => changeVolume(volumeInput.valueAsNumber));

Object.assign(new Image(), { src: 'palm.png' }).decode()
  .catch(() => scene.classList.add('is-drawn'));

setInterval(() => {
  render();
  statisticsPanel.record(getListening());
  keepLive();
}, 1000);
