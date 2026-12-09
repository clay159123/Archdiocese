import type { GameState } from '../types';

// The reigning Pope's leaning (11c), read by the systems it touches; imports nothing of the game.
export const popeLeaning = (s: GameState) => s.rome?.pope?.leaning;
