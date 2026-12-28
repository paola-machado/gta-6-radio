const pointerShare = 0.5;

export function getView(pointer, { width, height }, stationPosition) {
  const pointerX = (pointer.x / width) * 2 - 1;
  const stationX = stationPosition * 2 - 1;
  return {
    x: pointerX * pointerShare + stationX * (1 - pointerShare),
    y: (pointer.y / height) * 2 - 1,
  };
}
