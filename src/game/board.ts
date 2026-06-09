import { computeBeam } from './beam';
import { LEVELS, TILE_DECK } from './balance';
import { Rng, createRng } from './rng';
import { Cell, GRID_SIZE, LevelState, Point, RelicId, RunState, TileType } from './types';

export function keyOf(point: Point): string {
  return `${point.x},${point.y}`;
}

export function samePoint(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

export function neighbors(point: Point, includeDiagonal = false): Point[] {
  const offsets = includeDiagonal
    ? [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
        [1, -1],
        [1, 1],
        [-1, 1],
        [-1, -1]
      ]
    : [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0]
      ];
  return offsets
    .map(([x, y]) => ({ x: point.x + x, y: point.y + y }))
    .filter((p) => p.x >= 0 && p.y >= 0 && p.x < GRID_SIZE && p.y < GRID_SIZE);
}

export function sourceMouth(): Point {
  return { x: 0, y: Math.floor(GRID_SIZE / 2) };
}

export function makeEmptyCells(): Cell[] {
  const cells: Cell[] = [];
  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) cells.push({ x, y, beacon: false, crystal: false, blight: false });
  }
  return cells;
}

export function getCell(cells: Cell[], point: Point): Cell | undefined {
  return cells.find((cell) => samePoint(cell, point));
}

function randomFreeCell(cells: Cell[], rng: Rng, preferEdge = false): Cell {
  const free = cells.filter((cell) => !cell.beacon && !cell.crystal && !cell.blight && !cell.tile && !samePoint(cell, sourceMouth()));
  const edge = free.filter((cell) => cell.x === 0 || cell.y === 0 || cell.x === GRID_SIZE - 1 || cell.y === GRID_SIZE - 1);
  return rng.pick(preferEdge && edge.length > 0 ? edge : free);
}

export function drawHand(rng: Rng, size: number): TileType[] {
  return Array.from({ length: size }, () => rng.pick(TILE_DECK));
}

export function createLevel(run: RunState, relic: RelicId | null): LevelState {
  const configBase = LEVELS[run.floor - 1];
  const rng = createRng(run.seed + run.floor * 9973 + run.score * 17);
  const hasPatience = run.boons.includes('patience');
  const config = { ...configBase, placements: configBase.placements + (hasPatience ? 2 : 0) };
  const cells = makeEmptyCells();
  const beaconTargets = rng.shuffle(cells.filter((cell) => !samePoint(cell, sourceMouth()))).slice(0, config.beaconCount);
  beaconTargets.forEach((cell) => {
    cell.beacon = true;
  });
  const crystalCount = 5 + (relic === 'sunDust' ? 1 : 0);
  for (let i = 0; i < crystalCount; i += 1) randomFreeCell(cells, rng).crystal = true;
  const blightCount = Math.max(1, config.blightCount - (relic === 'mossCircle' ? 1 : 0));
  for (let i = 0; i < blightCount; i += 1) {
    const forbidden = sourceMouth();
    const candidates = cells.filter((cell) => !cell.beacon && !cell.crystal && !cell.blight && !samePoint(cell, forbidden));
    rng.pick(candidates).blight = true;
  }
  const mouth = getCell(cells, sourceMouth());
  if (mouth) mouth.blight = false;
  const handSize = 3 + (relic === 'polishedBranch' ? 1 : 0);
  const level: LevelState = {
    config,
    cells,
    hand: drawHand(rng, handSize),
    selectedCard: null,
    selectedCell: null,
    placementsUsed: 0,
    activatedBeacons: new Set<string>(),
    hitCrystals: new Set<string>(),
    currentBeam: computeBeam(cells, run.boons.includes('prismHeart')),
    firstCardFreeAvailable: run.boons.includes('sparkStart'),
    doubleHandAvailable: run.boons.includes('doubleHand'),
    cleansingAvailable: run.boons.includes('cleansing'),
    extraPlacementMode: false
  };
  level.activatedBeacons = level.currentBeam.litBeacons;
  level.hitCrystals = level.currentBeam.litCrystals;
  return level;
}

export function canPlace(level: LevelState, point: Point): boolean {
  const cell = getCell(level.cells, point);
  return Boolean(cell && !cell.tile && !cell.beacon && !cell.crystal && !cell.blight && !samePoint(point, sourceMouth()));
}

export function isSourceBlocked(level: LevelState): boolean {
  return Boolean(getCell(level.cells, sourceMouth())?.blight);
}

export function growBlight(level: LevelState, rng: Rng): boolean {
  const blights = level.cells.filter((cell) => cell.blight);
  const blockers = level.cells.filter((cell) => cell.tile?.type === TileType.Blocker);
  const candidates = new Map<string, Cell>();
  for (const blight of blights) {
    for (const point of neighbors(blight)) {
      const cell = getCell(level.cells, point);
      if (!cell || cell.blight || cell.beacon || cell.crystal || cell.tile) continue;
      if (blockers.some((blocker) => neighbors(blocker).some((p) => samePoint(p, cell)) || samePoint(blocker, cell))) continue;
      candidates.set(keyOf(cell), cell);
    }
  }
  const list = [...candidates.values()];
  if (list.length === 0) return false;
  rng.pick(list).blight = true;
  return true;
}
