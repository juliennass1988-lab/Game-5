import { BOONS, RELICS } from './balance';
import { createLevel, drawHand, getCell, growBlight, isSourceBlocked, keyOf } from './board';
import { computeBeam } from './beam';
import { createRng, randomSeed } from './rng';
import { saveGame } from './save';
import { AppModel, Boon, GameState, Point, RelicId, RunState, SaveData, TileType } from './types';
import { rotateTile } from './tiles';

export function createRun(save: SaveData): RunState {
  const seed = randomSeed();
  const run: RunState = {
    seed,
    floor: 1,
    score: save.selectedRelic === 'oldLens' ? 0 : 0,
    losses: 0,
    completedLevels: 0,
    won: false,
    boons: [],
    boonChoices: [],
    level: null
  };
  run.level = createLevel(run, save.selectedRelic);
  return run;
}

export function multiplier(model: AppModel): number {
  const run = model.run;
  if (!run?.level) return 1;
  const max = run.boons.includes('clearGlass') ? 2.5 : 2;
  const base = model.save.selectedRelic === 'oldLens' ? 1.25 : 1;
  return Math.min(max, base + run.level.currentBeam.lensCount * 0.25);
}

export function recomputeLevel(model: AppModel): void {
  const run = model.run;
  if (!run?.level) return;
  const previousBeacons = new Set(run.level.activatedBeacons);
  run.level.currentBeam = computeBeam(run.level.cells, run.boons.includes('prismHeart'));
  run.level.activatedBeacons = run.level.currentBeam.litBeacons;
  run.level.hitCrystals = run.level.currentBeam.litCrystals;
  const newBeacon = [...run.level.activatedBeacons].some((key) => !previousBeacons.has(key));
  if (newBeacon) model.message = 'Ein Beacon antwortet.';
}

function addPlacementScore(model: AppModel): void {
  const run = model.run;
  if (!run?.level) return;
  const m = multiplier(model);
  const beam = run.level.currentBeam;
  let gained = 0;
  gained += beam.litCrystals.size * 2;
  gained += beam.litBeacons.size * 10;
  if (run.boons.includes('gentleMirror')) gained += beam.mirrorCount;
  run.score += Math.round(gained * m);
}

export function selectCard(model: AppModel, index: number): void {
  const level = model.run?.level;
  if (!level || index < 0 || index >= level.hand.length) return;
  level.selectedCard = index;
}

export function selectCell(model: AppModel, point: Point): void {
  const level = model.run?.level;
  if (!level) return;
  level.selectedCell = point;
}

export function rotateSelected(model: AppModel): void {
  const level = model.run?.level;
  if (!level || level.selectedCard === null) return;
  level.hand[level.selectedCard] = rotateTile(level.hand[level.selectedCard]);
}

export function activateDoubleHand(model: AppModel): void {
  const level = model.run?.level;
  if (!level?.doubleHandAvailable) return;
  level.doubleHandAvailable = false;
  level.extraPlacementMode = true;
  model.message = 'Doppelhand bereit: Diese Platzierung kostet keinen Zug.';
}

export function cleanseAt(model: AppModel, point: Point): boolean {
  const run = model.run;
  const level = run?.level;
  if (!level?.cleansingAvailable) return false;
  const cell = getCell(level.cells, point);
  if (!cell?.blight) return false;
  cell.blight = false;
  level.cleansingAvailable = false;
  recomputeLevel(model);
  model.message = 'Ein Blight-Feld wurde gesäubert.';
  return true;
}

export function placeSelected(model: AppModel): 'placed' | 'invalid' | 'complete' | 'failed' {
  const run = model.run;
  const level = run?.level;
  if (!run || !level || level.selectedCard === null || !level.selectedCell) return 'invalid';
  const cell = getCell(level.cells, level.selectedCell);
  if (!cell || cell.tile || cell.beacon || cell.crystal || cell.blight) return 'invalid';

  const rng = createRng(run.seed + run.floor * 433 + level.placementsUsed * 71 + run.score);
  const type = level.hand[level.selectedCard];
  cell.tile = { type };
  level.hand[level.selectedCard] = rng.pick(drawHand(rng, 1));
  level.selectedCard = null;
  level.selectedCell = null;

  const freeBySpark = level.firstCardFreeAvailable;
  const freeByDouble = level.extraPlacementMode;
  if (freeBySpark) level.firstCardFreeAvailable = false;
  if (freeByDouble) level.extraPlacementMode = false;
  if (!freeBySpark && !freeByDouble) level.placementsUsed += 1;

  recomputeLevel(model);
  addPlacementScore(model);

  const cadence = run.boons.includes('rootWard') ? 4 : 3;
  if (level.placementsUsed > 0 && level.placementsUsed % cadence === 0 && !freeByDouble) {
    if (growBlight(level, rng)) model.message = 'Blight breitet sich aus.';
    recomputeLevel(model);
  }

  if (level.activatedBeacons.size >= level.config.beaconGoal) {
    completeLevel(model);
    return 'complete';
  }
  if (level.placementsUsed >= level.config.placements || isSourceBlocked(level)) {
    failLevel(model);
    return 'failed';
  }
  return 'placed';
}

