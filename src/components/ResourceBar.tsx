import type { Resources } from '../types';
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

export default function ResourceBar({ resources }: { resources: Resources }) {
  return (
    <div className="resources">
      <Meter label="Faith" value={resources.faith} />
      <div className="resource">
        <div className="resource-label">Treasury</div>
        <div className={`resource-value ${resources.treasury < 0 ? 'negative' : ''}`}>
          {formatMoney(resources.treasury)}
        </div>
      </div>
      <Meter label="Engagement" value={resources.engagement} />
    </div>
  );
}
