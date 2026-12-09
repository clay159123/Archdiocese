import type { CathedralDesign, CathedralKey } from './data/cathedral/options';

// All game types live here.

export type Season =
  | 'Advent'
  | 'Christmas'
  | 'Ordinary Time'
  | 'Lent'
  | 'Paschal Triduum'
  | 'Easter';

// ---------- Liturgical calendar ----------

export type LiturgicalColor = 'white' | 'red' | 'green' | 'violet' | 'rose' | 'black' | 'gold' | 'none';

/** How a day or celebration is ranked (Universal Norms on the Liturgical Year, 8-15). */
export type CelebrationKind =
  | 'SOLEMNITY'
  | 'FEAST'
  | 'MEMORIAL'
  | 'OPTIONAL_MEMORIAL'
  | 'COMMEMORATION' // All Souls
  | 'DAY_OF_PRAYER' // US: January 22
  | 'SUNDAY'
  | 'WEEKDAY'
  | 'TRIDUUM';

/** A celebration in the calendar data (fixed date). */
export interface CelebrationDef {
  id: string;
  title: string;
  kind: CelebrationKind;
  color: LiturgicalColor;
  altColors?: LiturgicalColor[];
  /** 0 = January */
  month: number;
  day: number;
  /** Celebration of the Lord (affects precedence). */
  isLord?: boolean;
  /** From a proper (national or diocesan) calendar rather than the General Roman Calendar. */
  proper?: boolean;
  /** Overrides the computed precedence level (Table of Liturgical Days, UNLYC 59). */
  level?: number;
  note?: string;
  source: string;
}

export type PenanceDay = 'FAST_AND_ABSTINENCE' | 'ABSTINENCE' | 'FRIDAY_PENANCE';

export interface OptionalCelebration {
  id: string;
  title: string;
  /** PROPER_MASS: a Mass for a US civic observance (Independence Day, Thanksgiving Day). */
  kind: 'OPTIONAL_MEMORIAL' | 'COMMEMORATION' | 'PROPER_MASS';
  color: LiturgicalColor;
}

/** The fully resolved liturgical day. */
export interface LiturgicalDay {
  year: number;
  month: number;
  day: number;
  /** 0 = Sunday */
  weekday: number;
  season: Season;
  id: string;
  title: string;
  kind: CelebrationKind;
  /** Precedence level 1-13 (lower outranks higher). */
  level: number;
  color: LiturgicalColor;
  altColors: LiturgicalColor[];
  /** Optional memorials or commemorations that may be celebrated instead. */
  options: OptionalCelebration[];
  holyDayOfObligation: boolean;
  penance: PenanceDay | null;
  sundayCycle: 'A' | 'B' | 'C';
  weekdayCycle: 'I' | 'II';
  notes: string[];
  source?: string;
}

export interface CalendarSettings {
  /** US: Epiphany on the Sunday between January 2 and 8. */
  epiphanyOnSunday: boolean;
  /** Most US provinces move the Ascension to the Seventh Sunday of Easter. */
  ascensionOnSunday: boolean;
  /** US: Corpus Christi on the Sunday after Trinity Sunday. */
  corpusChristiOnSunday: boolean;
}

// ---------- Game ----------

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
  /** The language of many of its people (5g-2). Older saves: see PARISH_LANGUAGE. */
  language?: string;
  /** A church that is not a parish: the new cathedral, if you so chose at its dedication. No families of its own. */
  church?: boolean;
  /** A new parish still worshipping in a rented hall, until it builds its church (9b). */
  hall?: boolean;
}

export type ActionType = 'repair' | 'mission' | 'outreach' | 'appeal';

export type LogTone = 'good' | 'bad' | 'neutral';

export interface LogEntry {
  id: number;
  date: string;
  text: string;
  tone: LogTone;
}

/** Totals for the most recent stretch of weeks advanced. */
export interface WeekReport {
  weeks: number;
  income: number;
  expenses: number;
  /** Of the expenses: clergy salaries, and the archdiocese's payments into the priests' retirement fund. */
  clergy?: number;
}

/** An event or crisis waiting on your decision (Stage 6). Some run over several steps. */
export interface GameEvent {
  id: string;
  kind: string;
  week: number;
  /** The week the usual course is taken if you have not decided. */
  due: number;
  step?: number;
  data?: Record<string, string | number>;
}

/** Something that will happen on a later week because of a decision. */
export interface ScheduledEffect {
  week: number;
  kind: string;
  data?: Record<string, string | number>;
}

/** Something about one man that needs the Archbishop's decision (5f). */
export type MatterKind = 'illness' | 'funeral' | 'burnout' | 'discernment' | 'laicization' | 'recall' | 'agreement';

export interface Matter {
  id: string;
  clericId: string;
  kind: MatterKind;
  /** The week it arose, and the week a default is taken if you have not decided. */
  week: number;
  due: number;
  /** For a funeral: the parish he last served. */
  parishId?: string;
}

export type PayLevel = 'modest' | 'standard' | 'generous';

/** How the archdiocese pays its priests and supports its retired ones. */
export interface PaySettings {
  salary: PayLevel;
  pension: PayLevel;
  /** What the archdiocese pays into the retirement fund for each active diocesan priest. */
  contribution: 'none' | PayLevel;
}

export interface PensionFund {
  balance: number;
  /** The last year the Retirement Fund collection was taken, and the Sunday it is announced for. */
  collectedYear?: number;
  collectionWeek?: number;
  /** The funded level last warned about, so each warning is given once. */
  warned?: 'under' | 'critical';
}

/** A priest or deacon of the archdiocese who has died. */
export interface Necrology {
  id: string;
  name: string;
  title: string;
  born: number;
  died: number;
  ordained: number;
  deacon: boolean;
}

