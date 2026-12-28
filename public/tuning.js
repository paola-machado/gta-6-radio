export function getNeighbor(stations, id, step) {
  const index = stations.findIndex((station) => station.id === id);
  return stations.at((index + step) % stations.length);
}
