import type { CathedralLife, GameState } from '../types';
import { DEFAULT_LIFE, LIFE_SLOTS, SHOP_ITEMS, type LifeKey } from '../data/cathedral/life';
import { SHOP_DESIGN, designEffect, type DesignItem } from '../data/cathedral/shopDesign';
import { estimate } from './cathedral';
import { addLog, clamp, formatMoney } from './log';
import { randomRange } from './rng';
import { endowmentBonus, vocationsFactor } from './curia';
import { addApplicant } from './seminary';
import { cathedralName } from './cathedral';

// The cathedral after its dedication: what it costs to keep, and what it gives back. Every week, its beauty and
// condition, its music and its hours of prayer raise Faith and Engagement and draw people to the cathedral
// parish; visitors and pilgrims leave offerings; and now and then a young person begins to ask about a vocation.

/** The endowment pays out this much of its value a year. */
export const ENDOWMENT_RATE = 0.04;

export function newLife(): CathedralLife {
  return { ...DEFAULT_LIFE, shop: ['cards', 'candles', 'guide'], condition: 100, endowment: 0, vocations: 0, visitorsTotal: 0 } as CathedralLife;
}

const opt = (key: LifeKey, id: string) => LIFE_SLOTS[key].options.find((o) => o.id === id) ?? LIFE_SLOTS[key].options[0];

/** Whether perpetual adoration is possible: it needs a chapel to keep the Blessed Sacrament exposed. */
export function adorationPossible(state: GameState): boolean {
  const d = state.cathedral.design;
  return d.tabernacle === 'chapel' || d.chapels !== 'none';
}

export interface LifeWeek {
  visitors: number;
  /** Offerings, tours, shop, tickets, endowment income. */
  income: number;
  /** Upkeep, programs. */
  costs: number;
  upkeep: number;
  endowmentIncome: number;
  faith: number;
  engagement: number;
  /** Added to the cathedral parish's target Mass attendance, in points. */
  attendance: number;
  /** Chance this week of a new inquiry about a vocation. */
  vocationChance: number;
}