export interface GameState {
  version: 2;
  archdioceseName: string;
  /** Day number (days since 1970-01-01) of the Sunday that begins the current week. */
  weekStart: number;
  resources: Resources;
  parishes: Parish[];
  /** Decisions taken this week. */
  actionsUsed: number;
  lastAppealYear: number | null;
  /** Week (day number of its Sunday) of each parish's most recent parish mission. */
  lastMission: Record<string, number>;
  lastOutreach: number | null;
  lastReport: WeekReport | null;
  log: LogEntry[];
  nextLogId: number;
  rngSeed: number;
  /** Vestment designs, edited in the Vestments tab. */
  designs: DesignBook;
  /** What the cathedral sacristy owns. */
  sacristy: Sacristy;
  /** Your coat of arms as Archbishop. */
  arms: Arms;
  /** The new cathedral, from design to dedication. */
  cathedral: CathedralProject;
  /** The priests and deacons of the archdiocese. */
  clergy: Cleric[];
  /** This year's personnel cycle: the board's proposals and your own moves for July 1. */
  personnel?: { year: number; moves: PersonnelMove[]; done?: boolean };
  /** Who holds each office of the curia: a cleric's or lay person's id (data/clergy/curia.ts). */
  /** Resignations offered at 75 (c. 538 §3) or for ill health, and what you decided. */
  retirements?: { clericId: string; year: number; status: 'pending' | 'july' | 'stay'; reason: 'age' | 'health' }[];
  /** Petitions to make a priest a Monsignor, and the week the answer comes. */
  honors?: { clericId: string; week: number }[];
  /** Priests on the province's list of candidates for the episcopate (c. 377 §2). */
  bishopList?: string[];
  /** Applicants, seminarians, and the June ordinations. */
  seminary?: {
    seminarians: Seminarian[];
    applicants: Applicant[];
    waiting?: Applicant[];
    ordination?: { year: number; date: number; motto: string; done?: boolean };
    /** Men asking about the priesthood, before they apply (7a). */
    inquirers?: Inquirer[];
    /** Vocation programs the archdiocese runs. */
    programs?: string[];
    /** Each year's count: men who began to inquire, and who applied. */
    tally?: { year: number; inquiries: number; applied: number }[];
  };
  /** The see you were sent to (5g-2): its preset, patron, and the old cathedral's dedication. Older saves: Port Saint Clare. */
  see?: SeeState;
  /** You (5g). Older saves are asked to set him up once. */
  archbishop?: Archbishop;
  /** The Mass of the 1962 Missal: where it is authorized, and the priests who may celebrate it (8a). */
  latinMass?: { sites: LatinSite[]; priests?: string[]; started?: boolean };
  /** The permanent diaconate program (7d). */
  diaconate?: Diaconate;
  /** The archdiocese's own seminary (7c). */
  ownSeminary?: OwnSeminary;
  /** What you hand to your curia, by kind of decision, and the sum above which everything comes to you. */
  /** A scene of the Archbishop's own duties being played (Stage 12). */
  scene?: import('./engine/scenes').Scene;
  /** How each kind of duty is handled, and whom you have visited. */
  duties?: { modes?: Partial<Record<import('./engine/scenes').DutyKind, import('./engine/scenes').DutyMode>>; lastVisit?: Record<string, number>; lastLetter?: number; lastConfession?: number; lastQuestions?: number; lastTeaching?: number; pendingRite?: import('./engine/rites').PendingRite };
  /** Rome: the next consistory, and a cardinal's rites waiting their turn (11a). */
  rome?: import('./engine/cardinal').Rome;
  /** Active orders and societies, one per kind of work (10b). */
  active?: import('./engine/activeFx').Active;
  /** Contemplative communities and invitations to them (10a). */
  religious?: import('./engine/religious').Religious;
  /** Acts to be put in writing, and the archive of signed documents (12b). */
  documents?: { pending: import('./engine/letters').PendingDoc[]; archive: import('./engine/letters').ArchivedDoc[] };
  /** Your episcopal seal (12b). */
  seal?: Partial<import('./engine/letters').Seal>;
  /** A diocesan synod under way (9e). */
  synod?: import('./engine/synod').Synod;
  /** The archdiocese's particular laws (9e): what you have changed from how things stood. */
  laws?: Record<string, import('./engine/synod').LawState>;
  /** The week the last synod closed. */
  lastSynod?: number;
  /** Your province: the suffragan sees and the appeal tribunal (9d); undefined in an older save, when the see's stand. */
  province?: import('./engine/province').Province;
  /** Schools, Catholic Charities, cemeteries, and health care (9c); undefined in an older save, when the usual stand. */
  institutions?: import('./engine/institutions').Institutions;
  /** The parish assessment, percent (c. 1263; 9b). */
  assessment?: number;
  /** Who takes the week's parish decisions: you, or your curia by the rules you set (9b). */
  parishCare?: import('./engine/parishCare').ParishCare;
  /** The councils of the archdiocese (9a); undefined in an older save, when your predecessor's stand. */
  councils?: import('./engine/councils').Councils;
  /** Before the first week of a game begun with nobody in office: you staff the churches and the curia. */
  staffingSetup?: true;
  delegation?: { modes: Partial<Record<'religious' | 'synod' | 'province' | 'tribunal' | 'schools' | 'charities' | 'cemeteries' | 'health' | 'parishes' | 'routine' | 'calendar' | 'clergy' | 'funerals' | 'retirements' | 'personnel' | 'admin' | 'cathedral' | 'applicants' | 'formation' | 'diaconate', 'ask' | 'delegate' | 'auto'>>; limit?: number };
  /** Events and crises awaiting your decision (Stage 6), and their bookkeeping. */
  events?: GameEvent[];
  /** Effects that land on a later week: an Easter Vigil, a verdict, a settlement. */
  scheduled?: ScheduledEffect[];
  /** No crises before this week (for tests). */
  nextCrisis?: number;
  /** This year's crises: how many, and the weeks they come (none to three a year). */
  crisisPlan?: { year: number; weeks: number[] };
  /** Every parish counts its collections with two counters and an outside audit (after an embezzlement). */
  auditControls?: boolean;
  /** Parishes merged into others, and those whose future was considered and left as it is ("considered-<id>"). */
  mergedFrom?: string[];
  /** Properties sold. */
  soldProperty?: number;
  /** Once in a game: an invalid baptismal formula found; an alleged apparition. */
  baptismCase?: boolean;
  apparition?: boolean;
  /** Abuse allegations turned off in the New Game screen (6d). */
  abuseOff?: boolean;
  /** Big moments waiting to be shown, and whether to show them. */
  announcements?: import('./engine/announce').Announcement[];
  announceOff?: boolean;
  /** The game has ended (11c, 11d): elected Pope, or retired. */
  ended?: { kind: 'pope' | 'retired'; week: number; title: string; formerly: string };
  /** Your own resignation at seventy-five, a coadjutor, and the eightieth year (11d). */
  myResignation?: import('./engine/resignation').MyResignation;
  /** Your own tomb, designed in your lifetime; your predecessor and his; the cardinals' hats in the vault. */
  tomb?: import('./engine/tomb').TombDesign;
  predecessorInfo?: import('./engine/tomb').PredecessorInfo;
  galeri?: string[];
  /** The Archbishop before you, when you succeeded him. */
  predecessor?: string;
  /** Clergy of the archdiocese with a credible allegation, published as the Charter asks. */
  credibleList?: string[];
  /** A Chapter 11 reorganization under way: annual payments to the survivors' trust. */
  bankruptcy?: boolean;
  /** A lookback window for old claims has come (once at most). */
  lookbackDone?: boolean;
  /** The year each calendar event last happened, by kind. */
  calendarDone?: Record<string, number>;
  /** The year you last made a canonical visitation of each parish (c. 396). */
  visitations?: Record<string, number>;
  /** The age for Confirmation in the archdiocese, once set. */
  confirmationAge?: 'restored' | 'middle' | 'high';
  /** Those received into the Church each Easter. */
  converts?: { year: number; count: number }[];
  /** Matters about individual clergy awaiting your decision (5f). */
  matters?: Matter[];
  pay?: PaySettings;
  /** The retirement fund for diocesan priests. */
  pensionFund?: PensionFund;
  /** The clergy who have died, remembered at Mass each year in November. */
  necrology?: Necrology[];
  curia?: Partial<Record<'vicarGeneral' | 'moderator' | 'judicialVicar' | 'chancellor' | 'financeOfficer' | 'vocations' | 'consecratedLife', string>>;
}

