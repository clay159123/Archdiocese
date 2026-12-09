import { useReducer, useState } from 'react';
import { gameReducer } from './engine/reducer';
import { createStartingState } from './data/startingState';
import { hasSave, loadGame, saveGame } from './storage';
import Header from './components/Header';
import ResourceBar from './components/ResourceBar';
import ParishList from './components/ParishList';
import ParishesPanel from './components/ParishesPanel';
import InstitutionsPanel from './components/InstitutionsPanel';
import ProvincePanel from './components/ProvincePanel';
import SynodPanel from './components/SynodPanel';
import ReligiousPanel from './components/ReligiousPanel';
import RomePanel from './components/RomePanel';
import AnnouncementCard from './components/AnnouncementCard';
import ConclaveView from './components/ConclaveView';
import Epilogue from './components/Epilogue';
import TombsPanel from './components/TombsPanel';
import ActionPanel from './components/ActionPanel';
import EventLog from './components/EventLog';
import CalendarPanel from './components/CalendarPanel';
import VestmentsPanel from './components/VestmentsPanel';
import CoatOfArmsPanel from './components/CoatOfArmsPanel';
import { syncCalendar } from './engine/cathedralProject';
import ClergyPanel from './components/clergy/ClergyPanel';
import NewGameDialog from './components/NewGameDialog';
import StaffingSetup from './components/StaffingSetup';
import PersonnelCard from './components/clergy/PersonnelCard';
import { OpenPerson, type PersonRef } from './components/clergy/people';
import CathedralPanel from './components/cathedral/CathedralPanel';
import AgendaPanel from './components/AgendaPanel';
import LatinMassPanel from './components/LatinMassPanel';
import DelegationPanel from './components/DelegationPanel';
import DutiesPanel from './components/DutiesPanel';
import SeminaryPanel from './components/seminary/SeminaryPanel';

