export function getBroadcast({ tracks }, now) {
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

export function getDelay(now, startsAt, position) {
  return now - (startsAt + position * 1000);
}