/** A change of assignment for July 1. */
export interface PersonnelMove {
  id: string;
  clericId: string;
  parishId?: string;
  role: ClericRole;
  reason: string;
  status: 'pending' | 'accepted' | 'declined';
  source: 'board' | 'archbishop';
}

/** week: one week. month: up to 4 weeks. feast: up to 26 weeks. Skips stop at a week with a major celebration. */
export type AdvanceMode = 'week' | 'month' | 'feast';

export type GameAction =
  | { type: 'ADVANCE'; mode: AdvanceMode }
  | { type: 'TAKE_ACTION'; action: ActionType; parishId?: string }
  | { type: 'LOAD'; state: GameState }
  | { type: 'SET_DESIGN'; order: ClericalOrder; color: LiturgicalColor; tier: Tier; key: DesignKey; value: string; scope?: DesignScope }
  | { type: 'CLEAR_OVERRIDE'; order: ClericalOrder; color: LiturgicalColor; tier: Tier; key: DesignKey; level: 'color' | 'cleric' }
  | { type: 'APPLY_PRESET'; preset: PresetId; scope?: DesignScope; order?: ClericalOrder; color?: LiturgicalColor; tier?: Tier }
  | { type: 'SET_ARMS'; arms: Partial<Arms> }
  | { type: 'SET_CATHEDRAL'; key: CathedralKey | 'title' | 'naming'; value: string }
  // Test mode only
  | { type: 'TEST_ADD_FUNDS'; amount: number }
  | { type: 'TEST_SET_FUNDS'; amount: number }
  | { type: 'RUSH_ORDER'; item: CommissionItem; order: ClericalOrder; color?: LiturgicalColor; tier?: Tier }
  | { type: 'DELIVER_NOW'; id: number }
  | { type: 'ORDER_SET'; color: LiturgicalColor; tier: Tier; pieces: SetPiece[]; rush?: boolean }
  | { type: 'SET_DEACON_KIND'; kind: DeaconKind }
  | { type: 'SET_PARISH_DESIGN'; color?: LiturgicalColor; key: DesignKey; value: string }
  | { type: 'CLEAR_MINE'; tier: Tier; key: DesignKey }
  | { type: 'SET_APPEARANCE'; order: ClericalOrder; key: AppearanceKey; value: string }
  | { type: 'COPY_DESIGN'; order: ClericalOrder; color: LiturgicalColor; tier: Tier; to: 'colors' | 'clerics' | 'tiers' }
  | { type: 'COMMISSION'; item: CommissionItem; order: ClericalOrder; color?: LiturgicalColor; tier?: Tier }
  | { type: 'NEW_GAME'; options?: NewGameOptions }
  | { type: 'COUNCIL'; op: 'add' | 'remove' | 'pastoral' | 'elect'; body?: 'finance' | 'presbyteral' | 'consultors'; id?: string; on?: boolean }
  | { type: 'RELIGIOUS'; op: 'invite'; order: string; site: import('./data/religious').SiteKind }
  | { type: 'RESIGN'; op: 'coadjutor' }
  | { type: 'TOMB'; who: 'own' | 'predecessor'; design: import('./engine/tomb').TombDesign }
  | { type: 'CONCLAVE'; op: 'oath' | 'vote' | 'course' | 'accept' | 'refuse' | 'name'; id?: string; index?: number }
  | { type: 'ANNOUNCE'; op: 'dismiss' | 'dismiss-all' | 'off' | 'on'; id?: string }
  | { type: 'ACTIVE'; op: 'invite' | 'end'; order?: string; parishId?: string; work?: import('./data/activeOrders').WorkKind }
  | { type: 'SEAL'; patch: Partial<import('./engine/letters').Seal> }
  | { type: 'DOCUMENT'; op: 'chancellor'; id: string }
  | { type: 'SCENE'; op: 'start' | 'choose' | 'close' | 'mode'; kind?: import('./engine/scenes').DutyKind; target?: string; index?: number; mode?: import('./engine/scenes').DutyMode }
  | { type: 'SYNOD'; op: 'call' | 'agenda' | 'sign' | 'dissolve' | 'decree'; agenda?: { law: string; option: string }[]; signed?: string[]; law?: string; option?: string }
  | { type: 'INSTITUTIONS'; op: 'hire' | 'lever' | 'tuition' | 'open' | 'close'; agency?: import('./data/institutions').AgencyId; id?: string | null; key?: 'charities' | 'perpetual'; value?: string; parishId?: string }
  | { type: 'PARISHES'; op: 'assessment' | 'found' | 'merge' | 'build' | 'care'; value?: number; spec?: import('./engine/parishes').FoundSpec; from?: string; into?: string; parishId?: string; care?: Partial<import('./engine/parishCare').ParishCare> }
  | { type: 'STAFFING'; op: 'post' | 'create' | 'fill' | 'finish'; clericId?: string; parishId?: string; role?: ClericRole; spec?: import('./engine/staffingSetup').NewClericSpec }
  | { type: 'MATTER'; id: string; choice: string }
  | { type: 'EVENT'; id: string; choice: string }
  | { type: 'LATIN_MASS'; op: 'authorize' | 'invite' | 'delegate' | 'end'; place?: string; society?: 'fssp' | 'icksp'; site?: string; priest?: string }
  | { type: 'DIACONATE'; op: 'open' | 'director' | 'wives' | 'accept' | 'decline'; id?: string }
  | { type: 'OWN_SEMINARY'; op: 'design' | 'found' | 'staff' | 'unstaff' | 'rome'; key?: string; value?: string; id?: string; shared?: boolean }
  | { type: 'SET_DELEGATION'; key: string; value: string }
  | { type: 'TEST_EVENT'; kind: string }
  | { type: 'SET_ARCHBISHOP'; archbishop: Archbishop; appearance?: Appearance; mode: 'new' | 'setup' | 'edit' }
  | { type: 'TEST_MATTER'; kind: MatterKind; id?: string }
  | { type: 'SET_PAY'; key: keyof PaySettings; value: string }
  | { type: 'PENSION_FUND'; op: 'collection' | 'transfer'; amount?: number }
  | { type: 'RETIREMENT'; id: string; choice: 'now' | 'july' | 'stay' }
  | { type: 'PETITION_MONSIGNOR'; id: string }
  | { type: 'BISHOP_LIST'; id: string }
  | { type: 'SEMINARY'; op: 'accept' | 'wait' | 'decline' | 'date' | 'motto' | 'ordain-now' | 'program'; id?: string; seminary?: string; date?: number; motto?: string }
  | { type: 'APPOINT'; office: 'vicarGeneral' | 'moderator' | 'judicialVicar' | 'chancellor' | 'financeOfficer' | 'vocations' | 'consecratedLife'; id: string | null }
  | { type: 'PERSONNEL'; op: 'accept' | 'decline' | 'plan' | 'cancel' | 'now'; id?: string; clericId?: string; parishId?: string; role?: ClericRole }
  | { type: 'SET_CLERIC_APPEARANCE'; id: string; key: AppearanceKey; value: string }
  | { type: 'SET_SEMINARIAN_APPEARANCE'; id: string; key: AppearanceKey; value: string }
  | { type: 'SET_SHOP_DESIGN'; item: 'rosaries' | 'cards' | 'medals' | 'guide'; key: string; value: string }
  | { type: 'SET_CATHEDRAL_LIFE'; key: 'upkeep' | 'visitors' | 'music' | 'hours' | 'shop'; value: string }
  | { type: 'CATHEDRAL_PROJECT'; op: 'consents' | 'reopen' | 'campaign' | 'ground' | 'loan' | 'transfer' | 'decide' | 'test-skip' | 'decree' | 'schedule' | 'basilica' | 'endow' | 'add' | 'translate' | 'parish-status'; value?: number; tithe?: boolean };

