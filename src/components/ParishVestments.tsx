import { useMemo, useState, type Dispatch } from 'react';
import type { GameAction, GameState, LiturgicalColor } from '../types';
import { toYMD } from '../engine/calendar/dates';
import { liturgicalDay } from '../engine/calendar';
import { COLOR_INFO } from '../engine/liturgicalCalendar';
import { vestFor } from '../engine/vestments';
import { ALL_COLORS, PARISH_KEYS, optionsFor, parishDesignFor } from '../engine/vestmentDesign';
import { SLOTS } from '../data/vestments/options';
import { parishPriest, titleOf } from '../engine/clergy';
import VestmentFigure from './VestmentFigure';
import ZoomFrame from './ZoomFrame';

// One simple design for every priest outside the cathedral. Each parish buys its own vestments; this sets the
// pattern they follow. Deacons in the parishes are not designed.

export default function ParishVestments({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const [color, setColor] = useState<LiturgicalColor>('green');
  const [single, setSingle] = useState(false);
  const shown = parishPriest(state);
  const design = parishDesignFor(state.designs, color);
  const ymd = toYMD(state.weekStart);
  const day = liturgicalDay(ymd.year, ymd.month, ymd.day);
  const vesting = useMemo(
    () => vestFor('priest', day, { color, anyColor: true, solemn: false, rite: 'mass', deaconKind: 'permanent', chasubleStyle: design.chasubleCut as never }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [color, design.chasubleCut, state.weekStart],
  );
  const changedHere = (key: string) => state.designs.parish?.colors?.[color]?.[key as never] !== undefined;
  return (
    <div className="parish-vestments">
      <p className="muted">
        The priests of the parishes wear vestments their parishes buy; this is the pattern the archdiocese gives them, one design
        for every parish. Choose for all colors at once, or change a single color. (The parishes’ deacons are not designed.)
      </p>
      <div className="vest-controls">
        <span>
          Color:{' '}
          {ALL_COLORS.map((c) => (
            <button key={c} className={c === color ? 'active' : ''} onClick={() => setColor(c)}>
              <span className="swatch" style={{ background: COLOR_INFO[c].css }} /> {COLOR_INFO[c].name}
            </button>
          ))}
        </span>
        <span>
          Changes apply to:{' '}
          <button className={!single ? 'active' : ''} onClick={() => setSingle(false)}>Every color</button>
          <button className={single ? 'active' : ''} onClick={() => setSingle(true)}>{COLOR_INFO[color].name} only</button>
        </span>
      </div>
      <div className="vest-workspace">
        <aside className="vest-stage">
          <ZoomFrame>
            <div className="vest-stage-figure">
              <VestmentFigure vesting={vesting} design={design} arms={state.arms} appearance={shown?.appearance ?? { skin: 'light', hair: 'brown', hairStyle: 'short', beard: 'none', glasses: 'none' }} step={vesting.garments.length} highlight={null} />
            </div>
          </ZoomFrame>
          <div className="muted small">{shown ? `Shown on ${titleOf(shown)}.` : 'A parish priest.'} Mass in {COLOR_INFO[color].name.toLowerCase()}.</div>
        </aside>
        <div className="vest-steps">
          {PARISH_KEYS.filter((k) => !(k === 'orphreyColor' && design.orphrey === 'none' && design.symbol === 'none')).map((key) => (
            <div key={key} className="choice-slot">
              <h4>
                {SLOTS[key].label}{' '}
                <span className="slot-scope">{changedHere(key) ? `changed for ${COLOR_INFO[color].name.toLowerCase()}` : 'every color'}</span>
              </h4>
              <div className="muted slot-help">{SLOTS[key].help}</div>
              <div className="shop-slot-options">
                {optionsFor('priest', key).map((o) => (
                  <button
                    key={o.id}
                    className={design[key] === o.id ? 'active' : ''}
                    title={o.description}
                    onClick={() => dispatch({ type: 'SET_PARISH_DESIGN', color: single ? color : undefined, key, value: o.id })}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
