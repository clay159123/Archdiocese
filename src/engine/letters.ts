import { cardinalTitleLine, signedName } from './cardinal';
import { activeWeek } from './activeFx';
import type { GameState } from '../types';
import { registerDuty, dutyMode, practise, type Scene, type SceneNode } from './scenes';
import { addLog, clamp } from './log';
import { toYMD, MONTH_NAMES } from './calendar/dates';
import { holderName, holderOf } from './curia';
import { liturgicalDay } from './calendar';

// 12b: letters, decrees, and the seal. Your acts (an appointment, a new or merged parish, synodal decrees) are put in
// writing: a singular decree is issued in writing with at least a summary of its reasons (c. 37, 51), and acts of the
// curia with juridic effect are signed by the Ordinary and, for validity, countersigned by the Chancellor or a notary
// (c. 474). You draw them up yourself, or the Chancellor prepares them for your signature. Pastoral letters, for
// Advent, Lent, or when the moment calls for one, are yours to write.

export type DocKind = 'appointment' | 'merger' | 'founding' | 'synod' | 'foundation';
export interface PendingDoc { id: string; kind: DocKind; title: string; week: number; data: Record<string, string> }
export interface ArchivedDoc { title: string; week: number; text: string[]; quality: number; by: 'you' | 'chancellor' }
export interface Seal { shape: 'vesica' | 'round'; center: 'arms' | 'patron' | 'lamb' | 'chi-rho'; legend: string; border: 'single' | 'double' | 'beaded'; wax: 'red' | 'black' | 'green' }

export const docsOf = (s: GameState) => s.documents ?? { pending: [], archive: [] };
const IMPORTANT: DocKind[] = ['merger', 'founding', 'synod'];

/** The legend of the seal, in Latin capitals (V for U). */
export function defaultLegend(s: GameState): string {
  const a = s.archbishop;
  const see = s.archdioceseName.replace(/^Archdiocese of /, '');
  const name = a ? `${a.given} ${a.surname}` : 'N.';
  if (a?.cardinal) return `SIGILLVM · ${name} · S·R·E· CARDINALIS · ARCHIEPISCOPI · ${see}`.toUpperCase().replace(/U/g, 'V');
  return `SIGILLVM · ${name} · ARCHIEPISCOPI · ${see}`.toUpperCase().replace(/U/g, 'V');
}
export const sealOf = (s: GameState): Seal => ({ shape: 'vesica', center: 'arms', border: 'double', wax: 'red', legend: defaultLegend(s), ...s.seal });
export const setSeal = (s: GameState, patch: Partial<Seal>): GameState => ({ ...s, seal: { ...sealOf(s), ...patch } });

/** Queues an act to be put in writing; by your settings it is drawn up by you, or by the Chancellor at once. */
export function queueDoc(s: GameState, kind: DocKind, title: string, data: Record<string, string> = {}): GameState {
  if (!s.archbishop) return s;
  const doc: PendingDoc = { id: `${kind}-${s.weekStart}-${docsOf(s).pending.length}-${docsOf(s).archive.length}`, kind, title, week: s.weekStart, data };
  const mode = dutyMode(s, 'letters');
  if (mode === 'auto' || (mode === 'important' && !IMPORTANT.includes(kind))) return chancellorDrafts(s, doc);
  return { ...s, documents: { ...docsOf(s), pending: [...docsOf(s).pending, doc] } };
}

function datedLine(s: GameState): string {
  const d = toYMD(s.weekStart);
  const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
  return `Given at ${s.archdioceseName.replace(/^Archdiocese of /, '')}, on the ${ord(d.day)} day of ${MONTH_NAMES[d.month]}, in the year of our Lord ${d.year}.`;
}

function heading(s: GameState): string {
  const a = s.archbishop!;
  const see = s.archdioceseName.replace(/^Archdiocese of /, '');
  // A cardinal: by the Divine Mercy, and his title in Rome.
  if (a.cardinal) return `${signedName(s)}, by the Divine Mercy ${cardinalTitleLine(s)}, by the favor of the Apostolic See Archbishop of ${see}`;
  return `${a.given} ${a.surname}, by the grace of God and the favor of the Apostolic See, Archbishop of ${see}`;
}

