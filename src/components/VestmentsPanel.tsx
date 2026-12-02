import { useEffect, useMemo, useState } from 'react';
import type { ChasubleStyle, ClericalOrder, GarmentId, LiturgicalColor } from '../types';
import { liturgicalDay } from '../engine/calendar';
import { dn, toYMD, WEEKDAY_NAMES } from '../engine/calendar/dates';
import { COLOR_INFO } from '../engine/liturgicalCalendar';
import { defaultSolemn, vestFor } from '../engine/vestments';
import { GARMENTS, PRAYER_SOURCE } from '../data/vestments/garments';
import { longDate } from '../engine/time';
import VestmentFigure from './VestmentFigure';

const ORDERS: { id: ClericalOrder; label: string }[] = [
  { id: 'deacon', label: 'Deacon' },
  { id: 'priest', label: 'Priest' },
  { id: 'archbishop', label: 'You (Archbishop)' },
];

const RULE_LABEL = { LAW: 'Required', CUSTOM: 'Custom', REGIONAL: 'Regional' } as const;

function toInput(n: number): string {
  const d = toYMD(n);
  return `${d.year}-${String(d.month + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

export default function VestmentsPanel({ weekStart }: { weekStart: number }) {
  const [date, setDate] = useState(weekStart);
  const ymd = toYMD(date);
  const day = liturgicalDay(ymd.year, ymd.month, ymd.day);

  const [color, setColor] = useState<LiturgicalColor | undefined>();
  const [style, setStyle] = useState<ChasubleStyle>('gothic');
  const [solemn, setSolemn] = useState(defaultSolemn(day));
  const [order, setOrder] = useState<ClericalOrder>('archbishop');
  const [step, setStep] = useState<number | null>(null);
  const [highlight, setHighlight] = useState<GarmentId | null>(null);

  useEffect(() => setDate(weekStart), [weekStart]);
  useEffect(() => {
    setColor(undefined);
    setSolemn(defaultSolemn(day));
    setStep(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const opts = { color, chasubleStyle: style, solemn };
  const vestings = useMemo(
    () => Object.fromEntries(ORDERS.map((o) => [o.id, vestFor(o.id, day, opts)])) as Record<ClericalOrder, ReturnType<typeof vestFor>>,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [date, color, style, solemn],
  );
  const selected = vestings[order];
  const total = selected.garments.length;

  return (
    <div className="vestments">
      <div className="vest-days">
        {Array.from({ length: 7 }, (_, i) => weekStart + i).map((n) => {
          const d = toYMD(n);
          const ld = liturgicalDay(d.year, d.month, d.day);
          return (
            <button key={n} className={n === date ? 'active' : ''} onClick={() => setDate(n)} title={ld.title}>
              <span className="swatch" style={{ background: COLOR_INFO[ld.color].css }} />
              {WEEKDAY_NAMES[ld.weekday].slice(0, 3)} {d.day}
            </button>
          );
        })}
        <label className="muted">
          or any date{' '}
          <input
            type="date"
            value={toInput(date)}
            onChange={(e) => {
              const [y, m, d] = e.target.value.split('-').map(Number);
              if (y && m && d) setDate(dn(y, m - 1, d));
            }}
          />
        </label>
      </div>

      <h2>{day.title}</h2>
      <div className="muted">{longDate(date)} &middot; {selected.occasion} &middot; {day.season}</div>

      <div className="vest-controls">
        <span>
          Color:{' '}
          {selected.colorOptions.map((c) => (
            <button key={c} className={c === selected.color ? 'active' : ''} onClick={() => setColor(c)}>
              <span className="swatch" style={{ background: COLOR_INFO[c].css }} /> {COLOR_INFO[c].name}
            </button>
          ))}
        </span>
        <span>
          Chasuble:{' '}
          <button className={style === 'gothic' ? 'active' : ''} onClick={() => setStyle('gothic')}>Gothic</button>
          <button className={style === 'roman' ? 'active' : ''} onClick={() => setStyle('roman')}>Roman (fiddleback)</button>
        </span>
        <label>
          <input type="checkbox" checked={solemn} onChange={(e) => setSolemn(e.target.checked)} /> Solemn (stational) Mass
        </label>
      </div>

      <div className="vest-figures">
        {ORDERS.map((o) => (
          <button key={o.id} className={`vest-figure-card ${o.id === order ? 'active' : ''}`} onClick={() => { setOrder(o.id); setStep(null); }}>
            <VestmentFigure
              vesting={vestings[o.id]}
              style={style}
              step={o.id === order && step !== null ? step : undefined}
              highlight={o.id === order ? highlight : null}
            />
            <span>{o.label}</span>
          </button>
        ))}
      </div>

      <div className="vest-detail">
        <div className="vest-stepper">
          <strong>{order === 'archbishop' ? 'Vest yourself' : `Vest the ${order}`} step by step:</strong>
          <button onClick={() => setStep(0)}>Start</button>
          <button disabled={step === null || step <= 0} onClick={() => setStep((s) => Math.max(0, (s ?? total) - 1))}>&larr;</button>
          <span className="muted">{step === null ? 'fully vested' : `${step} of ${total}`}</span>
          <button disabled={step === null} onClick={() => setStep((s) => (s === null || s + 1 >= total ? null : s + 1))}>&rarr;</button>
        </div>

        {selected.notes.length > 0 && <ul className="day-notes">{selected.notes.map((n) => <li key={n}>{n}</li>)}</ul>}

        <ol className="garment-list">
          {selected.garments.map((g, i) => {
            const def = GARMENTS[g.id];
            const current = step !== null && i === step - 1;
            const later = step !== null && i >= step;
            return (
              <li
                key={g.id}
                className={`${current ? 'current' : ''} ${later ? 'later' : ''}`}
                onMouseEnter={() => setHighlight(g.id)}
                onMouseLeave={() => setHighlight(null)}
              >
                <div className="garment-head">
                  <strong>{def.name}</strong>
                  {g.color && <span className="swatch" style={{ background: COLOR_INFO[g.color].css }} title={COLOR_INFO[g.color].name} />}
                  <span className={`rule rule-${g.rule.toLowerCase()}`}>{RULE_LABEL[g.rule]}</span>
                  {g.hidden && <span className="muted">(worn underneath)</span>}
                </div>
                <div>{g.note}</div>
                {(current || step === null) && (
                  <details open={current}>
                    <summary className="muted">About the {def.name.toLowerCase()}</summary>
                    <p>{def.description}</p>
                    {def.meaning && <p><em>Meaning:</em> {def.meaning}</p>}
                    {def.prayer && <p className="prayer">&ldquo;{def.prayer}&rdquo;<br /><span className="muted">{PRAYER_SOURCE}</span></p>}
                    <p className="source">Source: {def.source}</p>
                  </details>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
