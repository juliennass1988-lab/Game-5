export const GRID_SIZE = 7;

export enum Direction {
  Up = 'up',
  Right = 'right',
  Down = 'down',
  Left = 'left'
}

export enum TileType {
  MirrorSlash = 'MirrorSlash',
  MirrorBackslash = 'MirrorBackslash',
  SplitterHorizontal = 'SplitterHorizontal',
  SplitterVertical = 'SplitterVertical',
  Prism = 'Prism',
  Lens = 'Lens',
  Blocker = 'Blocker'
}

export enum GameState {
  Boot = 'boot',
  Menu = 'menu',
  Tutorial = 'tutorial',
  Playing = 'playing',
  BoonChoice = 'boonChoice',
  Paused = 'paused',
  LevelFailed = 'levelFailed',
  RunOver = 'runOver'
}

export type Point = { x: number; y: number };
export type Tile = { type: TileType };
export type Cell = Point & { tile?: Tile; beacon: boolean; crystal: boolean; blight: boolean };
export type BeamSegment = { from: Point; to: Point };

export type BeamResult = {
  segments: BeamSegment[];
  litBeacons: Set<string>;
  litCrystals: Set<string>;
  beamTiles: Set<string>;
  lensCount: number;
  mirrorCount: number;
};

export type BoonId =
  | 'gentleMirror'
  | 'doubleHand'
  | 'rootWard'
  | 'prismHeart'
  | 'patience'
  | 'clearGlass'
  | 'cleansing'
  | 'sparkStart';

export type Boon = { id: BoonId; name: string; description: string };

export type RelicId = 'polishedBranch' | 'mossCircle' | 'sunDust' | 'oldLens';
export type Relic = { id: RelicId; name: string; cost: number; description: string };

export type SaveData = {
  totalSeeds: number;
  bestScore: number;
  runsPlayed: number;
  unlockedRelics: RelicId[];
  selectedRelic: RelicId | null;
};

export type LevelConfig = {
  level: number;
  beaconCount: number;
  beaconGoal: number;
  blightCount: number;
  placements: number;
};

export type LevelState = {
  config: LevelConfig;
  cells: Cell[];
  hand: TileType[];
  selectedCard: number | null;
  selectedCell: Point | null;
  placementsUsed: number;
  activatedBeacons: Set<string>;
  hitCrystals: Set<string>;
  currentBeam: BeamResult;
  firstCardFreeAvailable: boolean;
  doubleHandAvailable: boolean;
  cleansingAvailable: boolean;
  extraPlacementMode: boolean;
};

export type RunState = {
  seed: number;
  floor: number;
  score: number;
  losses: number;
  completedLevels: number;
  won: boolean;
  boons: BoonId[];
  boonChoices: Boon[];
  level: LevelState | null;
};

export type AppModel = {
  state: GameState;
  previousState: GameState | null;
  save: SaveData;
  run: RunState | null;
  tutorialPanel: number;
  muted: boolean;
  runEndSeeds: number;
  message: string;
};
