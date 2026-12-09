import { MOTTOS } from '../data/archbishop';
import type { Dispatch } from 'react';
import type { Arms, Division, GameAction, GameState, Tincture } from '../types';
import { CHARGES, DIVISIONS, TINCTURES, tinctureProblems } from '../data/heraldry';
import ZoomFrame from './ZoomFrame';
import { Achievement, blazon, Charge, Shield } from './ArmsSvg';

const TINCTURE_IDS = Object.keys(TINCTURES) as Tincture[];

function TinctureRow({ label, value, onPick }: { label: string; value: Tincture; onPick: (t: Tincture) => void }) {
  return (
    <div className="arms-row">
      <span className="arms-label">{label}</span>
      {TINCTURE_IDS.map((t) => (
        <button key={t} className={`tincture ${t === value ? 'active' : ''}`} onClick={() => onPick(t)} title={TINCTURES[t].name}>
          <span className="swatch" style={{ background: TINCTURES[t].css }} /> {TINCTURES[t].name.split(' ')[0]}
        </button>
      ))}
    </div>
  );
}

export default function CoatOfArmsPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const a = state.arms;
  const set = (arms: Partial<Arms>) => dispatch({ type: 'SET_ARMS', arms });
  const problems = tinctureProblems(a);
  const charge = CHARGES.find((c) => c.id === a.charge);
  return (
    <div className="arms-panel">
      <div className="arms-stage">
        <ZoomFrame>
          <Achievement arms={a} cardinal={!!state.archbishop?.cardinal} />
        </ZoomFrame>
        <p className="blazon"><em>Blazon:</em> {blazon(a)}</p>
        <p className="muted small">
          Impaled with the arms of the {state.archdioceseName} ({a.see?.blazon ?? 'Azure, a monstrance Or: St. Clare’s emblem'}), on the
          dexter side (the viewer&rsquo;s left), as is usual for a diocesan bishop.
          {state.archbishop?.cardinal ? ' Above, the red galero of a cardinal, with fifteen tassels a side; the double-barred cross of an archbishop remains.' : ''}
        </p>
      </div>
      <div className="arms-controls">
        <h2>Your coat of arms</h2>
        <p className="muted">
          You design the right half of the shield, your personal arms. The rest is fixed by custom and law: the green galero with
          ten tassels on each side and the double-barred cross are an archbishop&rsquo;s (Instruction <em>Ut sive sollicite</em>,
          1969, 28&ndash;29, which also removed the mitre and crosier from bishops&rsquo; arms). The pallium below the shield is shown
          by metropolitan archbishops by custom.
        </p>

        <h4>Field</h4>
        <TinctureRow label="Tincture" value={a.field} onPick={(field) => set({ field })} />
        <div className="arms-row">
          <span className="arms-label">Division</span>
          {(Object.keys(DIVISIONS) as Division[]).map((d) => (
            <button key={d} className={d === a.division ? 'active' : ''} onClick={() => set({ division: d })} title={DIVISIONS[d]}>
              <svg viewBox="0 0 100 120" width="22" height="26" aria-hidden>
                <Shield arms={{ ...a, division: d, count: 1, charge: 'none' }} impaled={false} />
              </svg>
              {DIVISIONS[d].split(' (')[0]}
            </button>
          ))}
        </div>
        {a.division !== 'plain' && (
          <TinctureRow label={a.division === 'chief' || a.division === 'chevron' ? `The ${a.division}` : 'Second half'} value={a.second} onPick={(second) => set({ second })} />
        )}

        <h4>Charge</h4>
        <div className="arms-row charges">
          {CHARGES.map((c) => (
            <button key={c.id} className={c.id === a.charge ? 'active' : ''} onClick={() => set({ charge: c.id })} title={c.meaning}>
              <svg viewBox="-22 -22 44 44" width="26" height="26" aria-hidden>
                <rect x="-22" y="-22" width="44" height="44" fill={TINCTURES[a.field].css} />
                <Charge id={c.id} tincture={a.chargeTincture} />
              </svg>
              {c.name}
            </button>
          ))}
        </div>
        {charge && <p className="muted small">{charge.name}: {charge.meaning}</p>}
        <TinctureRow label="Tincture" value={a.chargeTincture} onPick={(chargeTincture) => set({ chargeTincture })} />
        <div className="arms-row">
          <span className="arms-label">Number</span>
          <button className={a.count === 1 ? 'active' : ''} onClick={() => set({ count: 1 })}>One</button>
          <button className={a.count === 3 ? 'active' : ''} onClick={() => set({ count: 3 })}>Three (two and one)</button>
        </div>

        <h4>Motto</h4>
        <select className="motto-select" value={MOTTOS.some((m) => m.latin === a.motto) ? a.motto : ''} onChange={(e) => e.target.value && set({ motto: e.target.value })}>
          <option value="">Choose a motto, or write your own below…</option>
          {MOTTOS.map((m) => <option key={m.latin} value={m.latin}>{m.latin}: {m.english} ({m.source})</option>)}
        </select>
        <input className="motto" value={a.motto} maxLength={34} onChange={(e) => set({ motto: e.target.value })} />
        <p className="muted small">Usually a short phrase from Scripture or the liturgy, often in Latin.</p>

        {problems.length > 0 ? (
          <div className="tincture-warn">
            <strong>Rule of tincture:</strong> metal (gold, silver) should not be placed on metal, nor color on color, so the arms
            can be read at a distance. This is a heraldic convention, not Church law, but good ecclesiastical arms keep it.
            <ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        ) : (
          <p className="good small">These arms keep the rule of tincture.</p>
        )}
        <h4>Where your arms appear</h4>
        <ul className="arms-uses">
          <li>Beside the name of the archdiocese, at the top of the game</li>
          <li>If you choose them in the Vestments tab: the front of your chasuble, the hood of your cope, the ends of your stole,
            your ring (engraved), and the cathedral&rsquo;s altar frontal</li>
          <li className="muted">Coming with the cathedral: above your cathedra and on banners</li>
        </ul>
      </div>
    </div>
  );
}
