import { createPlayer } from './player.js';
import { getView } from './parallax.js';
import { getBroadcast } from './schedule.js';
import { loadSettings, saveSettings } from './settings.js';
import { defaultStationId, stations } from './stations.js';
import { getNeighbor } from './tuning.js';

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
let isPlaying = false;
let playerPromise;
let player;
let lastSync = 0;
let loadedStart;
let tuneTimer;
let shownTrack;
let pointer;
let viewFrame;

const describeTrack = (track) =>
  track.artist ? `${track.title} by ${track.artist}` : track.title;

function formatDuration(seconds) {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function createElement(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

const getDialShare = (channel) => (channel - 0.5) / stations.length;
const getDialPosition = (channel) => `${getDialShare(channel) * 100}%`;

function renderView() {
  viewFrame = undefined;
  const size = { width: innerWidth, height: innerHeight };
  const center = { x: size.width / 2, y: size.height / 2 };
  const view = getView(pointer ?? center, size, getDialShare(station.channel));
  $('scene').style.setProperty('--view-x', view.x);
  $('scene').style.setProperty('--view-y', view.y);
}

function buildDial() {
  for (const { channel } of stations) {
    const marker = createElement('span', 'marker');
    marker.dataset.channel = channel;
    marker.style.left = getDialPosition(channel);
    $('dial').append(marker);
  }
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

function render() {
  const now = Date.now();
  const { current, startsAt, elapsed, remaining } = getBroadcast(station, now);
  const trackKey = `${station.id}-${startsAt}`;

  if (trackKey !== shownTrack) {
    shownTrack = trackKey;
    document.documentElement.style.setProperty('--station', station.color);
    $('sun').style.left = getDialPosition(station.channel);
    $('reflection').style.left = getDialPosition(station.channel);
    for (const marker of $('dial').querySelectorAll('.marker')) {
      marker.classList.toggle('is-tuned', marker.dataset.channel === String(station.channel));
    }
    renderView();
    setText($('station-genre'), `${station.genre}, channel ${station.channel}`);
    setText($('station-name'), station.name);
    setText($('track-title'), current.title);
    setText($('track-artist'), current.artist ?? '');
    setText($('announcement'), `${station.name}. ${describeTrack(current)}.`);
    document.title = `${current.title}, ${station.name}`;
  }

  $('progress').style.transform = `scaleX(${elapsed / (elapsed + remaining)})`;
  setText($('remaining'), `${formatDuration(remaining)} left`);

  for (const preset of stations) {
    setText($(`on-air-${preset.id}`), getBroadcast(preset, now).current.title);
  }
}

function showMessage(text = '') {
  setText($('message'), text);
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
  const { current, startsAt, elapsed } = getBroadcast(station, lastSync);
  loadedStart = startsAt;
  player.play(current.videoId, elapsed > maxDrift ? elapsed : 0);
}

function keepLive() {
  if (!isPlaying || !player) return;
  const now = Date.now();
  const { startsAt, elapsed } = getBroadcast(station, now);
  if (startsAt !== loadedStart) {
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
  const { current } = getBroadcast(station, Date.now());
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

function selectStation(id) {
  if (isPlaying && id === station.id) return;
  station = stations.find((candidate) => candidate.id === id);
  document.querySelector(`.preset-input[value="${id}"]`).checked = true;
  lastSync = Date.now();
  showMessage();
  render();
  saveSettings({ stationId: station.id, volume });
  clearTimeout(tuneTimer);
  if (isPlaying) tuneTimer = setTimeout(playLive, tuneDelay);
  else play();
}

function changeVolume(value) {
  volume = value;
  setText($('volume-value'), `${volume}%`);
  player?.setVolume(volume);
  saveSettings({ stationId: station.id, volume });
}

buildDial();
buildPresets();
$('volume').value = volume;
setText($('volume-value'), `${volume}%`);
render();

$('play').addEventListener('click', () => (isPlaying ? pause() : play()));
$('back').addEventListener('click', () => selectStation(getNeighbor(stations, station.id, -1).id));
$('next').addEventListener('click', () => selectStation(getNeighbor(stations, station.id, 1).id));
$('presets').addEventListener('click', ({ target }) => {
  if (target.matches('input')) selectStation(target.value);
});
$('volume').addEventListener('input', ({ target }) => changeVolume(target.valueAsNumber));

document.addEventListener('pointermove', ({ pointerType, clientX, clientY }) => {
  if (pointerType !== 'mouse') return;
  pointer = { x: clientX, y: clientY };
  viewFrame ??= requestAnimationFrame(renderView);
});

setInterval(() => {
  render();
  keepLive();
}, 1000);
