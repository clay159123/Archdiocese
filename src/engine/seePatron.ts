import type { GameState } from '../types';
import { DEFAULT_PATRON, type SeePatron } from '../data/sees';

/** The principal patron of your see (5g-2): Saint Clare in Port Saint Clare and older saves. */
export function seePatron(state: GameState): SeePatron {
  const p = state.see?.patron;
  if (!p || !p.saint) return DEFAULT_PATRON;
  return { ...DEFAULT_PATRON, female: undefined, ...p } as SeePatron;
}

/** An option's label, with the see's patron in place of Saint Clare (the shop's and the bell's 'clare' options). */
export function patronLabel(id: string, label: string, state: GameState, key?: string): string {
  if (id !== 'clare') return label;
  const p = seePatron(state);
  if (key === 'bellName') return p.bell;
  if (key === 'center') return `${p.saint}, ${p.female ? 'patroness' : 'patron'}`;
  return p.saint;
}
