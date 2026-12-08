import { afterEach, describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { SEES } from '../data/sees';
import { syncCalendar, oldChurchName } from './cathedralProject';
import { liturgicalDay } from './calendar';
import { setSeeProper } from '../data/calendar/archdiocese';
import { parishEffect, languageOf } from './assignments';
import { advance } from './simulation';

afterEach(() => setSeeProper(null));

describe('the sees', () => {
  it('each preset starts a sound game', () => {
    for (const p of SEES) {
      let s = createStartingState(1, { see: { preset: p.id } });
      expect(s.archdioceseName).toBe(`Archdiocese of ${p.city}`);
      expect(s.parishes).toHaveLength(5);
      expect(s.resources.treasury).toBe(p.treasury);
      expect(s.arms.see?.charge).toBe(p.arms.charge);
      // Every cleric's parish exists
      for (const c of s.clergy) if (c.assignment.parishId) expect(s.parishes.some((x) => x.id === c.assignment.parishId)).toBe(true);
      for (let i = 0; i < 8; i++) s = advance(s, 'week');
      expect(Number.isFinite(s.resources.treasury)).toBe(true);
    }
  });

  it('renames the parishes in the clergy’s records', () => {
    const s = createStartingState(1, { see: { preset: 'kingsbridge' } });
    const nowak = s.clergy.find((c) => c.id === 'nowak')!;
    expect(nowak.history.map((h) => h.text).join(' ')).toMatch(/St\. Stanislaus Kostka/);
    expect(nowak.history.map((h) => h.text).join(' ')).toMatch(/Archdiocese of Kingsbridge/);
    expect(JSON.stringify(s.clergy)).not.toMatch(/St\. Joseph the Worker|Port Saint Clare/);
    expect(s.seminary!.seminarians.every((m) => m.from === 'the Pro-Cathedral' || s.parishes.some((p) => p.name === m.from))).toBe(true);
  });

  it('languages matter by parish: a Polish pastor at the Polish parish', () => {
    const s = createStartingState(1, { see: { preset: 'kingsbridge' } });
    const stan = s.parishes.find((p) => p.id === 'st-joseph')!;
    expect(languageOf(stan)).toBe('Polish');
    expect(parishEffect(s, stan).why.join(' ')).not.toMatch(/does not speak/);
    const m = createStartingState(1, { see: { preset: 'mission-bay' } });
    expect(parishEffect(m, m.parishes.find((p) => p.id === 'st-therese')!).why.join(' ')).toMatch(/Vietnamese/);
  });

  it('keeps the see’s own names, patron, and old church', () => {
    const s = createStartingState(1, { see: { preset: 'san-antonio', city: 'Béxar', proCathedral: 'Saint Joseph' } });
    expect(s.archdioceseName).toBe('Archdiocese of Béxar');
    expect(s.parishes[0].name).toBe('Pro-Cathedral of Saint Joseph');
    expect(oldChurchName(s)).toBe('Saint Joseph Parish');
    syncCalendar(s);
    const d = liturgicalDay(2026, 5, 13);
    expect(d.title).toMatch(/St\. Anthony of Padua.*Principal Patron/);
    expect(d.kind).toBe('FEAST');
  });

  it('Port Saint Clare is as it was', () => {
    const s = createStartingState(1);
    expect(s.archdioceseName).toBe('Archdiocese of Port Saint Clare');
    expect(oldChurchName(s)).toBe('Immaculate Conception Parish');
    syncCalendar(s);
    expect(liturgicalDay(2026, 7, 11).title).toMatch(/St\. Clare.*Principal Patron/);
  });
});
