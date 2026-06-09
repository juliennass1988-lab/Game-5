import { BeamResult, Cell, Direction, GRID_SIZE, Point, TileType } from './types';
import { keyOf, neighbors } from './board';

const MAX_STEPS = 80;

type BeamHead = { x: number; y: number; direction: Direction };

export function delta(direction: Direction): Point {
  switch (direction) {
    case Direction.Up:
      return { x: 0, y: -1 };
    case Direction.Right:
      return { x: 1, y: 0 };
    case Direction.Down:
      return { x: 0, y: 1 };
    case Direction.Left:
      return { x: -1, y: 0 };
  }
}

function reflectSlash(direction: Direction): Direction {
  switch (direction) {
    case Direction.Up:
      return Direction.Right;
    case Direction.Right:
      return Direction.Up;
    case Direction.Down:
      return Direction.Left;
    case Direction.Left:
      return Direction.Down;
  }
}

function reflectBackslash(direction: Direction): Direction {
  switch (direction) {
    case Direction.Up:
      return Direction.Left;
    case Direction.Left:
      return Direction.Up;
    case Direction.Down:
      return Direction.Right;
    case Direction.Right:
      return Direction.Down;
  }
}

function inBounds(point: Point): boolean {
  return point.x >= 0 && point.y >= 0 && point.x < GRID_SIZE && point.y < GRID_SIZE;
}

function getCell(cells: Cell[], x: number, y: number): Cell | undefined {
  return cells.find((cell) => cell.x === x && cell.y === y);
}

export function computeBeam(cells: Cell[], prismHeart: boolean): BeamResult {
  const result: BeamResult = {
    segments: [],
    litBeacons: new Set<string>(),
    litCrystals: new Set<string>(),
    beamTiles: new Set<string>(),
    lensCount: 0,
    mirrorCount: 0
  };
  const queue: BeamHead[] = [{ x: -1, y: Math.floor(GRID_SIZE / 2), direction: Direction.Right }];
  const visited = new Set<string>();
  let steps = 0;

  while (queue.length > 0 && steps < MAX_STEPS) {
    const head = queue.shift();
    if (!head) continue;
    const move = delta(head.direction);
    const next = { x: head.x + move.x, y: head.y + move.y };
    const from = { x: head.x, y: head.y };
    steps += 1;
    if (!inBounds(next)) {
      const edge = { x: Math.max(-0.5, Math.min(GRID_SIZE - 0.5, next.x)), y: Math.max(-0.5, Math.min(GRID_SIZE - 0.5, next.y)) };
      result.segments.push({ from, to: edge });
      continue;
    }
    result.segments.push({ from, to: next });
    const visitKey = `${next.x},${next.y},${head.direction}`;
    if (visited.has(visitKey)) continue;
    visited.add(visitKey);

    const cell = getCell(cells, next.x, next.y);
    if (!cell || cell.blight) continue;
    const cellKey = keyOf(next);
    if (cell.beacon) result.litBeacons.add(cellKey);
    if (cell.crystal) result.litCrystals.add(cellKey);

    let direction = head.direction;
    if (cell.tile) {
      result.beamTiles.add(cellKey);
      const type = cell.tile.type;
      if (type === TileType.Blocker) continue;
      if (type === TileType.MirrorSlash || type === TileType.MirrorBackslash) result.mirrorCount += 1;
      if (type === TileType.Lens) result.lensCount += 1;
      if (type === TileType.Prism) {
        const crystalNeighbors = neighbors(next, prismHeart);
        for (const neighbor of crystalNeighbors) {
          const nCell = getCell(cells, neighbor.x, neighbor.y);
          if (nCell?.crystal) result.litCrystals.add(keyOf(neighbor));
          if (prismHeart && nCell?.beacon) result.litBeacons.add(keyOf(neighbor));
        }
      }
      if (type === TileType.MirrorSlash) direction = reflectSlash(head.direction);
      if (type === TileType.MirrorBackslash) direction = reflectBackslash(head.direction);
      if (type === TileType.SplitterHorizontal && (head.direction === Direction.Left || head.direction === Direction.Right)) {
        queue.push({ x: next.x, y: next.y, direction: Direction.Up }, { x: next.x, y: next.y, direction: Direction.Down });
        continue;
      }
      if (type === TileType.SplitterVertical && (head.direction === Direction.Up || head.direction === Direction.Down)) {
        queue.push({ x: next.x, y: next.y, direction: Direction.Left }, { x: next.x, y: next.y, direction: Direction.Right });
        continue;
      }
    }
    queue.push({ x: next.x, y: next.y, direction });
  }

  return result;
}
