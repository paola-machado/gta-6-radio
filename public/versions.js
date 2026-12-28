import { getBroadcast } from './schedule.js';

const alignedWithin = 1;

function getTrackVersion(track, version) {
  if (version !== 'video' || !track.video) return track;
  return { ...track, ...track.video, song: { videoId: track.videoId, duration: track.duration } };
}

export function getStationVersion(station, version) {
  return { ...station, tracks: station.tracks.map((track) => getTrackVersion(track, version)) };
}

export function getVersionIds({ videoId, song, video }) {
  return [...new Set([videoId, song?.videoId, video?.videoId])].filter(Boolean);
}

export function alignDelay(from, to, now, delay) {
  const { index, elapsed } = getBroadcast(from, now - delay);
  const position = elapsed < to.tracks[index].duration ? elapsed : 0;
  const offset = to.tracks.slice(0, index).reduce((total, { duration }) => total + duration, 0);
  return now - (offset + position) * 1000;
}

export function isAligned(broadcast, live) {
  return broadcast.index === live.index && Math.abs(broadcast.elapsed - live.elapsed) < alignedWithin;
}
