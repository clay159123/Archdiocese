import type { Parish } from '../types';
import { weeklyCollection } from '../engine/simulation';
import { formatMoney } from '../engine/log';

export default function ParishList({ parishes }: { parishes: Parish[] }) {
  return (
    <div className="parish-list">
      {parishes.map((p) => (
        <div key={p.id} className="parish-card">
          <div className="parish-name">{p.name}</div>
          <div className="parish-stats">
            <span><span className="muted">Families</span> {p.families.toLocaleString('en-US')}</span>
            <span><span className="muted">Mass attendance</span> {p.attendance.toFixed(1)}%</span>
            <span><span className="muted">Weekly collection</span> {formatMoney(weeklyCollection(p))}</span>
          </div>
          <div className="condition">
            <span className="muted">Building</span>
            <div className="meter small">
              <div
                className={`meter-fill ${p.condition < 30 ? 'bad' : p.condition < 60 ? 'warn' : ''}`}
                style={{ width: `${p.condition}%` }}
              />
            </div>
            <span>{p.condition}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
