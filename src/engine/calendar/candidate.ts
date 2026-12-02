import type { CelebrationDef, CelebrationKind, LiturgicalColor } from '../../types';

/** A celebration competing for a given day, before precedence is applied. */
export interface Candidate {
  id: string;
  title: string;
  kind: CelebrationKind;
  /** Precedence level from the Table of Liturgical Days (1 is highest). */
  level: number;
  color: LiturgicalColor;
  altColors: LiturgicalColor[];
  isLord: boolean;
  /** Part of the seasonal cycle (Sundays, weekdays, Easter, Christmas...). */
  temporal: boolean;
  notes: string[];
  source?: string;
}

/**
 * Precedence level for a calendar entry (UNLYC 59):
 * 3 solemnities (General Calendar) / 4 proper solemnities;
 * 5 feasts of the Lord / 7 feasts (General Calendar) / 8 proper feasts;
 * 10 memorials / 11 proper memorials / 12 optional memorials.
 */
export function levelFor(def: CelebrationDef): number {
  if (def.level !== undefined) return def.level;
  switch (def.kind) {
    case 'SOLEMNITY':
      return def.proper ? 4 : 3;
    case 'FEAST':
      if (def.isLord) return 5;
      return def.proper ? 8 : 7;
    case 'MEMORIAL':
    case 'DAY_OF_PRAYER':
      return def.proper ? 11 : 10;
    default:
      return 12;
  }
}

export function fromDef(def: CelebrationDef): Candidate {
  return {
    id: def.id,
    title: def.title,
    kind: def.kind,
    level: levelFor(def),
    color: def.color,
    altColors: def.altColors ?? [],
    isLord: def.isLord ?? false,
    temporal: false,
    notes: def.note ? [def.note] : [],
    source: def.source,
  };
}
