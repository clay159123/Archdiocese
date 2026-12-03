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
    const designs = parsed.designs ?? bookFrom({ ...DEFAULT_DESIGN, ...vestmentDesign });
    const sacristy = parsed.sacristy?.colored ? parsed.sacristy : startingSacristy();
    return {
      ...rest,
      // Saves from before lavish, standard, and plain sets: what they had becomes the standard set.
      designs: { ...designs, colored: withTier(designs.colored), altar: withTier(designs.altar) },
      arms: { ...DEFAULT_ARMS, ...parsed.arms },
      sacristy: refreshStarter({
        ...sacristy,
        colored: withTier(sacristy.colored),
        copes: withTier(sacristy.copes),
        altar: withTier(sacristy.altar),
      }),
    };
  } catch {
    return null;
  }
}

/** Adds ":standard" to keys saved without a tier ("priest:violet" or, for the altar, "violet"). */
function withTier<T>(record: Partial<Record<string, T>> | undefined): Partial<Record<any, T>> {
  if (!record) return {};
  return Object.fromEntries(
    Object.entries(record).map(([k, v]) => {
      const parts = k.split(':').length;
      const tiered = parts === 3 || (parts === 2 && !k.startsWith('deacon:') && !k.startsWith('priest:') && !k.startsWith('archbishop:'));
      return [tiered ? k : `${k}:standard`, v];
    }),
  );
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
