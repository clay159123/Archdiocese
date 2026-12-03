import type { GameAction, GameState } from '../types';
import { createStartingState } from '../data/startingState';
import { advance } from './simulation';
import { applyAction } from './actions';
import { commission, copyDesign, setAppearance, setDesign } from './vestmentDesign';

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'ADVANCE':
      return advance(state, action.mode);
    case 'TAKE_ACTION':
      return applyAction(state, action.action, action.parishId);
    case 'LOAD':
      return action.state;
    case 'SET_DESIGN':
      return setDesign(state, action.order, action.color, action.key, action.value);
    case 'SET_ARMS':
      return { ...state, arms: { ...state.arms, ...action.arms } };
    case 'SET_APPEARANCE':
      return setAppearance(state, action.order, action.key, action.value);
    case 'COPY_DESIGN':
      return copyDesign(state, action.order, action.color, action.to);
    case 'COMMISSION':
      return commission(state, action.item, action.order, action.color);
    case 'NEW_GAME':
      return createStartingState();
  }
}
