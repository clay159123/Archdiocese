import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { cathedralName, estimate } from './cathedral';
import { DEFAULT_CATHEDRAL, type CathedralDesign } from '../data/cathedral/options';

/** A full Gothic design, for testing estimates. */
const GOTHIC: CathedralDesign = {
  ...DEFAULT_CATHEDRAL,
  altar: 'marble', altarForm: 'carved', canopy: 'ciborium', reredos: 'screen', crucifix: 'rood', candles: 'gilt',
  cathedra: 'stone', cathedraPlace: 'apse', ambo: 'stone', tabernacle: 'chapel', rail: 'wood', floor: 'stone', ceiling: 'rib',
  title: 'immaculate-conception', naming: 'metropolitan', site: 'downtown', architect: 'traditional', style: 'gothic',
  ornament: 'rich', plan: 'latin-cross', size: '1500', towers: 'twin', material: 'limestone', roof: 'slate', rose: 'yes',
  portal: 'simple', statues: 'few',
  glass: 'antique', aisleWindows: 'life', clerestory: 'apostles', eastWindow: 'majesty', roseSubject: 'virgin',
  marian: 'immaculate', shrines: 'joseph', statuary: 'wood', stations: 'wood', font: 'infant', fontPlace: 'entrance',
  ambry: 'cabinet', confessionals: 'booths',
  organ: 'pipe', organSize: 'medium', organCase: 'carved', dedicationMusic: 'chant', bells: 'three', bellName: 'maria',
  cornerstone: 'carved', inscription: 'cornerstone', capsule: 'none',
};

describe('the new cathedral', () => {
  it('starts with the old church as the pro-cathedral and a design to work on', () => {
    const s = createStartingState(1);
    expect(s.parishes.find((p) => p.id === 'cathedral')!.name).toBe('Pro-Cathedral of the Immaculate Conception');
    expect(s.cathedral.stage).toBe('design');
    expect(cathedralName(s.cathedral.design)).toBe('Cathedral of the Immaculate Conception');
    // Every choice starts at the cheapest option.
    expect(s.cathedral.design).toMatchObject({ site: 'donated', architect: 'local', style: 'mission', size: '800', towers: 'none', material: 'stucco' });
  });

  it('estimates in the range of recent American cathedrals', () => {
    const e = estimate(GOTHIC);
    expect(e.cost).toBeGreaterThan(80_000_000);
    expect(e.cost).toBeLessThan(250_000_000);
    expect(e.years).toBeGreaterThanOrEqual(5);
    expect(e.harmony).toBe(10);
  });

  it('prices the windows by the size of the church, and drops the rose subject without a rose window', () => {
    const big = estimate({ ...GOTHIC, size: '4000' });
    const line = (e: ReturnType<typeof estimate>) => e.lines.find((l) => l.label.startsWith('Stained glass'))!.amount;
    expect(line(big)).toBeGreaterThan(line(estimate(GOTHIC)) * 2);
    expect(line(estimate({ ...GOTHIC, rose: 'no' }))).toBe(line(estimate(GOTHIC)) - 150_000);
    expect(estimate({ ...GOTHIC, aisleWindows: 'geometric' }).unusual.length).toBe(1);
  });

  it('prices the organ and bells, and needs a tower for a carillon', () => {
    const line = (e: ReturnType<typeof estimate>) => e.lines.find((l) => l.label.startsWith('Organ'))!.amount;
    expect(line(estimate({ ...GOTHIC, organSize: 'grand' }))).toBeGreaterThan(line(estimate(GOTHIC)) + 5_000_000);
    // A second organ in the chancel when the choir has two
    expect(line(estimate({ ...GOTHIC, choir: 'both' }))).toBe(line(estimate(GOTHIC)) + 2_800_000 * 0.4);
    // Size and case do not apply to a digital organ
    expect(line(estimate({ ...GOTHIC, organ: 'digital', organSize: 'grand' }))).toBeLessThan(1_000_000);
    expect(estimate({ ...GOTHIC, bells: 'carillon', towers: 'none' }).problems.some((p) => /tower/.test(p))).toBe(true);
  });

  it('adds the cost of chapels, crypt, residence and the rest, each in tiers', () => {
    const plain = estimate(GOTHIC);
    const full = estimate({ ...GOTHIC, choir: 'both', chapels: 'chevet', sacristy: 'large', crypt: 'church', residence: 'close', forecourt: 'cloister' });
    expect(full.cost).toBeGreaterThan(plain.cost + 40_000_000);
    expect(full.years).toBeGreaterThan(plain.years);
    expect(estimate({ ...GOTHIC, chapels: 'four' }).cost).toBeGreaterThan(estimate({ ...GOTHIC, chapels: 'two' }).cost);
  });

  it('costs more and takes longer when bigger, and less in simpler styles', () => {
    const big = estimate({ ...GOTHIC, size: '4000' });
    const small = estimate({ ...GOTHIC, size: '800' });
    expect(big.cost).toBeGreaterThan(small.cost);
    expect(big.years).toBeGreaterThan(small.years);
    const mission = estimate({ ...GOTHIC, style: 'mission', material: 'stucco', roof: 'tile', towers: 'twin', rose: 'no', portal: 'plain', statues: 'none' });
    expect(mission.cost).toBeLessThan(estimate(GOTHIC).cost);
  });

  it('lowers harmony for choices unusual for the style, and flags impossible ones', () => {
    const odd = estimate({ ...GOTHIC, style: 'modern' });
    expect(odd.harmony).toBeLessThan(10);
    expect(odd.unusual.length).toBeGreaterThan(0);
    expect(estimate({ ...GOTHIC, site: 'pro-cathedral', size: '2500' }).problems).toHaveLength(1);
  });

  it('hides choices a style rules out, and resets them when the style changes', () => {
    let s = gameReducer(createStartingState(1), { type: 'SET_CATHEDRAL', key: 'style', value: 'gothic' });
    s = gameReducer(s, { type: 'SET_CATHEDRAL', key: 'rose', value: 'yes' });
    expect(s.cathedral.design.rose).toBe('yes');
    s = gameReducer(s, { type: 'SET_CATHEDRAL', key: 'style', value: 'baroque' });
    expect(s.cathedral.design.rose).toBe('no');
    expect(gameReducer(s, { type: 'SET_CATHEDRAL', key: 'rose', value: 'yes' })).toBe(s);
    // The default (cheapest) Mission design has a fan plan, which Gothic rules out.
    const g = gameReducer(createStartingState(1), { type: 'SET_CATHEDRAL', key: 'style', value: 'gothic' });
    expect(g.cathedral.design.plan).not.toBe('fan');
  });

  it('changes the design, and refuses titles the Church does not allow', () => {
    let s = gameReducer(createStartingState(1), { type: 'SET_CATHEDRAL', key: 'style', value: 'romanesque' });
    expect(s.cathedral.design.style).toBe('romanesque');
    s = gameReducer(s, { type: 'SET_CATHEDRAL', key: 'title', value: 'st-clare' });
    expect(cathedralName(s.cathedral.design)).toBe('Cathedral of Saint Clare');
    expect(gameReducer(s, { type: 'SET_CATHEDRAL', key: 'title', value: 'my-uncle' })).toBe(s);
  });
});
