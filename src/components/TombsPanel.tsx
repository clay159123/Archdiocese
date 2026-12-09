import type { Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import TombFigure from './TombFigure';
import { DEFAULT_TOMB, OPENINGS, PLACES, TOMB_KINDS, TOMB_STONES, selfInterred, tombCost, type Interred, type TombDesign } from '../engine/tomb';
import { formatMoney } from '../engine/log';

// The crypt (Stage 11 extras): your own tomb, designed in your lifetime; your predecessor's; and the cardinals' hats.

function Designer({ d, p, onChange, title, note }: { d: TombDesign; p: Interred; onChange: (d: TombDesign) => void; title: string; note: string }) {
  const set = <K extends keyof TombDesign>(k: K, v: TombDesign[K]) => onChange({ ...d, [k]: v });
  return (
    <div className="tomb-designer">
      <h4>{title}</h4>
      <div className="tomb-row">
        <div className="tomb-stage"><TombFigure d={d} p={p} /></div>
        <div className="tomb-controls small">
          <label>Form <select value={d.kind} onChange={(e) => set('kind', e.target.value as TombDesign['kind'])}>{(Object.keys(TOMB_KINDS) as TombDesign['kind'][]).map((k) => <option key={k} value={k}>{TOMB_KINDS[k].label}</option>)}</select></label>
          <span className="muted">{TOMB_KINDS[d.kind].about}</span>
          <label>Stone <select value={d.stone} onChange={(e) => set('stone', e.target.value as TombDesign['stone'])}>{(Object.keys(TOMB_STONES) as TombDesign['stone'][]).map((k) => <option key={k} value={k}>{TOMB_STONES[k].label}</option>)}</select></label>
          <label>Arms <select value={d.arms} onChange={(e) => set('arms', e.target.value as TombDesign['arms'])} disabled={d.kind === 'effigy'}>
            <option value="carved">Carved in the stone</option><option value="painted">Painted in their colors</option><option value="none">None</option>
          </select></label>
          {d.kind === 'effigy' && <span className="muted">On an effigy tomb the figure takes the place of the arms.</span>}
          <label>Emblem <select value={d.emblem} onChange={(e) => set('emblem', e.target.value as TombDesign['emblem'])}>
            <option value="cross">A cross</option><option value="chi-rho">The Chi-Rho</option><option value="none">None</option>
          </select></label>
          <label>The epitaph begins <select value={d.opening} onChange={(e) => set('opening', e.target.value as TombDesign['opening'])}>{(Object.keys(OPENINGS) as TombDesign['opening'][]).map((k) => <option key={k} value={k}>{OPENINGS[k]}</option>)}</select></label>
          <label><input type="checkbox" checked={d.motto} onChange={(e) => set('motto', e.target.checked)} /> Carve his motto</label>
          <label>Where <select value={d.place} onChange={(e) => set('place', e.target.value as TombDesign['place'])}>{(Object.keys(PLACES) as TombDesign['place'][]).map((k) => <option key={k} value={k}>{PLACES[k]}</option>)}</select></label>
          <p><strong>{formatMoney(tombCost(d))}</strong>, paid by the archdiocese when it is made. <span className="muted">{note}</span></p>
          <p className="muted">“Hic iacet”: here lies. “Exspecto resurrectionem mortuorum”: I await the resurrection of the dead (the Creed).</p>
        </div>
      </div>
    </div>
  );
}

export default function TombsPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const me = selfInterred(state);
  const pred = state.predecessorInfo;
  return (
    <div className="panel tombs-panel">
      <h3 className="subpanel-title">The crypt: tombs and the cardinals’ hats</h3>
      <p className="muted small">
        A diocesan bishop, even retired, and a cardinal may be buried in his own cathedral (c. 1242); by an old custom a cardinal’s red galero is hung
        from the vault above him, until it falls of itself.
      </p>
      {(state.galeri ?? []).length > 0 && (
        <p className="small"><span className="galero-mark">⛉</span> High in the vault hang the galeri of {state.galeri!.join(', ')}.</p>
      )}
      {pred?.buried && pred.tomb && (
        <div className="tomb-designer">
          <h4>{pred.style}, your predecessor</h4>
          <div className="tomb-row"><div className="tomb-stage"><TombFigure d={pred.tomb} p={pred} /></div><p className="small muted">{PLACES[pred.tomb.place]}.</p></div>
        </div>
      )}
      {pred && pred.kind === 'emeritus' && !pred.buried && (
        <Designer d={pred.tomb ?? DEFAULT_TOMB} p={pred} title={`The tomb of ${pred.style}, Archbishop Emeritus`}
          note={pred.tomb ? 'As he designed it in his lifetime; you may still change it.' : 'He left no design; you may make one, or a plain slab will be laid.'}
          onChange={(d) => dispatch({ type: 'TOMB', who: 'predecessor', design: d })} />
      )}
      {me && (
        <Designer d={state.tomb ?? DEFAULT_TOMB} p={me} title="Your own tomb"
          note="Many bishops choose their resting place in their lifetime. It will be made by your successor, when the time comes."
          onChange={(d) => dispatch({ type: 'TOMB', who: 'own', design: d })} />
      )}
    </div>
  );
}
