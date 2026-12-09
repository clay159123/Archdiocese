import { useEffect, useState } from 'react';
import type { CelebrationKind, LiturgicalDay } from '../types';
import { liturgicalMonth } from '../engine/calendar';
import { dn, toYMD } from '../engine/calendar/dates';
import { COLOR_INFO, MONTH_NAMES, isMajorDay } from '../engine/liturgicalCalendar';
import { CLASS_NAMES, month1962, type Day1962 } from '../engine/calendar1962';

const KIND_LABEL: Record<CelebrationKind | 'PROPER_MASS', string> = {
  PROPER_MASS: 'Proper Mass',
  SOLEMNITY: 'Solemnity',
  FEAST: 'Feast',
  MEMORIAL: 'Memorial',
  OPTIONAL_MEMORIAL: 'Optional Memorial',
  COMMEMORATION: 'Commemoration',
  DAY_OF_PRAYER: 'Day of Prayer',
  SUNDAY: 'Sunday',
  WEEKDAY: 'Weekday',
  TRIDUUM: 'Paschal Triduum',
};

const PENANCE_LABEL = {
  FAST_AND_ABSTINENCE: 'Fast and abstinence',
  ABSTINENCE: 'Abstinence from meat',
  FRIDAY_PENANCE: 'Friday penance',
} as const;

function Swatch({ color, title }: { color: LiturgicalDay['color']; title?: string }) {
  const info = COLOR_INFO[color];
  return (
    <span
      className={`swatch ${color === 'none' ? 'swatch-none' : ''}`}
      style={{ background: info.css }}
      title={title ?? info.name}
    />
  );
}

interface Props {
  /** Day number of the current week's Sunday. */
  weekStart: number;
}

