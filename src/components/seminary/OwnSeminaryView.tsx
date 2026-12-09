import { useId, useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../../types';
import { CAMPUSES, CHAPELS, LAY_INSTRUCTORS, LIBRARIES, ROME_DEGREES, SEMINARY_PATRONS, SEMINARY_STAGES, type DesignOption } from '../../data/clergy/ownSeminary';
import { canFound, homeGrowth, ownSeminary, ownSeminaryCost, quality, ROME_COST, seminaryTitle, staffed, staffProblem, teaches } from '../../engine/ownSeminary';
import { CHARGES, TINCTURES } from '../../data/heraldry';
import { MOTTOS } from '../../data/archbishop';
import { Charge } from '../ArmsSvg';
import { isPriest, titleOf } from '../../engine/clergy';
import { formatMoney } from '../../engine/log';
import { shortDate } from '../../engine/time';
import type { Tincture } from '../../types';

// Your own seminary (7c): its steps, its design, its seal, its staff, and priests sent to Rome.

/** The seal on its diplomas: a round seal with the charge, the motto above and the name below. */
export function SeminarySeal({ name, seal, size = 160 }: { name: string; seal: { field: Tincture; charge: string; tincture: Tincture; motto: string }; size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className="seminary-seal" role="img" aria-label={`The seal of ${name}`}>
      <defs>
        <path id={`top${id}`} d="M30,100 A70,70 0 0 1 170,100" />
        <path id={`bot${id}`} d="M24,100 A76,76 0 0 0 176,100" />
      </defs>
      <circle cx="100" cy="100" r="96" fill="#f7f1e2" stroke="#6b4a12" strokeWidth="3" />
      <circle cx="100" cy="100" r="88" fill="none" stroke="#6b4a12" strokeWidth="1" />
      <circle cx="100" cy="100" r="56" fill={TINCTURES[seal.field].css} stroke="#6b4a12" strokeWidth="2" />
      <g transform="translate(100,100) scale(1.6)"><Charge id={seal.charge} tincture={seal.tincture} /></g>
      <text fontSize="11" fontFamily="Georgia, serif" fill="#3a2a10" letterSpacing="1.2"><textPath href={`#top${id}`} startOffset="50%" textAnchor="middle">{seal.motto.toUpperCase()}</textPath></text>
      <text fontSize="10" fontFamily="Georgia, serif" fill="#3a2a10" letterSpacing="1"><textPath href={`#bot${id}`} startOffset="50%" textAnchor="middle">{name.toUpperCase()}</textPath></text>
      {[-1, 1].map((d) => <text key={d} x={100 + d * 80} y="104" fontSize="10" textAnchor="middle" fill="#6b4a12">✠</text>)}
    </svg>
  );
}

function Choices({ label, list, value, onPick, paid }: { label: string; list: DesignOption[]; value: string; onPick: (id: string) => void; paid?: boolean }) {
  const cur = list.find((x) => x.id === value);
  return (
    <div className="shop-slot">
      <div className="small"><strong>{label}</strong></div>
      <div className="shop-slot-options">
        {list.map((o) => (
          <button key={o.id} className={value === o.id ? 'active' : ''} title={o.tip} onClick={() => onPick(o.id)}>
            {o.label}{o.cost ? ` (${formatMoney(o.cost * (paid ? 1.25 : 1))})` : ''}
          </button>
        ))}
      </div>
      <div className="muted small">{cur?.tip} {Object.entries(cur?.adds ?? {}).map(([k, v]) => `+${v} ${k}`).join(', ')}</div>
    </div>
  );
}

export default function OwnSeminaryView({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const o = ownSeminary(state);
  const name = seminaryTitle(o);
  const act = (op: 'design' | 'found' | 'staff' | 'unstaff' | 'rome', extra: { key?: string; value?: string; id?: string; shared?: boolean }) => dispatch({ type: 'OWN_SEMINARY', op, ...extra });
  const [shared, setShared] = useState(false);
  const [romeWho, setRomeWho] = useState('');
  const [romeDegree, setRomeDegree] = useState('STL');
  const priests = state.clergy.filter((c) => isPriest(c) && c.status === 'active');
  const staffIds = new Set([o.rector, ...o.spiritual, ...o.faculty].filter(Boolean));
  const anyOpen = Object.values(o.stages).some((x) => x?.status === 'open');
  const inRome = state.clergy.filter((c) => c.leave?.kind === 'studies');
  const growth = homeGrowth(state);
  const person = (id: string) => {
    const c = state.clergy.find((x) => x.id === id);
    const l = LAY_INSTRUCTORS.find((x) => x.id === id);
    return c ? `${titleOf(c)}${c.degrees.length ? `, ${c.degrees.join(', ')}` : ''}` : l ? `${l.name}, ${l.degree} (${l.subject}; ${formatMoney(l.salary)} a week)` : id;
  };

  return (
    <div className="own-seminary">
      <p className="muted">
        Each diocese should have its own major seminary where it can; otherwise it sends its men to another, or shares one with other
        dioceses, which needs the Holy See’s approval (c. 237). It needs a rector and spiritual directors, who are priests (c. 239), and
        professors with a licentiate or doctorate (c. 253 §1). A seminary of your own forms men for this see and draws vocations; with
        few men, it costs more than sending them elsewhere.
      </p>
      <div className="clergy-columns">
        <div className="step-panel">
          <h3>{name}</h3>
          <div className="seal-row">
            <SeminarySeal name={name} seal={o.seal} />
            <div className="small">
              <div><strong>Patron</strong></div>
              <select value={SEMINARY_PATRONS.includes(o.patron) ? o.patron : ''} onChange={(e) => e.target.value && act('design', { key: 'patron', value: e.target.value })}>
                <option value="">Your own…</option>
                {SEMINARY_PATRONS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <input value={o.patron} maxLength={40} onChange={(e) => act('design', { key: 'patron', value: e.target.value })} />
              <div style={{ marginTop: '0.4rem' }}><strong>The seal on its diplomas</strong></div>
              <select value={o.seal.field} onChange={(e) => act('design', { key: 'seal.field', value: e.target.value })}>
                {(Object.keys(TINCTURES) as Tincture[]).map((t) => <option key={t} value={t}>Field: {TINCTURES[t].name}</option>)}
              </select>
              <select value={o.seal.charge} onChange={(e) => act('design', { key: 'seal.charge', value: e.target.value })}>
                {CHARGES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={o.seal.tincture} onChange={(e) => act('design', { key: 'seal.tincture', value: e.target.value })}>
                {(Object.keys(TINCTURES) as Tincture[]).map((t) => <option key={t} value={t}>Charge: {TINCTURES[t].name}</option>)}
              </select>
              <select value={MOTTOS.some((m) => m.latin === o.seal.motto) ? o.seal.motto : ''} onChange={(e) => e.target.value && act('design', { key: 'seal.motto', value: e.target.value })}>
                <option value="">Motto: your own…</option>
                {MOTTOS.map((m) => <option key={m.latin} value={m.latin}>{m.latin}</option>)}
              </select>
              <input value={o.seal.motto} maxLength={34} onChange={(e) => act('design', { key: 'seal.motto', value: e.target.value })} />
            </div>
          </div>
          <Choices label="Chapel" list={CHAPELS} value={o.chapel} paid={o.paid} onPick={(v) => act('design', { key: 'chapel', value: v })} />
          <Choices label="Library" list={LIBRARIES} value={o.library} paid={o.paid} onPick={(v) => act('design', { key: 'library', value: v })} />
          <Choices label="Campus" list={CAMPUSES} value={o.campus} paid={o.paid} onPick={(v) => act('design', { key: 'campus', value: v })} />
          <p className="muted small">{o.paid ? 'Changes now are built as you make them, at a quarter more.' : 'Paid for with the first step you found.'}</p>
        </div>

        <div className="step-panel">
          <h3>Building it, step by step</h3>
          {SEMINARY_STAGES.map((st) => {
            const x = o.stages[st.id];
            const why = canFound(state, st.id);
            const st2 = x?.status === 'open' ? staffed(state, st.id) : null;
            return (
              <div key={st.id} className="seminary-stage">
                <div><strong>{st.label}</strong> <span className="muted small">years {st.years.join(', ')} of formation · {formatMoney(st.cost)} · upkeep {formatMoney(st.upkeep)} a week</span></div>
                <div className="small muted">{st.tip} Needs a rector, {st.spiritual} spiritual director{st.spiritual > 1 ? 's' : ''}{st.faculty ? `, ${st.faculty} professors in all` : ''}.</div>
                {x ? (
                  <div className="small">
                    {x.status === 'approval' ? `Awaiting the Holy See’s approval; open about ${shortDate(x.ready)}.` : x.status === 'building' ? `Building; opens about ${shortDate(x.ready)}.` : st2?.ok ? <strong className="good">Open, and staffed.</strong> : <span className="bad">Open, but it needs {st2?.missing.join(', ')}.</span>}
                    {x.shared ? ' Shared with the neighboring dioceses.' : ''}
                  </div>
                ) : (
                  <div className="small">
                    <button className="honor-btn" disabled={!!why} title={why ?? ''} onClick={() => act('found', { key: st.id, shared })}>Found it{shared ? ' (shared)' : ''}</button>
                    {why && <span className="muted"> {why}</span>}
                  </div>
                )}
              </div>
            );
          })}
          <label className="small"><input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} /> Share the next step with the neighboring dioceses: half the cost and upkeep, their men’s tuition comes in, and the Holy See must approve (c. 237 §2).</label>
          <table className="pay-table small">
            <tbody>
              <tr><td>Weekly cost of your seminary (upkeep, lay salaries, priests in Rome, less neighbors’ tuition)</td><td>{formatMoney(ownSeminaryCost(state))}</td></tr>
              {anyOpen && <tr><td>Quality of its formation (rector, faculty, spiritual directors)</td><td>{Math.round(quality(state) * 100)}%</td></tr>}
              {anyOpen && <tr><td>What a year there adds</td><td>{Object.entries(growth).map(([k, v]) => `${k} +${(v ?? 0).toFixed(1)}`).join(', ') || 'nothing beyond the usual'}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="clergy-columns">
        <div className="step-panel">
          <h3>Staff</h3>
          <div className="small"><strong>Rector</strong> (a priest; c. 239): {o.rector ? <>{person(o.rector)} <button className="link-button" onClick={() => act('unstaff', { id: o.rector })}>remove</button></> : <span className="muted">none</span>}</div>
          <div className="small"><strong>Spiritual directors</strong> (priests): {o.spiritual.length ? o.spiritual.map((id) => <span key={id}>{person(id)} <button className="link-button" onClick={() => act('unstaff', { id })}>remove</button>; </span>) : <span className="muted">none</span>}</div>
          <div className="small"><strong>Professors</strong>: {o.faculty.length ? o.faculty.map((id) => <span key={id}>{person(id)} <button className="link-button" onClick={() => act('unstaff', { id })}>remove</button>; </span>) : <span className="muted">none</span>}</div>
          <h4>Appoint a priest</h4>
          <p className="muted small">He leaves his parish for the seminary. Professors need a licentiate or doctorate.</p>
          <ul className="staff-pick small">
            {priests.filter((c) => !staffIds.has(c.id)).map((c) => (
              <li key={c.id}>
                {titleOf(c)} <span className="muted">({c.assignment.role}{c.degrees.length ? `; ${c.degrees.join(', ')}` : ''}; pastoral {c.skills.pastoral}, admin {c.skills.administration})</span>{' '}
                {(['rector', 'spiritual', 'faculty'] as const).map((r) => (
                  <button key={r} className="link-button" disabled={!!staffProblem(state, r, c.id)} title={staffProblem(state, r, c.id) ?? ''} onClick={() => act('staff', { key: r, id: c.id })}>
                    {r === 'rector' ? 'rector' : r === 'spiritual' ? 'spiritual director' : 'professor'}
                  </button>
                ))}
              </li>
            ))}
          </ul>
        </div>
        <div className="step-panel">
          <h3>Hire lay professors</h3>
          <p className="muted small">They teach, and do not take a priest from a parish.</p>
          <ul className="staff-pick small">
            {LAY_INSTRUCTORS.filter((l) => !o.faculty.includes(l.id)).map((l) => (
              <li key={l.id}>{l.name}, {l.degree}: {l.subject} <span className="muted">(skill {l.skill}; {formatMoney(l.salary)} a week)</span> <button className="link-button" onClick={() => act('staff', { key: 'faculty', id: l.id })}>hire</button></li>
            ))}
          </ul>
          <h3>Send a priest to Rome</h3>
          <p className="muted small">Two years at a pontifical university ({formatMoney(ROME_COST)} a week); he comes home able to teach. His parish is without him meanwhile.</p>
          <div className="small">
            <select value={romeWho} onChange={(e) => setRomeWho(e.target.value)}>
              <option value="">Choose a priest…</option>
              {priests.filter((c) => !staffIds.has(c.id)).map((c) => <option key={c.id} value={c.id}>{titleOf(c)}{teaches(c) ? ` (${c.degrees.join(', ')})` : ''}</option>)}
            </select>{' '}
            <select value={romeDegree} onChange={(e) => setRomeDegree(e.target.value)}>
              {ROME_DEGREES.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
            </select>{' '}
            <button className="honor-btn" disabled={!romeWho} onClick={() => { act('rome', { id: romeWho, value: romeDegree }); setRomeWho(''); }}>Send him</button>
          </div>
          {inRome.length > 0 && <ul className="small">{inRome.map((c) => <li key={c.id}>{titleOf(c)}: the {c.studying}, home about {shortDate(c.leave!.until)}</li>)}</ul>}
        </div>
      </div>
    </div>
  );
}
