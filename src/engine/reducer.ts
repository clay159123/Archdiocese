import type { GameAction, GameState } from '../types';
import { createStartingState } from '../data/startingState';
import { advanceMonth } from './simulation';
import { applyAction } from './actions';

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'NEXT_MONTH':
      return advanceMonth(state);
    case 'TAKE_ACTION':
      return applyAction(state, action.action, action.parishId);
    case 'LOAD':
      return action.state;
    case 'NEW_GAME':
      return createStartingState();
  }
}