// ---------- Clergy (Stage 5) ----------

/** How a cleric belongs to the archdiocese. */
export type ClericKind =
  /** A priest incardinated in the archdiocese (c. 265). */
  | 'diocesan'
  /** A priest of a religious institute, serving by agreement with his superior (c. 681-682). */
  | 'religious'
  /** A priest incardinated elsewhere, serving here by written agreement with his bishop (c. 271). */
  | 'extern'
  | 'permanent-deacon'
  | 'transitional-deacon';

export type ClericRole = 'pastor' | 'vicar' | 'deacon' | 'residence' | 'rector' | 'seminary' | 'none';

export interface Skills {
  preaching: number;
  administration: number;
  pastoral: number;
  liturgy: number;
}

export interface Cleric {
  id: string;
  /** Given name and surname, e.g. "Michael Doyle". */
  name: string;
  kind: ClericKind;
  status: 'active' | 'retired' | 'leave';
  born: number;
  /** Year of ordination to the priesthood (for deacons, to the diaconate). */
  ordained: number;
  /** For a religious, his institute; for an extern priest, his home diocese. */
  community?: string;
  /** Postnominal letters of a religious institute, e.g. "OFM". */
  postnominal?: string;
  /** A permanent deacon's wife, if he is married. */
  wife?: string;
  skills: Skills;
  languages: string[];
  /** Academic degrees, e.g. "JCL" (licentiate in canon law). */
  degrees: string[];
  health: number;
  morale: number;
  /** All his traits; only those in `known` have shown themselves. */
  traits: string[];
  known: string[];
  appearance: Appearance;
  assignment: { parishId?: string; role: ClericRole; since: number };
  history: { year: number; text: string }[];
  monsignor?: boolean;
  /** Which papal honor: a Prelate of Honor (red piping, as a bishop's) or, since 2013 the only one for diocesan priests, a Chaplain of His Holiness (purple piping). */
  monsignorRank?: 'prelate' | 'chaplain';
  /** Away from his assignment until a week: to recover, to rest, to discern, or awaiting the Holy See's answer. */
  leave?: { until: number; kind: 'illness' | 'sabbatical' | 'discernment' | 'petition' | 'suspended' | 'investigation' | 'studies' };
  /** Studying in Rome for this degree (7c). */
  studying?: string;
  /** He will leave the archdiocese that week (a friar recalled, a priest going home). */
  leaving?: { week: number; why: string; replace?: boolean };
  /** For an extern priest: the year his agreement ends, on July 1. */
  agreementUntil?: number;
}

