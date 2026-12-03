import type { GameState, VestmentDesign } from './types';
import { DEFAULT_DESIGN } from './data/vestments/options';
import { bookFrom, startingSacristy } from './engine/vestmentDesign';

// Saves from version 1 (monthly turns) are not compatible with weekly turns.
const SAVE_KEY = 'archdiocese-save-v2';

export function saveGame(state: GameState): void {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

export function loadGame(): GameState | null {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as GameState & { vestmentDesign?: Partial<VestmentDesign> };
    if (parsed.version !== 2 || !Array.isArray(parsed.parishes)) return null;
    // Older saves: no designs yet, or one design shared by everyone (Dec 2026).
    const { vestmentDesign, ...rest } = parsed;
    return {
      ...rest,
      designs: parsed.designs ?? bookFrom({ ...DEFAULT_DESIGN, ...vestmentDesign }),
      sacristy: parsed.sacristy?.colored ? parsed.sacristy : startingSacristy(),
    };
  } catch {
    return null;
  }
}

export function hasSave(): boolean {
  return localStorage.getItem(SAVE_KEY) !== null;
}
