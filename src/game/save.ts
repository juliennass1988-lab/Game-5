import { RelicId, SaveData } from './types';

export const SAVE_KEY = 'signal_grove_save_v1';

export const DEFAULT_SAVE: SaveData = {
  totalSeeds: 0,
  bestScore: 0,
  runsPlayed: 0,
  unlockedRelics: [],
  selectedRelic: null
};

function isRelicArray(value: unknown): value is RelicId[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      totalSeeds: Number(parsed.totalSeeds) || 0,
      bestScore: Number(parsed.bestScore) || 0,
      runsPlayed: Number(parsed.runsPlayed) || 0,
      unlockedRelics: isRelicArray(parsed.unlockedRelics) ? parsed.unlockedRelics : [],
      selectedRelic: typeof parsed.selectedRelic === 'string' ? parsed.selectedRelic : null
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function saveGame(data: SaveData): void {
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

export function resetSave(): SaveData {
  localStorage.removeItem(SAVE_KEY);
  return { ...DEFAULT_SAVE };
}
