import { createPlayer } from './player.js';
import { createPlaylistButton } from './playlist-button.js';
import { getBroadcast, getDelay } from './schedule.js';
import { loadSettings, saveSettings } from './settings.js';
import { defaultStationId, stations } from './stations.js';
import { createStatisticsPanel } from './statistics-panel.js';
import { getNeighbor } from './tuning.js';
import { alignDelay, getStationVersion, isAligned } from './versions.js';

const maxDrift = 5;
const syncInterval = 15_000;
const tuneDelay = 250;
const unavailableCodes = [100, 101, 150];

const $ = (id) => document.getElementById(id);

const saved = loadSettings();
let station =
  stations.find(({ id }) => id === saved.stationId) ??
  stations.find(({ id }) => id === defaultStationId);
let volume = Number.isFinite(saved.volume) ? Math.min(100, Math.max(0, saved.volume)) : 60;
let version = saved.version === 'video' ? 'video' : 'song';
let tuned;
let isPlaying = false;
let playerPromise;
let player;
let lastSync = 0;
let loadedAiring;
let delay = 0;
let scrubbedStart;
let tuneTimer;
let shownTrack;

const describeTrack = (track) =>
  track.artist ? `${track.title} by ${track.artist}` : track.title;

function formatDuration(seconds) {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

const getCurrentBroadcast = () => getBroadcast(tuned, Date.now() - delay);
const getAiring = ({ startsAt, current }) => `${station.id}-${current.videoId}-${startsAt}`;
const getLiveDelay = () => (version === 'song' ? 0 : alignDelay(station, tuned, Date.now(), 0));
const save = () => saveSettings({ stationId: station.id, volume, version });

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function createElement(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function renderFill(range) {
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
      createElement('span', 'preset-channel', channel),
      ' ',
      heading,
      ' ',
      createElement('span', 'preset-genre', genre),
    );
    input.setAttribute('aria-labelledby', label.id);
    preset.append(input, label, onAir);
    $('presets').append(preset);
  }
}

function renderPosition(position, duration) {
  renderFill($('position'));
  $('position').setAttribute(
    'aria-valuetext',
    `${formatDuration(position)} of ${formatDuration(duration)}`,
  );
  setText($('remaining'), `${formatDuration(duration - position)} left`);
}

function render() {
  if (scrubbedStart !== undefined) return;
  const broadcast = getCurrentBroadcast();
  const { current, elapsed } = broadcast;
  const trackKey = getAiring(broadcast);

  if (trackKey !== shownTrack) {
    shownTrack = trackKey;
    document.documentElement.style.setProperty('--station', station.color);
    setText($('station-genre'), `${station.genre}, channel ${station.channel}`);
    setText($('station-name'), station.name);
    $('position').max = current.duration;
    setText($('track-title'), current.title);
    setText($('track-artist'), current.artist ?? '');
    setText($('announcement'), `${station.name}. ${describeTrack(current)}.`);
    $('versions').hidden = !current.video;
    document.title = `${current.title}, ${station.name}`;
  }

  $('position').value = elapsed;
  renderPosition(elapsed, current.duration);
  $('live').hidden = isAligned(broadcast, getBroadcast(station, Date.now()));
  playlistButton.render();

  for (const preset of stations) {
    const onAir = preset === station ? broadcast : getBroadcast(preset, Date.now());
    setText($(`on-air-${preset.id}`), onAir.current.title);
  }
}

function showMessage(text = '') {
  setText($('message'), text);
}

const playlistButton = createPlaylistButton({
  button: $('playlist'),
  label: $('playlist-label'),
  getTrack: () => getCurrentBroadcast().current,
  announce: (text) => setText($('announcement'), text),
  showMessage,
});

const statisticsPanel = createStatisticsPanel({
  stations,
  button: $('menu-button'),
  stationList: $('stations'),
  panel: $('statistics'),
  summary: $('statistics-summary'),
  rankings: $('rankings'),
  lists: { songs: $('top-songs'), stations: $('top-stations'), artists: $('top-artists') },
});

function getListening() {
  if (!isPlaying || !player?.isPlaying()) return undefined;
  return { station, track: getCurrentBroadcast().current };
}

function setPlaying(value) {
  isPlaying = value;
  document.body.classList.toggle('is-playing', isPlaying);
  setText($('play-label'), isPlaying ? 'Pause' : 'Play');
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

function handleError(code) {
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
      element: $('player'),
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

function tune(id) {
  station = stations.find((candidate) => candidate.id === id);
  tuned = getStationVersion(station, version);
  delay = getLiveDelay();
}

function selectStation(id) {
  if (isPlaying && id === station.id) return;
  scrubbedStart = undefined;
  if (id !== station.id) tune(id);
  document.querySelector(`.preset-input[value="${id}"]`).checked = true;
  lastSync = Date.now();
  showMessage();
  render();
  save();
  clearTimeout(tuneTimer);
  if (isPlaying) tuneTimer = setTimeout(playLive, tuneDelay);
  else play();
}

function moveTo(newDelay) {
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
  renderPosition($('position').valueAsNumber, Number($('position').max));
}

function finishScrub() {
  if (scrubbedStart === undefined) return;
  const newDelay = getDelay(Date.now(), scrubbedStart, $('position').valueAsNumber);
  scrubbedStart = undefined;
  moveTo(newDelay);
}

function goLive() {
  $('position').focus();
  moveTo(getLiveDelay());
}

function changeVersion(value) {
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

function changeVolume(value) {
  volume = value;
  setText($('volume-value'), `${volume}%`);
  renderFill($('volume'));
  player?.setVolume(volume);
  save();
}

tune(station.id);
buildPresets();
document.querySelector(`[name="version"][value="${version}"]`).checked = true;
$('volume').value = volume;
setText($('volume-value'), `${volume}%`);
renderFill($('volume'));
render();

$('play').addEventListener('click', () => (isPlaying ? pause() : play()));
$('back').addEventListener('click', () => selectStation(getNeighbor(stations, station.id, -1).id));
$('next').addEventListener('click', () => selectStation(getNeighbor(stations, station.id, 1).id));
$('presets').addEventListener('click', ({ target }) => {
  if (target.matches('input')) selectStation(target.value);
});
$('versions').addEventListener('change', ({ target }) => changeVersion(target.value));
$('position').addEventListener('input', scrub);
for (const type of ['change', 'pointerup', 'pointercancel', 'blur']) {
  $('position').addEventListener(type, finishScrub);
}
$('live').addEventListener('click', goLive);
$('volume').addEventListener('input', ({ target }) => changeVolume(target.valueAsNumber));

Object.assign(new Image(), { src: 'palm.png' }).decode()
  .catch(() => $('scene').classList.add('is-drawn'));

setInterval(() => {
  render();
  statisticsPanel.record(getListening());
  keepLive();
}, 1000);
