import { CARDINAL_SEES, SEE_TRADITION, type CardinalSee } from '../data/cardinal';
import { useState } from 'react';
import type { Appearance, Archbishop, NewGameOptions } from '../types';
import { defaultArchbishop, problems } from '../engine/archbishop';
import { DEFAULT_APPEARANCE } from '../data/vestments/options';
import ArchbishopCreator from './ArchbishopCreator';
import { SEES, seeById } from '../data/sees';
import { TITLES } from '../data/cathedral/options';
import { formatMoney } from '../engine/log';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Choosing the see: a preset, and your own names for the city and the old cathedral if you like. */
function SeeChooser({ value, onChange }: { value: { preset: string; city: string; proCathedral: string }; onChange: (v: { preset: string; city: string; proCathedral: string }) => void }) {
  const chosen = seeById(value.preset);
  const titles = [chosen.proCathedral, ...TITLES.map((t) => t.name).filter((t) => t !== chosen.proCathedral)];
  return (
    <div className="creator">
      <div className="creator-cards see-cards">
        {SEES.map((s) => {
          const ps = Object.values(s.parishes);
          const families = ps.reduce((n, p) => n + p.families, 0);
          const attending = Math.round(ps.reduce((n, p) => n + p.families * p.attendance, 0) / families);
          const langs = [...new Set(ps.map((p) => p.language).filter(Boolean))];
          return (
            <button key={s.id} className={`creator-card ${value.preset === s.id ? 'active' : ''}`} title={`${s.blurb} Gains: ${s.gain} Costs: ${s.cost}`}
              onClick={() => onChange({ preset: s.id, city: '', proCathedral: '' })}>
              <strong>Archdiocese of {s.city}</strong>
              <span className="muted">{s.region}</span>
              <span className="good">+ {s.gain}</span>
              <span className="bad">− {s.cost}</span>
              <span className="see-stats">
                {families.toLocaleString('en-US')} families · {attending}% at Mass · {formatMoney(s.treasury)} · faith {s.faith} · engagement {s.engagement}
                {langs.length ? ` · ${langs.join(', ')}` : ''}
              </span>
              <span className="muted">Matters most: {s.favors.join(', ')}</span>
            </button>
          );
        })}
      </div>
      <p className="small">{chosen.blurb}</p>
      <p className="muted small">
        Principal patron: {chosen.patron.title.replace(/, Principal Patron of the Archdiocese$/, '')} ({MONTHS[chosen.patron.month]} {chosen.patron.day}), kept as a Feast. Arms of the see: {chosen.arms.blazon}.
        The parishes: {Object.values(chosen.parishes).map((p) => p.name).join('; ')}.
      </p>
      <div className="creator-row">
        <label title="Leave empty to keep the see's own name.">Name the city yourself
          <input value={value.city} maxLength={30} placeholder={chosen.city} onChange={(e) => onChange({ ...value, city: e.target.value })} />
        </label>
        <label className="creator-select" title="The title of the old cathedral, the pro-cathedral until you build a new one.">Title of the pro-cathedral
          <select value={value.proCathedral || chosen.proCathedral} onChange={(e) => onChange({ ...value, proCathedral: e.target.value === chosen.proCathedral ? '' : e.target.value })}>
            {titles.map((t) => <option key={t} value={t}>Pro-Cathedral of {t}</option>)}
          </select>
        </label>
      </div>
      <p className="muted small">Archdiocese of {value.city.trim() || chosen.city} · Pro-Cathedral of {value.proCathedral || chosen.proCathedral}</p>
    </div>
  );
}

// Starting a new game: your Archbishop (5g) and the curia. The same creator sets up the Archbishop of an older save.