// ---------- Vestments ----------

export type ClericalOrder = 'deacon' | 'priest' | 'archbishop';

export type GarmentId =
  | 'cassock'
  | 'amice'
  | 'alb'
  | 'cincture'
  | 'pectoral-cross'
  | 'stole'
  | 'dalmatic'
  | 'chasuble'
  | 'pallium'
  | 'zucchetto'
  | 'mitre'
  | 'crosier'
  | 'fascia'
  | 'surplice'
  | 'rochet'
  | 'mozzetta'
  | 'biretta'
  | 'ring'
  | 'cope'
  | 'humeral-veil'
  | 'maniple'
  | 'tunicle'
  | 'buskins'
  | 'gloves'
  | 'cappa-magna';

/** Law: required by the liturgical books. Custom: traditional, not required. Regional: varies by place. */
export type RuleKind = 'LAW' | 'CUSTOM' | 'REGIONAL';

export interface GarmentDef {
  id: GarmentId;
  name: string;
  description: string;
  /** What the garment signifies, in the Church's tradition. */
  meaning?: string;
  /** Traditional vesting prayer (from the Missale Romanum; optional in the current Missal). */
  prayer?: string;
  source: string;
}

export type ChasubleStyle = 'gothic' | 'roman' | 'borromean' | 'spanish' | 'monastic';
export type MitreKind = 'simplex' | 'auriphrygiata' | 'pretiosa';

/** One garment as worn on a given day. */
export interface VestedGarment {
  id: GarmentId;
  /** Liturgical color for colored vestments; undefined for white linen and the like. */
  color?: LiturgicalColor;
  rule: RuleKind;
  /** Why it's worn (or how) on this occasion. */
  note: string;
  /** Worn beneath another vestment, so not visible. */
  hidden?: boolean;
}

export interface VestingOptions {
  /** Use an alternate permitted color (rose, gold, black...). */
  color?: LiturgicalColor;
  /** Show the color even if it isn't permitted on this day (for designing). */
  anyColor?: boolean;
  /** For a deacon: transitional (a cleric preparing for the priesthood) or permanent. */
  deaconKind?: DeaconKind;
  chasubleStyle: ChasubleStyle;
  /** A stational or more solemn Mass (dalmatic under the chasuble and pallium for the archbishop). */
  solemn: boolean;
  /** Which liturgy: Mass (default), solemn Vespers, or Exposition and Benediction; or choir dress. */
  rite?: Rite;
  /** A priest who is a Monsignor, for his choir dress. */
  monsignor?: 'prelate' | 'chaplain';
  /** A religious bishop's habit, worn in place of the cassock; `choir`: also in choir, rather than the bishop's choir dress. */
  habit?: HabitInfo;
  /** Which Missal: the current one (default) or the Missal of 1962 (the extraordinary form, under Traditionis custodes). */
  form?: 'current' | '1962';
  /** For an archbishop in choir: the cappa magna in place of the mozzetta. */
  cappaMagna?: boolean;
  /** A cardinal (11a): scarlet in place of violet (Ut sive sollicite, 1969). */
  cardinal?: boolean;
}

export interface HabitInfo {
  color: string;
  label: string;
  order: string;
  belt?: 'cord' | 'leather' | 'cincture';
  scapular?: boolean;
  scapularColor?: string;
  choir: boolean;
  /** The order's cloak, drawn over the habit when worn (in choir, if he chooses). */
  cloak?: string;
  /** Whether the cloak has its own hood over the shoulders. */
  cloakHood?: boolean;
  /** The hood on a short shoulder cape, or alone. */
  capuce?: 'cape' | 'hood';
}

