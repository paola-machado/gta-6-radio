import { getBroadcast, type Broadcast, type Playlist } from './schedule.ts';
import type { Recording, Track } from './stations.ts';

export type Version = 'song' | 'video';

export interface PlayableTrack extends Track {
  song?: Recording;
}

type Timed = Pick<Recording, 'duration'>;
type Moment = Pick<Broadcast<Timed>, 'index' | 'elapsed'>;

const alignedWithin = 1;

function getTrackVersion(track: Track, version: Version): PlayableTrack {
  if (version !== 'video' || !track.video) return track;
  return { ...track, ...track.video, song: { videoId: track.videoId, duration: track.duration } };
}

export function getStationVersion<T extends { tracks: Track[] }>(station: T, version: Version) {
  return { ...station, tracks: station.tracks.map((track) => getTrackVersion(track, version)) };
}

export function getVersionIds({ videoId, song, video }: Pick<PlayableTrack, 'videoId' | 'song' | 'video'>) {
  return [...new Set([videoId, song?.videoId, video?.videoId])].filter((id) => id !== undefined);
}

export function alignDelay(from: Playlist<Timed>, to: Playlist<Timed>, now: number, delay: number) {
  const { index, elapsed } = getBroadcast(from, now - delay);
  const position = elapsed < to.tracks[index].duration ? elapsed : 0;
  const offset = to.tracks.slice(0, index).reduce((total, { duration }) => total + duration, 0);
  return now - (offset + position) * 1000;
}

export function isAligned(broadcast: Moment, live: Moment) {
  return broadcast.index === live.index && Math.abs(broadcast.elapsed - live.elapsed) < alignedWithin;
}
