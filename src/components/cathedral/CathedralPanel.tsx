import { patronLabel, seePatron } from '../../engine/seePatron';
import { oldChurchName } from '../../engine/cathedralProject';
import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../../types';
import { allowedIn, CATHEDRAL_SLOTS, NAMINGS, STYLE_NAMES, TITLES, type CathedralKey, type CathedralStyle } from '../../data/cathedral/options';
import { cathedralName, estimate, suitsStyle } from '../../engine/cathedral';
import { formatMoney } from '../../engine/log';
import FacadeFigure from './FacadeFigure';
import FloorPlanFigure from './FloorPlanFigure';
import InteriorFigure from './InteriorFigure';
import WindowsFigure from './WindowsFigure';
import MusicFigure from './MusicFigure';
import LifePanel from './LifePanel';
import { lifeWeek } from '../../engine/cathedralLife';
import { toYMD } from '../../engine/calendar/dates';
import { shortDate } from '../../engine/time';
import ZoomFrame from '../ZoomFrame';
import ProjectPanel, { DecisionCard, ProjectBar } from './ProjectPanel';
import { progress } from '../../engine/cathedralProject';
import { RULE_LABEL } from '../../data/cathedral/sanctuary';

type View = 'exterior' | 'plan' | 'sanctuary' | 'windows' | 'music' | 'building' | 'life';

const VIEWS: { id: View; label: string }[] = [
  { id: 'exterior', label: 'Exterior facade' },
  { id: 'plan', label: 'Floor plan' },
  { id: 'sanctuary', label: 'Sanctuary interior' },
  { id: 'windows', label: 'Windows & chapels' },
  { id: 'music', label: 'Music & bells' },
  { id: 'building', label: 'Building project' },
  { id: 'life', label: 'Cathedral life' },
];

const VIEW_KEYS: Record<View, CathedralKey[]> = {
  exterior: ['style', 'ornament', 'towers', 'material', 'roof', 'rose', 'portal', 'statues'],
  plan: ['plan', 'size', 'site', 'choir', 'chapels', 'sacristy', 'crypt', 'residence', 'forecourt'],
  sanctuary: [
    'altar', 'altarForm', 'relics', 'canopy', 'reredos', 'crucifix', 'candles', 'cathedra', 'cathedraPlace', 'ambo',
    'tabernacle', 'rail', 'floor', 'ceiling',
  ],
  building: [],
  life: [],
  music: ['organ', 'organSize', 'organCase', 'bells', 'bellName', 'cornerstone', 'inscription', 'capsule', 'dedicationMusic'],
  windows: ['glass', 'aisleWindows', 'clerestory', 'eastWindow', 'roseSubject', 'marian', 'shrines', 'statuary', 'stations', 'font', 'fontPlace', 'ambry', 'confessionals'],
};

/** Options from cheapest to most expensive (a cost or a multiplier; for size, the number of seats). */
const byCost = <T extends { cost: number }>(options: T[]) => [...options].sort((a, b) => a.cost - b.cost);

const millions = (n: number) => `$${(n / 1_000_000).toFixed(n >= 100_000_000 ? 0 : 1)} million`;

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="cath-meter">
      <span>{label}</span>
      <span className="pips-track"><span className="pips-fill" style={{ width: `${value * 10}%` }} /></span>
      <span>{value}</span>
    </div>
  );
}