/** What each kind of act requires: the consultation the law asks, and the reasons. */
function lawFor(doc: PendingDoc): { consult: string; wrongConsult: string; reasons: string; operative: string } {
  switch (doc.kind) {
    case 'merger':
      return {
        consult: 'Having heard the Presbyteral Council, as the law requires (c. 515 §2),',
        wrongConsult: 'Having obtained the consent of the Finance Council (c. 1277),',
        reasons: `Whereas ${doc.data.from ?? 'the parish'} can no longer sustain its own pastoral life, its families having diminished and its resources failing, and the good of souls is better served by its union with ${doc.data.into ?? 'a neighboring parish'},`,
        operative: `I hereby decree that ${doc.data.from ?? 'the parish'} is merged into ${doc.data.into ?? 'the neighboring parish'}, which receives its faithful, its goods, its rights, and its obligations, from this day.`,
      };
    case 'founding':
      return {
        consult: 'Having heard the Presbyteral Council, as the law requires (c. 515 §2),',
        wrongConsult: 'Having obtained the consent of the College of Consultors (c. 502),',
        reasons: `Whereas the faithful of the territory now ${doc.data.where ?? 'growing'} are many and far from their parish church, and the care of souls requires a parish of their own,`,
        operative: `I hereby erect ${doc.data.name ?? 'the new parish'}, a juridic person by law (c. 515 §3), and entrust it to ${doc.data.pastor ?? 'its pastor'} as its pastor (c. 519).`,
      };
    case 'foundation':
      return {
        consult: 'Having heard their superiors, and in accordance with the law (c. 609 §1),',
        wrongConsult: 'Having obtained the consent of the Presbyteral Council,',
        reasons: `Whereas the prayer and witness of the ${doc.data.name ?? 'community'} will be a blessing to this Archdiocese,`,
        operative: `I hereby give my written consent to the foundation of a house of the ${doc.data.name ?? 'community'} in this Archdiocese, respecting the rightful autonomy of its life and governance (c. 586).`,
      };
    case 'synod':
      return {
        consult: 'Having convoked and heard the diocesan synod (c. 460-466),',
        wrongConsult: 'With the deliberative vote of the synod,',
        reasons: 'Whereas the synod, freely discussing the questions put to it, has offered its counsel for the good of the whole diocesan community,',
        operative: `I hereby promulgate the following synodal decrees as particular law of this Archdiocese: ${doc.data.laws ?? ''}. I alone sign them, as sole legislator (c. 466).`,
      };
    default:
      return {
        consult: doc.data.office === 'Finance Officer' ? 'Having heard the College of Consultors and the Finance Council (c. 494),' : 'Trusting in your fidelity and your gifts,',
        wrongConsult: 'Having obtained the consent of the Presbyteral Council,',
        reasons: `Whereas the office of ${doc.data.office ?? 'the curia'} must be filled for the good governance of the Archdiocese, and you are found suitable for it,`,
        operative: `I hereby appoint ${doc.data.name ?? 'you'} ${doc.data.office ?? 'to the office'} of this Archdiocese, with all the rights and duties of the office, from this day.`,
      };
  }
}

