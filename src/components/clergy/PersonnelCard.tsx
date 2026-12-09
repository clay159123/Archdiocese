import { useEffect, useState, type Dispatch } from 'react';
import type { Applicant, AppearanceKey, Cleric, GameAction, GameState, Seminarian } from '../../types';
import { ageOf, kindLabel, roleLabel, titleOf } from '../../engine/clergy';
import { traitById } from '../../data/clergy/traits';
import { APPEARANCE } from '../../data/vestments/options';
import { OFFICES, LAY_CANDIDATES, type CuriaOffice } from '../../data/clergy/curia';
import { ROLE_INFO } from '../../data/clergy/roles';
import { DIACONATE_AFTER, FORMATION_YEARS, SEMINARIES } from '../../data/clergy/seminary';
import { officesOf } from '../../engine/curia';
import { isPastorRole, nextTermEnd } from '../../engine/assignments';
import { toYMD } from '../../engine/calendar/dates';
import { formatMoney } from '../../engine/log';
import Portrait from './Portrait';
import ZoomFrame from '../ZoomFrame';
import { bishopChecks, monsignorChecks } from '../../engine/honors';
import { isPriest } from '../../engine/clergy';
import { shortDate } from '../../engine/time';
import type { PersonRef } from './people';
import { MatterCard } from './MattersPanel';
import { seminaryName } from '../../engine/ownSeminary';
import { DIMS, dimsOf, recommend, SUMMER_LABEL } from '../../engine/formation';
import ArchbishopCreator, { prelateCleric } from '../ArchbishopCreator';
import { fxSummary } from '../../engine/archbishopEffects';
import { backgroundOf, datesOf, effectiveSkills, languagesOf, orderOf, patronOf, styleOf } from '../../engine/archbishop';
import { BIRTHPLACES, BISHOP_SEMINARIES, BISHOP_SKILLS, BISHOP_TRAITS } from '../../data/archbishop';
import { DEFAULT_APPEARANCE } from '../../data/vestments/options';
import type { Appearance, Archbishop } from '../../types';
import { drawsPension, payOf, PENSION, salaryOf } from '../../engine/clergyLife';

// A personnel card: everything about one person, and his look, which you may change.

const SKILLS: { key: keyof Cleric['skills']; label: string }[] = [
  { key: 'preaching', label: 'Preaching' },
  { key: 'pastoral', label: 'Pastoral care' },
  { key: 'administration', label: 'Administration' },
  { key: 'liturgy', label: 'Liturgy and music' },
];

export function Bar({ label, value, max = 10 }: { label: string; value: number; max?: number }) {
  const pct = (100 * value) / max;
  return (
    <div className="cath-meter">
      <span>{label}</span>
      <span className="pips-track"><span className="pips-fill" style={{ width: `${pct}%`, background: max === 100 && value < 40 ? '#b05a3a' : undefined }} /></span>
      <span>{Math.round(value)}</span>
    </div>
  );
}

/** A seminarian or applicant, drawn with a portrait. */
export const asCleric = (a: Applicant): Cleric => ({
  id: a.id, name: a.name, kind: 'diocesan', status: 'active', born: a.born, ordained: 0, skills: a.skills, languages: a.languages,
  degrees: [], health: 90, morale: 80, traits: a.traits, known: a.traits, appearance: a.appearance, assignment: { role: 'none', since: 0 }, history: [],
});

const STAGE = (y: number) => (y <= 1 ? 'propaedeutic stage' : y <= 3 ? 'discipleship (philosophy)' : 'configuration (theology)');

