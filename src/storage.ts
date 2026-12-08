import type { ClericalOrder, ColorKey, GameState, LiturgicalColor, OwnedVestments, Sacristy, Tier, VestmentDesign } from './types';
import { DEFAULT_DESIGN } from './data/vestments/options';
import { bookFrom, startingSacristy, tierUsage } from './engine/vestmentDesign';
import { DEFAULT_ARMS } from './data/heraldry';
import { startingClergy } from './engine/clergy';
import { startingCuria } from './engine/curia';
import { startingSeminary } from './engine/seminary';
import type { Cleric } from './types';
import { normalizeProject } from './engine/cathedralProject';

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
    const oldBook = parsed.designs ?? bookFrom({ ...DEFAULT_DESIGN, ...vestmentDesign });
    // Designs from before set styles (Dec 2026) start fresh; vestments already owned are kept.
    const designs = oldBook.layout === 2
      ? oldBook
      : { ...oldBook, colored: {}, altar: {}, styles: {}, colorOverrides: {}, layout: 2 };
    const sacristy = parsed.sacristy?.colored ? parsed.sacristy : startingSacristy();
    return {
      ...rest,
      // Saves from before lavish, standard, and plain sets: what they had becomes the standard set.
      designs: { ...designs, colored: withTier(designs.colored) },
      arms: { ...DEFAULT_ARMS, ...parsed.arms },
      // Saves from before the new cathedral: the old cathedral becomes the pro-cathedral.
      cathedral: normalizeProject(parsed.cathedral),
      // Saves from before the clergy (Stage 5) receive the starting clergy.
      // Monsignors from before ranks were kept (Dec 2026): Msgr. Flanagan was named a Prelate of Honor in 1994.
      clergy: (parsed.clergy ?? startingClergy()).map((c: Cleric) => (c.monsignor && !c.monsignorRank ? { ...c, monsignorRank: c.id === 'flanagan' ? 'prelate' : 'chaplain' } : c.id === 'nguyen' && c.kind === 'transitional-deacon' && c.ordained === 2025 ? { ...c, ordained: 2026 } : c))
        // Priests lent by their bishops, from before agreements had an end (5f): five years from when he came.
        .map((c) => (c.kind === 'extern' && !c.agreementUntil ? { ...c, agreementUntil: (c.id === 'okafor' ? 2024 : c.assignment.since) + 5 } : c) as Cleric),
      curia: parsed.curia ?? startingCuria(),
      seminary: parsed.seminary ?? startingSeminary(),
      parishes: parsed.parishes.map((p) =>
        p.id === 'cathedral' && p.name === 'Cathedral of the Immaculate Conception' ? { ...p, name: 'Pro-Cathedral of the Immaculate Conception' } : p,
      ),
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

/**
 * Moves sets filed under a set their color never uses (e.g. the starting violet set, once filed as
 * standard) to the color's most used set, if that one is empty; starting sets there are dropped,
 * since the fresh starting sacristy supplies them.
 */
function fixUnusedTiers(record: Partial<Record<string, OwnedVestments>>): Partial<Record<string, OwnedVestments>> {
  const out: Partial<Record<string, OwnedVestments>> = {};
  const entries = Object.entries(record).filter(([, v]) => v) as [string, OwnedVestments][];
  for (const [k, v] of entries) {
    const parts = k.split(':');
    const tier = parts[parts.length - 1] as Tier;
    const color = parts[parts.length - 2] as LiturgicalColor;
    const u = tierUsage(color);
    if (u[tier].days > 0) { out[k] = out[k] ?? v; continue; }
    if (v.acquired === null) continue;
    const best = (['lavish', 'standard', 'plain'] as Tier[]).reduce((a, b) => (u[b].days > u[a].days ? b : a));
    const moved = [...parts.slice(0, -1), best].join(':');
    if (!record[moved]) out[moved] = v;
  }
  return out;
}

/** The vestments the cathedral started with are re-scored if the scoring has changed since the save. */
function refreshStarter(sacristy: Sacristy): Sacristy {
  const fresh = startingSacristy();
  sacristy = {
    ...sacristy,
    colored: fixUnusedTiers(sacristy.colored) as Sacristy['colored'],
    copes: fixUnusedTiers(sacristy.copes ?? {}) as Sacristy['copes'],
    altar: fixUnusedTiers(sacristy.altar ?? {}) as Sacristy['altar'],
  };
  // A starting set dropped above is replaced by the fresh one, filed in the right set.
  for (const [k, v] of Object.entries(fresh.colored)) {
    const [o, c] = k.split(':');
    const hasColor = Object.keys(sacristy.colored).some((x) => x.startsWith(`${o}:${c}:`));
    if (!hasColor) sacristy.colored = { ...sacristy.colored, [k]: v };
  }
  for (const [k, v] of Object.entries(fresh.altar)) {
    const [c] = k.split(':');
    if (!Object.keys(sacristy.altar).some((x) => x.startsWith(`${c}:`))) sacristy.altar = { ...sacristy.altar, [k]: v };
  }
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
