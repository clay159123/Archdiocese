import { useEffect, useRef, type Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import type { AnnounceGo } from '../engine/announce';

// A big moment, shown so it cannot be missed (and recorded in the Chancery Log as always).

export default function AnnouncementCard({ state, dispatch, onGo }: { state: GameState; dispatch: Dispatch<GameAction>; onGo: (g: AnnounceGo) => void }) {
  const a = (state.announcements ?? [])[0];
  const more = (state.announcements ?? []).length - 1;
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => { ok.current?.focus(); }, [a?.id]);
  if (!a || state.scene) return null;
  const close = () => dispatch({ type: 'ANNOUNCE', op: 'dismiss', id: a.id });
  return (
    <div className="zoom-overlay" role="dialog" aria-modal="true" aria-labelledby="announce-title" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
      <div className={`announcement tone-${a.tone ?? "plain"}`}>
        <div className="announcement-mark">{a.tone === 'bad' ? '✠' : '✦'}</div>
        <h2 id="announce-title">{a.title}</h2>
        <p>{a.text}</p>
        <div className="announcement-buttons">
          {a.go && (
            <button className="primary" onClick={() => { close(); if (a.go === 'rite') dispatch({ type: 'SCENE', op: 'start', kind: 'rites' }); else if (a.go === 'rome-scene') dispatch({ type: 'SCENE', op: 'start', kind: 'rome' }); else onGo(a.go!); }}>
              {a.goLabel ?? 'Go there'}
            </button>
          )}
          <button ref={ok} onClick={close}>{more > 0 ? `Continue (${more} more)` : 'Continue'}</button>
        </div>
        <label className="muted small announcement-off">
          <input type="checkbox" onChange={(e) => e.target.checked && dispatch({ type: 'ANNOUNCE', op: 'off' })} /> Don’t show these; the Chancery Log is enough (turn back on under “How your duties are handled”)
        </label>
      </div>
    </div>
  );
}
