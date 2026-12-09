import { useState, type Dispatch } from 'react';
import type { AppearanceKey, Cleric, ClericRole, GameAction, GameState, Parish } from '../types';
import { candidates } from '../engine/curia';
import { OFFICES } from '../data/clergy/curia';
import { isPriest, kindLabel, titleOf } from '../engine/clergy';
import { TRAITS, traitById } from '../data/clergy/traits';
import { headOf, headRole, isDeacon, SKILL_POINTS, specProblems, vacantChurches, type NewClericSpec } from '../engine/staffingSetup';
import { AppearanceEditor } from './clergy/PersonnelCard';
import { AGENCIES, DIRECTORS } from '../data/institutions';
import { directorOf } from '../engine/institutions';
import Portrait from './clergy/Portrait';
import { DEFAULT_APPEARANCE } from '../data/vestments/options';

// Nobody in office (Dec 2026): before the first week you staff every church and the curia yourself.

const LANGUAGES = ['Spanish', 'Latin', 'Polish', 'Vietnamese', 'Tagalog', 'Italian', 'German', 'French', 'Korean', 'Portuguese', 'Igbo'];
const COMMUNITIES = [
  'Order of Friars Minor (Franciscans)', 'Order of Preachers (Dominicans)', 'Society of Jesus (Jesuits)', 'Order of St. Benedict (Benedictines)',
  'Order of Friars Minor Capuchin (Capuchins)', 'Congregation of the Most Holy Redeemer (Redemptorists)', 'Order of Carmelites',
];
const SKILL_LABELS = { preaching: 'Preaching', administration: 'Administration', pastoral: 'Pastoral care', liturgy: 'Liturgy' } as const;

const age = (c: Cleric) => 2026 - c.born;
const short = (c: Cleric) => `${titleOf(c)} (${age(c)}): preaching ${c.skills.preaching}, admin. ${c.skills.administration}, pastoral ${c.skills.pastoral}, liturgy ${c.skills.liturgy}${c.languages.length > 1 ? `; ${c.languages.filter((l) => l !== 'English').join(', ')}` : ''}`;

