import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { budget, defaultArchbishop, effectiveSkills, languagesOf, minAge, nameOf, problems, setBackground, setSkill, spent } from './archbishop';
import { BACKGROUNDS, stepCost } from '../data/archbishop';
import { advance } from './simulation';
import { dn } from './calendar/dates';

describe('the Archbishop', () => {
  it('starts with a valid default', () => {
    expect(problems(defaultArchbishop())).toEqual([]);
  });

  it('costs more to raise a skill high, and gives points back for lowering one', () => {
    const a = defaultArchbishop();
    const base = spent(a);
    expect(spent(setSkill(a, 'preaching', 6))).toBe(base + 1);
    expect(spent(setSkill(a, 'preaching', 8))).toBe(base + 1 + 2 + 2);
    expect(spent(setSkill(a, 'preaching', 10))).toBe(base + 1 + 2 + 2 + 3 + 3);
    expect(spent(setSkill(a, 'preaching', 4))).toBe(base - stepCost(5));
  });

  it('cannot max everything: a specialist or an all-rounder, not both', () => {
    let a = defaultArchbishop();
    for (const k of ['preaching', 'pastoral', 'administration', 'liturgy', 'governance', 'diplomacy'] as const) a = setSkill(a, k, 9);
    expect(spent(a)).toBeGreaterThan(budget(a));
    expect(problems(a).join(' ')).toMatch(/points more than he has/);
  });

  it('gives an older man more points, and fewer years', () => {
    const a = defaultArchbishop();
    expect(budget({ ...a, born: a.installed - 66 })).toBeGreaterThan(budget({ ...a, born: a.installed - 48 }));
  });

  it('keeps the canonical requirements (c. 378 §1)', () => {
    const a = defaultArchbishop();
    // Too young for his years as a bishop
    expect(problems({ ...a, born: a.installed - (minAge(a) - 1) }).join(' ')).toMatch(/at least 35/);
    // No sacred degree and no expertise
    const plain = { ...setSkill(setSkill(a, 'preaching', 4), 'governance', 4), degrees: [] };
    expect(problems(plain).join(' ')).toMatch(/truly expert/);
    // A doctorate needs the licentiate
    expect(problems({ ...a, degrees: ['STD'] }).join(' ')).toMatch(/requires the STL/);
    // One weakness, one or two strengths
    expect(problems({ ...a, traits: ['shepherd'] }).join(' ')).toMatch(/one weakness/);
    expect(problems({ ...a, traits: ['shepherd', 'builder', 'scholar', 'aloof'] }).join(' ')).toMatch(/one or two strengths/);
  });

  it('takes his background’s skills, and adds his seminary’s and degrees’ bonuses', () => {
    const a = setBackground(defaultArchbishop(), 'diplomat');
    expect(a.skills.diplomacy).toBe(BACKGROUNDS.find((b) => b.id === 'diplomat')!.skills.diplomacy);
    expect(effectiveSkills(a).diplomacy).toBe(a.skills.diplomacy + 1); // the North American College
    expect(languagesOf(a)).toEqual(expect.arrayContaining(['Italian', 'French', 'Latin']));
  });

  it('names a religious by his name in religion and his order', () => {
    expect(nameOf({ ...defaultArchbishop(), order: 'cap', religiousName: 'Seán' })).toBe('Seán Callahan, OFM Cap.');
  });

  it('starts a new game with him, his motto on his arms, his look, and his background’s first effects', () => {
    const a = { ...setBackground(defaultArchbishop(), 'native'), motto: 'Duc in altum' };
    const plain = createStartingState(1);
    const s = gameReducer(plain, { type: 'NEW_GAME', options: { archbishop: a, appearance: { skin: 'dark', hair: 'black', hairStyle: 'short', beard: 'none', glasses: 'none' } } });
    expect(s.archbishop?.background).toBe('native');
    expect(s.arms.motto).toBe('Duc in altum');
    expect(s.designs.appearance?.archbishop?.skin).toBe('dark');
    expect(s.resources.engagement).toBeGreaterThan(plain.resources.engagement);
    expect(s.log[0].text).toMatch(/Most Reverend Thomas Callahan/);
  });

  it('sets up an older save without changing it, and afterwards edits only name, patron, motto, and look', () => {
    const plain = createStartingState(1);
    const s = gameReducer(plain, { type: 'SET_ARCHBISHOP', archbishop: setBackground(defaultArchbishop(), 'native'), mode: 'setup' });
    expect(s.resources).toEqual(plain.resources);
    const e = gameReducer(s, { type: 'SET_ARCHBISHOP', archbishop: { ...s.archbishop!, given: 'John', background: 'diplomat', skills: { ...s.archbishop!.skills, diplomacy: 10 } }, mode: 'edit' });
    expect(e.archbishop?.given).toBe('John');
    expect(e.archbishop?.background).toBe('native');
    expect(e.archbishop?.skills.diplomacy).toBe(s.archbishop!.skills.diplomacy);
  });

  it('refuses an Archbishop who breaks the rules', () => {
    const plain = createStartingState(1);
    const bad = { ...defaultArchbishop(), traits: [] };
    expect(gameReducer(plain, { type: 'SET_ARCHBISHOP', archbishop: bad, mode: 'setup' })).toBe(plain);
  });

  it('keeps his name day', () => {
    let s = gameReducer(createStartingState(1), { type: 'SET_ARCHBISHOP', archbishop: { ...defaultArchbishop(), patron: 'thomas' }, mode: 'setup' });
    while (s.weekStart + 6 < dn(2026, 0, 28)) s = advance(s, 'week');
    expect(s.log.some((l) => /your name day/.test(l.text))).toBe(true);
  });

  it('keeps the arms motto and his motto together', () => {
    let s = gameReducer(createStartingState(1), { type: 'SET_ARCHBISHOP', archbishop: defaultArchbishop(), mode: 'setup' });
    s = gameReducer(s, { type: 'SET_ARMS', arms: { motto: 'Totus tuus' } });
    expect(s.archbishop?.motto).toBe('Totus tuus');
  });
});
