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
  /** Test mode: clicking the treasury adds money. */
  onTreasuryClick?: () => void;
}

export default function ResourceBar({ resources, report, onTreasuryClick }: Props) {
  const net = report ? report.income - report.expenses : 0;
  return (
    <div className="resources">
      <Meter label="Faith" value={resources.faith} />
      <div
        className={`resource ${onTreasuryClick ? 'clickable' : ''}`}
        onClick={onTreasuryClick}
        title={onTreasuryClick ? 'Test mode: click to add $500,000' : undefined}
        role={onTreasuryClick ? 'button' : undefined}
      >
        <div className="resource-label">Treasury{onTreasuryClick && <span className="test-hint"> · click +$500,000</span>}</div>
        <div className={`resource-value ${resources.treasury < 0 ? 'negative' : ''}`}>
          {formatMoney(resources.treasury)}
        </div>
        {report && (
          <div className="report">
            {report.weeks === 1 ? 'Last week' : `Last ${report.weeks} weeks`}: collections {formatMoney(report.income)},
            expenses {formatMoney(report.expenses)}{' '}
            <span className={net >= 0 ? 'good' : 'bad'}>({net >= 0 ? '+' : ''}{formatMoney(net)})</span>
          </div>
        )}
      </div>
      <Meter label="Engagement" value={resources.engagement} />
    </div>
  );
}
