// All game types live here.

export type Season =
  | 'Advent'
  | 'Christmas'
  | 'Ordinary Time'
  | 'Lent'
  | 'Paschal Triduum'
  | 'Easter';

export interface Resources {
  /** Spiritual vitality of the archdiocese, 0-100. */
  faith: number;
  /** Archdiocesan funds in US dollars. */
  treasury: number;
  /** Community engagement, 0-100. */
  engagement: number;
}

export interface Parish {
  id: string;
  name: string;
  /** Registered families. */
  families: number;
  /** Percent of registered Catholics attending Sunday Mass, 0-100. */
  attendance: number;
  /** Building condition, 0-100. */
  condition: number;
}

export type ActionType = 'repair' | 'mission' | 'outreach' | 'appeal';

export type LogTone = 'good' | 'bad' | 'neutral';

export interface LogEntry {
  id: number;
  date: string;
  text: string;
  tone: LogTone;
}

export interface GameState {
  version: 1;
  archdioceseName: string;
  year: number;
  /** 0 = January ... 11 = December */
  month: number;
  resources: Resources;
  parishes: Parish[];
  actionsUsed: number;
  lastAppealYear: number | null;
  log: LogEntry[];
  nextLogId: number;
  rngSeed: number;
}

export type GameAction =
  | { type: 'NEXT_MONTH' }
  | { type: 'TAKE_ACTION'; action: ActionType; parishId?: string }
  | { type: 'LOAD'; state: GameState }
  | { type: 'NEW_GAME' };

// TODO: clergy (priests, deacons, bishops), assignments, ordinations.
export interface Clergy {
  id: string;
}

// TODO: clerical dress and liturgical vestments, with customization.
export interface Vestment {
  id: string;
}
