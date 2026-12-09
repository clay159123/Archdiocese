import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { acceptChance, advanceReligious, invite, inviteBlocked, religiousOf, religiousWeek } from './religious';
import { defaultArchbishop } from './archbishop';
import { chooseInScene } from './scenes';
import { docsOf } from './letters';
import { CONTEMPLATIVES } from '../data/religious';
import type { GameState } from '../types';

const start = (): GameState => ({ ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined, archbishop: defaultArchbishop() });
const rich = (): GameState => ({ ...start(), resources: { ...start().resources, treasury: 5_000_000, faith: 80, engagement: 70 } });
/** Jumps to the answer, with the order's own roll set to accept. */
const answered = (s: GameState, kind: 'monks' | 'nuns') => {
  const r = religiousOf(s);
  const inv = r.invites[kind]!;
  return advanceReligious({ ...s, weekStart: inv.week, religious: { ...r, invites: { ...r.invites, [kind]: { ...inv, answer: 0 } } } });
};

describe('religious life: contemplatives (10a)', () => {
  it('every order of the Archbishop’s creator has its contemplative family, or is an active order for 10b', () => {
    const families = new Set(CONTEMPLATIVES.map((o) => o.affinity).filter(Boolean));
    for (const f of ['osb', 'ofm', 'cap', 'op', 'ocarm']) expect(families.has(f), f).toBe(true);
  });

  it('you invite with your written consent (c. 609 §1); the order answers in months', () => {
    const s = invite(rich(), 'osb', 'land');
    expect(religiousOf(s).invites.monks?.order).toBe('osb');
    expect(docsOf(s).pending.some((d) => d.kind === 'foundation')).toBe(true);
    expect(s.resources.treasury).toBe(5_000_000 - 300_000);
    const after = answered(s, 'monks');
    expect(religiousOf(after).houses.monks?.members).toBe(5);
  });

  it('one community of monks and one of nuns', () => {
    const s = answered(invite(rich(), 'ocso', 'land'), 'monks');
    expect(inviteBlocked(s, 'osb', 'land')).toMatch(/already a community of monks/);
    expect(inviteBlocked(s, 'osc', 'land')).toBeNull();
  });

  it('orders that need the countryside will not take an old city church', () => {
    const s = { ...rich(), mergedFrom: ['st-therese'] };
    expect(inviteBlocked(s, 'ocart', 'church')).toMatch(/countryside/);
    expect(inviteBlocked(s, 'osc', 'church')).toBeNull();
  });

  it('an Archbishop of the same order makes them likelier to come; a restrictive Latin Mass policy, less for the 1962 communities', () => {
    const s = rich();
    const benedictine = { ...s, archbishop: { ...s.archbishop!, order: 'osb' } };
    expect(acceptChance(benedictine, 'osb', 'land')).toBeGreaterThan(acceptChance(s, 'osb', 'land'));
    const restrictive = gameReducer(s, { type: 'SYNOD', op: 'decree', law: 'latin-policy', option: 'restrictive' });
    expect(acceptChance(restrictive, 'osb-1962', 'land')).toBeLessThan(acceptChance(s, 'osb-1962', 'land'));
  });

  it('a 1962 community becomes a place the Mass of 1962 is offered', () => {
    const s = answered(invite(rich(), 'osb-1962', 'land'), 'monks');
    expect(s.latinMass?.sites.some((x) => x.id === 'monastery')).toBe(true);
  });

  it('they pray, receive guests, sell their goods, and the Poor Clares bake the altar breads', () => {
    const s = answered(invite(rich(), 'osc', 'land'), 'nuns');
    const w = religiousWeek(s);
    expect(w.faith).toBeGreaterThan(0);
    expect(w.income).toBeGreaterThan(250);
    expect(w.vocations).toBeGreaterThan(1);
  });

  it('grown to an abbey, the community elects its abbess, and you bless her', () => {
    let s = answered(invite(rich(), 'osb-nuns', 'land'), 'nuns');
    const r = religiousOf(s);
    s = advanceReligious({ ...s, religious: { ...r, houses: { ...r.houses, nuns: { ...r.houses.nuns!, members: 14, stage: 'priory' } } } });
    expect(religiousOf(s).houses.nuns?.stage).toBe('abbey');
    expect(s.duties?.pendingRite).toMatchObject({ kind: 'abbatial', abbess: true });
    let t = gameReducer(s, { type: 'SCENE', op: 'start', kind: 'rites' });
    expect(t.scene?.title).toMatch(/abbess/);
    for (let i = 0; i < 20 && t.scene && !t.scene.done; i++) {
      const n = t.scene.nodes[t.scene.node];
      t = chooseInScene(t, n.choices.reduce((b, c, k) => ((c.score ?? 0) > (n.choices[b].score ?? 0) ? k : b), 0));
    }
    expect(t.scene!.score).toBe(t.scene!.max);
  });

  it('their autonomy: naming their superior is not yours (c. 586)', () => {
    let s = answered(invite(rich(), 'osb', 'land'), 'monks');
    s = gameReducer(s, { type: 'TEST_EVENT', kind: 'religious-election' });
    const ev = s.events!.find((e) => e.kind === 'religious-election')!;
    const imposed = gameReducer(s, { type: 'EVENT', id: ev.id, choice: 'impose' });
    expect(imposed.log.some((l) => /c\. 586/.test(l.text))).toBe(true);
    expect(imposed.resources.faith).toBeLessThan(s.resources.faith);
  });
});
