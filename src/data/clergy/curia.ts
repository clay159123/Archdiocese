// The offices of the diocesan curia, and the lay men and women who may hold some of them.

export type CuriaOffice = 'vicarGeneral' | 'moderator' | 'judicialVicar' | 'chancellor' | 'financeOfficer' | 'vocations' | 'consecratedLife';

export interface OfficeInfo {
  id: CuriaOffice;
  label: string;
  /** What the office is, in a line, with its canons. */
  about: string;
  /** What it does in the game. */
  effect: string;
  /** Whether a lay person may hold it. */
  lay: boolean;
}

export const OFFICES: OfficeInfo[] = [
  // (The Delegate for Consecrated Life is listed last, below.)
  {
    id: 'vicarGeneral',
    label: 'Vicar General',
    about: 'Acts in the Archbishop’s name with ordinary executive power over the whole archdiocese (c. 475, 479). A priest, at least 30, with a doctorate or licentiate in canon law or theology, or truly expert in them (c. 478).',
    effect: 'With administration 6 or more, he handles routine matters: you make two decisions a week instead of one.',
    lay: false,
  },
  {
    id: 'moderator',
    label: 'Moderator of the Curia',
    about: 'Coordinates the chancery’s work under the Archbishop (c. 473 §2). A priest; often the Vicar General.',
    effect: 'A good administrator lowers the chancery’s weekly overhead.',
    lay: false,
  },
  {
    id: 'judicialVicar',
    label: 'Judicial Vicar',
    about: 'Heads the tribunal, which judges marriage nullity and other cases with the Archbishop’s judicial power (c. 1420). A priest, at least 30, with a doctorate or licentiate in canon law; ordinarily not the Vicar General.',
    effect: 'Cases are heard at home and promptly; without one they go to a neighboring tribunal, and the faithful wait.',
    lay: false,
  },
  {
    id: 'chancellor',
    label: 'Chancellor',
    about: 'Keeps the acts and archives of the curia and is its notary (c. 482-484). May be a priest, a deacon, or a lay person of good reputation.',
    effect: 'Petitions to the Holy See are prepared well and answered sooner.',
    lay: true,
  },
  {
    id: 'financeOfficer',
    label: 'Finance Officer',
    about: 'Administers the archdiocese’s goods under the Archbishop and the Finance Council (c. 494). Expert in finance and of proven honesty; may be lay. Appointed for five years, after hearing the College of Consultors and the Finance Council.',
    effect: 'Lowers the archdiocese’s expenses and improves the endowment’s return.',
    lay: true,
  },
  {
    id: 'vocations',
    label: 'Vocations Director',
    about: 'Accompanies young men and women discerning a call to the priesthood or religious life, and visits schools and parishes.',
    effect: 'More inquiries about vocations, especially from a priest the young warm to.',
    lay: false,
  },
  {
    id: 'consecratedLife',
    label: 'Delegate for Consecrated Life',
    about: 'Your liaison with the religious communities in the archdiocese: invitations and foundations (c. 609), the agreements for their works (c. 681), and your part in their life, respecting their autonomy (c. 586). Often a religious sister; a priest or lay person may serve.',
    effect: 'Religious are likelier to accept your invitations, and their business can be delegated to the Delegate.',
    lay: true,
  },
];

/** A lay man or woman (or religious sister) who may serve in the curia. */
export interface LayPerson {
  id: string;
  name: string;
  /** Credentials, e.g. "CPA" or "JCL". */
  credentials: string;
  administration: number;
  finance: number;
  /** Weekly salary when employed. */
  salary: number;
  /** Who they are, in a line. */
  about: string;
  /** A religious sister: shown in her veil. */
  sister?: boolean;
}

export const LAY_CANDIDATES: LayPerson[] = [
  { id: 'walsh', name: 'Sr. Catherine Walsh, RSM', credentials: 'JCL', administration: 8, finance: 5, salary: 900, sister: true, about: 'A Sister of Mercy and canon lawyer; her community receives a stipend for her work.' },
  { id: 'ortiz', name: 'David Ortiz', credentials: 'JCL', administration: 7, finance: 5, salary: 1_800, about: 'A lay canon lawyer, formerly in private practice.' },
  { id: 'hale', name: 'Margaret Hale', credentials: 'CPA', administration: 8, finance: 9, salary: 2_400, about: 'Twenty years as an auditor; a daily communicant at the cathedral.' },
  { id: 'kowalski', name: 'Sr. Teresa Kowalski, OSF', credentials: 'MA', administration: 7, finance: 5, salary: 800, sister: true, about: 'A Franciscan sister who has served religious communities across the country; her community receives a stipend.' },
  { id: 'boylan', name: 'Sr. Anne Boylan, OP', credentials: 'JCL', administration: 8, finance: 4, salary: 900, sister: true, about: 'A Dominican sister and canonist, expert in the law of consecrated life.' },
  { id: 'greene', name: 'Thomas Greene', credentials: 'MBA', administration: 7, finance: 7, salary: 1_900, about: 'A retired bank officer who wants to give his last working years to the Church.' },
];

/** The usual staff at the start. The Moderator is left open: the office is optional (c. 473 §2). */
export const DEFAULT_CURIA: Partial<Record<CuriaOffice, string>> = {
  vicarGeneral: 'doyle',
  judicialVicar: 'whitaker',
  chancellor: 'walsh',
  financeOfficer: 'hale',
  vocations: 'hernandez',
  consecratedLife: 'kowalski',
};
