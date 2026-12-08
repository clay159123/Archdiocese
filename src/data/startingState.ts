import type { GameState, Parish } from '../types';
import { dn } from '../engine/calendar/dates';
import { startingSacristy } from '../engine/vestmentDesign';
import { DEFAULT_ARMS } from './heraldry';
import { startingClergy } from '../engine/clergy';
import { startingCuria } from '../engine/curia';
import type { NewGameOptions } from '../types';
import { startingSeminary } from '../engine/seminary';
import { newProject } from '../engine/cathedralProject';

export const ACTIONS_PER_WEEK = 1;
export const MAX_LOG_ENTRIES = 15;

const startingParishes: Parish[] = [
  { id: 'cathedral', name: 'Pro-Cathedral of the Immaculate Conception', families: 3200, attendance: 26, condition: 72 },
  { id: 'st-brigid', name: 'St. Brigid Parish', families: 1400, attendance: 21, condition: 58 },
  { id: 'st-joseph', name: 'St. Joseph the Worker Parish', families: 2100, attendance: 19, condition: 64 },
  { id: 'ol-guadalupe', name: 'Our Lady of Guadalupe Parish', families: 2600, attendance: 31, condition: 49 },
  { id: 'st-therese', name: 'St. Thérèse of Lisieux Parish', families: 900, attendance: 17, condition: 81 },
];

/** A new game begins in the week of January 1, 2026 (Sunday, December 28, 2025, to Saturday, January 3). */
export function createStartingState(seed: number = Date.now(), options: NewGameOptions = {}): GameState {
  return {
    version: 2,
    archdioceseName: 'Archdiocese of Port Saint Clare',
    weekStart: dn(2025, 11, 28),
    resources: { faith: 50, treasury: 250_000, engagement: 45 },
    parishes: startingParishes.map((p) => ({ ...p })),
    actionsUsed: 0,
    lastAppealYear: null,
    lastMission: {},
    lastOutreach: null,
    lastReport: null,
    log: [
      {
        id: 0,
        date: 'Dec 28, 2025',
        text: 'You have been installed as Archbishop. The new year, 2026, begins this week with the Solemnity of Mary, the Holy Mother of God.',
        tone: 'neutral',
      },
    ],
    nextLogId: 1,
    rngSeed: seed >>> 0,
    designs: { colored: {}, linens: {}, insignia: {}, styles: {}, colorOverrides: {}, layout: 2 },
    sacristy: startingSacristy(),
    arms: { ...DEFAULT_ARMS },
    cathedral: newProject(),
    clergy: startingClergy(),
    curia: options.curia === 'empty' ? {} : startingCuria(),
    seminary: startingSeminary(),
  };
}
