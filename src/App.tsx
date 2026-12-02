import { useReducer, useState } from 'react';
import { gameReducer } from './engine/reducer';
import { createStartingState } from './data/startingState';
import { hasSave, loadGame, saveGame } from './storage';
import Header from './components/Header';
import ResourceBar from './components/ResourceBar';
import ParishList from './components/ParishList';
import ActionPanel from './components/ActionPanel';
import EventLog from './components/EventLog';

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, undefined, () => loadGame() ?? createStartingState());
  const [notice, setNotice] = useState<string | null>(null);

  const flash = (text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice(null), 2500);
  };

  return (
    <div className="app">
      <Header
        state={state}
        onSave={() => {
          saveGame(state);
          flash('Game saved.');
        }}
        onLoad={() => {
          const saved = loadGame();
          if (saved) {
            dispatch({ type: 'LOAD', state: saved });
            flash('Game loaded.');
          } else {
            flash('No saved game found.');
          }
        }}
        onNewGame={() => {
          if (window.confirm('Start a new game? Unsaved progress will be lost.')) {
            dispatch({ type: 'NEW_GAME' });
          }
        }}
        canLoad={hasSave()}
      />
      {notice && <div className="notice">{notice}</div>}
      <ResourceBar resources={state.resources} />
      <main className="layout">
        <section className="panel parishes">
          <h2>Parishes</h2>
          <ParishList parishes={state.parishes} />
        </section>
        <section className="panel actions">
          <ActionPanel state={state} dispatch={dispatch} />
        </section>
        <section className="panel log">
          <h2>Chancery Log</h2>
          <EventLog entries={state.log} />
        </section>
      </main>
    </div>
  );
}
