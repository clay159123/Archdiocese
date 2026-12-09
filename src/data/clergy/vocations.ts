// Fostering vocations (7a): the programs a diocese runs to help young men hear a call, and the names of men from
// each of its communities. Every program has a weekly cost and its own strength; none guarantees a vocation.

export interface VocationProgram {
  id: string;
  label: string;
  /** Dollars a week. */
  cost: number;
  /** How much more often men begin to inquire. */
  inquiries: number;
  /** How much likelier a man discerning goes on to apply. */
  applies: number;
  /** Faith a week (prayer). */
  faith?: number;
  /** Men drawn are older (from campus and careers). */
  older?: boolean;
  tip: string;
}

export const VOCATION_PROGRAMS: VocationProgram[] = [
  { id: 'comeandsee', label: 'Come and See weekends', cost: 600, inquiries: 0.15, applies: 0.15, tip: 'Weekends at the cathedral rectory: Mass, meals with priests, a day at the seminary. Men who come often apply.' },
  { id: 'groups', label: 'Discernment groups in the parishes', cost: 300, inquiries: 0.1, applies: 0.2, tip: 'Monthly evenings with a priest for men asking the question. Fewer drift away while they discern.' },
  { id: 'adoration', label: 'A holy hour for vocations in every parish', cost: 100, inquiries: 0.12, applies: 0.05, faith: 0.004, tip: 'The Lord of the harvest is asked to send laborers (Mt 9:38). The parishes pray; faith deepens.' },
  { id: 'schools', label: 'Vocation talks in schools and youth groups', cost: 400, inquiries: 0.25, applies: 0, tip: 'Priests and seminarians visit high schools and youth ministry. Many young inquirers; fewer are ready yet.' },
  { id: 'campus', label: 'Campus ministry and young professionals', cost: 700, inquiries: 0.18, applies: 0.1, older: true, tip: 'Newman centers and young adult groups: men in their twenties and thirties, with careers behind them.' },
  { id: 'media', label: 'A vocations website and video campaign', cost: 500, inquiries: 0.15, applies: 0, tip: 'Priests telling their stories online. It reaches men who never come to a parish event.' },
  { id: 'serra', label: 'Partner with the Serra Club', cost: 0, inquiries: 0.05, applies: 0.05, tip: 'Lay Catholics who pray for vocations and support seminarians. Free; modest.' },
];

/** Names of men from the archdiocese's communities, by language. */
export const NAMES_BY_LANGUAGE: Record<string, { given: string[]; surnames: string[]; skin: string[] }> = {
  English: { given: ['John', 'Michael', 'Joseph', 'David', 'Andrew', 'Thomas', 'Daniel', 'Mark', 'Stephen', 'Peter', 'Luke', 'Francis', 'Samuel', 'Patrick'], surnames: ['Murphy', 'Sullivan', 'Reilly', 'Walsh', 'Kelly', 'Brennan', 'Schmidt', 'Carter', 'Bishop', 'Hughes', 'Ward', 'Miller'], skin: ['fair', 'light', 'brown', 'dark'] },
  Spanish: { given: ['Juan', 'Carlos', 'Miguel', 'José', 'Luis', 'Jesús', 'Alejandro', 'Diego', 'Francisco', 'Rafael'], surnames: ['García', 'Hernández', 'Moreno', 'Flores', 'Mendoza', 'López', 'Ramírez', 'Torres', 'Castillo', 'Vargas'], skin: ['light', 'olive', 'brown'] },
  Vietnamese: { given: ['Peter', 'Joseph', 'Vincent', 'Dominic', 'Paul', 'John Baptist'], surnames: ['Nguyen', 'Tran', 'Pham', 'Le', 'Vu', 'Hoang'], skin: ['light', 'olive'] },
  Polish: { given: ['Tomasz', 'Piotr', 'Jan', 'Krzysztof', 'Paweł', 'Michał'], surnames: ['Kowalski', 'Nowak', 'Wiśniewski', 'Zieliński', 'Kamiński'], skin: ['fair', 'light'] },
  Tagalog: { given: ['Jose', 'Mark', 'Christian', 'John Paul', 'Rodel', 'Emmanuel'], surnames: ['Santos', 'Reyes', 'Cruz', 'Bautista', 'Dela Cruz', 'Garcia'], skin: ['olive', 'brown'] },
  Igbo: { given: ['Chukwuemeka', 'Chinedu', 'Ikechukwu', 'Emmanuel', 'Kelechi'], surnames: ['Okafor', 'Okeke', 'Nwosu', 'Eze', 'Obi'], skin: ['dark', 'brown'] },
  Korean: { given: ['Andrew', 'Paul', 'Peter', 'Thomas'], surnames: ['Kim', 'Lee', 'Park', 'Choi'], skin: ['light'] },
};