export type Rite = 'mass' | 'vespers' | 'benediction' | 'choir' | 'house';
export type DeaconKind = 'permanent' | 'transitional';

/** One piece of a matching set: a cleric's vestments or cope, or the altar. */
export interface SetPiece {
  item: 'vestments' | 'cope' | 'altar' | 'veil';
  order: ClericalOrder;
}

export interface Vesting {
  order: ClericalOrder;
  occasion: string;
  color: LiturgicalColor;
  colorOptions: LiturgicalColor[];
  garments: VestedGarment[];
  mitre?: MitreKind;
  notes: string[];
  /** A cardinal's scarlet: in choir the whole cassock; elsewhere the piping, sash, and zucchetto. */
  scarlet?: 'choir' | 'trim';
}

// ---------- Vestment design and the sacristy ----------

export type DesignKey =
  | 'choirLace'
  | 'chasubleCut'
  | 'dalmaticCut'
  | 'stoleShape'
  | 'fabric'
  | 'orphrey'
  | 'symbol'
  | 'embroidery'
  | 'albStyle'
  | 'amice'
  | 'cincture'
  | 'mitreStyle'
  | 'crosier'
  | 'pectoralCross'
  | 'ring'
  | 'orphreyColor'
  | 'edging'
  | 'stoleEnds'
  | 'stoleEmblem'
  | 'laceUnderlay'
  | 'copeHood'
  | 'morse'
  | 'veilStyle'
  | 'frontal'
  | 'chaliceVeil'
  | 'burse';

export type VestmentDesign = Record<DesignKey, string>;

/** vestments: the colored vestments of one cleric in one color. linens: alb, amice, cincture. insignia: the archbishop's. */
export type CommissionItem = 'vestments' | 'cope' | 'linens' | 'insignia' | 'veil' | 'altar';

/**
 * Each color has three sets: lavish (solemnities and the great Sundays), standard (Sundays in
 * Ordinary Time and feasts), and plain (weekdays and memorials). The day decides which is used.
 */
export type Tier = 'lavish' | 'standard' | 'plain';

/** Key for one cleric's set in one color and tier, e.g. "priest:violet:plain". */
export type ColorKey = `${ClericalOrder}:${LiturgicalColor}:${Tier}`;
/** Key for the altar's set in one color and tier, e.g. "white:lavish". */
export type AltarKey = `${LiturgicalColor}:${Tier}`;

/**
 * Designs are kept separately for each cleric and, for colored vestments, each color.
 * Each holds only the choices for its own group of keys.
 */
/**
 * Where a design change goes: the set style (one per tier, for every color, cleric, cope, and altar),
 * an override for one color, or an override for one cleric in one color.
 */
export type DesignScope = 'style' | 'color' | 'cleric' | 'mine';
export type PresetId = 'gothic' | 'roman' | 'simple' | 'recommended';

export interface DesignBook {
  /** The set styles: lavish, standard, and plain. */
  styles?: Partial<Record<Tier, Partial<VestmentDesign>>>;
  /** Changes for one color of a set (vestments, cope, and altar), e.g. "violet:plain". */
  colorOverrides?: Partial<Record<AltarKey, Partial<VestmentDesign>>>;
  /** Changes for one cleric in one color and set (the most specific layer). */
  colored: Partial<Record<ColorKey, Partial<VestmentDesign>>>;
  linens: Partial<Record<ClericalOrder, Partial<VestmentDesign>>>;
  insignia: Partial<VestmentDesign>;
  /** No longer used (altar designs are part of the set styles and color overrides); kept for old saves. */
  altar?: Partial<Record<AltarKey, Partial<VestmentDesign>>>;
  /** 2 once designs use set styles. */
  layout?: number;
  /** The humeral veil (always white). */
  veil?: Partial<VestmentDesign>;
  /** Whether the deacon shown is a permanent or transitional deacon. */
  deaconKind?: DeaconKind;
  /** How each cleric looks (cosmetic). */
  appearance?: Partial<Record<ClericalOrder, Partial<Appearance>>>;
  /** The Archbishop's own set, by tier: his choices over the cathedral's set, in every color. */
  mine?: Partial<Record<Tier, Partial<VestmentDesign>>>;
  /** The one design for every priest outside the cathedral: for all colors, and changes for single colors. */
  parish?: { all?: Partial<VestmentDesign>; colors?: Partial<Record<LiturgicalColor, Partial<VestmentDesign>>> };
}

export type AppearanceKey = 'skin' | 'hair' | 'hairStyle' | 'beard' | 'glasses';
export type Appearance = Record<AppearanceKey, string>;

export interface OwnedVestments {
  /** Short description, e.g. "Gothic cut, silk brocade, hand goldwork". */
  label: string;
  /** The choices it was made with (only its own group of keys). */
  design: Partial<VestmentDesign>;
  beauty: number;
  durability: number;
  /** Week (day number of its Sunday) it was acquired; null for what the cathedral already had. */
  acquired: number | null;
}

export interface PendingCommission extends OwnedVestments {
  id: number;
  item: CommissionItem;
  order: ClericalOrder;
  color?: LiturgicalColor;
  tier?: Tier;
  cost: number;
  /** Week it was ordered and week it will be delivered (day numbers of Sundays). */
  ordered: number;
  due: number;
  /** Pieces ordered together as one set share a batch and arrive together. */
  batch?: number;
}

export interface Sacristy {
  colored: Partial<Record<ColorKey, OwnedVestments>>;
  linens: Partial<Record<ClericalOrder, OwnedVestments>>;
  insignia: OwnedVestments;
  copes: Partial<Record<ColorKey, OwnedVestments>>;
  veil?: OwnedVestments;
  altar: Partial<Record<AltarKey, OwnedVestments>>;
  pending: PendingCommission[];
  nextId: number;
}

