import { useState } from 'react';
import type { Appearance, AppearanceKey, Archbishop, Cleric } from '../types';
import {
  AGE_MAX, BACKGROUNDS, BIRTHPLACES, BISHOP_SEMINARIES, BISHOP_SKILLS, BISHOP_TRAITS, DEGREES, MOTTOS, ORDERS, PATRONS, SKILL_MAX, SKILL_MIN, stepCost,
} from '../data/archbishop';
import {
  ageIn, backgroundOf, budget, datesOf, effectiveSkills, languagesOf, minAge, nameOf, orderOf, problems, setBackground, setSkill, spent, styleOf,
} from '../engine/archbishop';
import Portrait from './clergy/Portrait';
import { AppearanceEditor } from './clergy/PersonnelCard';

// The character creator for your Archbishop (5g). Every option says what it gains and what it costs.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function prelateCleric(a: Archbishop, look: Appearance): Cleric {
  return {
    id: 'archbishop', name: nameOf(a), kind: a.order ? 'religious' : 'diocesan', status: 'active', born: a.born, ordained: datesOf(a).priest,
    skills: { preaching: 0, administration: 0, pastoral: 0, liturgy: 0 }, languages: [], degrees: a.degrees, health: 90, morale: 80,
    traits: [], known: [], appearance: look, assignment: { role: 'none', since: 0 }, history: [],
  };
}

function Pills<T extends { id: string }>({ items, active, onPick, label, tip, disabled }: {
  items: T[]; active: (t: T) => boolean; onPick: (t: T) => void; label: (t: T) => string; tip: (t: T) => string; disabled?: (t: T) => boolean;
}) {
  return (
    <div className="shop-slot-options">
      {items.map((t) => (
        <button key={t.id} className={active(t) ? 'active' : ''} title={tip(t)} disabled={disabled?.(t)} onClick={() => onPick(t)}>{label(t)}</button>
      ))}
    </div>
  );
}