/** What the cathedral does in a week, from its design, its condition, and how it is run. */
export function lifeWeek(state: GameState): LifeWeek {
  const p = state.cathedral;
  const life = p.life ?? newLife();
  const e = estimate(p.design);
  const b = clamp((e.beauty - 5) / 5, -1, 1);
  const cf = life.condition / 100;
  const basilica = p.basilica ? 1 : 0;
  // Buildings added since the dedication.
  const built = p.growth?.built ?? [];
  const has = (id: string) => (built.includes(id) ? 1 : 0);
  const pilgrimCenter = has('pilgrim') && life.visitors === 'pilgrims' ? 1 : 0;
  const cost = (p.budget ?? e.cost) + p.costAdjust;

  const visitorMult = { open: 1, tours: 1.6, pilgrims: 2.3 }[life.visitors] ?? 1;
  const musicVisitors = { volunteer: 1, concerts: 1.15, professional: 1.1 }[life.music] ?? 1;
  const visitors = Math.round((1500 + e.seats * 1.2) * (1 + 0.6 * b) * (1 + 0.5 * basilica) * cf * visitorMult * musicVisitors * (1 + 0.2 * has('museum')) * (1 + 0.25 * pilgrimCenter));
  const museumPerVisitor = has('museum') * 1.5;
  // The shop opens with tours or a pilgrim program; recordings need a professional choir.
  const shopOpen = life.visitors !== 'open';
  const stock = shopOpen ? SHOP_ITEMS.filter((i) => (life.shop ?? []).includes(i.id) && (!i.needs || life.music === i.needs)) : [];
  // Items of the shop's own design earn and cost according to how finely they are made.
  const fx = (id: string) => (id in SHOP_DESIGN ? designEffect(life.shopDesign, id as DesignItem) : { cost: 1, earn: 1 });
  const shopPerVisitor = stock.reduce((sum, i) => sum + i.perVisitor * fx(i.id).earn, 0);
  const shopCost = stock.reduce((sum, i) => sum + Math.round(i.cost * fx(i.id).cost), 0);
  const perVisitor = museumPerVisitor + 1.5 + (life.visitors === 'tours' ? 2 : life.visitors === 'pilgrims' ? 2.5 : 0) + shopPerVisitor;
  const tickets = life.music === 'concerts' ? 3_000 : 0;
  // The mausoleum's crypts and niches; the museum's admissions.
  const additionsIncome = has('mausoleum') * 10_000;
  const additionsCost = has('museum') * 3_000 + has('pilgrim') * 2_000 + has('choirSchool') * 8_000;
  const endowmentIncome = Math.round((life.endowment * (ENDOWMENT_RATE + endowmentBonus(state))) / 52);
  const upkeep = Math.round((cost * opt('upkeep', life.upkeep).cost) / 52);
  const programs = opt('visitors', life.visitors).cost + opt('music', life.music).cost + opt('hours', life.hours).cost + shopCost + additionsCost;

  // The rector's gift for the liturgy shapes the cathedral's worship.
  const rector = state.clergy?.find((c) => c.status === 'active' && c.assignment.parishId === 'cathedral' && c.assignment.role === 'rector');
  const rectorFactor = rector ? 0.8 + rector.skills.liturgy * 0.04 : 0.8;
  const faith = rectorFactor * 1.5 * cf * (0.012 + 0.012 * b + 0.005 * basilica
    + ({ volunteer: 0.002, concerts: 0.002, professional: 0.01 }[life.music] ?? 0)
    + ({ sunday: 0, daily: 0.008, adoration: 0.016 }[life.hours] ?? 0)
    + (life.visitors === 'pilgrims' ? 0.004 : 0) + 0.004 * pilgrimCenter + 0.008 * has('choirSchool'));
  const engagement = 1.5 * cf * (0.008 + 0.006 * b + 0.004 * basilica
    + (life.music === 'concerts' ? 0.012 : 0)
    + ({ open: 0, tours: 0.004, pilgrims: 0.008 }[life.visitors] ?? 0) + 0.006 * has('choirSchool'));
  const attendance = cf * (2 + 3 * b + 1.5 * basilica + (life.hours === 'sunday' ? 0 : 1));
  const vocationChance = clamp(vocationsFactor(state) * cf * 0.02 * (1 + b * 0.8) * (life.music === 'professional' ? 1.3 : 1) * ({ sunday: 1, daily: 1.4, adoration: 1.8 }[life.hours] ?? 1) * (1 + 0.4 * has('choirSchool')), 0, 0.2);

  return {
    visitors,
    income: Math.round(visitors * perVisitor) + tickets + endowmentIncome + additionsIncome,
    costs: upkeep + programs,
    upkeep,
    endowmentIncome,
    faith,
    engagement,
    attendance,
    vocationChance,
  };
}

/** How the building's condition moves in a week of each level of upkeep. */
const CONDITION_PER_WEEK: Record<string, number> = { deferred: -6 / 52, standard: -1.5 / 52, conservation: 2.5 / 52 };