/** The scene: drawing up the document part by part. */
function buildDecree(s: GameState, id?: string): Scene | null {
  const doc = docsOf(s).pending.find((d) => d.id === id) ?? docsOf(s).pending[0];
  if (!doc || !s.archbishop) return null;
  const law = lawFor(doc);
  const chancellor = holderOf(s, 'chancellor');
  const nodes: Record<string, SceneNode> = {
    intro: { text: `On your desk: ${doc.title}. The Chancellor's office has left the file; the decree is yours to draw up.`, choices: [{ label: 'Draw it up', next: 'head', text: '' }] },
    head: {
      text: 'How does it begin?',
      hint: s.archbishop?.cardinal ? 'A decree opens with the name and full title of the one who issues it: for a cardinal, by the Divine Mercy, his title in Rome, then his see.' : 'A decree opens with the name and full title of the one who issues it: by the grace of God and the favor of the Apostolic See.',
      choices: [
        { label: `${heading(s)}`, score: 1, text: heading(s), next: 'reasons', note: 'The solemn style of a bishop’s decree.' },
        { label: 'To whom it may concern', score: 0, text: 'To whom it may concern:', next: 'reasons', note: 'The Chancellor winces: a decree names who issues it.' },
        { label: 'From the Office of the Archbishop', score: 0.5, text: 'From the Office of the Archbishop', next: 'reasons', note: 'Clear, but not the style of a decree.' },
      ],
    },
    reasons: {
      text: 'A decree gives its reasons, at least in summary (c. 51). What do you write?',
      hint: 'Canon 51: a decree is issued in writing with at least a summary of its reasons. A decree without reasons invites recourse to Rome.',
      choices: [
        { label: 'State the reasons', score: 1, text: law.reasons, next: 'consult', note: 'The reasons are stated, as the law asks.' },
        { label: '“For the good of souls”', score: 0.4, text: 'For the good of souls,', next: 'consult', note: 'True, but thin; a canonist would ask for more.' },
        { label: 'Give no reasons', score: 0, text: '', next: 'consult', note: 'The Chancellor notes that a decree without reasons is open to recourse (c. 51).' },
      ],
    },
    consult: {
      text: 'Does the law ask you to consult anyone first, and how does the decree say so?',
      hint: doc.kind === 'appointment' && !law.consult.startsWith('Having') ? 'An appointment like this one requires no consultation; say nothing false about councils.' : `The law here: ${law.consult.replace(/,$/, '')}.`,
      choices: [
        { label: law.consult.replace(/,$/, ''), score: 1, text: law.consult, next: 'operative', note: 'Exactly what the law requires.' },
        { label: law.wrongConsult.replace(/,$/, ''), score: 0, text: law.wrongConsult, next: 'operative', note: 'That is not the consultation this act requires; the Chancellor corrects it.' },
        { label: 'Say nothing of consultation', score: doc.kind === 'appointment' && !law.consult.startsWith('Having') ? 1 : 0.2, text: '', next: 'operative', note: 'The file shows the consultation was made, but the decree does not say so.' },
      ],
    },
    operative: {
      text: 'The operative words: what exactly do you decree?',
      hint: 'Say precisely what is done, to whom, and from when: vagueness breeds disputes.',
      choices: [
        { label: 'Precisely, with names and the day it takes effect', score: 1, text: law.operative, next: 'given', note: 'Nothing left to dispute.' },
        { label: 'In general terms', score: 0.3, text: `I hereby decree the matter as set out above.`, next: 'given', note: 'It will do, but a lawyer could argue over it.' },
      ],
    },
    given: {
      text: 'Place and date?',
      hint: 'Every decree bears the place and the date it is given.',
      choices: [
        { label: 'Given at the see, with the date', score: 1, text: datedLine(s), next: 'sign', note: 'Dated and placed.' },
        { label: 'Leave it undated', score: 0, text: '', next: 'sign', note: 'The Chancellor will not file an undated decree; he dates it himself.' },
      ],
    },
    sign: {
      text: 'And the signatures?',
      hint: 'Acts of the curia with juridic effect are signed by the Ordinary and, for validity, by the Chancellor or a notary (c. 474).',
      choices: [
        { label: `Sign it, and have ${chancellor ? holderName(chancellor) : 'the Chancellor'} countersign (c. 474)`, score: 1, text: `+ ${signedName(s)}, Archbishop of ${s.archdioceseName.replace(/^Archdiocese of /, '')}\n${chancellor ? holderName(chancellor) : 'N.'}, Chancellor`, next: 'seal', note: 'Signed and countersigned: valid.' },
        { label: 'Sign it yourself; that suffices', score: 0, text: `+ ${s.archbishop.given} ${s.archbishop.surname}, Archbishop`, next: 'seal', note: 'Without the countersignature, the act is invalid (c. 474); the Chancellor brings it back for his.' },
      ],
    },
    seal: {
      text: 'Your seal?',
      hint: 'The seal is custom, not required for validity, but it marks the document as authentic.',
      choices: [
        { label: 'Seal it', score: 1, text: '[L.S.]', note: 'Pressed into the wax: the document is complete.' },
        { label: 'Leave it unsealed', score: 0.5, text: '', note: 'Valid, though less solemn.' },
      ],
    },
  };
  return { kind: 'letters', title: doc.title, nodes, node: 'intro', score: 0, max: 7, transcript: [nodes.intro.text], data: { doc: doc.id, kind: doc.kind, type: 'decree' }, doc: [] };
}

