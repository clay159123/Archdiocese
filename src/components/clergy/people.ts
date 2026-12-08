import { createContext, useContext } from 'react';

// Opening a person's personnel card from anywhere in the game.

export type PersonRef =
  | { kind: 'cleric'; id: string }
  | { kind: 'seminarian'; id: string }
  | { kind: 'applicant'; id: string }
  | { kind: 'lay'; id: string }
  | { kind: 'archbishop'; id?: string };

export const OpenPerson = createContext<(p: PersonRef) => void>(() => {});
export const useOpenPerson = () => useContext(OpenPerson);