export default function CathedralPanel({ state, dispatch, testMode = false }: { state: GameState; dispatch: Dispatch<GameAction>; testMode?: boolean }) {
  const [view, setView] = useState<View>('exterior');
  const [aged, setAged] = useState(false);
  const d = state.cathedral.design;
  const est = estimate(d);
  const style = d.style as CathedralStyle;
  const set = (key: CathedralKey | 'title' | 'naming', value: string) => dispatch({ type: 'SET_CATHEDRAL', key, value });
  // Once the design goes to the councils it is fixed, until it is reopened.
  const locked = state.cathedral.stage !== 'design';
  const built = progress(state.cathedral);

  return (
    <div className="cathedral">
      <div className="cath-head">
        <h2>{state.cathedral.stage === 'dedicated' ? 'The' : 'The new'} {cathedralName(d, state.cathedral.basilica)}</h2>
        <div className="muted">
          {state.cathedral.stage === 'dedicated'
            ? <>Dedicated {shortDate(state.cathedral.dedicated!)}. The seat of the Archbishop; the old church is again {oldChurchName(state)}.</>
            : <>{locked ? 'The design is fixed' : 'Design stage'} &middot; Until it is dedicated, the old church serves as the <strong>pro-cathedral</strong>, the seat of the
          archbishop in the meantime.</>}
        </div>
      </div>

      <div className="cath-project">
        <label>
          Title{' '}
          <select disabled={locked} value={d.title} onChange={(e) => set('title', e.target.value)}>
            {[...new Set(TITLES.map((t) => t.group))].map((g) => (
              <optgroup key={g} label={g}>
                {TITLES.filter((t) => t.group === g).map((t) => (
                  <option key={t.id} value={t.id}>{t.name.replace(/^the /, 'The ')}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          Name{' '}
          <select disabled={locked} value={d.naming} onChange={(e) => set('naming', e.target.value)}>
            {NAMINGS.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
          </select>
        </label>
        <label>
          Architect{' '}
          <select disabled={locked} value={d.architect} onChange={(e) => set('architect', e.target.value)}>
            {byCost(allowedIn('architect', style)).map((o) => (
              <option key={o.id} value={o.id}>
                {o.label} ({Math.round(o.cost * 100)}% fee){suitsStyle(o, style) ? '' : ' (unusual for this style)'}
              </option>
            ))}
          </select>
        </label>
        <div className="muted small">
          The title can be any the Church allows (the Holy Trinity; Christ, by a mystery of his life or a title in the liturgy;
          the Holy Spirit; Our Lady, likewise; the angels; or a saint in the Roman Martyrology), and is fixed once the church is
          dedicated (c. 1218). {NAMINGS.find((n) => n.id === d.naming)?.note}
        </div>
      </div>

      <ProjectBar state={state} dispatch={dispatch} testMode={testMode} />
      <DecisionCard state={state} dispatch={dispatch} />

      <div className="cath-views">
        {VIEWS.map((v) => (
          <button key={v.id} className={view === v.id ? 'active' : ''} onClick={() => setView(v.id)}>{v.label}</button>
        ))}
      </div>

      <div className="cath-workspace">
        <aside className="cath-stage">
          <ZoomFrame key={view}>
          {view === 'plan' ? (
            <FloorPlanFigure d={d} added={state.cathedral.growth?.built} />
          ) : view === 'sanctuary' ? (
            <InteriorFigure d={d} basilica={state.cathedral.basilica} />
          ) : view === 'windows' ? (
            <WindowsFigure d={d} />
          ) : view === 'music' ? (
            <MusicFigure
              d={d}
              title={TITLES.find((t) => t.id === d.title)?.name.replace(/^the /, '') ?? ''}
              archbishop={`Archbishop of ${state.archdioceseName.replace(/^Archdiocese of /, '')}`}
              year={toYMD(state.cathedral.started ?? state.weekStart).year}
              bellPatron={seePatron(state).bell}
            />
          ) : (
            <FacadeFigure
              d={d}
              age={aged ? 30 : 0}
              built={state.cathedral.stage === 'building' ? built : undefined}
              condition={state.cathedral.life?.condition ?? 100}
              added={state.cathedral.growth?.built}
              crowd={view === 'life' && state.cathedral.stage === 'dedicated' ? lifeWeek(state).visitors : 0}
            />
          )}
          </ZoomFrame>
          {view === 'exterior' && (
            <div className="age-toggle">
              <button className={!aged ? 'active' : ''} onClick={() => setAged(false)}>New</button>
              <button className={aged ? 'active' : ''} onClick={() => setAged(true)}>After 30 years</button>
              {d.roof === 'copper' && <span className="muted small"> copper turns green</span>}
            </div>
          )}
          <div className="cath-stats">
            <div className="cath-total">
              Estimate: <strong>{millions(est.cost)}</strong> &middot; about <strong>{est.years} years</strong> to build &middot;{' '}
              {est.seats.toLocaleString('en-US')} seats
            </div>
            <Meter label="Beauty" value={est.beauty} />
            <Meter label="Harmony" value={est.harmony} />
            <details>
              <summary className="muted small">Cost breakdown</summary>
              <table className="cost-table">
                <tbody>
                  {est.lines.map((l) => (
                    <tr key={l.label}>
                      <td>{l.label}</td>
                      <td>{formatMoney(l.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="muted small">The organ and the bells are added in part 4e.</div>
            </details>
            {est.problems.map((p) => <div key={p} className="cath-problem">⚠ {p}</div>)}
            {est.unusual.length > 0 && (
              <ul className="cath-unusual">
                {est.unusual.map((u) => <li key={u}>{u}</li>)}
              </ul>
            )}
          </div>
        </aside>

        <div className="cath-choices">
          {view === 'life' ? (
            <LifePanel state={state} dispatch={dispatch} />
          ) : view === 'building' ? (
            <ProjectPanel state={state} dispatch={dispatch} testMode={testMode} />
          ) : (
            VIEW_KEYS[view].filter((key) => !CATHEDRAL_SLOTS[key].showIf || CATHEDRAL_SLOTS[key].showIf!(d)).map((key) => {
              const slot = CATHEDRAL_SLOTS[key];
              return (
                <div key={key} className="choice-slot">
                  <h4>
                    {slot.label}{' '}
                    {(view === 'sanctuary' || view === 'windows' || view === 'music') && slot.options.every((x) => x.rule === 'LAW') && <span className="rule rule-law">Required</span>}
                  </h4>
                  <div className="muted slot-help">{slot.help}</div>
                  <div className="option-grid">
                    {byCost(allowedIn(key, style)).map((o) => {
                      const fits = key === 'style' || key === 'site' || key === 'size' || key === 'ornament' || suitsStyle(o, style);
                      const cost =
                        key === 'style' || key === 'material' || key === 'plan' || key === 'ornament'
                          ? `×${o.cost} building cost`
                          : key === 'roof'
                            ? `×${o.cost} roof cost`
                          : key === 'size'
                            ? `${Number(o.id).toLocaleString('en-US')} seats`
                            : o.cost === 0 ? 'No cost' : formatMoney(o.cost);
                      return (
                        <button key={o.id} disabled={locked && d[key] !== o.id} className={`option-card ${d[key] === o.id ? 'active' : ''} ${locked ? 'locked' : ''}`} onClick={() => set(key, o.id)}>
                          <span className="option-name">
                            {patronLabel(o.id, o.label, state, key)} {o.rule === 'US' && <span className="rule rule-regional">{RULE_LABEL.US}</span>}
                          </span>
                          <span className="option-cost">{cost}</span>
                          {key !== 'style' && key !== 'site' && key !== 'size' && key !== 'ornament' && (
                            <span className={`option-mood ${fits ? 'mood-versatile' : 'mood-rich'}`}>
                              {fits ? `Suits ${STYLE_NAMES[style]}` : `Unusual for ${STYLE_NAMES[style]}`}
                            </span>
                          )}
                          <span className="pips">
                            <span className="pips-label">Beauty</span>
                            <span className="pips-track"><span className="pips-fill" style={{ width: `${o.beauty * 10}%` }} /></span>
                            <span className="pips-value">{o.beauty}</span>
                          </span>
                          <span className="option-desc">{o.description}</span>
                          {o.note && <span className="option-note">{o.note}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