export function completeLevel(model: AppModel): void {
  const run = model.run;
  const level = run?.level;
  if (!run || !level) return;
  const remaining = Math.max(0, level.config.placements - level.placementsUsed);
  run.score += remaining * 3;
  run.completedLevels += 1;
  if (run.floor >= 5) {
    run.won = true;
    finishRun(model);
    return;
  }
  run.boonChoices = chooseBoons(run);
  model.state = GameState.BoonChoice;
  model.message = 'Der Hain bietet eine Gabe.';
}

export function failLevel(model: AppModel): void {
  const run = model.run;
  if (!run) return;
  run.losses += 1;
  if (run.losses >= 2) finishRun(model);
  else model.state = GameState.LevelFailed;
}

export function continueAfterFailure(model: AppModel): void {
  const run = model.run;
  if (!run) return;
  run.floor += 1;
  if (run.floor > 5) {
    finishRun(model);
    return;
  }
  run.level = createLevel(run, model.save.selectedRelic);
  model.state = GameState.Playing;
  model.message = 'Ein neuer Pfad öffnet sich.';
}

export function chooseBoon(model: AppModel, boon: Boon): void {
  const run = model.run;
  if (!run) return;
  if (!run.boons.includes(boon.id)) run.boons.push(boon.id);
  run.floor += 1;
  run.level = createLevel(run, model.save.selectedRelic);
  model.state = GameState.Playing;
  model.message = `${boon.name} wirkt.`;
}

function chooseBoons(run: RunState): Boon[] {
  const rng = createRng(run.seed + run.floor * 811 + run.score);
  const available = BOONS.filter((boon) => !run.boons.includes(boon.id));
  return rng.shuffle(available.length >= 3 ? available : BOONS).slice(0, 3);
}

export function seedsForRun(run: RunState): number {
  return Math.floor(run.score / 10) + 5 * run.completedLevels + (run.won ? 20 : 0);
}

export function finishRun(model: AppModel): void {
  const run = model.run;
  if (!run) return;
  const seeds = seedsForRun(run);
  model.runEndSeeds = seeds;
  model.save = {
    ...model.save,
    totalSeeds: model.save.totalSeeds + seeds,
    bestScore: Math.max(model.save.bestScore, run.score),
    runsPlayed: model.save.runsPlayed + 1
  };
  saveGame(model.save);
  model.state = GameState.RunOver;
}

export function buyOrSelectRelic(model: AppModel, relicId: RelicId): void {
  const relic = RELICS.find((item) => item.id === relicId);
  if (!relic) return;
  const unlocked = model.save.unlockedRelics.includes(relicId);
  if (!unlocked) {
    if (model.save.totalSeeds < relic.cost) return;
    model.save.totalSeeds -= relic.cost;
    model.save.unlockedRelics = [...model.save.unlockedRelics, relicId];
  }
  model.save.selectedRelic = model.save.selectedRelic === relicId ? null : relicId;
  saveGame(model.save);
}

export function cellStatusLabel(model: AppModel, point: Point): string {
  const level = model.run?.level;
  const cell = level ? getCell(level.cells, point) : undefined;
  if (!cell) return '';
  if (cell.blight) return 'Blight';
  if (cell.beacon) return level?.activatedBeacons.has(keyOf(cell)) ? 'Aktiver Beacon' : 'Beacon';
  if (cell.crystal) return level?.hitCrystals.has(keyOf(cell)) ? 'Getroffener Kristall' : 'Kristall';
  if (cell.tile) return cell.tile.type;
  return 'Frei';
}

export function previewSelectedTile(model: AppModel): TileType | null {
  const level = model.run?.level;
  if (!level || level.selectedCard === null) return null;
  return level.hand[level.selectedCard];
}
