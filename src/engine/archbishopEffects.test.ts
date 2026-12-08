import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { defaultArchbishop, habitInfo, setBackground, setSkill } from './archbishop';
import { archbishopFx, fxSummary, languageBonus } from './archbishopEffects';
import { vestFor } from './vestments';
import { liturgicalDay } from './calendar';
import { appealYield } from './actions';
import { patronLabel, seePatron } from './seePatron';
import { vocationsFactor } from './curia';
import type { Archbishop } from '../types';

const withHim = (a: Archbishop, preset = 'port-saint-clare') => gameReducer(createStartingState(1), { type: 'NEW_GAME', options: { archbishop: a, see: { preset } } });

describe('what the Archbishop brings', () => {
  it('is neutral without an Archbishop of your own', () => {
    const fx = archbishopFx(createStartingState(1));
    expect(fx.expenses).toBe(1);
    expect(fx.faith).toBe(0);
  });

  it('turns gifts into effects, each with a price', () => {
    const a = defaultArchbishop();
    const admin = archbishopFx(withHim(setSkill(a, 'administration', 9)));
    const preacher = archbishopFx(withHim(setSkill(a, 'preaching', 9)));
    expect(admin.expenses).toBeLessThan(preacher.expenses);
    expect(preacher.faith).toBeGreaterThan(admin.faith);
    expect(preacher.attendance).toBeGreaterThan(admin.attendance);
    // A diplomat's appeal does better
    const dip = withHim({ ...setBackground(a, 'diplomat'), traits: ['scholar', 'aloof'] });
    expect(appealYield(dip)).toBeGreaterThan(appealYield({ ...dip, archbishop: undefined }));
  });

  it('every trait has its cost', () => {
    const base = archbishopFx(withHim({ ...defaultArchbishop(), traits: ['shepherd', 'impatient'] }));
    const poor = archbishopFx(withHim({ ...defaultArchbishop(), traits: ['poor', 'impatient'] }));
    expect(poor.engagement).toBeGreaterThan(base.engagement);
    expect(poor.expenses).toBeGreaterThan(base.expenses - 0.01);
    expect(base.morale).toBeGreaterThan(poor.morale);
  });

  it('his languages draw people at parishes that speak them', () => {
    const s = withHim({ ...defaultArchbishop(), birthplace: 'sanantonio' }, 'san-antonio');
    const olg = s.parishes.find((p) => p.id === 'ol-guadalupe')!;
    expect(languageBonus(s, olg)).toBeGreaterThan(0);
    expect(fxSummary(s).join(' ')).toMatch(/Spanish draws people/);
  });

  it('a former seminary rector draws vocations', () => {
    const r = withHim({ ...setBackground(defaultArchbishop(), 'rector') });
    const o = withHim(defaultArchbishop());
    expect(vocationsFactor(r)).toBeGreaterThan(vocationsFactor(o));
  });
});

describe('the religious habit', () => {
  const capuchin = { ...defaultArchbishop(), order: 'cap', religiousName: 'Junípero' };
  const day = liturgicalDay(2026, 6, 5);

  it('takes the cassock’s place, under the vestments at Mass', () => {
    const s = withHim(capuchin);
    const h = habitInfo(s)!;
    expect(h.belt).toBe('cord');
    const mass = vestFor('archbishop', day, { chasubleStyle: 'gothic', solemn: false, habit: h });
    expect(mass.garments[0].note).toMatch(/habit/);
    expect(mass.garments.some((g) => g.id === 'alb')).toBe(true);
  });

  it('in choir: the habit with zucchetto and cross, or the bishop’s choir dress', () => {
    const s = withHim(capuchin);
    const choir = vestFor('archbishop', day, { chasubleStyle: 'gothic', solemn: false, rite: 'choir', habit: habitInfo(s) });
    expect(choir.garments.map((g) => g.id)).toEqual(['cassock', 'zucchetto', 'pectoral-cross']);
    const s2 = withHim({ ...capuchin, choirHabit: false });
    const formal = vestFor('archbishop', day, { chasubleStyle: 'gothic', solemn: false, rite: 'choir', habit: habitInfo(s2) });
    expect(formal.garments.map((g) => g.id)).toContain('rochet');
  });

  it('everyday dress: the piped cassock and sash, or the habit', () => {
    const plain = vestFor('archbishop', day, { chasubleStyle: 'gothic', solemn: false, rite: 'house' });
    expect(plain.garments.map((g) => g.id)).toEqual(['cassock', 'zucchetto', 'fascia', 'pectoral-cross', 'ring']);
    const s = withHim(capuchin);
    const habit = vestFor('archbishop', day, { chasubleStyle: 'gothic', solemn: false, rite: 'house', habit: habitInfo(s) });
    expect(habit.garments.map((g) => g.id)).not.toContain('fascia');
  });

  it('a Dominican’s black cappa, or a Carmelite’s white cloak, in choir only, by his choice', () => {
    const op = withHim({ ...defaultArchbishop(), order: 'op' });
    expect(habitInfo(op, 'choir')?.cloak).toBe('#16161a');
    expect(habitInfo(op, 'house')?.cloak).toBeUndefined();
    expect(habitInfo(op, 'mass')?.cloak).toBeUndefined();
    expect(habitInfo(withHim({ ...defaultArchbishop(), order: 'op', cloakInChoir: false }), 'choir')?.cloak).toBeUndefined();
    expect(habitInfo(withHim({ ...defaultArchbishop(), order: 'ocarm' }), 'choir')?.cloak).toBe('#f2efe6');
    expect(habitInfo(withHim({ ...defaultArchbishop(), order: 'ofm' }), 'choir')?.cloak).toBeUndefined();
  });

  it('Jesuits have no habit', () => {
    expect(habitInfo(withHim({ ...defaultArchbishop(), order: 'sj' }))).toBeUndefined();
  });
});

describe('the see’s patron in the shop and the bells', () => {
  it('follows the see', () => {
    const s = createStartingState(1, { see: { preset: 'san-antonio' } });
    expect(seePatron(s).saint).toBe('Saint Anthony of Padua');
    expect(patronLabel('clare', 'Clare', s, 'bellName')).toBe('Anthony');
    expect(patronLabel('clare', 'Saint Clare, patroness', s, 'center')).toBe('Saint Anthony of Padua, patron');
    const old = createStartingState(1);
    expect(patronLabel('clare', 'Clare', old, 'bellName')).toBe('Clare');
  });
});
