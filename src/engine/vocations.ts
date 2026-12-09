import type { GameState, Inquirer } from '../types';
import { NAMES_BY_LANGUAGE, VOCATION_PROGRAMS } from '../data/clergy/vocations';
import { toYMD } from './calendar/dates';
import { addLog, clamp } from './log';
import { vocationsFactor } from './curia';
import { effectiveSkills } from './archbishop';
import { isPriest } from './clergy';
import { languageOf } from './assignments';
import { addApplicant, startingSeminary } from './seminary';
import { seminaryDraw } from './ownSeminary';
import { latinVocations } from './latinMass';

// Vocations (7a): men begin to ask about the priesthood, discern for some months, and some apply. What draws them:
// the Vocations Director's work, the programs you run, priests who are happy in their vocation, priests the young warm
// to, prayer, and your own preaching. "The harvest is plentiful, but the laborers are few" (Mt 9:37).

const yearOf = (s: GameState) => toYMD(s.weekStart).year;
const programs = (s: GameState) => VOCATION_PROGRAMS.filter((p) => s.seminary?.programs?.includes(p.id));

/** What makes men more or less likely to inquire, each as a multiplier, for the vocations view. */
export function vocationFactors(s: GameState): { label: string; value: number; tip: string }[] {
  const priests = s.clergy.filter((c) => isPriest(c) && c.status === 'active');
  const morale = priests.length ? priests.reduce((n, c) => n + c.morale, 0) / priests.length : 60;
  const preach = s.archbishop ? effectiveSkills(s.archbishop).preaching : 5;
  return [
    { label: 'The Vocations Director', value: vocationsFactor(s), tip: 'His pastoral gifts, and whether the young warm to him.' },
    { label: 'Your programs', value: 1 + programs(s).reduce((n, p) => n + p.inquiries, 0), tip: 'Each program you run.' },
    { label: 'Priests happy in their vocation', value: clamp(0.6 + morale / 150, 0.6, 1.3), tip: `Their average spirits: ${Math.round(morale)}. Young men notice.` },
    { label: 'Your preaching', value: 0.85 + preach * 0.03, tip: 'A bishop who speaks of the priesthood with joy.' },
    { label: 'A seminary of your own', value: seminaryDraw(s), tip: 'Men see seminarians at home, at the cathedral and in the parishes.' },
    { label: 'The Mass of 1962', value: latinVocations(s), tip: 'Young men from the families attached to the old Mass.' },
  ];
}

export const inquiryMultiplier = (s: GameState) => vocationFactors(s).reduce((n, f) => n * f.value, 1);
export const applyChance = (s: GameState) => clamp(0.32 * (1 + programs(s).reduce((n, p) => n + p.applies, 0)), 0.1, 0.85);

export function toggleProgram(s: GameState, id: string): GameState {
  const p = VOCATION_PROGRAMS.find((x) => x.id === id);
  const sem = s.seminary ?? startingSeminary();
  if (!p) return s;
  const on = sem.programs?.includes(id);
  const next = { ...s, seminary: { ...sem, programs: on ? sem.programs!.filter((x) => x !== id) : [...(sem.programs ?? []), id] } };
  return addLog(next, on ? `You end the program: ${p.label.toLowerCase()}.` : `You begin a vocations program: ${p.label.toLowerCase()}.`);
}

function tally(s: GameState, field: 'inquiries' | 'applied'): GameState {
  const sem = s.seminary!;
  const y = yearOf(s);
  const rows = sem.tally ?? [];
  const row = rows.find((r) => r.year === y) ?? { year: y, inquiries: 0, applied: 0 };
  return { ...s, seminary: { ...sem, tally: [...rows.filter((r) => r.year !== y), { ...row, [field]: row[field] + 1 }].slice(-6) } };
}

/** Each week: new inquiries in the parishes; men who have discerned decide. */
export function advanceVocations(state: GameState, rnd: () => number): GameState {
  let s = state.seminary ? state : { ...state, seminary: startingSeminary() };
  const mult = inquiryMultiplier(s);
  const older = programs(s).some((p) => p.older);
  for (const p of s.parishes) {
    const youth = s.clergy.some((c) => c.status === 'active' && c.assignment.parishId === p.id && c.traits.includes('youth'));
    // About three or four men a year begin to ask, in a see of this size, with no programs.
    if (rnd() < 0.009 * (p.families / 2000) * mult * (youth ? 1.5 : 1)) {
      const lang = languageOf(p) && rnd() < 0.65 ? languageOf(p)! : 'English';
      const names = NAMES_BY_LANGUAGE[lang] ?? NAMES_BY_LANGUAGE.English;
      const pick = <T,>(l: T[]) => l[Math.floor(rnd() * l.length)];
      const man: Inquirer = {
        id: `inq-${s.weekStart}-${Math.floor(rnd() * 1e6)}`,
        name: `${pick(names.given)} ${pick(names.surnames)}`,
        from: p.name, language: lang, since: s.weekStart,
        decides: s.weekStart + (10 + Math.floor(rnd() * 25)) * 7,
        older: older && rnd() < 0.4,
      };
      s = tally({ ...s, seminary: { ...s.seminary!, inquirers: [...(s.seminary!.inquirers ?? []), man] } }, 'inquiries');
    }
  }
  // Those who have discerned long enough decide: some apply; the rest go on with their lives, the better for asking.
  const ready = (s.seminary!.inquirers ?? []).filter((m) => s.weekStart >= m.decides);
  if (ready.length) {
    s = { ...s, seminary: { ...s.seminary!, inquirers: (s.seminary!.inquirers ?? []).filter((m) => !ready.includes(m)) } };
    for (const m of ready) {
      if (rnd() < applyChance(s)) s = tally(addApplicant(s, m.from, rnd, { name: m.name, language: m.language, older: m.older }), 'applied');
    }
  }
  // Prayer for vocations deepens the faith of those who pray.
  const prayer = programs(s).reduce((n, p) => n + (p.faith ?? 0), 0);
  if (prayer) s = { ...s, resources: { ...s.resources, faith: Math.round(clamp(s.resources.faith + prayer, 0, 100) * 1000) / 1000 } };
  return s;
}
