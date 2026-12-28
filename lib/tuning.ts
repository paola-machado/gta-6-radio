export function getNeighbor<T extends { id: string }>(stations: readonly T[], id: string, step: number): T {
  const index = stations.findIndex((station) => station.id === id);
  return stations[(index + step + stations.length) % stations.length];
}
