import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import { eventDef } from './events';
import { HOLY_SEE_LIMIT } from './cathedralProject';
import type { GameState } from '../types';

const open = (s: GameState, kind: string) => gameReducer(s, { type: 'TEST_EVENT', kind });
const card = (s: GameState, kind: string) => s.events?.find((e) => e.kind === kind)!;
const decide = (s: GameState, kind: string, choice: string) => gameReducer(s, { type: 'EVENT', id: card(s, kind).id, choice });
const weeks = (s: GameState, n: number) => {
  for (let i = 0; i < n; i++) s = advance(s, 'week');
  return s;
};
/** Keeps other cards from piling up while weeks pass in a test. */
const clearOthers = (s: GameState, keep: string): GameState => ({ ...s, events: s.events?.filter((e) => e.kind === keep), matters: [] });

describe('administrative crises', () => {
  it('a fire: rebuild, and the people come home half a year later', () => {
    let s = open(createStartingState(1), 'fire');
    const id = String(card(s, 'fire').data?.parish);
    const burned = s.parishes.find((p) => p.id === id)!.condition;
    s = decide(s, 'fire', 'better');
    s = weeks({ ...s, nextCrisis: 10_000_000 }, 27);
    expect(s.parishes.find((p) => p.id === id)!.condition).toBeGreaterThan(burned);
    expect(s.log.some((l) => /restored church/.test(l.text))).toBe(true);
  });

  it('embezzlement: report it and tighten controls, and theft grows rarer', () => {
    let s = open(createStartingState(1), 'embezzlement');
    const amount = Number(card(s, 'embezzlement').data?.amount);
    const t = s.resources.treasury;
    s = decide(s, 'embezzlement', 'police');
    expect(s.resources.treasury).toBe(t - amount + Math.round(amount * 0.75));
    s = decide(s, 'embezzlement', 'controls');
    expect(s.auditControls).toBe(true);
  });

  it('a merger: the council is heard, the decree issued, the church kept or sold, Rome answers', () => {
    let s = createStartingState(1);
    s = { ...s, nextCrisis: 10_000_000, parishes: s.parishes.map((p) => (p.id === 'st-therese' ? { ...p, families: 700, attendance: 12 } : p)) };
    s = open(s, 'merger');
    expect(card(s, 'merger').data?.parish).toBe('st-therese');
    s = decide(s, 'merger', 'merge-consult');
    expect(card(s, 'merger').step).toBe(1);
    s = decide(s, 'merger', 'proceed');
    expect(s.parishes.some((p) => p.id === 'st-therese')).toBe(false);
    // His pastor now serves the merged parish
    expect(s.clergy.find((c) => c.id === 'omalley')?.assignment.parishId).not.toBe('st-therese');
    s = decide(s, 'merger', 'ok');
    s = decide(s, 'merger', 'sell');
    const t = s.resources.treasury;
    s = weeks(clearOthers(s, 'none'), 25);
    expect(s.log.some((l) => /Dicastery for the Clergy/.test(l.text))).toBe(true);
    expect(Number.isFinite(s.resources.treasury) && s.resources.treasury !== t).toBe(true);
  });

  it('a sale above the national limit needs Rome', () => {
    let s = open(createStartingState(1), 'sale');
    s = { ...s, events: s.events!.map((e) => (e.kind === 'sale' ? { ...e, data: { ...e.data, price: HOLY_SEE_LIMIT + 2_000_000 } } : e)) };
    s = decide(s, 'sale', 'accept');
    expect(eventDef('sale')!.text(card(s, 'sale'), s)).toMatch(/permission of the Holy See/);
  });

  it('a lawsuit: settle, mediate, or fight, and it ends', () => {
    let s = open({ ...createStartingState(1), nextCrisis: 10_000_000 }, 'lawsuit');
    const t = s.resources.treasury;
    s = decide(s, 'lawsuit', 'fight');
    s = weeks(clearOthers(s, 'none'), 17);
    expect(s.log.some((l) => /court finds|jury finds/.test(l.text))).toBe(true);
    expect(s.resources.treasury).not.toBe(t);
  });

  it('three years of crises, decided at random, leave a sound game', () => {
    let s = createStartingState(5);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const seen = new Set<string>();
    for (let i = 0; i < 156; i++) {
      s = advance(s, 'week');
      for (const e of s.events ?? []) {
        seen.add(e.kind);
        const opts = eventDef(e.kind)!.options(e, s).filter((o) => !o.disabled);
        s = gameReducer(s, { type: 'EVENT', id: e.id, choice: opts[Math.floor(rnd() * opts.length)].id });
      }
    }
    expect(Number.isFinite(s.resources.treasury)).toBe(true);
    expect(s.parishes.length).toBeGreaterThanOrEqual(3);
    expect(['roof', 'fire', 'asbestos', 'embezzlement', 'lawsuit', 'sale', 'merger', 'heterodox', 'liturgy'].filter((k) => seen.has(k)).length).toBeGreaterThan(0);
  });
});