export default function StaffingSetup({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const active = state.clergy.filter((c) => c.status === 'active');
  const free = active.filter((c) => c.assignment.role === 'none');
  const vacant = vacantChurches(state);
  const post = (clericId: string, parishId: string | undefined, role: ClericRole) => dispatch({ type: 'STAFFING', op: 'post', clericId, parishId, role });
  const at = (p: Parish, role: ClericRole) => active.filter((c) => c.assignment.parishId === p.id && c.assignment.role === role);
  const [creating, setCreating] = useState(false);

  return (
    <div className="zoom-overlay" role="dialog" aria-modal="true">
      <div className="new-game wide staffing-setup">
        <h2>Staff the archdiocese</h2>
        <p className="muted">
          You began with nobody in office. Before the first week, give every church its pastor (the cathedral its rector), and fill the
          curia as you wish: from the archdiocese&rsquo;s own clergy, the priests offered to you, or men you create. Anything you leave,
          &ldquo;Fill the rest for me&rdquo; staffs for you. Every church must have its pastor before you begin (c. 515, 519).
        </p>

        <fieldset>
          <legend>The churches</legend>
          {state.parishes.map((p) => {
            const head = headOf(state, p);
            const priests = free.filter(isPriest);
            const deacons = free.filter(isDeacon);
            return (
              <div key={p.id} className="staff-church">
                <div><strong>{p.name}</strong> <span className="muted small">{p.families.toLocaleString('en-US')} families{p.language ? ` · ${p.language}` : ''}</span></div>
                <label>{headRole(p) === 'rector' ? 'Rector' : 'Pastor'}{' '}
                  <select className={head ? '' : 'vacant'} value={head?.id ?? ''} onChange={(e) => (e.target.value ? post(e.target.value, p.id, headRole(p)) : head && post(head.id, undefined, 'none'))}>
                    <option value="">— vacant —</option>
                    {head && <option value={head.id}>{short(head)}</option>}
                    {priests.map((c) => <option key={c.id} value={c.id}>{short(c)}</option>)}
                  </select>
                </label>
                {(['vicar', 'deacon'] as ClericRole[]).map((role) => (
                  <div key={role} className="staff-row">
                    <span className="muted small">{role === 'vicar' ? 'Parochial vicars' : 'Deacons'}:</span>
                    {at(p, role).map((c) => (
                      <span key={c.id} className="staff-chip">{titleOf(c)} <button title="Remove" onClick={() => post(c.id, undefined, 'none')}>×</button></span>
                    ))}
                    <select value="" onChange={(e) => e.target.value && post(e.target.value, p.id, role)}>
                      <option value="">+ add</option>
                      {(role === 'vicar' ? priests : deacons).map((c) => <option key={c.id} value={c.id}>{short(c)}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            );
          })}
        </fieldset>

        <fieldset>
          <legend>The curia</legend>
          {OFFICES.map((o) => {
            const list = candidates(state, o.id).filter((c) => !c.blocked);
            const holder = state.curia?.[o.id];
            return (
              <label key={o.id} className="staff-office" title={o.about}>
                <span>{o.label}</span>
                <select value={holder ?? ''} onChange={(e) => dispatch({ type: 'APPOINT', office: o.id, id: e.target.value || null })}>
                  <option value="">— vacant —</option>
                  {list.map((c) => <option key={c.id} value={c.id}>{c.name}{c.lay ? ' (lay)' : ''} · suitability {Math.round(c.suitability)}</option>)}
                </select>
              </label>
            );
          })}
          <span className="muted small">Ineligible men are not listed: the Vicar General and Judicial Vicar need the age and degrees the canons require (c. 478, 1420).</span>
        </fieldset>

        <fieldset>
          <legend>The institutions</legend>
          {AGENCIES.map((a) => (
            <label key={a.id} className="staff-office">
              <span>{a.director}</span>
              <select value={directorOf(state, a.id)?.id ?? ''} onChange={(e) => dispatch({ type: 'INSTITUTIONS', op: 'hire', agency: a.id, id: e.target.value || null })}>
                <option value="">— vacant —</option>
                {DIRECTORS[a.id].map((d) => <option key={d.id} value={d.id}>{d.name}{d.credentials ? `, ${d.credentials}` : ''} · runs it {d.administration}/10, money {d.finance}/10</option>)}
              </select>
            </label>
          ))}
        </fieldset>

        <fieldset>
          <legend>Not yet placed ({free.length})</legend>
          <div className="staff-pool">
            {free.map((c) => (
              <div key={c.id} className="staff-card">
                <Portrait c={c} size={56} />
                <div>
                  <strong>{titleOf(c)}</strong>, {age(c)}
                  <div className="small muted">{kindLabel(c)}{c.degrees.length ? ` · ${c.degrees.join(', ')}` : ''}</div>
                  <div className="small">Preaching {c.skills.preaching} · Admin. {c.skills.administration} · Pastoral {c.skills.pastoral} · Liturgy {c.skills.liturgy}</div>
                  <div className="small muted">{c.languages.join(', ')}{c.known.length ? ` · ${c.known.map((t) => traitById(t)?.label).join(', ')}` : ''}</div>
                </div>
              </div>
            ))}
            {free.length === 0 && <span className="muted small">Everyone has a post.</span>}
          </div>
          {creating ? <Creator dispatch={dispatch} onDone={() => setCreating(false)} /> : <button onClick={() => setCreating(true)}>Create a priest or deacon</button>}
        </fieldset>

        <div className="new-game-buttons">
          <span className="muted small">
            {vacant.length ? `Still without a pastor: ${vacant.map((p) => p.name).join('; ')}.` : 'Every church has its pastor.'}
          </span>
          <button onClick={() => dispatch({ type: 'STAFFING', op: 'fill' })}>Fill the rest for me</button>
          <button className="primary" disabled={vacant.length > 0} onClick={() => dispatch({ type: 'STAFFING', op: 'finish' })}>Begin</button>
        </div>
      </div>
    </div>
  );
}

/** Create a priest or deacon of your own: name, kind, age, skills from a pool of points, languages, traits, look. */
function Creator({ dispatch, onDone }: { dispatch: Dispatch<GameAction>; onDone: () => void }) {
  const [spec, setSpec] = useState<NewClericSpec>({
    name: '', kind: 'diocesan', age: 40, skills: { preaching: 7, administration: 6, pastoral: 7, liturgy: 7 },
    languages: ['English'], traits: [], appearance: { ...DEFAULT_APPEARANCE.priest },
  });
  const set = (p: Partial<NewClericSpec>) => setSpec({ ...spec, ...p });
  const issues = specProblems(spec);
  const used = Object.values(spec.skills).reduce((a, b) => a + b, 0);
  const preview: Cleric = {
    id: 'preview', name: spec.name || 'New Priest', kind: spec.kind, status: 'active', born: 2026 - spec.age, ordained: 2000, skills: spec.skills,
    languages: spec.languages, degrees: [], health: 90, morale: 75, traits: [], known: [], appearance: spec.appearance, assignment: { role: 'none', since: 2026 }, history: [],
  };
  return (
    <div className="staff-creator">
      <div className="staff-creator-top">
        <Portrait c={preview} size={110} />
        <div className="creator-row">
          <label>Name <input value={spec.name} maxLength={40} placeholder="Given name and surname" onChange={(e) => set({ name: e.target.value })} /></label>
          <label>He is{' '}
            <select value={spec.kind} onChange={(e) => set({ kind: e.target.value as NewClericSpec['kind'] })}>
              <option value="diocesan">a priest of the archdiocese</option>
              <option value="religious">a religious priest, lent by his superior</option>
              <option value="extern">a priest lent by another diocese</option>
              <option value="permanent-deacon">a permanent deacon</option>
            </select>
          </label>
          <label>Age <input type="number" min={26} max={74} value={spec.age} onChange={(e) => set({ age: Number(e.target.value) || 0 })} /></label>
          {spec.kind === 'religious' && (
            <label>Institute <input list="communities" value={spec.community ?? ''} onChange={(e) => set({ community: e.target.value })} />
              <datalist id="communities">{COMMUNITIES.map((c) => <option key={c} value={c} />)}</datalist>
            </label>
          )}
          {spec.kind === 'extern' && <label>Home diocese <input value={spec.community ?? ''} placeholder="a diocese in …" onChange={(e) => set({ community: e.target.value })} /></label>}
          {spec.kind === 'permanent-deacon' && <label>Wife (if married) <input value={spec.wife ?? ''} onChange={(e) => set({ wife: e.target.value || undefined })} /></label>}
          {spec.kind !== 'permanent-deacon' && (
            <label>Degree{' '}
              <select value={spec.degree ?? ''} onChange={(e) => set({ degree: e.target.value || undefined })}>
                <option value="">none beyond seminary</option>
                <option value="STL">STL (theology)</option>
                <option value="JCL">JCL (canon law)</option>
                <option value="STD">STD (doctorate in theology)</option>
                <option value="JCD">JCD (doctorate in canon law)</option>
              </select>
            </label>
          )}
        </div>
      </div>
      <div className="creator-row">
        {(Object.keys(SKILL_LABELS) as (keyof typeof SKILL_LABELS)[]).map((k) => (
          <label key={k}>{SKILL_LABELS[k]} <input type="number" min={1} max={10} value={spec.skills[k]} onChange={(e) => set({ skills: { ...spec.skills, [k]: Number(e.target.value) || 1 } })} /></label>
        ))}
        <span className={used > SKILL_POINTS ? 'bad small' : 'muted small'}>{used} of {SKILL_POINTS} points</span>
      </div>
      <div className="small">Languages besides English:{' '}
        {LANGUAGES.map((l) => (
          <label key={l} className="inline-check"><input type="checkbox" checked={spec.languages.includes(l)}
            onChange={(e) => set({ languages: e.target.checked ? [...spec.languages, l] : spec.languages.filter((x) => x !== l) })} /> {l}</label>
        ))}
      </div>
      <div className="small">Traits (up to two; you know them, since you chose him):{' '}
        {TRAITS.map((t) => (
          <label key={t.id} className="inline-check" title={t.description}><input type="checkbox" checked={spec.traits.includes(t.id)} disabled={!spec.traits.includes(t.id) && spec.traits.length >= 2}
            onChange={(e) => set({ traits: e.target.checked ? [...spec.traits, t.id] : spec.traits.filter((x) => x !== t.id) })} /> <span className={t.tone}>{t.label}</span></label>
        ))}
      </div>
      <AppearanceEditor look={spec.appearance} onPick={(k: AppearanceKey, v: string) => set({ appearance: { ...spec.appearance, [k]: v } })} />
      {issues.length > 0 && <ul className="small bad">{issues.map((i) => <li key={i}>{i}</li>)}</ul>}
      <div className="new-game-buttons">
        <button onClick={onDone}>Cancel</button>
        <button className="primary" disabled={issues.length > 0} onClick={() => { dispatch({ type: 'STAFFING', op: 'create', spec }); onDone(); }}>Add him</button>
      </div>
    </div>
  );
}

