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
  let nextStart = startsAt;
  const program = [...tracks.slice(index), ...tracks.slice(0, index)].map((track) => {
    const entry = { ...track, startsAt: nextStart };
    nextStart += track.duration * 1000;
    return entry;
  });

  return { current, startsAt, elapsed, remaining: current.duration - elapsed, program };
}
