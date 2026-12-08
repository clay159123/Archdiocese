import { useEffect, useState } from 'react';
import type { Resources, WeekReport } from '../types';
import { formatMoney } from '../engine/log';

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="resource">
      <div className="resource-label">{label}</div>
      <div className="resource-value">{value.toFixed(1)}</div>
      <div className="meter"><div className="meter-fill" style={{ width: `${value}%` }} /></div>
    </div>
  );
}

interface Props {
  resources: Resources;
  report: WeekReport | null;
  /** Test mode: the treasury can be typed in. */
  onSetTreasury?: (amount: number) => void;
}

/** Reads "1,250,000", "$1.25m", "500k", or "-2m" as dollars; null if it is not a number. */
export function parseMoney(text: string): number | null {
  const m = text.trim().toLowerCase().replace(/[$,\s]/g, '').match(/^(-?\d*\.?\d+)([kmb]?)$/);
  if (!m) return null;
  const mult = { '': 1, k: 1e3, m: 1e6, b: 1e9 }[m[2] as '' | 'k' | 'm' | 'b'];
  return Math.round(parseFloat(m[1]) * mult);
}

/** The treasury as a field to type in, in test mode. */
function TreasuryInput({ value, onSet }: { value: number; onSet: (n: number) => void }) {
  const [text, setText] = useState(value.toLocaleString('en-US'));
  const [bad, setBad] = useState(false);
  useEffect(() => setText(value.toLocaleString('en-US')), [value]);
  const commit = () => {
    const n = parseMoney(text);
    if (n === null) {
      setBad(true);
      return;
    }
    setBad(false);
    if (n !== value) onSet(n);
    else setText(value.toLocaleString('en-US'));
  };
  return (
    <div className={`treasury-input ${bad ? 'bad' : ''}`}>
      <span>$</span>
      <input
        aria-label="Treasury (test mode)"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setBad(false);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          if (e.key === 'Escape') {
            setText(value.toLocaleString('en-US'));
            setBad(false);
          }
        }}
      />
    </div>
  );
}

export default function ResourceBar({ resources, report, onSetTreasury }: Props) {
  const net = report ? report.income - report.expenses : 0;
  return (
    <div className="resources">
      <Meter label="Faith" value={resources.faith} />
      <div className={`resource ${onSetTreasury ? 'editable' : ''}`}>
        <div className="resource-label">Treasury{onSetTreasury && <span className="test-hint"> · type an amount (e.g. 5m, 500k)</span>}</div>
        {onSetTreasury ? (
          <TreasuryInput value={resources.treasury} onSet={onSetTreasury} />
        ) : (
          <div className={`resource-value ${resources.treasury < 0 ? 'negative' : ''}`}>{formatMoney(resources.treasury)}</div>
        )}
        {report && (
          <div className="report">
            {report.weeks === 1 ? 'Last week' : `Last ${report.weeks} weeks`}: collections {formatMoney(report.income)},
            expenses {formatMoney(report.expenses)}{report.clergy ? <span className="muted"> (clergy pay {formatMoney(report.clergy)})</span> : null}{' '}
            <span className={net >= 0 ? 'good' : 'bad'}>({net >= 0 ? '+' : ''}{formatMoney(net)})</span>
          </div>
        )}
      </div>
      <Meter label="Engagement" value={resources.engagement} />
    </div>
  );
}
