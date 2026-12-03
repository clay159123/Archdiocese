import type { GameState } from './types';
import { DEFAULT_DESIGN } from './data/vestments/options';
import { startingSacristy } from './engine/vestmentDesign';

// Saves from version 1 (monthly turns) are not compatible with weekly turns.
const SAVE_KEY = 'archdiocese-save-v2';

export function saveGame(state: GameState): void {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

export function loadGame(): GameState | null {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as GameState;
    if (parsed.version !== 2 || !Array.isArray(parsed.parishes)) return null;
    // Saves from before the vestment designer have no design or sacristy yet.
    return {
      ...parsed,
      vestmentDesign: { ...DEFAULT_DESIGN, ...parsed.vestmentDesign },
      sacristy: parsed.sacristy ?? startingSacristy(),
    };
  } catch {
    return null;
  }
}

export function hasSave(): boolean {
  return localStorage.getItem(SAVE_KEY) !== null;
}
