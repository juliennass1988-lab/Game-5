import { Boon, LevelConfig, Relic, TileType } from './types';

export const LEVELS: LevelConfig[] = [
  { level: 1, beaconCount: 3, beaconGoal: 3, blightCount: 2, placements: 12 },
  { level: 2, beaconCount: 3, beaconGoal: 3, blightCount: 3, placements: 12 },
  { level: 3, beaconCount: 4, beaconGoal: 3, blightCount: 4, placements: 12 },
  { level: 4, beaconCount: 4, beaconGoal: 3, blightCount: 4, placements: 11 },
  { level: 5, beaconCount: 4, beaconGoal: 4, blightCount: 5, placements: 11 }
];

export const TILE_DECK: TileType[] = [
  TileType.MirrorSlash,
  TileType.MirrorBackslash,
  TileType.SplitterHorizontal,
  TileType.SplitterVertical,
  TileType.Prism,
  TileType.Lens,
  TileType.Blocker
];

export const BOONS: Boon[] = [
  { id: 'gentleMirror', name: 'Sanfter Spiegel', description: 'Mirrors im Beam geben jeweils +1 Score.' },
  { id: 'doubleHand', name: 'Doppelhand', description: 'Einmal pro Ebene darf eine zweite Karte platziert werden.' },
  { id: 'rootWard', name: 'Wurzelwehr', description: 'Blight wächst alle 4 statt alle 3 Platzierungen.' },
  { id: 'prismHeart', name: 'Prismenherz', description: 'Prismen aktivieren Beacons in diagonaler Nachbarschaft.' },
  { id: 'patience', name: 'Geduld', description: '+2 Platzierungen pro Ebene.' },
  { id: 'clearGlass', name: 'Klares Glas', description: 'Lens-Multiplikator steigt bis x2.5.' },
  { id: 'cleansing', name: 'Säuberung', description: 'Einmal pro Ebene ein Blight-Feld entfernen.' },
  { id: 'sparkStart', name: 'Startfunke', description: 'Die erste Karte jeder Ebene zählt nicht als Platzierung.' }
];

export const RELICS: Relic[] = [
  { id: 'polishedBranch', name: 'Polierter Ast', cost: 35, description: 'Start mit 1 zusätzlicher Tile-Karte zur Auswahl.' },
  { id: 'mossCircle', name: 'Mooskreis', cost: 50, description: 'Blight startet mit 1 Feld weniger.' },
  { id: 'sunDust', name: 'Sonnenstaub', cost: 70, description: '+1 Kristall pro Ebene.' },
  { id: 'oldLens', name: 'Alte Linse', cost: 90, description: 'Start-Multiplikator x1.25.' }
];
