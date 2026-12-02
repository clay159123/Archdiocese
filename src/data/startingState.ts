import type { GameState, Parish } from '../types';

export const ACTIONS_PER_MONTH = 2;
export const MAX_LOG_ENTRIES = 10;

const startingParishes: Parish[] = [
  { id: 'cathedral', name: 'Cathedral of the Immaculate Conception', families: 3200, attendance: 26, condition: 72 },
  { id: 'st-brigid', name: 'St. Brigid Parish', families: 1400, attendance: 21, condition: 58 },
  { id: 'st-joseph', name: 'St. Joseph the Worker Parish', families: 2100, attendance: 19, condition: 64 },
  { id: 'ol-guadalupe', name: 'Our Lady of Guadalupe Parish', families: 2600, attendance: 31, condition: 49 },
  { id: 'st-therese', name: 'St. Thérèse of Lisieux Parish', families: 900, attendance: 17, condition: 81 },
];

/** A new game starts in December, during Advent, at the start of the liturgical year. */
export function createStartingState(seed: number = Date.now()): GameState {
  return {
    version: 1,
    archdioceseName: 'Archdiocese of Port Saint Clare',
    year: 2026,
    month: 11,
    resources: { faith: 50, treasury: 250_000, engagement: 45 },
    parishes: startingParishes.map((p) => ({ ...p })),
    actionsUsed: 0,
    lastAppealYear: null,
    log: [
      {
        id: 0,
        date: 'December 2026',
        text: 'You have been installed as Archbishop. The liturgical year begins with Advent.',
        tone: 'neutral',
      },
    ],
    nextLogId: 1,
    rngSeed: seed >>> 0,
  };
}