// ---------- Heraldry ----------

export type Tincture = 'or' | 'argent' | 'gules' | 'azure' | 'vert' | 'purpure' | 'sable';
export type Division = 'plain' | 'per-pale' | 'per-fess' | 'per-bend' | 'chevron' | 'quarterly' | 'chief';

/** The archbishop's personal arms, impaled with the arms of the archdiocese. */
export interface Arms {
  field: Tincture;
  division: Division;
  /** Second tincture of a divided field, or of the ordinary (chevron, chief). */
  second: Tincture;
  charge: string;
  chargeTincture: Tincture;
  /** 1, or 3 arranged two and one. */
  count: 1 | 3;
  motto: string;
  /** The arms of the see, impaled on the dexter (5g-2). Older saves: Port Saint Clare's. */
  see?: { field: Tincture; charge: string; tincture: Tincture; blazon: string };
}

// ---------- The new cathedral ----------

/**
 * The old Cathedral of the Immaculate Conception serves as the pro-cathedral while a new cathedral is
 * designed and built. Stages after design (consents, fundraising, construction, dedication) come in part 4d.
 */
export type ProjectStage = 'design' | 'consents' | 'permits' | 'ready' | 'building' | 'complete' | 'dedicated';

/** The cathedral building fund, kept apart from the treasury (c. 1267 §3). */
export interface BuildingFund {
  /** Cash in hand. */
  balance: number;
  /** Campaign pledges still to be paid. */
  pledged: number;
  /** Everything received, from all sources. */
  received: number;
  /** Borrowed against the pledges, still owed. */
  loan: number;
}

export interface CapitalCampaign {
  /** Week it opened. */
  started: number;
  /** Total pledged. */
  total: number;
  /** Paid so far. */
  paid: number;
  /** A tenth of what is received goes to the poor. */
  tithe: boolean;
}

/** An event in the project awaiting the archbishop's decision. */
export interface ProjectDecision {
  event: string;
  amount?: number;
  name?: string;
  thing?: string;
  roll?: number;
}

export interface CathedralProject {
  stage: ProjectStage;
  /** Chosen before the dedication: the new cathedral is also a parish church (as most US cathedrals are), or not. */
  notParish?: boolean;
  design: CathedralDesign;
  /** The cost and years the councils consented to. */
  budget?: number;
  years?: number;
  /** Cost overruns and savings since. */
  costAdjust: number;
  consentWeek?: number;
  permitWeek?: number;
  /** Why the councils last refused. */
  refusal?: string;
  fund: BuildingFund;
  campaign?: CapitalCampaign;
  campaignsHeld: number;
  loanPending?: { amount: number; week: number };
  /** Index into the phases of construction. */
  phase: number;
  phaseSpent: number;
  spent: number;
  started?: number;
  finished?: number;
  /** Work stopped until this week (a delay). */
  pausedUntil?: number;
  stalled?: boolean;
  decision?: ProjectDecision;
  eventsSeen: string[];
  nextEvent: number;
  /** Parts named for benefactors. */
  named: string[];
  /** The Holy See's decree making the new church the cathedral: when it is expected, and whether it has come. */
  decreeWeek?: number;
  decree?: boolean;
  /** The Sunday (week) chosen for the dedication, and the week it took place. */
  dedicationWeek?: number;
  dedicated?: number;
  /** The petition to become a minor basilica: when the answer comes, and whether it was granted. */
  basilicaWeek?: number;
  basilica?: boolean;
  basilicaRefusal?: string;
  /** How the cathedral is kept and run after its dedication. */
  life?: CathedralLife;
  /** What has been added since the dedication, and what is being added. */
  growth?: CathedralGrowth;
}

export interface CathedralGrowth {
  /** Ids of additions finished (data/cathedral/additions.ts). */
  built: string[];
  current?: { id: string; cost: number; weeks: number; spent: number; start: number; stalled?: boolean };
  /** The former archbishops have been laid in the crypt. */
  translated?: boolean;
}

/** The cathedral after its dedication. The four choices are ids from data/cathedral/life.ts. */
export interface CathedralLife {
  upkeep: string;
  visitors: string;
  music: string;
  hours: string;
  /** What the shop stocks. */
  shop: string[];
  /** The shop's own items as designed: item -> slot -> option (data/cathedral/shopDesign.ts). */
  shopDesign?: Partial<Record<string, Record<string, string>>>;
  /** 0-100: the state of the building. */
  condition: number;
  /** An endowment whose income keeps the cathedral. */
  endowment: number;
  /** Inquiries about vocations begun at the cathedral, for the clergy stage. */
  vocations: number;
  visitorsTotal: number;
  lastWeek?: { visitors: number; income: number; costs: number };
}

/** Choices made when starting a new game. */
export interface NewGameOptions {
  /** The curia staffed as usual, or every office vacant. */
  curia?: 'default' | 'empty';
  /** Nobody in office: every church and office vacant, staffed by you before the first week. */
  staffing?: 'choose';
  /** Abuse allegations (6d): on unless turned off. */
  abuse?: boolean;
  /** The archdiocese: a preset, and optionally your own names for the city and the pro-cathedral (5g-2). */
  see?: { preset: string; city?: string; proCathedral?: string; cardinalSee?: import('./data/cardinal').CardinalSee };
  /** Your Archbishop, from the character creator (5g). */
  archbishop?: Archbishop;
  appearance?: Appearance;
  /** 11c-11d: succeed the last Archbishop in this archdiocese as it stands; or begin afresh with him reigning as Pope. */
  succession?: boolean;
  pope?: import('./engine/conclave').Pope;
}

