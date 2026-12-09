import type { Cleric, Parish } from '../types';
import { titleOf } from '../engine/clergy';
import { useOpenPerson } from './clergy/people';
import { weeklyCollection } from '../engine/simulation';
import { formatMoney } from '../engine/log';

export default function ParishList({ parishes, clergy = [], giving = 1 }: { parishes: Parish[]; clergy?: Cleric[]; giving?: number }) {
  const open = useOpenPerson();
  return (
    <div className="parish-list">
      {parishes.map((p) => (
        <div key={p.id} className="parish-card">
          <div className="parish-name">{p.name}{p.hall && <span className="muted small"> · in a rented hall</span>}</div>
          {(() => {
            const pastor = clergy.find((c) => c.status === 'active' && c.assignment.parishId === p.id && (c.assignment.role === 'pastor' || c.assignment.role === 'rector'));
            return (
              <div className="small muted">
                {pastor ? <>{pastor.assignment.role === 'rector' ? 'Rector' : 'Pastor'}: <button className="person-link" onClick={() => open({ kind: 'cleric', id: pastor.id })}>{titleOf(pastor)}</button></> : 'No pastor assigned'}
              </div>
            );
          })()}
          <div className="parish-stats">
            <span><span className="muted">Families</span> {p.church ? 'none: not a parish' : p.families.toLocaleString('en-US')}</span>
            <span><span className="muted">Mass attendance</span> {p.attendance.toFixed(1)}%</span>
            <span><span className="muted">Weekly collection</span> {formatMoney(weeklyCollection(p) * giving)}</span>
          </div>
          <div className="condition">
            <span className="muted">{p.hall ? "Hall" : "Building"}</span>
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