export default function ArchbishopCreator({ value, look, onChange, onLook, testMode, edit }: {
  value: Archbishop;
  look: Appearance;
  onChange: (a: Archbishop) => void;
  onLook: (l: Appearance) => void;
  testMode?: boolean;
  /** After the game has begun: only his name, patron, motto, and look may change. */
  edit?: boolean;
}) {
  const a = value;
  const [customMotto, setCustomMotto] = useState(!MOTTOS.some((m) => m.latin === a.motto));
  const bg = backgroundOf(a);
  const order = orderOf(a);
  const age = ageIn(a, a.installed);
  const left = budget(a) - spent(a);
  const eff = effectiveSkills(a);
  const dates = datesOf(a);
  const issues = problems(a);
  const patron = PATRONS.find((p) => p.id === a.patron);
  const strengths = BISHOP_TRAITS.filter((t) => t.kind === 'strength');
  const weaknesses = BISHOP_TRAITS.filter((t) => t.kind === 'weakness');
  const hasTrait = (id: string) => a.traits.includes(id);
  const toggleStrength = (id: string) => {
    if (hasTrait(id)) return onChange({ ...a, traits: a.traits.filter((t) => t !== id) });
    const mine = a.traits.filter((t) => strengths.some((s) => s.id === t));
    const keep = mine.length >= 2 ? a.traits.filter((t) => t !== mine[0]) : a.traits;
    onChange({ ...a, traits: [...keep, id] });
  };
  const pickWeakness = (id: string) => onChange({ ...a, traits: [...a.traits.filter((t) => !weaknesses.some((w) => w.id === t)), id] });
  const toggleDegree = (id: string) => {
    if (a.degrees.includes(id)) return onChange({ ...a, degrees: a.degrees.filter((d) => d !== id && DEGREES.find((x) => x.id === d)?.requires !== id) });
    const req = DEGREES.find((x) => x.id === id)?.requires;
    onChange({ ...a, degrees: [...a.degrees, ...(req && !a.degrees.includes(req) ? [req] : []), id] });
  };

  return (
    <div className="creator">
      <div className="creator-top">
        <div className="creator-portrait">
          <Portrait c={prelateCleric(a, look)} size={150} prelate={{ habit: order?.habit }} />
          <div className="small"><strong>{styleOf(a)}</strong></div>
          <div className="muted small">Archbishop · age {age} · {languagesOf(a).join(', ')}</div>
        </div>
        <div className="creator-section grow">
          <h3>Who he is</h3>
          <div className="creator-row">
            <label>Given name <input value={a.given} maxLength={24} onChange={(e) => onChange({ ...a, given: e.target.value })} /></label>
            <label>Surname <input value={a.surname} maxLength={24} onChange={(e) => onChange({ ...a, surname: e.target.value })} /></label>
            {order && <label title="Many religious take a new name when they make vows; leave it empty if he kept his own.">Name in religion <input value={a.religiousName ?? ''} maxLength={24} placeholder="(optional)" onChange={(e) => onChange({ ...a, religiousName: e.target.value })} /></label>}
          </div>
          {!edit && (
            <>
              <div className="creator-row">
                <label title={`An older man brings more experience (more points) but has fewer years before he offers his resignation at 75. Youngest for his background: ${minAge(a)}.`}>
                  Age when installed
                  <input type="number" min={minAge(a)} max={AGE_MAX} value={age} onChange={(e) => onChange({ ...a, born: a.installed - Math.max(minAge(a), Math.min(AGE_MAX, Number(e.target.value) || minAge(a))) })} />
                </label>
                <span className="muted small">{75 - age} years until he offers his resignation (c. 401 §1); {budget(a) - (a.bonusPoints ?? 0)} points of experience.</span>
              </div>
              <div className="small"><strong>Born in</strong></div>
              <Pills items={BIRTHPLACES} active={(b) => a.birthplace === b.id} onPick={(b) => onChange({ ...a, birthplace: b.id })} label={(b) => b.label}
                tip={(b) => `${b.tip}${b.languages.length ? ` Speaks ${b.languages.join(', ')}.` : ''}`} />
              <p className="muted small">{BIRTHPLACES.find((b) => b.id === a.birthplace)?.tip}</p>
              <div className="small"><strong>Diocesan priest, religious, or a member of a society</strong></div>
              <div className="shop-slot-options">
                <button className={!a.order ? 'active' : ''} title="A priest of a diocese: one of the diocesan priests, who know him as their own kind." onClick={() => onChange({ ...a, order: undefined, religiousName: undefined, background: bg.religiousOnly ? 'suffragan' : a.background, seminary: a.seminary === 'order' ? 'nac' : a.seminary })}>Diocesan priest</button>
                {ORDERS.map((o) => (
                  <button key={o.id} className={a.order === o.id ? 'active' : ''} title={`${o.tip} Dress: ${o.habitLabel}.`} onClick={() => {
                    onChange({ ...a, order: o.id });
                    // Capuchins wear the beard by custom; it can still be changed below.
                    if (o.id === 'cap' && look.beard === 'none') onLook({ ...look, beard: 'full' });
                  }}>{o.postnominal}: {o.name}</button>
                ))}
              </div>
              <p className="muted small">
                {order?.society ? `${order.tip} A society of apostolic life, not a religious order: he made no vows and wears the cassock, as diocesan priests do, but he is not one of them.` : order ? (order.habit ? `${order.tip} He wears his ${order.habitLabel} instead of the black cassock. A religious bishop is admired for simplicity of life, but is not one of the diocesan priests.` : `${order.tip} His order wears the cassock. A religious bishop is admired for simplicity of life, but is not one of the diocesan priests.`) : 'One of the diocesan priests: they know him as their own kind.'}
              </p>
            </>
          )}
        </div>
      </div>

      {order?.habit && (
        <div className="small">
          <strong>In choir</strong>{' '}
          <span className="shop-slot-options" style={{ display: 'inline-flex' }}>
            <button className={a.choirHabit !== false ? 'active' : ''} title="As many religious bishops have done since 1969: the habit, with the zucchetto and pectoral cross." onClick={() => onChange({ ...a, choirHabit: true })}>His habit</button>
            <button className={a.choirHabit === false ? 'active' : ''} title="The rochet, violet mozzetta, sash, and biretta of a bishop (CE 1199)." onClick={() => onChange({ ...a, choirHabit: false })}>The bishop’s choir dress</button>
          </span>
          {order.cloak && a.choirHabit !== false && (
            <span className="shop-slot-options" style={{ display: 'inline-flex', marginLeft: '0.5rem' }}>
              <button className={a.cloakInChoir !== false ? 'active' : ''} title={order.cloak.when} onClick={() => onChange({ ...a, cloakInChoir: true })}>With {order.cloak.label}</button>
              <button className={a.cloakInChoir === false ? 'active' : ''} title="The habit alone." onClick={() => onChange({ ...a, cloakInChoir: false })}>Without it</button>
            </span>
          )}
        </div>
      )}
      <details className="creator-look">
        <summary>His appearance</summary>
        <AppearanceEditor look={look} onPick={(k: AppearanceKey, v: string) => onLook({ ...look, [k]: v })} />
      </details>

      {!edit && (
        <>
          <div className="creator-section">
            <h3>His path to the miter</h3>
            <div className="small"><strong>Before coming here</strong></div>
            <div className="creator-cards">
              {BACKGROUNDS.filter((b) => !b.religiousOnly || a.order).map((b) => (
                <button key={b.id} className={`creator-card ${a.background === b.id ? 'active' : ''}`} title={`Gains: ${b.gain} Costs: ${b.cost}`} onClick={() => onChange(setBackground(a, b.id))}>
                  <strong>{b.label}</strong>
                  <span className="good">+ {b.gain}</span>
                  <span className="bad">− {b.cost}</span>
                </button>
              ))}
            </div>
            <div className="small"><strong>Seminary</strong></div>
            <Pills items={BISHOP_SEMINARIES.filter((s) => !s.religiousOnly || a.order)} active={(s) => a.seminary === s.id} onPick={(s) => onChange({ ...a, seminary: s.id })} label={(s) => s.label} tip={(s) => s.tip} />
            <p className="muted small">{BISHOP_SEMINARIES.find((s) => s.id === a.seminary)?.tip}</p>
            <div className="small"><strong>Degrees</strong> <span className="muted">(cost points; a bishop needs a licentiate or doctorate in Scripture, theology, or canon law, or real expertise: c. 378 §1)</span></div>
            <Pills items={DEGREES} active={(d) => a.degrees.includes(d.id)} onPick={(d) => toggleDegree(d.id)} label={(d) => `${d.label} (${d.cost} pt${d.cost > 1 ? 's' : ''})`} tip={(d) => `${d.tip}${d.requires ? ` Requires the ${d.requires}.` : ''}`} />
            <p className="muted small">
              Ordained a priest in {dates.priest} at {dates.priest - a.born}; {bg.yearsBishop ? `ordained a bishop in ${dates.bishop} at ${dates.bishop - a.born}` : `ordained a bishop in ${dates.bishop}, just before his installation`}; installed here in {dates.installed}.
            </p>
          </div>

          <div className="creator-section">
            <h3>
              His gifts <span className={`creator-points ${left < 0 ? 'bad' : ''}`}>{left} point{left === 1 ? '' : 's'} left</span>
              {testMode && <button className="small test-btn" onClick={() => onChange({ ...a, bonusPoints: (a.bonusPoints ?? 0) + 5 })}>Test mode: +5 points</button>}
            </h3>
            <p className="muted small">Raising a skill costs 1 point a level up to 6, 2 up to 8, and 3 up to 10. Lowering one below his background gives points back. A specialist and an all-rounder are equally strong in different archdioceses.</p>
            {BISHOP_SKILLS.map((s) => {
              const v = a.skills[s.id];
              const bonus = eff[s.id] - v;
              return (
                <div key={s.id} className="creator-skill" title={s.tip}>
                  <span className="creator-skill-name">{s.label}</span>
                  <button disabled={v <= SKILL_MIN} onClick={() => onChange(setSkill(a, s.id, v - 1))} aria-label={`Lower ${s.label}`}>−</button>
                  <span className="pips-track"><span className="pips-fill" style={{ width: `${eff[s.id] * 10}%` }} /></span>
                  <button disabled={v >= SKILL_MAX} onClick={() => onChange(setSkill(a, s.id, v + 1))} aria-label={`Raise ${s.label}`}>+</button>
                  <span className="creator-skill-value">{eff[s.id]}{bonus > 0 && <span className="muted small"> ({v}+{bonus})</span>}</span>
                  <span className="muted small creator-skill-tip">{v < SKILL_MAX ? `next: ${stepCost(v + 1)} pt` : 'highest'} · {s.tip}</span>
                </div>
              );
            })}
          </div>

          <div className="creator-section">
            <h3>His character</h3>
            <div className="small"><strong>Strengths</strong> <span className="muted">(one or two)</span></div>
            <div className="creator-cards">
              {strengths.map((t) => (
                <button key={t.id} className={`creator-card small-card ${hasTrait(t.id) ? 'active' : ''}`} title={`Gains: ${t.gain} Costs: ${t.cost}`} onClick={() => toggleStrength(t.id)}>
                  <strong>{t.label}</strong><span className="good">+ {t.gain}</span><span className="bad">− {t.cost}</span>
                </button>
              ))}
            </div>
            <div className="small"><strong>A weakness</strong> <span className="muted">(exactly one)</span></div>
            <div className="creator-cards">
              {weaknesses.map((t) => (
                <button key={t.id} className={`creator-card small-card ${hasTrait(t.id) ? 'active' : ''}`} title={`Gains: ${t.gain} Costs: ${t.cost}`} onClick={() => pickWeakness(t.id)}>
                  <strong>{t.label}</strong><span className="good">+ {t.gain}</span><span className="bad">− {t.cost}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="creator-section">
        <h3>Patron and motto</h3>
        <label className="creator-select" title="His patron's feast is his name day: the priests send greetings, and their spirits lift a little.">
          Patron saint
          <select value={a.patron} onChange={(e) => onChange({ ...a, patron: e.target.value })}>
            {PATRONS.map((p) => <option key={p.id} value={p.id}>{p.name} ({MONTHS[p.month]} {p.day})</option>)}
          </select>
        </label>
        {patron && <p className="muted small">{patron.tip} His name day is {MONTHS[patron.month]} {patron.day}.</p>}
        <label className="creator-select" title="Chosen when he became a bishop; it stands beneath his arms.">
          Motto
          <select value={customMotto ? '__custom' : a.motto} onChange={(e) => {
            if (e.target.value === '__custom') return setCustomMotto(true);
            setCustomMotto(false);
            onChange({ ...a, motto: e.target.value });
          }}>
            {MOTTOS.map((m) => <option key={m.latin} value={m.latin}>{m.latin}: {m.english} ({m.source})</option>)}
            <option value="__custom">Write my own…</option>
          </select>
        </label>
        {customMotto ? (
          <input className="motto creator-motto" value={a.motto} maxLength={34} placeholder="Your motto" onChange={(e) => onChange({ ...a, motto: e.target.value })} />
        ) : (
          <p className="muted small">{MOTTOS.find((m) => m.latin === a.motto)?.english}: {MOTTOS.find((m) => m.latin === a.motto)?.source}. It will stand beneath your arms.</p>
        )}
      </div>

      {!edit && issues.length > 0 && (
        <ul className="creator-issues">{issues.map((i) => <li key={i}>{i}</li>)}</ul>
      )}
    </div>
  );
}