/** Plays out a week of the cathedral's life. Returns its income and costs for the weekly report. */
export function advanceLife(state: GameState): { state: GameState; income: number; expenses: number } {
  const p = state.cathedral;
  if (p.stage !== 'dedicated') return { state, income: 0, expenses: 0 };
  const life = p.life ?? newLife();
  const w = lifeWeek(state);
  let seed = state.rngSeed;
  const [r, next] = randomRange(seed, 0, 1);
  seed = next;
  const condition = clamp(life.condition + (CONDITION_PER_WEEK[life.upkeep] ?? 0), 0, 100);
  const vocation = r < w.vocationChance;
  let s: GameState = {
    ...state,
    rngSeed: seed,
    resources: {
      ...state.resources,
      faith: Math.round(clamp(state.resources.faith + w.faith, 0, 100) * 1000) / 1000,
      engagement: Math.round(clamp(state.resources.engagement + w.engagement, 0, 100) * 1000) / 1000,
      treasury: state.resources.treasury + w.income - w.costs,
    },
    cathedral: {
      ...p,
      life: {
        ...life,
        condition: Math.round(condition * 100) / 100,
        vocations: life.vocations + (vocation ? 1 : 0),
        visitorsTotal: life.visitorsTotal + w.visitors,
        lastWeek: { visitors: w.visitors, income: w.income, costs: w.costs },
      },
    },
  };
  if (vocation) {
    const who = ['A young man who serves at the cathedral’s daily Mass', 'A university student who came for the concerts', 'A woman who prays in the adoration chapel', 'One of the cathedral’s altar servers', 'A pilgrim from a distant parish'][Math.floor(r * 100) % 5];
    if (who.startsWith('A woman')) {
      s = addLog(s, `${who} asks to speak with a priest about the religious life.`, 'good');
    } else {
      // A man's inquiry becomes an application to the seminary.
      let k = r;
      s = addApplicant(s, cathedralName(p.design, p.basilica), () => { k = (k * 9301 + 0.49297) % 1; return k; });
    }
  }

  if (life.condition >= 60 && condition < 60) s = addLog(s, 'The cathedral’s stone is stained and its roof leaks in places: the deferred upkeep shows.', 'bad');
  return { state: s, income: w.income, expenses: w.costs };
}

/** Changes one part of the design of one of the shop's own items. */
export function setShopDesign(state: GameState, item: DesignItem, key: string, value: string): GameState {
  const p = state.cathedral;
  const slot = SHOP_DESIGN[item]?.slots.find((s) => s.key === key);
  if (p.stage !== 'dedicated' || !slot?.options.some((o) => o.id === value)) return state;
  const life = p.life ?? newLife();
  const shopDesign = { ...life.shopDesign, [item]: { ...life.shopDesign?.[item], [key]: value } };
  return { ...state, cathedral: { ...p, life: { ...life, shopDesign } } };
}

/** Adds an item to the shop's stock, or takes it off the shelves. */
export function toggleShop(state: GameState, item: string): GameState {
  const p = state.cathedral;
  if (p.stage !== 'dedicated' || !SHOP_ITEMS.some((i) => i.id === item)) return state;
  const life = p.life ?? newLife();
  const shop = life.shop.includes(item) ? life.shop.filter((x) => x !== item) : [...life.shop, item];
  return { ...state, cathedral: { ...p, life: { ...life, shop } } };
}

export function setLife(state: GameState, key: LifeKey, value: string): GameState {
  const p = state.cathedral;
  if (p.stage !== 'dedicated' || !LIFE_SLOTS[key]?.options.some((o) => o.id === value)) return state;
  if (key === 'hours' && value === 'adoration' && !adorationPossible(state)) return state;
  return { ...state, cathedral: { ...p, life: { ...(p.life ?? newLife()), [key]: value } } };
}

/** Moves money from the building fund into an endowment whose income keeps the cathedral. */
export function endow(state: GameState, amount: number): GameState {
  const p = state.cathedral;
  const a = Math.min(amount, p.fund.balance);
  if (p.stage !== 'dedicated' || a <= 0) return state;
  const life = p.life ?? newLife();
  const s: GameState = { ...state, cathedral: { ...p, fund: { ...p.fund, balance: p.fund.balance - a }, life: { ...life, endowment: life.endowment + a } } };
  return addLog(s, `${formatMoney(a)} from the building fund placed in the cathedral’s endowment. At ${ENDOWMENT_RATE * 100}% a year it yields about ${formatMoney(Math.round((a * ENDOWMENT_RATE) / 52))} a week for its upkeep.`);
}
