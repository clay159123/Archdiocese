// The kinds of event that are crises (6b-6d), kept apart so the pop-ups can ask without importing the crises.
export const CRISIS_KINDS = new Set<string>();
export const isCrisis = (kind: string) => CRISIS_KINDS.has(kind);
