import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { defaultArchbishop, styleOf } from './archbishop';
import { advanceCardinal, isCardinal, redHatChance, romeOf, seeTradition } from './cardinal';
import { decideEvent, testEvent } from './events';
import { advanceWeek } from './simulation';
import { chooseInScene, startScene } from './scenes';
import { defaultLegend, docsOf, queueDoc } from './letters';
import { vestFor } from './vestments';
import { liturgicalDay } from './calendar';
import type { GameState } from '../types';

const start = (o: Parameters<typeof createStartingState>[1] = {}): GameState => ({ ...createStartingState(1, o), nextCrisis: 1e9, parishCare: undefined, archbishop: { ...defaultArchbishop(), installed: 2018 } });
/** Runs weeks with the simulation's own chain. */
const weeks = (s: GameState, n: number) => { for (let i = 0; i < n; i++) s = advanceWeek(s).state; return s; };
/** Named, then at the consistory. */
const created = (): GameState => {
  let s = testEvent(start(), 'cardinal-named');
  const ev = s.events!.find((e) => e.kind === 'cardinal-named')!;
  s = decideEvent(s, ev.id, 'small');
  return weeks(s, 3);
};

describe('the red hat (11a)', () => {
  it('the see’s tradition is set at the new game, or by its preset', () => {
    expect(seeTradition(start())).toBe('sometimes');
    expect(seeTradition(start({ see: { preset: 'kingsbridge' } }))).toBe('traditional');
    expect(seeTradition(start({ see: { preset: 'new-bremen', cardinalSee: 'traditional' } }))).toBe('traditional');
  });

  it('the chance rests on the see, the record, and time; a new archbishop has none', () => {
    const fresh = { ...start(), archbishop: { ...defaultArchbishop(), installed: 2026 } };
    expect(redHatChance(fresh)).toBe(0);
    const good = { ...start(), resources: { ...start().resources, faith: 80, engagement: 75 } };
    const poor = { ...start(), resources: { ...start().resources, faith: 25, engagement: 20 } };
    expect(redHatChance(good)).toBeGreaterThan(redHatChance(poor));
    expect(redHatChance(start({ see: { preset: 'port-saint-clare', cardinalSee: 'traditional' } }))).toBeGreaterThan(redHatChance(start({ see: { preset: 'port-saint-clare', cardinalSee: 'rarely' } })));
  });

  it('a consistory without your name passes, and the next is set a year or two ahead', () => {
    const s = advanceCardinal({ ...start(), rome: { nextConsistory: start().weekStart }, resources: { ...start().resources, faith: 0, engagement: 0 } });
    const gap = (romeOf(s).nextConsistory - s.weekStart) / 7;
    expect(gap).toBeGreaterThanOrEqual(52);
    expect(gap).toBeLessThanOrEqual(104);
    expect(isCardinal(s)).toBe(false);
  });

  it('named, then created at the consistory: his title, his style, the rites to come (c. 351 §2)', () => {
    const s = created();
    expect(isCardinal(s)).toBe(true);
    expect(s.archbishop!.cardinal!.order).toBe('priest');
    expect(styleOf(s.archbishop!)).toMatch(/^His Eminence .+ Cardinal /);
    expect(s.duties?.pendingRite?.kind).toBe('consistory');
    expect(romeOf(s).rites?.[0]?.kind).toBe('possession');
  });

  it('the consistory scene, played well', () => {
    let s = created();
    s = startScene(s, 'rites');
    for (let i = 0; i < 20 && s.scene; i++) {
      const node = s.scene.nodes[s.scene.node];
      const best = node.choices.reduce((b, c, j) => ((c.score ?? 0) > (node.choices[b].score ?? 0) ? j : b), 0);
      s = chooseInScene(s, best);
    }
    expect(s.duties?.pendingRite).toBeUndefined();
    // Then taking possession of the title, in its turn.
    s = advanceCardinal(s);
    expect(s.duties?.pendingRite?.kind).toBe('possession');
  });

  it('documents, seal, and dress change with the scarlet', () => {
    const s = created();
    expect(defaultLegend(s)).toMatch(/S·R·E· CARDINALIS/);
    const q = queueDoc({ ...s, duties: { ...s.duties, modes: { letters: 'auto' } } }, 'appointment', 'Test');
    const text = docsOf(q).archive[docsOf(q).archive.length - 1].text.join('\n');
    expect(text).toMatch(/by the Divine Mercy Cardinal Priest of the Holy Roman Church of the Title of/);
    expect(text).toMatch(/Cardinal .+\n?\[L\.S\.\]|\+ .+ Cardinal /);
    const day = liturgicalDay(2026, 6, 12);
    const v = vestFor('archbishop', day, { chasubleStyle: 'roman', solemn: false, rite: 'choir', cardinal: true });
    expect(v.scarlet).toBe('choir');
    expect(v.garments.find((g) => g.id === 'biretta')?.note).toMatch(/without a tuft/);
    expect(vestFor('archbishop', day, { chasubleStyle: 'roman', solemn: false, rite: 'choir' }).scarlet).toBeUndefined();
  });
});