/** The Chancellor drafts it for your signature: as well as his gifts allow. */
function chancellorDrafts(s: GameState, doc: PendingDoc): GameState {
  const h = holderOf(s, 'chancellor');
  const k = h ? (h.kind === 'cleric' ? h.cleric.skills.administration : h.person.administration) : 4;
  const quality = clamp(0.5 + k * 0.04, 0.5, 0.9);
  const law = lawFor(doc);
  const text = [heading(s), law.reasons, law.consult, law.operative, datedLine(s), `+ ${signedName(s)}`, '[L.S.]'];
  return archive(s, doc, text, quality, 'chancellor');
}

function archive(s: GameState, doc: PendingDoc, text: string[], quality: number, by: 'you' | 'chancellor'): GameState {
  const d = docsOf(s);
  const archived: ArchivedDoc = { title: doc.title, week: s.weekStart, text, quality, by };
  let next: GameState = { ...s, documents: { pending: d.pending.filter((x) => x.id !== doc.id), archive: [archived, ...d.archive].slice(0, 30) } };
  // A poorly drawn merger decree, without reasons, stirs its people's resentment.
  if (doc.kind === 'merger' && quality < 0.5) next = { ...next, resources: { ...next.resources, engagement: clamp(next.resources.engagement - 1, 0, 100) } };
  return next;
}

function decreeOutcome(s: GameState, sc: Scene, ratio: number): GameState {
  const doc = docsOf(s).pending.find((d) => d.id === sc.data.doc);
  if (!doc) return s;
  let next = archive(s, doc, sc.doc ?? [], ratio, 'you');
  next = practise(next, 'governance', 2);
  return addLog(next, `${doc.title}: ${ratio >= 0.85 ? 'a model decree, signed, countersigned, and sealed' : ratio >= 0.55 ? 'signed and filed' : 'filed, after the Chancellor’s corrections'}.`, ratio >= 0.55 ? 'good' : 'neutral');
}

// ---- Pastoral letters ----

export type LetterOccasion = 'advent' | 'lent' | 'moment';

/** When a pastoral letter is fitting: Advent and Lent, once each; otherwise once in a season, as you judge. */
export function letterOccasion(s: GameState): LetterOccasion | null {
  const d = toYMD(s.weekStart);
  const day = liturgicalDay(d.year, d.month, d.day);
  const last = s.duties?.lastLetter;
  if (last !== undefined && s.weekStart - last < 10 * 7) return null;
  if (day.season === 'Advent') return 'advent';
  if (day.season === 'Lent') return 'lent';
  return 'moment';
}

