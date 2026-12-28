import type { Recording } from './stations.ts';

type Timed = Pick<Recording, 'duration'>;

export interface Playlist<T extends Timed> {
  tracks: readonly T[];
}

export interface Broadcast<T extends Timed> {
  index: number;
  current: T;
  startsAt: number;
  elapsed: number;
  remaining: number;
}

export function getBroadcast<T extends Timed>({ tracks }: Playlist<T>, now: number): Broadcast<T> {
  const loop = tracks.reduce((total, { duration }) => total + duration * 1000, 0);
  let startsAt = now - (now % loop);
  let index = 0;
  while (startsAt + tracks[index].duration * 1000 <= now) {
    startsAt += tracks[index].duration * 1000;
    index += 1;
  }

  const current = tracks[index];
  const elapsed = (now - startsAt) / 1000;

  return { index, current, startsAt, elapsed, remaining: current.duration - elapsed };
}

export function getDelay(now: number, startsAt: number, position: number) {
  return now - (startsAt + position * 1000);
}
