import type { GameState } from './types';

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
    return parsed.version === 2 && Array.isArray(parsed.parishes) ? parsed : null;
  } catch {
    return null;
  }
}

export function hasSave(): boolean {
  return localStorage.getItem(SAVE_KEY) !== null;
}