function buildLetter(s: GameState): Scene | null {
  const occ = letterOccasion(s);
  if (!occ || !s.archbishop) return null;
  const seminarians = (s.seminary?.seminarians ?? []).length;
  const need = seminarians < 4 ? 'vocations' : s.resources.faith < 50 ? 'eucharist' : s.resources.engagement < 50 ? 'charity' : 'family';
  const subjects: Record<string, string> = {
    vocations: 'The call: on vocations to the priesthood and religious life',
    eucharist: 'The Bread of Life: on the Eucharist and the Sunday Mass',
    charity: 'Whatever you did for the least: on charity and the parish',
    family: 'The domestic church: on marriage and the family',
    hope: 'Come, Lord Jesus: on Christian hope',
    penance: 'Return to me: on penance and the sacrament of Confession',
  };
  const seasonal = occ === 'advent' ? 'hope' : occ === 'lent' ? 'penance' : null;
  const keys = [...new Set([seasonal, need, 'family', 'eucharist'].filter(Boolean) as string[])].slice(0, 3);
  const nodes: Record<string, SceneNode> = {
    intro: { text: `${occ === 'advent' ? 'Advent' : occ === 'lent' ? 'Lent' : 'A quiet season'}: a pastoral letter, to be read at every Mass in the archdiocese. ${seminarians} men are in the seminary; Faith stands at ${Math.round(s.resources.faith)}, engagement at ${Math.round(s.resources.engagement)}.`, choices: [{ label: 'Take up your pen', next: 'subject' }] },
    subject: {
      text: 'On what will you write?',
      hint: seasonal ? `In ${occ === 'advent' ? 'Advent' : 'Lent'}, write on the season; or on the archdiocese's greatest need: ${subjects[need].split(':')[1].trim()}.` : `Write on the archdiocese's greatest need: ${subjects[need].split(':')[1].trim()}.`,
      choices: keys.map((k) => ({ label: subjects[k], score: k === need || k === seasonal ? 2 : 0.8, note: k === need ? 'It speaks to what the archdiocese most needs.' : k === seasonal ? 'It fits the season.' : 'A good subject, if not the most pressing.', next: 'tone' })),
    },
    tone: {
      text: 'In what voice?',
      hint: 'A father’s voice carries furthest; firmness is for when the faith itself is at stake.',
      choices: [
        { label: 'As a father to his family', score: 1, note: 'Warm, and heard as such.', next: 'length' },
        { label: 'As a teacher, carefully reasoned', score: 0.8, note: 'Clear; some find it dry.', next: 'length' },
        { label: 'Sternly, as a warning', score: 0.3, note: 'Some are stirred; many are stung.', next: 'length' },
      ],
    },
    length: {
      text: 'How long?',
      hint: 'Read at Mass, a letter should take no more than five minutes.',
      choices: [
        { label: 'Short enough to read at Mass in five minutes', score: 1, note: 'Read in full everywhere.' },
        { label: 'Long and thorough, for study', score: 0.5, note: 'Pastors read a summary; the full text goes online.' },
      ],
    },
  };
  return { kind: 'letters', title: 'A pastoral letter', nodes, node: 'intro', score: 0, max: 4, transcript: [nodes.intro.text], data: { type: 'letter', occasion: occ } };
}

function letterOutcome(s: GameState, ratio: number): GameState {
  let next: GameState = {
    ...s,
    // The Daughters of St. Paul carry it further (10b).
    resources: { ...s.resources, faith: Math.round(clamp(s.resources.faith + ratio * 0.8 * activeWeek(s).letters, 0, 100) * 10) / 10, engagement: Math.round(clamp(s.resources.engagement + ratio * 0.5 * activeWeek(s).letters - 0.1, 0, 100) * 10) / 10 },
    duties: { ...s.duties, lastLetter: s.weekStart },
  };
  next = practise(practise(next, 'preaching', 1), 'governance', 1);
  return addLog(next, `Your pastoral letter is read at every Mass: ${ratio >= 0.8 ? 'it is quoted for months' : ratio >= 0.55 ? 'well received' : 'received politely'}.`, 'good');
}

registerDuty(
  'letters',
  (s, target) => (target === 'letter' ? buildLetter(s) : buildDecree(s, target)),
  (s, sc, ratio) => (sc.data.type === 'letter' ? letterOutcome(s, ratio) : decreeOutcome(s, sc, ratio)),
);

/** Documents left a month on your desk: the Chancellor prepares them for your signature. */
export function advanceLetters(s: GameState): GameState {
  let next = s;
  for (const d of docsOf(s).pending) if (s.weekStart - d.week >= 4 * 7) next = chancellorDrafts(next, d);
  return next;
}

/** You hand a document to the Chancellor to prepare for your signature. */
export function letChancellorDraft(s: GameState, id: string): GameState {
  const d = docsOf(s).pending.find((x) => x.id === id);
  return d ? chancellorDrafts(s, d) : s;
}