export function AppearanceEditor({ look, onPick }: { look: Cleric['appearance']; onPick: (k: AppearanceKey, v: string) => void }) {
  return (
    <div className="clergy-appearance">
      {(Object.keys(APPEARANCE) as AppearanceKey[]).map((k) => (
        <div key={k} className="shop-slot">
          <div className="small"><strong>{APPEARANCE[k].label}</strong></div>
          <div className="shop-slot-options">
            {APPEARANCE[k].options.map((o) => (
              <button key={o.id} className={look[k] === o.id ? 'active' : ''} onClick={() => onPick(k, o.id)}>
                {o.swatch && <span className="swatch" style={{ background: o.swatch }} />} {o.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Head({ portrait, title, lines, onEdit, editing }: { portrait: Cleric | null; title: string; lines: (string | JSX.Element | false | null | undefined)[]; onEdit?: () => void; editing?: boolean }) {
  return (
    <div className="clergy-profile-head">
      <div className="clergy-portrait">
        {portrait ? (
          <ZoomFrame key={portrait.id}>
            <Portrait c={portrait} size={180} />
          </ZoomFrame>
        ) : (
          <div className="avatar avatar-large">{title.replace(/^Sr\. /, '').split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
        )}
        {onEdit && <button className="small" onClick={onEdit}>{editing ? 'Done' : 'Edit appearance'}</button>}
      </div>
      <div>
        <h3>{title}</h3>
        {lines.filter(Boolean).map((l, i) => <div key={i} className={i === 0 ? '' : 'small'}>{l}</div>)}
      </div>
    </div>
  );
}

function Traits({ traits, known }: { traits: string[]; known: string[] }) {
  const hidden = traits.length - known.length;
  return (
    <div className="step-panel">
      <h4>What you know of him</h4>
      {known.length === 0 && <p className="muted small">Nothing yet beyond his record.</p>}
      <ul className="clergy-traits">
        {known.map((t) => {
          const tr = traitById(t);
          return tr ? <li key={t} className={`trait-${tr.tone}`}><strong>{tr.label}.</strong> {tr.description}</li> : null;
        })}
      </ul>
      {hidden > 0 && <p className="muted small">There is more to learn about him; it will show itself in time.</p>}
    </div>
  );
}

function ClericCard({ c, state, dispatch }: { c: Cleric; state: GameState; dispatch: Dispatch<GameAction> }) {
  const [editing, setEditing] = useState(false);
  const offices = officesOf(state, c.id);
  const moves = state.personnel && !state.personnel.done ? state.personnel.moves.filter((m) => m.clericId === c.id && m.status !== 'declined') : [];
  return (
    <>
      <Head
        portrait={c}
        title={titleOf(c)}
        onEdit={() => setEditing(!editing)}
        editing={editing}
        lines={[
          <span title={c.status === 'active' ? ROLE_INFO[c.assignment.role].text : undefined} className={c.status === 'active' ? 'role-name' : undefined}>
            {roleLabel(c, state.parishes)}{c.assignment.since && c.status !== 'leave' ? ` since ${c.assignment.since}` : ''}
          </span>,
          offices.length > 0 && <strong>{offices.map((o) => OFFICES.find((x) => x.id === o)!.label).join(', ')}</strong>,
          isPastorRole(c.assignment.role) && `Term ends July 1, ${nextTermEnd(c, state.weekStart)} (six years, renewable)`,
          ...moves.map((m) => `${m.status === 'accepted' ? 'Moving' : 'Proposed'} on July 1: ${ROLE_INFO[m.role].name.toLowerCase()} of ${state.parishes.find((p) => p.id === m.parishId)?.name}`),
          <span className="muted">{kindLabel(c)}</span>,
          `Age ${ageOf(c, state)} · ${c.kind.includes('deacon') ? 'ordained a deacon' : 'ordained a priest'} ${c.ordained} (${c.ordained - c.born} years old)${c.degrees.length ? ` · ${c.degrees.join(', ')}` : ''}`,
          `Speaks ${c.languages.join(', ')}`,
          c.leave && (c.leave.kind === 'petition' ? `The Holy See’s answer is expected about ${shortDate(c.leave.until)}` : `Expected back about ${shortDate(c.leave.until)}`),
          c.leaving && <strong>Leaves the archdiocese {shortDate(c.leaving.week)}: {c.leaving.why}</strong>,
          c.kind === 'extern' && !!c.agreementUntil && !c.leaving && `Serves here by agreement with his bishop until July 1, ${c.agreementUntil} (c. 271)`,
          salaryOf(c, state) > 0 ? `Paid ${formatMoney(salaryOf(c, state))} a week${c.kind === 'religious' ? ', to his community' : ''}` : drawsPension(c) ? `Pension ${formatMoney(PENSION[payOf(state).pension])} a week, from the retirement fund` : c.kind === 'permanent-deacon' ? 'Serves without pay' : null,
          c.monsignor && `Monsignor: ${c.monsignorRank === 'prelate' ? 'a Prelate of Honor of His Holiness (red piping, as a bishop’s)' : 'a Chaplain of His Holiness (purple piping)'}`,
        ]}
      />
      {editing && <AppearanceEditor look={c.appearance} onPick={(k, v) => dispatch({ type: 'SET_CLERIC_APPEARANCE', id: c.id, key: k, value: v })} />}
      {(state.matters ?? []).filter((m) => m.clericId === c.id).map((m) => <MatterCard key={m.id} m={m} state={state} dispatch={dispatch} />)}
      <div className="clergy-columns">
        <div className="step-panel">
          <h4>Gifts</h4>
          {SKILLS.map((s) => <Bar key={s.key} label={s.label} value={c.skills[s.key]} />)}
        </div>
        <div className="step-panel">
          <h4>Health and spirits</h4>
          <Bar label="Health" value={c.health} max={100} />
          <Bar label="Morale" value={c.morale} max={100} />
        </div>
      </div>
      <Traits traits={c.traits} known={c.known} />
      {isPriest(c) && <Honors c={c} state={state} dispatch={dispatch} />}
      <div className="step-panel">
        <h4>His record</h4>
        <ul className="clergy-history">
          <li><span>{c.born}</span> Born</li>
          {c.history.map((h, i) => <li key={i}><span>{h.year}</span> {h.text}</li>)}
        </ul>
      </div>
    </>
  );
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Your own card: who you are, and what you are good at. His name, patron, motto, and look may be changed. */
function ArchbishopCard({ a, state, dispatch }: { a: Archbishop; state: GameState; dispatch: Dispatch<GameAction> }) {
  const look: Appearance = { ...DEFAULT_APPEARANCE.archbishop, ...state.designs.appearance?.archbishop };
  const [draft, setDraft] = useState<{ a: Archbishop; look: Appearance } | null>(null);
  const order = orderOf(a);
  const dates = datesOf(a);
  const eff = effectiveSkills(a);
  const patron = patronOf(a);
  const year = toYMD(state.weekStart).year;
  if (draft) {
    return (
      <>
        <ArchbishopCreator edit value={draft.a} look={draft.look} onChange={(x) => setDraft({ ...draft, a: x })} onLook={(l) => setDraft({ ...draft, look: l })} />
        <div className="new-game-buttons">
          <button onClick={() => setDraft(null)}>Cancel</button>
          <button className="primary" onClick={() => { dispatch({ type: 'SET_ARCHBISHOP', archbishop: draft.a, appearance: draft.look, mode: 'edit' }); setDraft(null); }}>Save</button>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="clergy-profile-head">
        <div className="clergy-portrait">
          <ZoomFrame key="archbishop"><Portrait c={prelateCleric(a, look)} size={180} prelate={{ habit: order?.habit }} /></ZoomFrame>
          <button className="small" onClick={() => setDraft({ a, look })}>Edit name, patron, motto, look{order?.habit ? ', choir dress' : ''}</button>
        </div>
        <div>
          <h3>{styleOf(a)}</h3>
          <div>{state.archdioceseName.replace(/^Archdiocese/, 'Archbishop')} since {a.installed}</div>
          <div className="small"><em>{a.motto}</em></div>
          <div className="small">Age {year - a.born} · born {a.born} in {BIRTHPLACES.find((b) => b.id === a.birthplace)?.label.replace(/^Here, in the archdiocese$/, 'the archdiocese')}</div>
          {order && <div className="small muted">{order.name}; wears the {order.habitLabel}</div>}
          <div className="small">Ordained a priest {dates.priest} · a bishop {dates.bishop}{a.degrees.length ? ` · ${a.degrees.join(', ')}` : ''}</div>
          <div className="small">Formed at {BISHOP_SEMINARIES.find((s) => s.id === a.seminary)?.label.replace(/^His /, 'his ')}</div>
          <div className="small">Before coming here: {backgroundOf(a).label.toLowerCase()}</div>
          <div className="small">Speaks {languagesOf(a).join(', ')}</div>
          {patron && <div className="small">Patron: {patron.name}; name day {MONTH_NAMES[patron.month]} {patron.day}</div>}
          <div className="small muted">He offers his resignation to the Pope at 75, in {a.born + 75} (c. 401 §1).</div>
        </div>
      </div>
      <div className="step-panel">
        <h4>Gifts</h4>
        {BISHOP_SKILLS.map((s) => <div key={s.id} title={s.tip}><Bar label={s.label} value={eff[s.id]} /></div>)}
      </div>
      <div className="step-panel">
        <h4>What your gifts do</h4>
        <ul className="fx-list small">{fxSummary(state).map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
      <div className="step-panel">
        <h4>Character</h4>
        <ul className="clergy-traits">
          {a.traits.map((t) => {
            const tr = BISHOP_TRAITS.find((x) => x.id === t);
            return tr ? <li key={t} className={tr.kind === 'strength' ? 'trait-good' : 'trait-bad'}><strong>{tr.label}.</strong> {tr.gain} {tr.cost}</li> : null;
          })}
        </ul>
      </div>
    </>
  );
}

function Honors({ c, state, dispatch }: { c: Cleric; state: GameState; dispatch: Dispatch<GameAction> }) {
  const mChecks = monsignorChecks(state, c);
  const pending = state.honors?.find((h) => h.clericId === c.id);
  const bChecks = bishopChecks(state, c);
  const listed = state.bishopList?.includes(c.id);
  const full = (state.bishopList ?? []).length >= 3;
  return (
    <div className="step-panel">
      <h4>Honors</h4>
      {c.monsignor ? (
        <p className="small">Already a Monsignor.</p>
      ) : (
        <>
          <div className="small"><strong>Monsignor</strong> (Chaplain of His Holiness): you petition, the Holy See grants.</div>
          <ul className="cath-checks">{mChecks.map((x) => <li key={x.label} className={x.ok ? 'ok' : ''}>{x.ok ? '✓' : '✗'} {x.label}</li>)}</ul>
          {pending ? (
            <p className="small">Petition sent; the answer is expected {shortDate(pending.week)}.</p>
          ) : (
            <button className="small honor-btn" disabled={mChecks.some((x) => !x.ok)} onClick={() => dispatch({ type: 'PETITION_MONSIGNOR', id: c.id })}>Petition for him to be named a Monsignor</button>
          )}
        </>
      )}
      <div className="small" style={{ marginTop: '0.6rem' }}><strong>A candidate for bishop</strong>: the bishops of the province keep a secret list of priests suitable for the episcopate (c. 377 §2). The Pope appoints; a priest named a bishop leaves the archdiocese.</div>
      <ul className="cath-checks">{bChecks.map((x) => <li key={x.label} className={x.ok ? 'ok' : ''}>{x.ok ? '✓' : '✗'} {x.label}</li>)}</ul>
      <button className="small honor-btn" disabled={!listed && (full || bChecks.some((x) => !x.ok))} onClick={() => dispatch({ type: 'BISHOP_LIST', id: c.id })}>
        {listed ? 'Take him off the list' : full ? 'Your list is full (three names)' : 'Put his name on the list'}
      </button>
    </div>
  );
}

function SeminarianCard({ m, state, dispatch, applicant }: { m: Seminarian | Applicant; state: GameState; dispatch: Dispatch<GameAction>; applicant: boolean }) {
  const [editing, setEditing] = useState(false);
  const d = toYMD(state.weekStart);
  const s = 'year' in m ? m : null;
  const info = s ? SEMINARIES.find((x) => x.id === s.seminary) : undefined;
  const deaconYear = s ? d.year + Math.max(0, DIACONATE_AFTER - s.year) + (d.month >= 7 ? 1 : 0) : 0;
  return (
    <>
      <Head
        portrait={asCleric(m)}
        title={m.name}
        onEdit={() => setEditing(!editing)}
        editing={editing}
        lines={[
          applicant ? 'Applicant for the priesthood' : `Seminarian, year ${s!.year} of ${FORMATION_YEARS}: ${STAGE(s!.year)}`,
          s && (s.seminary === 'home' ? seminaryName(state, 'home') : info && `${info.name} · ${formatMoney(info.cost)} a week`),
          `Of ${m.from} · age ${d.year - m.born}`,
          `Speaks ${m.languages.join(', ')}`,
          s && `Deacon in June ${deaconYear}, a priest in June ${deaconYear + 1}, God willing.`,
        ]}
      />
      {editing && <AppearanceEditor look={m.appearance} onPick={(k, v) => dispatch({ type: 'SET_SEMINARIAN_APPEARANCE', id: m.id, key: k, value: v })} />}
      <div className="step-panel">
        <h4>Gifts, as his formators see them</h4>
        {SKILLS.map((k) => <Bar key={k.key} label={k.label} value={m.skills[k.key]} />)}
      </div>
      <Traits traits={m.traits} known={m.traits} />
      {s && (
        <div className="step-panel">
          <h4>His formation</h4>
          <div className="pips-track"><span className="pips-fill" style={{ width: `${(100 * s.year) / FORMATION_YEARS}%` }} /></div>
          <div className="formation-dims">
            {DIMS.map((k) => <div key={k.key} title={k.tip}><Bar label={k.label} value={dimsOf(s)[k.key]} /></div>)}
          </div>
          <p className="small">
            The rector recommends: <strong>{{ advance: 'that he advance', repeat: 'that he repeat the year', away: 'a year away', dismiss: 'that he leave formation' }[recommend(s)]}</strong>
            {s.awayUntil ? ` · Away from formation until August ${s.awayUntil}` : ''}
            {s.summers?.length ? ` · Summers: ${s.summers.map(SUMMER_LABEL).join(', ').toLowerCase()}` : ''}
          </p>
          <p className="small muted">
            Propaedeutic year, then philosophy (discipleship), then theology (configuration). Candidacy after the third year (c. 1034),
            lector and acolyte after the fourth (c. 1035), the diaconate at the end of the sixth (at 23 or older), the priesthood a year
            later (at 25 or older; c. 1031).
          </p>
        </div>
      )}
    </>
  );
}

function LayCard({ id, state }: { id: string; state: GameState }) {
  const p = LAY_CANDIDATES.find((x) => x.id === id);
  if (!p) return null;
  const offices = (Object.keys(state.curia ?? {}) as CuriaOffice[]).filter((k) => state.curia?.[k] === id);
  return (
    <>
      <Head
        portrait={null}
        title={`${p.name}, ${p.credentials}`}
        lines={[offices.length ? `${offices.map((o) => OFFICES.find((x) => x.id === o)!.label).join(', ')}` : 'Not in office', p.about, `${formatMoney(p.salary)} a week when employed`]}
      />
      <div className="step-panel">
        <h4>Gifts</h4>
        <Bar label="Administration" value={p.administration} />
        <Bar label="Finance" value={p.finance} />
      </div>
    </>
  );
}

/** The card, in a window over the game. */
export default function PersonnelCard({ person, state, dispatch, onClose }: { person: PersonRef; state: GameState; dispatch: Dispatch<GameAction>; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  let body: JSX.Element | null = null;
  if (person.kind === 'cleric') {
    const c = state.clergy.find((x) => x.id === person.id);
    body = c ? <ClericCard c={c} state={state} dispatch={dispatch} /> : null;
  } else if (person.kind === 'seminarian' || person.kind === 'applicant') {
    const list = person.kind === 'seminarian' ? state.seminary?.seminarians : state.seminary?.applicants;
    const m = list?.find((x) => x.id === person.id);
    // An applicant accepted, or a seminarian ordained, while the card is open: show him where he is now.
    const c = !m ? state.clergy.find((x) => x.id === person.id) : undefined;
    const s = !m ? state.seminary?.seminarians.find((x) => x.id === person.id) : undefined;
    body = m ? <SeminarianCard m={m} state={state} dispatch={dispatch} applicant={person.kind === 'applicant'} />
      : c ? <ClericCard c={c} state={state} dispatch={dispatch} />
      : s ? <SeminarianCard m={s} state={state} dispatch={dispatch} applicant={false} /> : null;
  } else if (person.kind === 'archbishop') {
    body = state.archbishop ? <ArchbishopCard a={state.archbishop} state={state} dispatch={dispatch} /> : null;
  } else {
    body = <LayCard id={person.id} state={state} />;
  }
  return (
    <div className="zoom-overlay" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="personnel-card">
        <button className="zoom-close" onClick={onClose} aria-label="Close">✕</button>
        <div className="personnel-label">Personnel card</div>
        <div className="clergy-profile">{body ?? <p className="muted">No longer on the rolls.</p>}</div>
      </div>
    </div>
  );
}
