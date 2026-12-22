export const sparkOffsets = [-1, -9, 9, 1] as const;

export function sparkNeighbor(cell: number, direction: number) {
  if (
    direction < 0 ||
    direction > 3 ||
    (direction === 0 && cell % 9 === 0) ||
    (direction === 3 && cell % 9 === 8) ||
    (direction === 1 && cell < 9) ||
    (direction === 2 && cell >= 72)
  )
    return -1;
  return cell + sparkOffsets[direction];
}

export function sparkRays(
  walls: Uint8Array,
  cell: number,
  range: number,
  visit: (tile: number) => void,
) {
  visit(cell);
  for (let direction = 0; direction < 4; direction++) {
    let tile = cell;
    for (let length = 0; length < range; length++) {
      tile = sparkNeighbor(tile, direction);
      if (tile < 0 || walls[tile] === 1) break;
      const stopsRay = walls[tile] === 2;
      visit(tile);
      if (stopsRay) break;
    }
  }
}