export default function NewGameDialog({ onStart, onCancel, testMode, setup, initialLook, fresh, successorTo, successorName, popeNote }: {
  onStart: (o: NewGameOptions) => void;
  onCancel: () => void;
  testMode?: boolean;
  /** An older save: set up the Archbishop only. */
  setup?: boolean;
  initialLook?: Partial<Appearance>;
  /** The very first game, not yet begun. */
  fresh?: boolean;
  /** 11c-11d: a new Archbishop for this archdiocese as it stands, after the one named. */
  successorTo?: string;
  /** His coadjutor, who succeeds him (c. 409 §1): the name to begin from. */
  successorName?: { given: string; surname: string };
  /** A fresh game in which your old Archbishop reigns as Pope. */
  popeNote?: string;
}) {
  const [curia, setCuria] = useState<'default' | 'empty' | 'nobody'>('default');
  const [see, setSee] = useState({ preset: 'port-saint-clare', city: '', proCathedral: '' });
  const full = (!setup || fresh) && !successorTo;
  const predecessor = successorTo?.replace(/^The /, 'the ').replace(/^His /, 'his ');
  const [abuse, setAbuse] = useState(true);
  const [redHat, setRedHat] = useState<CardinalSee | ''>('');
  const tradition = redHat || SEE_TRADITION[see.preset] || 'sometimes';
  // A successor is a different man: another name to begin from.
  const [archbishop, setArchbishop] = useState<Archbishop>(() => (successorTo ? { ...defaultArchbishop(), given: successorName?.given ?? 'Edward', surname: successorName?.surname ?? 'Hale' } : defaultArchbishop()));
  const [look, setLook] = useState<Appearance>({ ...DEFAULT_APPEARANCE.archbishop, ...initialLook });
  const issues = problems(archbishop);
  return (
    <div className="zoom-overlay" role="dialog" aria-modal="true">
      <div className="new-game wide">
        <h2>{successorTo ? 'Who succeeds him?' : fresh ? 'Who is the new Archbishop?' : setup ? 'Set up your Archbishop' : 'Start a new game'}</h2>
        <p className="muted">
          {successorTo
            ? `${successorName ? `Your coadjutor, ${successorName.given} ${successorName.surname}, succeeds ${predecessor} (c. 409 §1): make him your own.` : `The Holy Father names a new Archbishop to succeed ${predecessor}.`} The archdiocese is as he left it: its parishes, clergy, treasury, and laws.`
            : popeNote
            ? `${popeNote} Unsaved progress in the current game will be lost.`
            : fresh
            ? 'The Holy Father has named a new Archbishop, to be installed this week. Before you begin, choose who he is.'
            : setup
              ? 'Your game began before you could make the Archbishop your own. Choose who he is; this is asked once, and your game goes on as it was.'
              : 'Unsaved progress in the current game will be lost.'}
        </p>
        {full && (
          <fieldset>
            <legend>The archdiocese</legend>
            <SeeChooser value={see} onChange={(v) => { if (v.preset !== see.preset) setRedHat(''); setSee(v); }} />
            <div className="creator-row" title="Whether the Holy Father usually creates its archbishops cardinals. Never certain either way.">
              <label className="creator-select">The red hat
                <select value={tradition} onChange={(e) => setRedHat(e.target.value as CardinalSee)}>
                  {(Object.keys(CARDINAL_SEES) as CardinalSee[]).map((k) => <option key={k} value={k}>{CARDINAL_SEES[k].label}{k === SEE_TRADITION[see.preset] ? ' (this see’s own)' : ''}</option>)}
                </select>
              </label>
              <span className="muted small">{CARDINAL_SEES[tradition].about}</span>
            </div>
          </fieldset>
        )}
        <fieldset>
          <legend>Your Archbishop</legend>
          <ArchbishopCreator value={archbishop} look={look} onChange={setArchbishop} onLook={setLook} testMode={testMode} />
        </fieldset>
        {full && (
          <fieldset>
            <legend>Who is in office</legend>
            <label className={curia === 'default' ? 'active' : ''}>
              <input type="radio" name="curia" checked={curia === 'default'} onChange={() => setCuria('default')} />
              <span>
                <strong>The usual staff.</strong> A Vicar General, Judicial Vicar, Chancellor, Finance Officer, and Vocations Director
                already in office. The Moderator of the Curia is left open: the office is optional.
              </span>
            </label>
            <label className={curia === 'empty' ? 'active' : ''}>
              <input type="radio" name="curia" checked={curia === 'empty'} onChange={() => setCuria('empty')} />
              <span>
                <strong>Start empty.</strong> Every office of the curia vacant, for you to fill from the clergy and lay candidates. Until
                you do: one decision a week, cases sent to a neighboring tribunal, and higher expenses. The parishes keep their priests.
              </span>
            </label>
            <label className={curia === 'nobody' ? 'active' : ''}>
              <input type="radio" name="curia" checked={curia === 'nobody'} onChange={() => setCuria('nobody')} />
              <span>
                <strong>Nobody in office.</strong> Every church and every office vacant. Before the first week you place every pastor,
                vicar, and deacon and fill the curia yourself, from the archdiocese&rsquo;s clergy, priests offered to you, or men you create;
                or let the game fill what you leave.
              </span>
            </label>
          </fieldset>
        )}
        {full && (
          <fieldset>
            <legend>Hard subjects</legend>
            <label className={abuse ? 'active' : ''}>
              <input type="checkbox" checked={abuse} onChange={(e) => setAbuse(e.target.checked)} />
              <span>
                <strong>Include abuse allegations.</strong> Exceedingly rare. When one comes, it follows the real procedures (the US
                Charter and Essential Norms, Vos estis), soberly and never graphically; some prove false. Untick to leave them out.
              </span>
            </label>
          </fieldset>
        )}
        <div className="new-game-buttons">
          {issues.length > 0 && <span className="muted small">{issues.length === 1 ? 'One thing to settle above.' : `${issues.length} things to settle above.`}</span>}
          <button onClick={onCancel}>{setup ? 'Not now' : 'Cancel'}</button>
          <button className="primary" disabled={issues.length > 0} onClick={() => onStart(successorTo ? { archbishop, appearance: look, succession: true } : { curia: curia === 'nobody' ? 'empty' : curia, ...(curia === 'nobody' ? { staffing: 'choose' as const } : {}), abuse, archbishop, appearance: look, see: { preset: see.preset, city: see.city.trim() || undefined, proCathedral: see.proCathedral || undefined, cardinalSee: tradition } })}>
            {successorTo ? 'Install him' : fresh ? 'Begin' : setup ? 'This is who I am' : 'Start the new game'}
          </button>
        </div>
      </div>
    </div>
  );
}
