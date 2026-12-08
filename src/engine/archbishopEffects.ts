import type { GameState, Parish } from '../types';
import { effectiveSkills, languagesOf } from './archbishop';
import { languageOf } from './assignments';

// What the Archbishop's gifts, traits, and languages do in play (5g-3). Every effect is modest and has a price;
// a man strong in one thing is weak in another, and each see rewards different strengths.
// Without an Archbishop of your own (an older save not yet set up), everything is neutral.

export interface ArchbishopFx {
  /** Added to the level faith drifts toward. */
  faith: number;
  /** Added to the level engagement drifts toward. */
  engagement: number;
  /** Added to every priest's resting morale. */
  morale: number;
  /** Multiplies all expenses. */
  expenses: number;
  /** Multiplies how fast buildings decay. */
  decay: number;
  /** Added to every parish's attendance target: his preaching, visits, and letters. */
  attendance: number;
  /** Added to the cathedral parish's attendance target: his own Masses there. */
  cathedral: number;
  /** Weeks taken off petitions to Rome (Monsignor, basilica). */
  petitionWeeks: number;
  /** Multiplies the chance a priest on his list is named a bishop, and a home bishop agrees to lend a priest longer. */
  rome: number;
  /** Weeks taken off the wait for a rescript; added to the tribunal's weekly engagement. */
  rescriptWeeks: number;
  tribunal: number;
  /** Multiplies the effect of parish missions and outreach. */
  missions: number;
  /** Weeks he gives a matter before the usual course is taken. */
  matterWeeks: number;
  /** Multiplies the Annual Appeal: his standing with donors, the press, and the public. */
  appeal: number;
}

const NEUTRAL: ArchbishopFx = { attendance: 0, faith: 0, engagement: 0, morale: 0, expenses: 1, decay: 1, cathedral: 0, petitionWeeks: 0, rome: 1, rescriptWeeks: 0, tribunal: 0, missions: 1, matterWeeks: 0, appeal: 1 };

export function archbishopFx(state: GameState): ArchbishopFx {
  const a = state.archbishop;
  if (!a) return NEUTRAL;
  const k = effectiveSkills(a);
  const t = (id: string) => a.traits.includes(id);
  const d = (v: number) => v - 5;
  const fx: ArchbishopFx = {
    attendance: d(k.preaching) * 0.15 + d(k.pastoral) * 0.1,
    faith: d(k.preaching) * 0.6,
    engagement: d(k.preaching) * 0.2,
    morale: d(k.pastoral) * 0.8,
    expenses: 1 - d(k.administration) * 0.01,
    decay: 1 - d(k.administration) * 0.03,
    cathedral: d(k.liturgy) * 0.4 + d(k.preaching) * 0.2,
    petitionWeeks: Math.max(0, Math.round(d(k.diplomacy) / 2)),
    rome: 1 + d(k.diplomacy) * 0.12,
    rescriptWeeks: Math.max(0, d(k.governance) * 2),
    tribunal: d(k.governance) * 0.0015,
    missions: 1,
    matterWeeks: 0,
    appeal: 1 + d(k.diplomacy) * 0.06 + d(k.preaching) * 0.02,
  };
  if (t('shepherd')) { fx.morale += 3; fx.expenses += 0.01; }
  if (t('builder')) { fx.decay *= 0.8; fx.expenses += 0.02; }
  if (t('scholar')) { fx.tribunal += 0.002; fx.rome += 0.1; fx.faith -= 0.5; }
  if (t('reformer')) { fx.faith += 1.5; fx.morale -= 2; }
  if (t('prayer')) { fx.faith += 1.5; fx.engagement -= 0.5; fx.matterWeeks += 1; }
  if (t('poor')) { fx.engagement += 2; fx.expenses += 0.03; }
  if (t('evangelist')) { fx.missions = 1.3; fx.expenses += 0.01; }
  if (t('abrasive')) fx.morale -= 4;
  if (t('money')) fx.expenses += 0.05;
  if (t('workaholic')) { fx.expenses -= 0.01; fx.morale -= 1; }
  if (t('aloof')) { fx.engagement -= 1.5; fx.morale -= 1; }
  if (t('impatient')) fx.matterWeeks -= 1;
  if (t('shy')) { fx.engagement -= 1; fx.cathedral -= 0.5; fx.appeal -= 0.1; }
  if (t('aloof')) fx.appeal -= 0.05;
  return fx;
}

/** At a parish whose people speak a language he speaks (other than English), his visits draw them: a small lift. */
export function languageBonus(state: GameState, p: Parish): number {
  const a = state.archbishop;
  const lang = languageOf(p);
  return a && lang && languagesOf(a).includes(lang) ? 1.4 : 0;
}

/** A plain account of what his gifts and traits do, for his personnel card. */
export function fxSummary(state: GameState): string[] {
  const a = state.archbishop;
  if (!a) return [];
  const fx = archbishopFx(state);
  const out: string[] = [];
  const sign = (n: number, unit = '') => `${n >= 0 ? '+' : '−'}${Math.abs(Math.round(n * 10) / 10)}${unit}`;
  const pct = (m: number) => `${m >= 1 ? '+' : '−'}${Math.abs(Math.round((m - 1) * 100))}%`;
  if (fx.faith) out.push(`Faith settles ${sign(fx.faith)} higher over time (preaching, character).`);
  if (fx.engagement) out.push(`Engagement settles ${sign(fx.engagement)} ${fx.engagement >= 0 ? 'higher' : 'lower'}.`);
  if (fx.morale) out.push(`Your priests’ spirits rest ${sign(fx.morale)} ${fx.morale >= 0 ? 'higher' : 'lower'} (pastoral care, character).`);
  if (Math.abs(fx.expenses - 1) >= 0.005) out.push(`Expenses ${pct(fx.expenses)} (administration, character).`);
  if (Math.abs(fx.decay - 1) >= 0.01) out.push(`Buildings wear ${pct(fx.decay)} as fast.`);
  if (fx.attendance) out.push(`Mass attendance ${sign(fx.attendance, ' points')} in every parish (preaching, pastoral care).`);
  if (fx.cathedral) out.push(`Mass attendance at the cathedral ${sign(fx.cathedral, ' points')} (your liturgies and homilies).`);
  if (fx.petitionWeeks) out.push(`Rome answers petitions ${fx.petitionWeeks} week${fx.petitionWeeks > 1 ? 's' : ''} sooner (diplomacy).`);
  if (Math.abs(fx.rome - 1) >= 0.01) out.push(`Rome and other bishops heed you: ${pct(fx.rome)} on your candidates for bishop and on requests to keep a lent priest.`);
  if (fx.rescriptWeeks) out.push(`Hard cases go ${fx.rescriptWeeks} weeks faster (governance).`);
  if (Math.abs(fx.appeal - 1) >= 0.01) out.push(`The Annual Appeal raises ${pct(fx.appeal)} (diplomacy, preaching).`);
  if (fx.missions !== 1) out.push(`Parish missions and outreach ${pct(fx.missions)}.`);
  if (fx.matterWeeks) out.push(fx.matterWeeks > 0 ? 'You take a week longer over personal matters before the usual course is taken.' : 'Matters take the usual course a week sooner if you have not decided.');
  const served = state.parishes.filter((p) => languageBonus(state, p) > 0);
  const langs = [...new Set(served.map((p) => languageOf(p)!))];
  if (served.length) out.push(`Your ${langs.join(' and ')} draws people at ${served.map((p) => p.name).join(', ')}.`);
  return out;
}
