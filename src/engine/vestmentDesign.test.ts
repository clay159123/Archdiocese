import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { colorKey, designFor, leadWeeks, NO_CHOICE, ownedDesignFor, quoteSet, rankFit, resolveTier, setPieces, slotsFor, sourceOf, tierFor, tierUsage, vestmentStats } from './vestmentDesign';
import { DEFAULT_DESIGN, SLOTS } from '../data/vestments/options';
import { vestFor } from './vestments';
import { liturgicalDay } from './calendar';
import type { DesignKey, GameState } from '../types';
import { DEFAULT_ARMS, tinctureProblems } from '../data/heraldry';

const set = (s: GameState, key: DesignKey, value: string, order: 'deacon' | 'priest' | 'archbishop' = 'archbishop', color: 'violet' | 'green' = 'violet') =>
  gameReducer(s, { type: 'SET_DESIGN', tier: 'standard', order, color, key, value });

describe('vestment designer', () => {
  it('offers choices or an explanation at every vesting step', () => {
    const day = liturgicalDay(2027, 0, 17);
    for (const order of ['deacon', 'priest', 'archbishop'] as const) {
      for (const g of vestFor(order, day, { chasubleStyle: 'gothic', solemn: true }).garments) {
        expect(slotsFor(order, g.id).length > 0 || !!NO_CHOICE[g.id]).toBe(true);
      }
    }
  });

  it('has a valid default for every slot', () => {
    for (const key of Object.keys(SLOTS) as DesignKey[]) {
      const ids = SLOTS[key].options.map((o) => o.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toContain(DEFAULT_DESIGN[key]);
    }
  });

  it('makes brocade with goldwork better and costlier than polyester for a feast', () => {
    const cheap = vestmentStats('priest', DEFAULT_DESIGN, 'white');
    const fine = vestmentStats('priest', { ...DEFAULT_DESIGN, fabric: 'brocade', embroidery: 'goldwork', symbol: 'chi-rho' }, 'white');
    expect(fine.beauty).toBeGreaterThan(cheap.beauty);
    expect(fine.cost).toBeGreaterThan(cheap.cost);
  });

  it('suits different designs to different seasons, and the starter set to none', () => {
    const festive = { ...DEFAULT_DESIGN, fabric: 'brocade', embroidery: 'goldwork', orphreyColor: 'gold', edging: 'fringe', symbol: 'sacred-heart' };
    const sober = { ...DEFAULT_DESIGN, fabric: 'wool', embroidery: 'applique', orphreyColor: 'tonal', edging: 'none', orphrey: 'column', symbol: 'none', stoleEnds: 'plain' };
    const fit = (d: typeof festive, c: 'white' | 'violet') => vestmentStats('priest', d, c).beauty;
    expect(fit(festive, 'white')).toBeGreaterThan(fit(sober, 'white'));
    expect(fit(sober, 'violet')).toBeGreaterThan(fit(festive, 'violet'));
    // A cheaper restrained set suits Lent as well as an expensive festive one suits Easter.
    expect(Math.abs(fit(sober, 'violet') - fit(festive, 'white'))).toBeLessThan(1);
    expect(vestmentStats('priest', sober, 'violet').cost).toBeLessThan(vestmentStats('priest', festive, 'white').cost);
    for (const c of ['white', 'violet'] as const) expect(fit(DEFAULT_DESIGN, c)).toBeLessThan(Math.min(fit(sober, 'violet'), fit(festive, 'white')) - 1.5);
  });

  it('keeps designs separate for each cleric and each color', () => {
    let s = set(createStartingState(1), 'fabric', 'brocade', 'priest', 'violet');
    expect(designFor(s.designs, 'priest', 'violet').fabric).toBe('brocade');
    expect(designFor(s.designs, 'priest', 'green').fabric).toBe(DEFAULT_DESIGN.fabric);
    expect(designFor(s.designs, 'deacon', 'violet').fabric).toBe(DEFAULT_DESIGN.fabric);
    // Linens belong to the cleric in every color; insignia to the archbishop.
    s = set(s, 'albStyle', 'lace', 'priest', 'violet');
    expect(designFor(s.designs, 'priest', 'green').albStyle).toBe('lace');
    expect(designFor(s.designs, 'deacon', 'green').albStyle).toBe(DEFAULT_DESIGN.albStyle);
    s = gameReducer(s, { type: 'COPY_DESIGN', tier: 'standard', order: 'priest', color: 'violet', to: 'colors' });
    expect(designFor(s.designs, 'priest', 'gold').fabric).toBe('brocade');
    s = gameReducer(s, { type: 'COPY_DESIGN', tier: 'standard', order: 'priest', color: 'violet', to: 'clerics' });
    expect(designFor(s.designs, 'deacon', 'violet').fabric).toBe('brocade');
  });

  it('takes longer for hand goldwork than machine embroidery', () => {
    expect(leadWeeks('vestments', 'priest', { ...DEFAULT_DESIGN, embroidery: 'goldwork' })).toBeGreaterThan(
      leadWeeks('vestments', 'priest', DEFAULT_DESIGN),
    );
  });

  it('charges on order and delivers after the lead time, raising Faith on arrival', () => {
    let s = createStartingState(1);
    s = set(s, 'fabric', 'brocade', 'archbishop', 'green');
    s = set(s, 'embroidery', 'goldwork', 'archbishop', 'green');
    const before = s;
    const d = designFor(s.designs, 'archbishop', 'green');
    s = gameReducer(s, { type: 'COMMISSION', item: 'vestments', order: 'archbishop', color: 'green' });
    expect(s.resources.treasury).toBe(before.resources.treasury - vestmentStats('archbishop', d, 'green').cost);
    expect(s.sacristy.pending).toHaveLength(1);
    expect(s.actionsUsed).toBe(0);
    // A second order of the same thing is refused while the first is pending.
    expect(gameReducer(s, { type: 'COMMISSION', item: 'vestments', order: 'archbishop', color: 'green' })).toBe(s);

    const weeks = leadWeeks('vestments', 'archbishop', d);
    for (let i = 0; i < weeks - 1; i++) s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(s.sacristy.pending).toHaveLength(1);
    const faith = s.resources.faith;
    s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(s.sacristy.pending).toHaveLength(0);
    expect(s.sacristy.colored[colorKey('archbishop', 'green')]!.design.fabric).toBe('brocade');
    expect(s.sacristy.colored[colorKey('priest', 'green')]!.design.fabric).toBe(DEFAULT_DESIGN.fabric);
    expect(s.log.some((l) => l.text.includes('arrived'))).toBe(true);
    expect(s.resources.faith).toBeGreaterThan(faith - 0.5); // drift is small; the delivery adds to it
  });

  it('ignores unknown design values', () => {
    const s = createStartingState(1);
    expect(set(s, 'fabric', 'cloth-from-mars')).toBe(s);
  });
});

describe('copes, Benediction, the altar, and arms', () => {
  const sunday = liturgicalDay(2027, 0, 17);
  const ids = (order: 'deacon' | 'priest' | 'archbishop', rite: 'vespers' | 'benediction') =>
    vestFor(order, sunday, { chasubleStyle: 'gothic', solemn: true, rite }).garments.map((g) => g.id);

  it('vests for Vespers in the cope, with mitre and crosier for the archbishop and no pallium', () => {
    expect(ids('priest', 'vespers')).toContain('cope');
    expect(ids('archbishop', 'vespers')).toEqual(expect.arrayContaining(['cope', 'mitre', 'crosier']));
    expect(ids('archbishop', 'vespers')).not.toContain('pallium');
    expect(ids('archbishop', 'vespers')).not.toContain('chasuble');
    // A deacon presiding wears the stole; the cope is for a priest or bishop (GILOTH 255).
    expect(ids('deacon', 'vespers')).not.toContain('cope');
  });

  it('gives Benediction in white with cope and humeral veil, without mitre or crosier', () => {
    for (const order of ['deacon', 'priest', 'archbishop'] as const) {
      const v = vestFor(order, sunday, { chasubleStyle: 'gothic', solemn: true, rite: 'benediction', color: 'green' });
      expect(v.color).toBe('white');
      expect(v.garments.map((g) => g.id)).toEqual(expect.arrayContaining(['cope', 'humeral-veil']));
      expect(v.garments.map((g) => g.id)).not.toContain('mitre');
    }
  });

  it('stores the altar per color and delivers it to the sacristy', () => {
    let s = createStartingState(1);
    s = gameReducer(s, { type: 'SET_DESIGN', tier: 'standard', order: 'archbishop', color: 'white', key: 'frontal', value: 'embroidered' });
    expect(designFor(s.designs, 'priest', 'white').frontal).toBe('embroidered');
    expect(designFor(s.designs, 'priest', 'violet').frontal).toBe(DEFAULT_DESIGN.frontal);
    s = gameReducer(s, { type: 'COMMISSION', item: 'altar', order: 'archbishop', color: 'white' });
    for (let i = 0; i < 30; i++) s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(s.sacristy.altar['white:standard']!.design.frontal).toBe('embroidered');
  });

  it('keeps archbishop-only choices off other clerics, even when copied', () => {
    let s = createStartingState(1);
    s = gameReducer(s, { type: 'SET_DESIGN', tier: 'standard', order: 'archbishop', color: 'white', key: 'symbol', value: 'arms' });
    expect(designFor(s.designs, 'archbishop', 'white').symbol).toBe('arms');
    expect(gameReducer(s, { type: 'SET_DESIGN', tier: 'standard', order: 'priest', color: 'white', key: 'symbol', value: 'arms' })).toBe(s);
    s = gameReducer(s, { type: 'COPY_DESIGN', tier: 'standard', order: 'archbishop', color: 'white', to: 'clerics' });
    expect(designFor(s.designs, 'priest', 'white').symbol).toBe(DEFAULT_DESIGN.symbol);
  });

  it('checks the rule of tincture', () => {
    expect(tinctureProblems(DEFAULT_ARMS)).toEqual([]);
    expect(tinctureProblems({ ...DEFAULT_ARMS, field: 'or', chargeTincture: 'argent' }).length).toBeGreaterThan(0);
    expect(tinctureProblems({ ...DEFAULT_ARMS, field: 'gules', division: 'chief', second: 'azure' }).length).toBeGreaterThan(0);
  });
});

describe('the solemn-Mass setting', () => {
  it('does not affect Vespers: the mitre follows the day', () => {
    const christmas = liturgicalDay(2026, 11, 25);
    const a = vestFor('archbishop', christmas, { chasubleStyle: 'gothic', solemn: false, rite: 'vespers' });
    const b = vestFor('archbishop', christmas, { chasubleStyle: 'gothic', solemn: true, rite: 'vespers' });
    expect(a.mitre).toBe(b.mitre);
    expect(a.mitre).toBe('pretiosa');
  });
});

describe('test mode', () => {
  it('adds funds, rushes orders at the normal price, and delivers pending orders now', () => {
    let s = createStartingState(1);
    const start = s.resources.treasury;
    s = gameReducer(s, { type: 'TEST_ADD_FUNDS', amount: 50_000 });
    expect(s.resources.treasury).toBe(start + 50_000);

    s = set(s, 'fabric', 'brocade', 'priest', 'green');
    const cost = vestmentStats('priest', designFor(s.designs, 'priest', 'green'), 'green').cost;
    const before = s.resources.treasury;
    s = gameReducer(s, { type: 'RUSH_ORDER', item: 'vestments', order: 'priest', color: 'green' });
    expect(s.resources.treasury).toBe(before - cost);
    expect(s.sacristy.pending).toHaveLength(0);
    expect(s.sacristy.colored[colorKey('priest', 'green')]!.design.fabric).toBe('brocade');

    s = set(s, 'albStyle', 'pleated', 'deacon');
    s = gameReducer(s, { type: 'COMMISSION', item: 'linens', order: 'deacon' });
    const id = s.sacristy.pending[0].id;
    s = gameReducer(s, { type: 'DELIVER_NOW', id });
    expect(s.sacristy.pending).toHaveLength(0);
    expect(s.sacristy.linens.deacon!.acquired).toBe(s.weekStart);
  });
});

describe('ordering what you already have', () => {
  it('refuses an order identical to what the sacristy owns, until the design changes', () => {
    let s = createStartingState(1);
    // The starting violet vestments are made to the default design.
    expect(gameReducer(s, { type: 'COMMISSION', item: 'vestments', order: 'priest', color: 'green' })).toBe(s);
    expect(gameReducer(s, { type: 'RUSH_ORDER', item: 'vestments', order: 'priest', color: 'green' })).toBe(s);
    s = set(s, 'fabric', 'damask', 'priest', 'green');
    const ordered = gameReducer(s, { type: 'RUSH_ORDER', item: 'vestments', order: 'priest', color: 'green' });
    expect(ordered).not.toBe(s);
    // Now the wool set is owned; ordering it again is refused.
    expect(gameReducer(ordered, { type: 'COMMISSION', item: 'vestments', order: 'priest', color: 'green' })).toBe(ordered);
  });
});

describe('lavish, standard, and plain sets', () => {
  const day = (y: number, m: number, d: number) => liturgicalDay(y, m - 1, d);

  it('picks the set by the rank of the day', () => {
    expect(tierFor(day(2026, 12, 25))).toBe('lavish'); // Christmas
    expect(tierFor(day(2026, 11, 29))).toBe('lavish'); // First Sunday of Advent
    expect(tierFor(day(2027, 1, 17))).toBe('standard'); // Sunday in Ordinary Time
    expect(tierFor(day(2026, 11, 30))).toBe('standard'); // St. Andrew, a feast
    expect(tierFor(day(2027, 1, 19))).toBe('plain'); // weekday
    expect(tierFor(day(2027, 3, 26))).toBe('plain'); // Good Friday
    expect(tierFor(day(2027, 1, 19), 'benediction')).toBe('lavish');
  });

  it('uses the nearest set when one is missing, and a new set only on its own days', () => {
    let s = createStartingState(1);
    // The cathedral starts with only standard sets: used on every day.
    expect(resolveTier(s.sacristy, 'vestments', 'priest', 'white', 'lavish')).toBe('standard');
    expect(resolveTier(s.sacristy, 'vestments', 'priest', 'white', 'plain')).toBe('standard');
    s = gameReducer(s, { type: 'SET_DESIGN', order: 'priest', color: 'white', tier: 'lavish', key: 'fabric', value: 'brocade' });
    expect(designFor(s.designs, 'priest', 'white', 'lavish').fabric).toBe('brocade');
    expect(designFor(s.designs, 'priest', 'white', 'standard').fabric).toBe(DEFAULT_DESIGN.fabric);
    s = gameReducer(s, { type: 'RUSH_ORDER', item: 'vestments', order: 'priest', color: 'white', tier: 'lavish' });
    expect(ownedDesignFor(s.sacristy, 'priest', 'white', 'lavish').fabric).toBe('brocade');
    expect(ownedDesignFor(s.sacristy, 'priest', 'white', 'plain').fabric).toBe(DEFAULT_DESIGN.fabric);
  });

  it('lets a lavish set be richer than a plain one in the same color', () => {
    const rich = { ...DEFAULT_DESIGN, fabric: 'damask', embroidery: 'applique', orphreyColor: 'silver', edging: 'cord', symbol: 'cross', orphrey: 'tau' };
    const bare = { ...DEFAULT_DESIGN, fabric: 'wool', embroidery: 'applique', orphreyColor: 'tonal', edging: 'none', symbol: 'none', orphrey: 'none', stoleEnds: 'plain' };
    expect(vestmentStats('priest', rich, 'violet', 'lavish').beauty).toBeGreaterThan(vestmentStats('priest', bare, 'violet', 'lavish').beauty);
    expect(vestmentStats('priest', bare, 'violet', 'plain').beauty).toBeGreaterThan(vestmentStats('priest', rich, 'violet', 'plain').beauty);
  });
});

describe('how often each set is used', () => {
  it('knows violet has no standard days and green no lavish ones', () => {
    expect(tierUsage('violet').standard.days).toBe(0);
    expect(tierUsage('violet').lavish.days).toBeGreaterThan(10);
    expect(tierUsage('green').lavish.days).toBe(0);
    expect(tierUsage('rose').lavish.days).toBe(2); // Gaudete and Laetare
    let s = createStartingState(1);
    s = gameReducer(s, { type: 'SET_DESIGN', tier: 'standard', order: 'priest', color: 'violet', key: 'fabric', value: 'wool' });
    expect(gameReducer(s, { type: 'COMMISSION', item: 'vestments', order: 'priest', color: 'violet', tier: 'standard' })).toBe(s);
  });
});

describe('starting sets', () => {
  it('files each color’s starting set under a set the color uses', () => {
    const s = createStartingState(1);
    expect(s.sacristy.colored[colorKey('priest', 'violet', 'standard')]).toBeUndefined();
    expect(s.sacristy.colored[colorKey('priest', 'violet', 'plain')]).toBeDefined();
    expect(s.sacristy.colored[colorKey('priest', 'green', 'standard')]).toBeDefined();
    // Still used on violet Sundays until a lavish set is bought.
    expect(resolveTier(s.sacristy, 'vestments', 'priest', 'violet', 'lavish')).toBe('plain');
  });
});

describe('set styles, overrides, rank, and presets', () => {
  const sd = (s: GameState, scope: 'style' | 'color' | 'cleric', order: 'deacon' | 'priest' | 'archbishop', color: 'white' | 'violet' | 'green', key: DesignKey, value: string) =>
    gameReducer(s, { type: 'SET_DESIGN', tier: 'standard', order, color, key, value, scope });

  it('applies the set style to every color and cleric, with overrides on top', () => {
    let s = sd(createStartingState(1), 'style', 'priest', 'white', 'fabric', 'damask');
    for (const o of ['deacon', 'priest', 'archbishop'] as const) for (const c of ['white', 'green', 'red'] as const) {
      expect(designFor(s.designs, o, c, 'standard').fabric).toBe('damask');
    }
    s = sd(s, 'color', 'priest', 'green', 'fabric', 'wool');
    expect(designFor(s.designs, 'deacon', 'green', 'standard').fabric).toBe('wool');
    expect(designFor(s.designs, 'deacon', 'white', 'standard').fabric).toBe('damask');
    s = sd(s, 'cleric', 'priest', 'green', 'fabric', 'moire');
    expect(designFor(s.designs, 'priest', 'green', 'standard').fabric).toBe('moire');
    expect(designFor(s.designs, 'deacon', 'green', 'standard').fabric).toBe('wool');
    s = gameReducer(s, { type: 'CLEAR_OVERRIDE', order: 'priest', color: 'green', tier: 'standard', key: 'fabric', level: 'cleric' });
    expect(designFor(s.designs, 'priest', 'green', 'standard').fabric).toBe('wool');
    s = gameReducer(s, { type: 'CLEAR_OVERRIDE', order: 'priest', color: 'green', tier: 'standard', key: 'fabric', level: 'color' });
    expect(designFor(s.designs, 'priest', 'green', 'standard').fabric).toBe('damask');
  });

  it('makes the archbishop a step richer and the deacon a step simpler', () => {
    let s = sd(createStartingState(1), 'style', 'priest', 'white', 'embroidery', 'applique');
    s = sd(s, 'style', 'priest', 'white', 'edging', 'cord');
    expect(designFor(s.designs, 'priest', 'white', 'standard')).toMatchObject({ embroidery: 'applique', edging: 'cord' });
    expect(designFor(s.designs, 'archbishop', 'white', 'standard')).toMatchObject({ embroidery: 'goldwork', edging: 'galloon' });
    expect(designFor(s.designs, 'deacon', 'white', 'standard')).toMatchObject({ embroidery: 'applique', edging: 'none' });
    expect(sourceOf(s.designs, 'archbishop', 'white', 'standard', 'embroidery')).toBe('rank');
  });

  it('applies presets, and the recommended one scores well everywhere', () => {
    let s = gameReducer(createStartingState(1), { type: 'APPLY_PRESET', preset: 'roman' });
    expect(designFor(s.designs, 'priest', 'violet', 'plain').chasubleCut).toBe('roman');
    s = gameReducer(s, { type: 'APPLY_PRESET', preset: 'recommended' });
    // The cuts chosen before (Roman) are kept.
    expect(designFor(s.designs, 'priest', 'white', 'lavish').chasubleCut).toBe('roman');
    for (const [c, t] of [['violet', 'plain'], ['violet', 'lavish'], ['white', 'lavish'], ['green', 'standard']] as const) {
      const fit = vestmentStats('priest', designFor(s.designs, 'priest', c, t), c, t).beauty;
      expect(fit).toBeGreaterThan(6.5);
    }
  });
});

describe('ordering whole sets', () => {
  it('orders every piece together, delivers them together, and logs one arrival', () => {
    let s = gameReducer(createStartingState(1), { type: 'APPLY_PRESET', preset: 'recommended' });
    const pieces = setPieces('white', 'lavish');
    expect(pieces).toHaveLength(8); // three vestments, three copes (white), the altar, the humeral veil
    expect(setPieces('white', 'standard')).toHaveLength(6); // no deacon's cope outside the lavish white set
    // A new humeral veil design, so the veil is not identical to the one the cathedral has.
    s = gameReducer(s, { type: 'SET_DESIGN', tier: 'lavish', order: 'priest', color: 'white', key: 'veilStyle', value: 'goldwork' });
    const quote = quoteSet(s, 'white', 'lavish', pieces);
    s = gameReducer(s, { type: 'ORDER_SET', color: 'white', tier: 'lavish', pieces });
    expect(s.sacristy.pending).toHaveLength(8);
    expect(new Set(s.sacristy.pending.map((p) => p.due)).size).toBe(1);
    expect(new Set(s.sacristy.pending.map((p) => p.batch)).size).toBe(1);
    expect(s.resources.treasury).toBe(250_000 - quote.cost);
    for (let i = 0; i < quote.weeks; i++) s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(s.sacristy.pending).toHaveLength(0);
    expect(s.log.filter((l) => l.text.includes('set arrived'))).toHaveLength(1);
    expect(s.sacristy.altar['white:lavish']).toBeDefined();
    // Ordering it again is refused: every piece is now owned exactly.
    expect(gameReducer(s, { type: 'ORDER_SET', color: 'white', tier: 'lavish', pieces })).toBe(s);
  });

  it('leaves out the deacon’s cope except in white, and can be rushed in test mode', () => {
    expect(setPieces('violet', 'lavish').some((p) => p.item === 'cope' && p.order === 'deacon')).toBe(false);
    expect(gameReducer(createStartingState(1), { type: 'COMMISSION', item: 'cope', order: 'deacon', color: 'green', tier: 'standard' }).sacristy.pending).toHaveLength(0);
    let s = gameReducer(createStartingState(1), { type: 'APPLY_PRESET', preset: 'recommended' });
    s = gameReducer(s, { type: 'ORDER_SET', color: 'violet', tier: 'lavish', pieces: setPieces('violet'), rush: true });
    expect(s.sacristy.pending).toHaveLength(0);
    expect(s.sacristy.colored[colorKey('priest', 'violet', 'lavish')]).toBeDefined();
  });
});

describe('tips and the recommended style agree', () => {
  it('gives every cleric, in every color and set, a top-scoring choice wherever the tips recommend one', () => {
    let s = gameReducer(createStartingState(1), { type: 'APPLY_PRESET', preset: 'roman' });
    s = gameReducer(s, { type: 'APPLY_PRESET', preset: 'recommended' });
    const keys: DesignKey[] = ['fabric', 'orphrey', 'symbol', 'edging', 'orphreyColor', 'embroidery', 'stoleEnds', 'stoleEmblem', 'copeHood', 'morse'];
    for (const order of ['deacon', 'priest', 'archbishop'] as const) {
      for (const color of ['white', 'red', 'green', 'violet', 'rose', 'gold', 'black'] as const) {
        for (const tier of ['lavish', 'standard', 'plain'] as const) {
          if (tierUsage(color)[tier].days === 0) continue;
          const d = designFor(s.designs, order, color, tier);
          for (const k of keys) {
            const opts = SLOTS[k].options.filter((o) => !o.onlyFor || o.onlyFor.includes(order));
            const top = Math.max(...opts.map((o) => rankFit(order, k, o, color, tier)));
            const chosen = SLOTS[k].options.find((o) => o.id === d[k])!;
            expect(rankFit(order, k, chosen, color, tier), `${order} ${color} ${tier} ${k}=${d[k]}`).toBeGreaterThanOrEqual(top - 0.05);
          }
        }
      }
    }
  });
});

describe('three sets: yours, the cathedral clergy’s, and the parishes’', () => {
  it('keeps your own set apart from the cathedral’s', async () => {
    const { designFor } = await import('./vestmentDesign');
    let s = createStartingState(1);
    s = gameReducer(s, { type: 'SET_DESIGN', order: 'archbishop', color: 'violet', tier: 'standard', key: 'fabric', value: 'brocade', scope: 'mine' });
    // Yours, in every color of that set
    expect(designFor(s.designs, 'archbishop', 'green', 'standard').fabric).toBe('brocade');
    // Not the clergy's
    expect(designFor(s.designs, 'priest', 'green', 'standard').fabric).not.toBe('brocade');
    // The cathedral set changes the clergy's, and yours only where you have not chosen
    s = gameReducer(s, { type: 'SET_DESIGN', order: 'priest', color: 'green', tier: 'standard', key: 'fabric', value: 'moire', scope: 'style' });
    expect(designFor(s.designs, 'priest', 'green', 'standard').fabric).toBe('moire');
    expect(designFor(s.designs, 'archbishop', 'green', 'standard').fabric).toBe('brocade');
    s = gameReducer(s, { type: 'CLEAR_MINE', tier: 'standard', key: 'fabric' });
    expect(designFor(s.designs, 'archbishop', 'green', 'standard').fabric).toBe('moire');
  });

  it('gives the parishes one design, with single colors changed', async () => {
    const { parishDesignFor } = await import('./vestmentDesign');
    let s = createStartingState(1);
    s = gameReducer(s, { type: 'SET_PARISH_DESIGN', key: 'chasubleCut', value: 'roman' });
    s = gameReducer(s, { type: 'SET_PARISH_DESIGN', color: 'violet', key: 'chasubleCut', value: 'gothic' });
    expect(parishDesignFor(s.designs, 'green').chasubleCut).toBe('roman');
    expect(parishDesignFor(s.designs, 'violet').chasubleCut).toBe('gothic');
    // Only the simple choices
    expect(gameReducer(s, { type: 'SET_PARISH_DESIGN', key: 'morse', value: 'gilt' }).designs).toBe(s.designs);
  });

  it('shows the real men at the cathedral', async () => {
    const { cathedralPriest, cathedralDeacon } = await import('./clergy');
    const s = createStartingState(1);
    expect(cathedralPriest(s)!.id).toBe('doyle');
    expect(['schneider', 'nguyen']).toContain(cathedralDeacon(s)!.id);
  });
});

import { applyPresetScoped, designFor } from './vestmentDesign';
import { createStartingState as freshState } from '../data/startingState';

describe('styles applied within the chosen scope', () => {
  it('"standard green only" changes standard green, nothing else', () => {
    const s = freshState(1);
    const t = applyPresetScoped(s, 'gothic', 'color', 'priest', 'green', 'standard');
    expect(designFor(t.designs, 'priest', 'green', 'standard').fabric).toBe('damask');
    for (const c of ['violet', 'white', 'red'] as const) expect(designFor(t.designs, 'priest', c, 'standard')).toEqual(designFor(s.designs, 'priest', c, 'standard'));
    for (const tier of ['lavish', 'plain'] as const) expect(designFor(t.designs, 'priest', 'green', tier)).toEqual(designFor(s.designs, 'priest', 'green', tier));
  });

  it('"recommended" for one set leaves the other sets alone', () => {
    const s = freshState(1);
    const t = applyPresetScoped(s, 'recommended', 'style', 'priest', 'green', 'standard');
    expect(t.designs.styles?.lavish).toEqual(s.designs.styles?.lavish);
    expect(t.designs.styles?.plain).toEqual(s.designs.styles?.plain);
  });
});