/** Test mode is a setting of this browser, not part of the saved game. */
const TEST_MODE_KEY = 'archdiocese-test-mode';

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, undefined, () => loadGame() ?? createStartingState());
  const [notice, setNotice] = useState<string | null>(null);
  const [newGame, setNewGame] = useState(false);
  /** After a game ends: succeed him here, or begin afresh with him as Pope (11c-11d). */
  const [after, setAfter] = useState<'succeed' | 'afresh' | null>(null);
  const [epilogueHidden, setEpilogueHidden] = useState(false);
  const [conclaveHidden, setConclaveHidden] = useState(false);
  const [calView, setCalView] = useState<'calendar' | 'latin'>('calendar');
  const [dioView, setDioView] = useState<'parishes' | 'institutions' | 'province' | 'synod' | 'religious' | 'rome'>('parishes');
  // An older save, or the very first game, without an Archbishop of your own: asked once (5g).
  const [setupLater, setSetupLater] = useState(false);
  const fresh = state.log.length === 1 && state.log[0].id === 0;
  // A personnel card open over the game.
  const [person, setPerson] = useState<PersonRef | null>(null);
  // The calendar follows the game: the anniversary of the new cathedral's dedication, once there is one.
  syncCalendar(state);
  const [testMode, setTestMode] = useState(() => localStorage.getItem(TEST_MODE_KEY) === '1');
  const toggleTestMode = () => {
    setTestMode((on) => {
      localStorage.setItem(TEST_MODE_KEY, on ? '0' : '1');
      return !on;
    });
  };
  const [tab, setTab] = useState<'dashboard' | 'clergy' | 'seminary' | 'calendar' | 'vestments' | 'arms' | 'cathedral'>('dashboard');

  const flash = (text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice(null), 2500);
  };

  return (
    <OpenPerson.Provider value={setPerson}>
    <div className="app">
      {person && <PersonnelCard person={person} state={state} dispatch={dispatch} onClose={() => setPerson(null)} />}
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
        onNewGame={() => setNewGame(true)}
        canLoad={hasSave()}
        testMode={testMode}
        onToggleTestMode={toggleTestMode}
      />
      {testMode && <div className="test-banner">Test mode: type any amount into the treasury; vestment orders can be rushed.</div>}
      {notice && <div className="notice">{notice}</div>}
      {!state.archbishop && !newGame && !setupLater && (
        <NewGameDialog
          setup
          fresh={fresh}
          testMode={testMode}
          initialLook={state.designs.appearance?.archbishop}
          onCancel={() => setSetupLater(true)}
          onStart={(o) => {
            // The very first game begins anew in the see you chose; an older save keeps its own.
            if (fresh) dispatch({ type: 'NEW_GAME', options: o });
            else if (o.archbishop) dispatch({ type: 'SET_ARCHBISHOP', archbishop: o.archbishop, appearance: o.appearance, mode: 'setup' });
          }}
        />
      )}
      {newGame && (
        <NewGameDialog
          testMode={testMode}
          onCancel={() => setNewGame(false)}
          onStart={(options) => {
            setNewGame(false);
            dispatch({ type: 'NEW_GAME', options });
            flash('A new game has begun.');
          }}
        />
      )}
      {after && state.ended && (
        <NewGameDialog
          testMode={testMode}
          successorName={after === 'succeed' && state.myResignation?.coadjutor?.here ? state.myResignation.coadjutor : undefined}
          successorTo={after === 'succeed' ? (state.ended.kind === 'pope' ? `${state.ended.formerly}, now ${state.ended.title}` : state.ended.formerly) : undefined}
          popeNote={after === 'afresh' && state.ended.kind === 'pope' ? `In the new game, ${state.ended.title} (formerly ${state.ended.formerly}) reigns in Rome.` : undefined}
          onCancel={() => setAfter(null)}
          onStart={(options) => {
            const pope = state.ended?.kind === 'pope' ? state.rome?.pope : undefined;
            setAfter(null);
            setEpilogueHidden(false);
            dispatch({ type: 'NEW_GAME', options: after === 'afresh' ? { ...options, pope } : options });
            flash(after === 'succeed' ? 'Your successor is installed.' : 'A new game has begun.');
          }}
        />
      )}
      {state.ended && !after && !newGame && !epilogueHidden && (
        <Epilogue state={state} onSucceed={() => setAfter('succeed')} onAfresh={() => setAfter('afresh')} onLook={() => setEpilogueHidden(true)} />
      )}
      {state.ended && epilogueHidden && (
        <button className="cath-alert" onClick={() => setEpilogueHidden(false)}>✠ This game has ended: {state.ended.title}. Read the chronicle, and begin the next</button>
      )}
      {!state.ended && state.rome?.vacancy?.conclave && state.rome.vacancy.elector && !conclaveHidden && !newGame && !(state.announcements ?? []).length && (
        <ConclaveView state={state} dispatch={dispatch} onHide={() => setConclaveHidden(true)} />
      )}
      {!state.ended && state.rome?.vacancy?.conclave && state.rome.vacancy.elector && conclaveHidden && (
        <button className="cath-alert" onClick={() => setConclaveHidden(false)}>⚑ The conclave waits: return to the Sistine Chapel</button>
      )}
      {state.staffingSetup && state.archbishop && !newGame && <StaffingSetup state={state} dispatch={dispatch} />}
      {!newGame && !state.staffingSetup && !state.ended && (
        <AnnouncementCard state={state} dispatch={dispatch} onGo={(g) => {
          if (g === 'vestments' || g === 'arms') { setTab(g); return; }
          if (g === 'conclave') { setConclaveHidden(false); return; }
          setTab('dashboard');
          if (g === 'rome' || g === 'religious' || g === 'parishes' || g === 'synod') setDioView(g);
        }} />
      )}
      <ResourceBar
        resources={state.resources}
        report={state.lastReport}
        onSetTreasury={testMode ? (amount) => dispatch({ type: 'TEST_SET_FUNDS', amount }) : undefined}
      />
      {(state.events ?? []).length > 0 && tab !== 'dashboard' && (
        <button className="cath-alert" onClick={() => setTab('dashboard')}>
          ⚑ {state.events!.length === 1 ? 'An item on your agenda needs' : `${state.events!.length} items on your agenda need`} your decision
        </button>
      )}
      {(state.matters ?? []).length > 0 && tab !== 'clergy' && (
        <button className="cath-alert" onClick={() => setTab('clergy')}>
          ⚑ {state.matters!.length === 1 ? 'A matter concerning one of your clergy needs' : `${state.matters!.length} matters concerning your clergy need`} your decision
        </button>
      )}
      {state.cathedral.decision && tab !== 'cathedral' && (
        <button className="cath-alert" onClick={() => setTab('cathedral')}>⚑ The cathedral project needs your decision</button>
      )}
      <nav className="tabs">
        <button className={tab === 'dashboard' ? 'active' : ''} onClick={() => setTab('dashboard')}>Archdiocese</button>
        <button className={tab === 'clergy' ? 'active' : ''} onClick={() => setTab('clergy')}>Clergy</button>
        <button className={tab === 'seminary' ? 'active' : ''} onClick={() => setTab('seminary')}>Seminary{state.seminary?.applicants.length ? ' ●' : ''}</button>
        <button className={tab === 'calendar' ? 'active' : ''} onClick={() => setTab('calendar')}>Liturgical Calendar</button>
        <button className={tab === 'vestments' ? 'active' : ''} onClick={() => setTab('vestments')}>Vestments</button>
        <button className={tab === 'cathedral' ? 'active' : ''} onClick={() => setTab('cathedral')}>Cathedral</button>
        <button className={tab === 'arms' ? 'active' : ''} onClick={() => setTab('arms')}>Coat of Arms</button>
      </nav>
      {tab === 'vestments' && (
        <section className="panel">
          <VestmentsPanel state={state} dispatch={dispatch} testMode={testMode} />
        </section>
      )}
      {tab === 'cathedral' && (
        <section className="panel">
          <CathedralPanel state={state} dispatch={dispatch} testMode={testMode} />
          <TombsPanel state={state} dispatch={dispatch} />
        </section>
      )}
      {tab === 'clergy' && (
        <section className="panel">
          <ClergyPanel state={state} dispatch={dispatch} testMode={testMode} />
        </section>
      )}
      {tab === 'seminary' && (
        <section className="panel">
          <SeminaryPanel state={state} dispatch={dispatch} testMode={testMode} />
        </section>
      )}
      {tab === 'arms' && (
        <section className="panel">
          <CoatOfArmsPanel state={state} dispatch={dispatch} />
        </section>
      )}
      {tab === 'calendar' && (
        <section className="panel">
          <div className="cath-views">
            <button className={calView === 'calendar' ? 'active' : ''} onClick={() => setCalView('calendar')}>The calendar</button>
            <button className={calView === 'latin' ? 'active' : ''} onClick={() => setCalView('latin')}>The Mass of 1962</button>
          </div>
          {calView === 'latin' ? <LatinMassPanel state={state} dispatch={dispatch} /> : <CalendarPanel weekStart={state.weekStart} />}
        </section>
      )}
      <main className="layout" hidden={tab !== 'dashboard'}>
        <section className="panel parishes">
          <h2>The archdiocese</h2>
          <div className="cath-views">
            {([['parishes', 'Parishes'], ['institutions', 'Institutions'], ['province', 'Province'], ['synod', 'Synod and laws'], ['religious', 'Religious life'], ['rome', 'Rome']] as const).map(([k, label]) => (
              <button key={k} className={dioView === k ? 'active' : ''} onClick={() => setDioView(k)}>{label}</button>
            ))}
          </div>
          {dioView === 'parishes' && (
            <>
              <ParishList parishes={state.parishes} clergy={state.clergy} giving={state.see?.giving} />
              <ParishesPanel state={state} dispatch={dispatch} />
            </>
          )}
          {dioView === 'institutions' && <InstitutionsPanel state={state} dispatch={dispatch} />}
          {dioView === 'province' && <ProvincePanel state={state} />}
          {dioView === 'synod' && <SynodPanel state={state} dispatch={dispatch} />}
          {dioView === 'religious' && <ReligiousPanel state={state} dispatch={dispatch} />}
          {dioView === 'rome' && <RomePanel state={state} dispatch={dispatch} />}
        </section>
        <section className="panel actions">
          <AgendaPanel state={state} dispatch={dispatch} testMode={testMode} />
          <DutiesPanel state={state} dispatch={dispatch} />
          <DelegationPanel state={state} dispatch={dispatch} />
          <ActionPanel state={state} dispatch={dispatch} testMode={testMode} onGo={(w) => setTab(w)} />
        </section>
        <section className="panel log">
          <h2>Chancery Log</h2>
          <EventLog entries={state.log} />
        </section>
      </main>
    </div>
    </OpenPerson.Provider>
  );
}