export interface SeeState {
  preset: string;
  /** Giving per attending family, and parish running costs, against Port Saint Clare's. */
  giving?: number;
  costs?: number;
  /** How much more (or less) its people go to Mass than Port Saint Clare's, all else equal: the see's character. */
  attendanceBias?: number;
  proCathedral: string;
  /** Whether its archbishops are usually made cardinals (11a). Older saves: by the preset. */
  cardinalSee?: import('./data/cardinal').CardinalSee;
  dedication: { month: number; day: number };
  patron: { id: string; title: string; month: number; day: number; replaces?: string; saint?: string; bell?: string; female?: boolean; robe?: string; holds?: 'monstrance' | 'crozier' | 'lily' | 'book' | 'cross' };
}

/** You, the Archbishop (5g). His look is kept with the vestment designs (designs.appearance.archbishop). */
export interface Archbishop {
  given: string;
  surname: string;
  /** A religious: his order (data/archbishop.ts ORDERS), and the name he took in religion, if any. */
  order?: string;
  religiousName?: string;
  born: number;
  birthplace: string;
  seminary: string;
  degrees: string[];
  background: string;
  /** Skills as allocated, before the bonuses of his seminary and degrees. */
  skills: Record<'preaching' | 'pastoral' | 'administration' | 'liturgy' | 'governance' | 'diplomacy', number>;
  /** One or two strengths and one weakness. */
  traits: string[];
  patron: string;
  motto: string;
  /** The year he was installed here. */
  installed: number;
  /** Test mode: extra points. */
  bonusPoints?: number;
  /** Practice in his own duties (Stage 12): every 10 points adds 1 to a skill, up to 2. */
  practice?: Partial<Record<'preaching' | 'pastoral' | 'administration' | 'liturgy' | 'governance' | 'diplomacy', number>>;
  /** Created a cardinal (11a): when, his titular church, and his order in the College. */
  cardinal?: { created: number; title: string; order: 'priest' };
  /** A religious with a habit: wear it in choir too, as many religious bishops do since 1969 (default), or the bishop's choir dress. */
  choirHabit?: boolean;
  /** A Dominican or Carmelite: wear the order's cloak over the habit in choir (default). */
  cloakInChoir?: boolean;
}

/** A man who has asked to begin formation for the priesthood. */
export interface Applicant {
  id: string;
  name: string;
  born: number;
  /** His parish, or the cathedral. */
  from: string;
  skills: Skills;
  languages: string[];
  traits: string[];
  appearance: Appearance;
  waitUntil?: number;
}

export interface LatinSite {
  id: string;
  /** A church that is not a parish church ('convent', 'cathedral', 'chapel-<id>'), or 'parish:<id>' under a dispensation. */
  place: string;
  label: string;
  families: number;
  since: number;
  /** A dispensation from Rome runs until this week. */
  until?: number;
  /** Your priest delegate (art. 3 §4), or a society that serves it. */
  priest?: string;
  society?: 'fssp' | 'icksp';
}

export interface Diaconate {
  open: boolean;
  /** The director of deacon formation: a priest or a permanent deacon. */
  director?: string;
  /** Wives invited to the formation sessions. */
  wives: boolean;
  /** Men inquiring and applying. */
  inquirers: DeaconMan[];
  applicants: DeaconMan[];
  /** Men in formation, year 1 (aspirancy) to 4. */
  men: DeaconMan[];
  /** Ordained through the program. */
  ordained?: number;
}

export interface DeaconMan {
  id: string;
  name: string;
  born: number;
  from: string;
  language: string;
  wife?: string;
  children?: number;
  work: string;
  skills: Skills;
  traits: string[];
  appearance: Appearance;
  year: number;
  decides?: number;
  /** Not called to orders this year. */
  hold?: number;
  widowed?: boolean;
}

export interface OwnSeminary {
  /** Its patron: "Saint John Vianney Seminary". */
  patron: string;
  chapel: string;
  library: string;
  campus: string;
  seal: { field: Tincture; charge: string; tincture: Tincture; motto: string };
  /** Each step founded: awaiting Rome (shared), building, or open; and shared with neighboring dioceses. */
  stages: Partial<Record<'propaedeutic' | 'college' | 'major', { status: 'approval' | 'building' | 'open'; ready: number; shared?: boolean }>>;
  /** Staff: clergy ids or lay instructors' ids. */
  rector?: string;
  spiritual: string[];
  faculty: string[];
  /** The design's cost has been paid (with the first step). */
  paid?: boolean;
}

/** A man asking about the priesthood: he will apply, or not, after some months of discernment. */
export interface Inquirer {
  id: string;
  name: string;
  from: string;
  language: string;
  since: number;
  /** The week he decides. */
  decides: number;
  older?: boolean;
}

/** A seminarian of the archdiocese, studying at a seminary elsewhere. */
export interface Seminarian extends Applicant {
  /** Year of formation, 1 to 7. */
  year: number;
  seminary: string;
  /** The four dimensions of formation, 1 to 10 (PPF, 6th ed.; Ratio Fundamentalis): grown year by year (7b). */
  dims?: FormationDims;
  /** This year's evaluation: advance, or repeat the year. */
  next?: 'advance' | 'repeat';
  /** This summer's assignment, and those of past summers. */
  summer?: string;
  summers?: string[];
  /** Away from formation for a year, returning in August of this year. */
  awayUntil?: number;
  /** Not called to orders this year, after the scrutinies. */
  hold?: number;
}

export interface FormationDims {
  human: number;
  spiritual: number;
  intellectual: number;
  pastoral: number;
}
