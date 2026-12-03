import type { ClericalOrder, ColorKey, GameState, OwnedVestments, Sacristy, VestmentDesign } from './types';
import { DEFAULT_DESIGN } from './data/vestments/options';
import { bookFrom, startingSacristy } from './engine/vestmentDesign';
import { DEFAULT_ARMS } from './data/heraldry';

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
      arms: { ...DEFAULT_ARMS, ...parsed.arms },
      sacristy: refreshStarter(parsed.sacristy?.colored ? parsed.sacristy : startingSacristy()),
    };
  } catch {
    return null;
  }
}

/** The vestments the cathedral started with are re-scored if the scoring has changed since the save. */
function refreshStarter(sacristy: Sacristy): Sacristy {
  const fresh = startingSacristy();
  const colored = { ...sacristy.colored };
  for (const [k, v] of Object.entries(colored) as [ColorKey, OwnedVestments][]) {
    if (v.acquired === null && fresh.colored[k]) colored[k] = fresh.colored[k];
  }
  const linens = { ...sacristy.linens };
  for (const [k, v] of Object.entries(linens) as [ClericalOrder, OwnedVestments][]) {
    if (v.acquired === null && fresh.linens[k]) linens[k] = fresh.linens[k];
  }
  const insignia = sacristy.insignia.acquired === null ? fresh.insignia : sacristy.insignia;
  // Copes, the humeral veil, and altar linens were added later.
  return {
    ...sacristy, colored, linens, insignia,
    copes: sacristy.copes ?? fresh.copes,
    veil: sacristy.veil ?? fresh.veil,
    altar: sacristy.altar ?? fresh.altar,
  };
}

export function hasSave(): boolean {
  return localStorage.getItem(SAVE_KEY) !== null;
}
