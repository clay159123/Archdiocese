import type { GameAction, GameState } from '../types';
import { createStartingState } from '../data/startingState';
import { advance } from './simulation';
import { applyAction } from './actions';
import { commission, setDesign } from './vestmentDesign';

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'ADVANCE':
      return advance(state, action.mode);
    case 'TAKE_ACTION':
      return applyAction(state, action.action, action.parishId);
    case 'LOAD':
      return action.state;
    case 'SET_DESIGN':
      return setDesign(state, action.key, action.value);
    case 'COMMISSION':
      return commission(state, action.item, action.color);
    case 'NEW_GAME':
      return createStartingState();
  }
}