export default function CalendarPanel({ weekStart }: Props) {
  const start = toYMD(weekStart);
  const [view, setView] = useState({ year: start.year, month: start.month });
  const [selected, setSelected] = useState(start.day);
  const [form, setForm] = useState<'current' | '1962'>('current');

  // Follow the game to the current week.
  useEffect(() => {
    const s = toYMD(weekStart);
    setView({ year: s.year, month: s.month });
    setSelected(s.day);
  }, [weekStart]);

  const inCurrentWeek = (d: LiturgicalDay) => {
    const n = dn(d.year, d.month, d.day);
    return n >= weekStart && n < weekStart + 7;
  };

  if (form === '1962') {
    return <Calendar1962 view={view} shift={(d) => { const m = view.month + d; setView({ year: view.year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 }); setSelected(1); }}
      selected={selected} setSelected={setSelected} weekStart={weekStart} toggle={<FormToggle form={form} setForm={setForm} />} />;
  }

  const days = liturgicalMonth(view.year, view.month);
  const leadingBlanks = days[0].weekday;
  const day = days[Math.min(selected, days.length) - 1];

  const shift = (delta: number) => {
    const m = view.month + delta;
    setView({ year: view.year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 });
    setSelected(1);
  };

  return (
    <div className="calendar">
      <div className="calendar-head">
        <button onClick={() => shift(-1)} aria-label="Previous month">&larr;</button>
        <h2>{MONTH_NAMES[view.month]} {view.year}</h2>
        <button onClick={() => shift(1)} aria-label="Next month">&rarr;</button>
        <FormToggle form={form} setForm={setForm} />
        <span className="muted cycles">
          Sunday Year {days[0].sundayCycle} &middot; Weekday Year {days[0].weekdayCycle}
          {days[days.length - 1].sundayCycle !== days[0].sundayCycle && ` (Year ${days[days.length - 1].sundayCycle} from Advent)`}
        </span>
      </div>

      <div className="calendar-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="calendar-dow">{d}</div>
        ))}
        {Array.from({ length: leadingBlanks }, (_, i) => <div key={`b${i}`} />)}
        {days.map((d) => (
          <button
            key={d.day}
            className={`calendar-cell ${d.day === selected ? 'selected' : ''} ${isMajorDay(d) ? 'major' : ''} ${inCurrentWeek(d) ? 'this-week' : ''}`}
            style={{ borderLeftColor: d.color === 'none' ? '#999' : d.color === 'white' ? '#d6c79f' : COLOR_INFO[d.color].css }}
            onClick={() => setSelected(d.day)}
          >
            <span className="cell-top">
              <span className="cell-day">{d.day}</span>
              {d.holyDayOfObligation && d.weekday !== 0 && <span className="badge" title="Holy day of obligation">HDO</span>}
              {d.penance && d.penance !== 'FRIDAY_PENANCE' && <span className="badge penance" title={PENANCE_LABEL[d.penance]}>{d.penance === 'ABSTINENCE' ? 'Abst.' : 'Fast'}</span>}
            </span>
            <span className="cell-title">{d.kind === 'WEEKDAY' && d.options.length === 0 ? '' : d.title}</span>
          </button>
        ))}
      </div>

      <div className="day-detail">
        <div className="day-date">{['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day.weekday]}, {MONTH_NAMES[day.month]} {day.day}, {day.year} &middot; {day.season}</div>
        <h3>{day.title}</h3>
        <div className="day-facts">
          <span><span className="muted">Rank</span> {KIND_LABEL[day.kind]}</span>
          <span>
            <span className="muted">Color</span> <Swatch color={day.color} /> {COLOR_INFO[day.color].name}
            {day.altColors.map((c) => (
              <span key={c}> or <Swatch color={c} /> {COLOR_INFO[c].name}</span>
            ))}
          </span>
          {day.holyDayOfObligation && <span className="obligation">{day.weekday === 0 ? 'Sunday obligation' : 'Holy day of obligation'}</span>}
          {day.penance && <span className="penance-text">{PENANCE_LABEL[day.penance]}</span>}
        </div>
        {day.options.length > 0 && (
          <div className="day-options">
            <span className="muted">May instead be celebrated:</span>
            <ul>
              {day.options.map((o) => (
                <li key={o.id}><Swatch color={o.color} /> {o.title} <span className="muted">({KIND_LABEL[o.kind].toLowerCase()})</span></li>
              ))}
            </ul>
          </div>
        )}
        {day.notes.length > 0 && <ul className="day-notes">{day.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
        {day.source && <div className="source">Source: {day.source}</div>}
      </div>
    </div>
  );
}

function FormToggle({ form, setForm }: { form: 'current' | '1962'; setForm: (f: 'current' | '1962') => void }) {
  return (
    <span className="form-switch" title="The calendar of the Missal of 1962 is used wherever the Mass of 1962 is offered.">
      <button className={form === 'current' ? 'active' : ''} onClick={() => setForm('current')}>Current calendar</button>
      <button className={form === '1962' ? 'active' : ''} onClick={() => setForm('1962')}>Calendar of 1962</button>
    </span>
  );
}

/** The calendar of the Missal of 1962: classes I-IV, commemorations, and the Masses that may be said instead. */
function Calendar1962({ view, shift, selected, setSelected, weekStart, toggle }: {
  view: { year: number; month: number }; shift: (d: number) => void; selected: number; setSelected: (d: number) => void;
  weekStart: number; toggle: JSX.Element;
}) {
  const days = month1962(view.year, view.month);
  const day = days[Math.min(selected, days.length) - 1];
  const inWeek = (d: Day1962) => { const n = dn(d.year, d.month, d.day); return n >= weekStart && n < weekStart + 7; };
  const major = (d: Day1962) => d.cls === 1 || (d.cls === 2 && d.kind !== 'sunday' && d.kind !== 'feria');
  return (
    <div className="calendar">
      <div className="calendar-head">
        <button onClick={() => shift(-1)} aria-label="Previous month">&larr;</button>
        <h2>{MONTH_NAMES[view.month]} {view.year}</h2>
        <button onClick={() => shift(1)} aria-label="Next month">&rarr;</button>
        {toggle}
        <span className="muted cycles">Missal of 1962 &middot; General Roman Calendar of 1960</span>
      </div>
      <div className="calendar-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="calendar-dow">{d}</div>)}
        {Array.from({ length: days[0].weekday }, (_, i) => <div key={`b${i}`} />)}
        {days.map((d) => (
          <button
            key={d.day}
            className={`calendar-cell ${d.day === selected ? 'selected' : ''} ${major(d) ? 'major' : ''} ${inWeek(d) ? 'this-week' : ''}`}
            style={{ borderLeftColor: d.color === 'white' ? '#d6c79f' : COLOR_INFO[d.color].css }}
            onClick={() => setSelected(d.day)}
          >
            <span className="cell-top">
              <span className="cell-day">{d.day}</span>
              <span className="badge" title={CLASS_NAMES[d.cls]}>{['', 'I', 'II', 'III', 'IV'][d.cls]}</span>
            </span>
            <span className="cell-title">{d.kind === 'feria' && d.cls === 4 ? '' : d.title}</span>
          </button>
        ))}
      </div>
      <div className="day-detail">
        <div className="day-date">{['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day.weekday]}, {MONTH_NAMES[day.month]} {day.day}, {day.year} &middot; {day.season}</div>
        <h3>{day.title}</h3>
        <div className="day-facts">
          <span><span className="muted">Rank</span> {CLASS_NAMES[day.cls]}</span>
          <span><span className="muted">Color</span> <Swatch color={day.color} /> {COLOR_INFO[day.color].name}</span>
        </div>
        {day.commemorations.length > 0 && (
          <div className="day-options">
            <span className="muted">Commemorated:</span>
            <ul>
              {day.commemorations.map((c) => (
                <li key={c.title}>{c.title} <span className="muted">({c.privileged ? 'privileged: at every Mass' : 'at Low Mass'})</span></li>
              ))}
            </ul>
          </div>
        )}
        {day.options.length > 0 && (
          <div className="day-options">
            <span className="muted">May instead be said:</span>
            <ul>
              {day.options.map((o) => (
                <li key={o.title}><Swatch color={o.color} /> {o.title} <span className="muted">({CLASS_NAMES[o.cls]}{o.note ? `; ${o.note}` : ''})</span></li>
              ))}
            </ul>
          </div>
        )}
        {day.notes.length > 0 && <ul className="day-notes">{day.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
        <div className="source">Source: Missale Romanum (1962); Code of Rubrics (1960); Cum Sanctissima (2020) for the Lenten options.</div>
      </div>
    </div>
  );
}
