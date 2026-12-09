import { setTomb } from './tomb';
import { askCoadjutor } from './resignation';
import { announceChanges } from './announce';
import { succeed } from './succession';
import { answerElection, castBallot, takeItsCourse, takeName, takeOath } from './conclave';
import { dismissAnnouncement } from './announce';
import { endAgreement, inviteActive } from './active';
import { invite } from './religious';
import './rites';
import './confession';
import { letChancellorDraft, queueDoc, setSeal } from './letters';
import { holderName, holderOf } from './curia';
import { OFFICES } from '../data/clergy/curia';
import { titleOf } from './clergy';
import { lawDef } from '../data/laws';
import { chooseInScene, closeScene, setDutyMode, startScene } from './scenes';
import { callSynod, decreeLaw, dissolveSynod, promulgate, setAgenda } from './synod';
import { closeSchool, hireDirector, openSchool, setLever, setTuition, type Tuition } from './institutions';
import { buildChurch, decreeMerger, foundParish, setAssessment } from './parishes';
import { setCare } from './parishCare';
import { addMember, holdElection, removeMember, setPastoral } from './councils';
import { createCleric, fillTheRest, finishSetup, setPost } from './staffingSetup';
import type { GameAction, GameState } from '../types';
import { createStartingState } from '../data/startingState';
import { advance } from './simulation';
import { applyAction } from './actions';
import { applyPreset, applyPresetScoped, clearOverride, commission, copyDesign, deliverOne, orderSet, rushOrder, setAppearance, setDesign } from './vestmentDesign';
import { addLog, formatMoney } from './log';
import { breakGround, decide, launchCampaign, petitionBasilica, reopenDesign, requestDecree, scheduleDedication, seekConsents, takeLoan, testSkip, transferToFund } from './cathedralProject';
import { endow, setLife, setShopDesign, toggleShop } from './cathedralLife';
import { startAddition, translateArchbishops } from './cathedralGrowth';
import { ADDITIONS } from '../data/cathedral/additions';
import { setClericAppearance } from './clergy';
import { clearMine, setParishDesign } from './vestmentDesign';
import { cancelMove, decideMove, planMove, reassignNow } from './assignments';
import { appoint } from './curia';
import { toggleProgram } from './vocations';
import { acceptApplicant, ordainNow, refuseApplicant, setOrdination, setSeminarianAppearance } from './seminary';
import { decideRetirement, petitionMonsignor, toggleBishopList } from './honors';
import { setCathedral } from './cathedral';
import { setArchbishop } from './archbishop';
import { decideEvent, testEvent } from './events';
import { setDelegation } from './delegation';
import { authorizeAt, endSite, inviteSociety, setDelegate } from './latinMass';
import { accept as acceptDeacon, decline as declineDeacon, openProgram, setDirector, toggleWives } from './diaconate';
import { found as foundSeminary, removeStaff, sendToRome, setDesign as setOwnDesign, setStaff } from './ownSeminary';
import './calendarEvents';
import './crisisEvents';
import './adminCrises';
import './doctrineCrises';
import './formation';
import './diaconate';
import './latinMass';
import './routineEvents';
import './abuseEvents';
import { announceCollection, decideMatter, setPay, testMatter, transferToPensions } from './clergyLife';

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'ADVANCE':
      // Not before the churches are staffed; not after the game has ended, nor while the conclave awaits your answer.
      if (state.staffingSetup || state.ended || state.rome?.vacancy?.conclave?.asked || state.rome?.vacancy?.conclave?.accepted) return state;
      // A scene left unfinished is set aside when the week turns.
      return advance(state.scene ? closeScene(state) : state, action.mode);
    case 'TAKE_ACTION':
      return applyAction(state, action.action, action.parishId);
    case 'LOAD':
      return action.state;
    case 'SET_DESIGN':
      return setDesign(state, action.order, action.color, action.tier, action.key, action.value, action.scope);
    case 'CLEAR_OVERRIDE':
      return clearOverride(state, action.order, action.color, action.tier, action.key, action.level);
    case 'APPLY_PRESET':
      return action.scope && action.order && action.color && action.tier
        ? applyPresetScoped(state, action.preset, action.scope, action.order, action.color, action.tier)
        : applyPreset(state, action.preset);
    case 'TEST_ADD_FUNDS':
      return addLog(
        { ...state, resources: { ...state.resources, treasury: state.resources.treasury + action.amount } },
        `Test mode: added ${formatMoney(action.amount)} to the treasury.`,
      );
    case 'TEST_SET_FUNDS':
      return addLog(
        { ...state, resources: { ...state.resources, treasury: Math.round(action.amount) } },
        `Test mode: the treasury set to ${formatMoney(Math.round(action.amount))}.`,
      );
    case 'RUSH_ORDER':
      return rushOrder(state, action.item, action.order, action.color, action.tier);
    case 'ORDER_SET':
      return orderSet(state, action.color, action.tier, action.pieces, action.rush);
    case 'DELIVER_NOW':
      return deliverOne(state, action.id, true);
    case 'SET_PARISH_DESIGN':
      return setParishDesign(state, action.color, action.key, action.value);
    case 'CLEAR_MINE':
      return clearMine(state, action.tier, action.key);
    case 'SET_DEACON_KIND':
      return { ...state, designs: { ...state.designs, deaconKind: action.kind } };
    case 'SET_CATHEDRAL':
      return setCathedral(state, action.key, action.value);
    case 'SET_ARMS':
      // The motto is his too.
      return {
        ...state,
        arms: { ...state.arms, ...action.arms },
        archbishop: action.arms.motto !== undefined && state.archbishop ? { ...state.archbishop, motto: action.arms.motto } : state.archbishop,
      };
    case 'SET_APPEARANCE':
      return setAppearance(state, action.order, action.key, action.value);
    case 'COPY_DESIGN':
      return copyDesign(state, action.order, action.color, action.tier, action.to);
    case 'COMMISSION':
      return commission(state, action.item, action.order, action.color, action.tier);
    case 'CATHEDRAL_PROJECT':
      return cathedralProject(state, action.op, action.value ?? 0, action.tithe ?? false);
    case 'SET_SHOP_DESIGN':
      return setShopDesign(state, action.item, action.key, action.value);
    case 'SET_CATHEDRAL_LIFE':
      return action.key === 'shop' ? toggleShop(state, action.value) : setLife(state, action.key, action.value);
    case 'SET_SEMINARIAN_APPEARANCE':
      return setSeminarianAppearance(state, action.id, action.key, action.value);
    case 'SET_CLERIC_APPEARANCE':
      return setClericAppearance(state, action.id, action.key, action.value);
    case 'PERSONNEL':
      switch (action.op) {
        case 'accept': return decideMove(state, action.id ?? '', true);
        case 'decline': return decideMove(state, action.id ?? '', false);
        case 'plan': return planMove(state, action.clericId ?? '', action.parishId, action.role ?? 'vicar');
        case 'cancel': return cancelMove(state, action.id ?? '');
        case 'now': return reassignNow(state, action.clericId ?? '', action.parishId, action.role ?? 'vicar');
        default: return state;
      }
    case 'COUNCIL':
      if (action.op === 'pastoral') return setPastoral(state, !!action.on);
      if (action.op === 'elect') return holdElection(state);
      if (!action.body || !action.id) return state;
      return action.op === 'add' ? addMember(state, action.body, action.id) : removeMember(state, action.body, action.id);
    case 'SCENE':
      switch (action.op) {
        case 'start': return action.kind ? startScene(state, action.kind, action.target) : state;
        case 'choose': return chooseInScene(state, action.index ?? 0);
        case 'close': return closeScene(state);
        case 'mode': return action.kind && action.mode ? setDutyMode(state, action.kind, action.mode) : state;
      }
      return state;
    case 'SYNOD':
      switch (action.op) {
        case 'call': return callSynod(state);
        case 'agenda': return setAgenda(state, action.agenda ?? []);
        case 'sign': {
          const next = promulgate(state, action.signed ?? []);
          const enacted = (state.synod?.agenda ?? []).filter((a) => (action.signed ?? []).includes(a.law)).map((a) => lawDef(a.law)?.title.toLowerCase() ?? a.law);
          return next !== state && enacted.length ? queueDoc(next, 'synod', 'Promulgation of the synodal decrees', { laws: enacted.join('; ') }) : next;
        }
        case 'dissolve': return dissolveSynod(state);
        case 'decree': return action.law && action.option ? decreeLaw(state, action.law, action.option) : state;
      }
      return state;
    case 'INSTITUTIONS':
      switch (action.op) {
        case 'hire': return action.agency ? hireDirector(state, action.agency, action.id ?? null) : state;
        case 'lever': return action.key ? setLever(state, action.key, action.value ?? '') : state;
        case 'tuition': return setTuition(state, action.parishId ?? '', (action.value ?? 'standard') as Tuition);
        case 'open': return openSchool(state, action.parishId ?? '');
        case 'close': return closeSchool(state, action.parishId ?? '');
      }
      return state;
    case 'PARISHES':
      switch (action.op) {
        case 'assessment': return setAssessment(state, action.value ?? 8);
        case 'found': {
          if (!action.spec) return state;
          const next = foundParish(state, action.spec);
          if (next === state) return next;
          const born = next.parishes[next.parishes.length - 1];
          const pastor = next.clergy.find((c) => c.id === action.spec!.pastor);
          return queueDoc(next, 'founding', `Decree of erection: ${born.name}`, { name: born.name, pastor: pastor ? titleOf(pastor) : 'its pastor', where: `near ${state.parishes.find((p) => p.id === action.spec!.from)?.name ?? 'the city'}` });
        }
        case 'merge': {
          const next = decreeMerger(state, action.from ?? '', action.into ?? '');
          if (next === state) return next;
          const from = state.parishes.find((p) => p.id === action.from)?.name ?? 'the parish';
          const into = state.parishes.find((p) => p.id === action.into)?.name ?? 'the parish';
          return queueDoc(next, 'merger', `Decree of merger: ${from} into ${into}`, { from, into });
        }
        case 'build': return buildChurch(state, action.parishId ?? '');
        case 'care': return setCare(state, action.care ?? {});
      }
      return state;
    case 'STAFFING':
      if (!state.staffingSetup) return state;
      switch (action.op) {
        case 'post': return setPost(state, action.clericId ?? '', action.parishId, action.role ?? 'none');
        case 'create': return action.spec ? createCleric(state, action.spec) : state;
        case 'fill': return fillTheRest(state);
        case 'finish': return finishSetup(state);
      }
      return state;
    case 'APPOINT': {
      const next = appoint(state, action.office, action.id);
      if (next === state || !action.id) return next;
      // Put in writing (12b).
      const h = holderOf(next, action.office);
      const label = OFFICES.find((o) => o.id === action.office)?.label ?? 'an office';
      return queueDoc(next, 'appointment', `Decree of appointment: ${h ? holderName(h) : 'N.'}, ${label}`, { name: h ? holderName(h) : 'N.', office: label });
    }
    case 'TOMB':
      return setTomb(state, action.who, action.design);
    case 'RESIGN':
      return askCoadjutor(state);
    case 'CONCLAVE':
      switch (action.op) {
        case 'oath': return takeOath(state);
        case 'vote': return announceChanges(state, castBallot(state, action.id));
        case 'course': return announceChanges(state, takeItsCourse(state));
        case 'accept': return answerElection(state, true);
        case 'refuse': return answerElection(state, false);
        case 'name': return takeName(state, action.index ?? 0);
      }
      return state;
    case 'ANNOUNCE':
      if (action.op === 'off') return { ...state, announceOff: true, announcements: [] };
      if (action.op === 'on') return { ...state, announceOff: false };
      return dismissAnnouncement(state, action.op === 'dismiss' ? action.id : undefined);
    case 'ACTIVE':
      if (action.op === 'end') return action.work ? endAgreement(state, action.work) : state;
      return action.order ? inviteActive(state, action.order, action.parishId) : state;
    case 'RELIGIOUS':
      return invite(state, action.order, action.site);
    case 'SEAL':
      return setSeal(state, action.patch);
    case 'DOCUMENT':
      return letChancellorDraft(state, action.id);
    case 'SEMINARY':
      switch (action.op) {
        case 'accept': return acceptApplicant(state, action.id ?? '', action.seminary ?? 'kenrick');
        case 'wait': return refuseApplicant(state, action.id ?? '', true);
        case 'decline': return refuseApplicant(state, action.id ?? '', false);
        case 'date': return setOrdination(state, action.date);
        case 'motto': return setOrdination(state, undefined, action.motto);
        case 'ordain-now': return ordainNow(state);
        case 'program': return toggleProgram(state, action.id ?? '');
        default: return state;
      }
    case 'SET_ARCHBISHOP':
      return setArchbishop(state, action.archbishop, action.mode, action.appearance);
    case 'SET_DELEGATION':
      return setDelegation(state, action.key as Parameters<typeof setDelegation>[1], action.value);
    case 'OWN_SEMINARY':
      switch (action.op) {
        case 'design': return setOwnDesign(state, action.key ?? '', action.value ?? '');
        case 'found': return foundSeminary(state, action.key as 'propaedeutic' | 'college' | 'major', action.shared);
        case 'staff': return setStaff(state, action.key as 'rector' | 'spiritual' | 'faculty', action.id ?? '');
        case 'unstaff': return removeStaff(state, action.id ?? '');
        case 'rome': return sendToRome(state, action.id ?? '', action.value ?? '');
        default: return state;
      }
    case 'DIACONATE':
      switch (action.op) {
        case 'open': return openProgram(state);
        case 'director': return setDirector(state, action.id ?? '');
        case 'wives': return toggleWives(state);
        case 'accept': return acceptDeacon(state, action.id ?? '');
        case 'decline': return declineDeacon(state, action.id ?? '');
        default: return state;
      }
    case 'LATIN_MASS':
      switch (action.op) {
        case 'authorize': return authorizeAt(state, action.place ?? '');
        case 'invite': return inviteSociety(state, action.society ?? 'fssp', action.place ?? '');
        case 'delegate': return setDelegate(state, action.site ?? '', action.priest ?? '');
        case 'end': return endSite(state, action.site ?? '');
        default: return state;
      }
    case 'EVENT':
      return decideEvent(state, action.id, action.choice);
    case 'TEST_EVENT':
      return testEvent(state, action.kind);
    case 'MATTER':
      return decideMatter(state, action.id, action.choice);
    case 'TEST_MATTER':
      return testMatter(state, action.kind, action.id);
    case 'SET_PAY':
      return setPay(state, action.key, action.value);
    case 'PENSION_FUND':
      return action.op === 'collection' ? announceCollection(state) : transferToPensions(state, action.amount ?? 0);
    case 'RETIREMENT':
      return decideRetirement(state, action.id, action.choice);
    case 'PETITION_MONSIGNOR':
      return petitionMonsignor(state, action.id);
    case 'BISHOP_LIST':
      return toggleBishopList(state, action.id);
    case 'NEW_GAME':
    {
      if (action.options?.succession) return succeed(state, action.options);
      let s = createStartingState(Date.now(), action.options);
      if (action.options?.archbishop) s = setArchbishop(s, action.options.archbishop, 'new', action.options.appearance);
      // Your old Archbishop reigns, newly elected, as the new game begins.
      if (action.options?.pope) s = { ...s, rome: { nextConsistory: s.weekStart + 40 * 7, pope: { ...action.options.pope, elected: s.weekStart - 7 } } };
      return s;
    }
  }
}

function cathedralProject(state: GameState, op: string, value: number, tithe: boolean): GameState {
  switch (op) {
    case 'consents': return seekConsents(state);
    case 'reopen': return reopenDesign(state);
    case 'campaign': return launchCampaign(state, tithe);
    case 'ground': return breakGround(state);
    case 'loan': return takeLoan(state, value);
    case 'transfer': return transferToFund(state, value);
    case 'decide': return decide(state, value);
    case 'test-skip': return testSkip(state);
    case 'decree': return requestDecree(state);
    case 'schedule': return scheduleDedication(state, value);
    case 'parish-status': return state.cathedral.stage === 'dedicated' ? state : { ...state, cathedral: { ...state.cathedral, notParish: value === 1 } };
    case 'basilica': return petitionBasilica(state);
    case 'endow': return endow(state, value);
    case 'translate': return translateArchbishops(state);
    case 'add': return startAddition(state, ADDITIONS[value]?.id ?? '');
    default: return state;
  }
}
