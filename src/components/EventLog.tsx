import type { LogEntry } from '../types';

export default function EventLog({ entries }: { entries: LogEntry[] }) {
  return (
    <ul className="event-log">
      {entries.map((e) => (
        <li key={e.id} className={`log-${e.tone}`}>
          <span className="log-date">{e.date}</span>
          {e.text}
        </li>
      ))}
    </ul>
  );
}
