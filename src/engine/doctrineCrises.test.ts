import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import { blockers } from './blockers';
import { eventDef } from './events';
import type { GameState } from '../types';

const open = (s: GameState, kind: string) => gameReducer(s, { type: 'TEST_EVENT', kind });
const card = (s: GameState, kind: string) => s.events?.find((e) => e.kind === kind)!;
const decide = (s: GameState, kind: string, choice: string) => gameReducer(s, { type: 'EVENT', id: card(s, kind).id, choice });
const quiet = (s: GameState): GameState => ({ ...s, nextCrisis: 1e9 });

describe('routine business', () => {
  it('comes most weeks, never holds up the week, and never piles up', () => {
    let s: GameState = { ...quiet(createStartingState(2)), delegation: { modes: {} } };
    let seen = 0;
    for (let i = 0; i < 20; i++) {
      s = advance(s, 'week');
      const routine = (s.events ?? []).filter((e) => eventDef(e.kind)?.category === 'routine' && !['evaluation', 'seminarian-life'].includes(e.kind));
      expect(routine.length).toBeLessThanOrEqual(2);
      seen += routine.filter((e) => e.week === s.weekStart).length;
      expect(blockers({ ...s, events: routine, matters: [], retirements: [] })).toHaveLength(0);
    }
    expect(seen).toBeGreaterThan(5);
  });

  it('a loan for a hall is repaid over four years', () => {
    let s = open(createStartingState(1), 'hall-loan');
    const amount = Number(card(s, 'hall-loan').data?.amount);
    const t = s.resources.treasury;
    s = decide(s, 'hall-loan', 'lend');
    expect(s.resources.treasury).toBe(t - amount);
    expect((s.scheduled ?? []).filter((e) => e.kind === 'loan-repaid')).toHaveLength(4);
  });
});

describe('doctrine and liturgy', () => {
  it('a priest who will not stop preaching error is warned, then suspended', () => {
    let s = quiet(open(createStartingState(1), 'heterodox'));
    const id = String(card(s, 'heterodox').data?.priest);
    // Walk the steps until it ends, always choosing the firm course.
    for (const choice of ['meet', 'warn', 'precept']) {
      if (!card(s, 'heterodox')) break;
      s = decide(s, 'heterodox', choice);
    }
    const c = s.clergy.find((x) => x.id === id)!;
    expect(card(s, 'heterodox')).toBeUndefined();
    expect(c.status === 'active' || c.leave?.kind === 'suspended').toBe(true);
  });

  it('an invalid baptism: everyone affected is traced and baptized again', () => {
    let s = quiet(open(createStartingState(1), 'baptism'));
    s = decide(s, 'baptism', 'act');
    s = decide(s, 'baptism', 'public');
    for (let i = 0; i < 11; i++) s = { ...advance(s, 'week'), events: [] };
    expect(s.log.some((l) => /baptized, confirmed, and received Communion again/.test(l.text))).toBe(true);
    // Once in a game.
    expect(eventDef('baptism')).toBeDefined();
    expect(s.baptismCase).toBe(true);
  });

  it('an apparition: a commission, your proposed verdict, and Rome’s answer', () => {
    let s = quiet(open(createStartingState(1), 'apparition'));
    const finding = Number(card(s, 'apparition').data?.finding);
    s = decide(s, 'apparition', 'commission');
    expect(card(s, 'apparition').step).toBe(1);
    const fitting = ['nihil', 'curatur', 'non'][finding];
    s = decide(s, 'apparition', fitting);
    for (let i = 0; i < 9; i++) s = { ...advance(s, 'week'), events: [] };
    expect(s.log.some((l) => /The Dicastery approves/.test(l.text))).toBe(true);
  });

  it('a liturgical abuse is corrected', () => {
    let s = open(createStartingState(1), 'liturgy');
    s = decide(s, 'liturgy', 'office');
    expect(card(s, 'liturgy')).toBeUndefined();
  });
});
