// Who sits where. Positions are metres on the stage plan: x to the right as the public sees it,
// z towards the public, `floor` the height of the tier. `face` 0 looks at the public, PI at the bench.
import type { Pose } from './pose';

export type Group = 'bench' | 'dock' | 'prosecution' | 'defence' | 'witness' | 'staff' | 'police' | 'public';
export type Person = {
  id: string; model: string; group: Group; name: string; role: string; about?: string;
  link?: { href: string; label: string };
  at: [number, number, number]; face: number; seat?: number; desk?: number; reach?: number;
  likeness?: 'photo' | 'eye'; stands?: boolean; look?: number; /** which way the hands rest */ hands?: 0 | 1 | 2;
};

const P = Math.PI;
export const GROUPS: { id: Group; label: string }[] = [
  { id: 'bench', label: 'The judges' },
  { id: 'dock', label: 'The accused' },
  { id: 'prosecution', label: 'Prosecution' },
  { id: 'defence', label: 'Defence' },
  { id: 'witness', label: 'Witness stand' },
  { id: 'staff', label: 'Interpreters and court staff' },
  { id: 'police', label: 'Police' },
  { id: 'public', label: 'The hall' },
];

export const PEOPLE: Person[] = [
  { id: 'halevi', model: 'halevi', group: 'bench', name: 'Benjamin Halevi', role: 'Judge', likeness: 'photo', about: 'President of the Jerusalem District Court. He sat on the left of the bench, as the public saw it.', link: { href: '/verdict', label: 'Read the judgment' }, at: [-1.5, 1.0, -4.72], face: 0, seat: 0.61, desk: 0.9, look: 0.25 },
  { id: 'landau', model: 'landau', group: 'bench', name: 'Moshe Landau', role: 'Presiding judge', likeness: 'photo', about: 'Justice of the Supreme Court of Israel. He presided over the trial.', link: { href: '/verdict', label: 'Read the judgment' }, at: [0, 1.0, -4.72], face: 0, seat: 0.61, desk: 0.9 },
  { id: 'raveh', model: 'raveh', group: 'bench', name: 'Yitzhak Raveh', role: 'Judge', likeness: 'photo', about: 'Judge of the Tel Aviv District Court.', link: { href: '/verdict', label: 'Read the judgment' }, at: [1.5, 1.0, -4.72], face: 0, seat: 0.61, desk: 0.9, look: -0.25 },
  { id: 'eichmann', model: 'eichmann', group: 'dock', name: 'Adolf Eichmann', role: 'The accused', likeness: 'photo', about: 'SS officer who organised the deportation of Jews to the ghettos and extermination camps. He sat in a bulletproof glass booth facing the witness stand, and followed the proceedings through headphones. Convicted in December 1961.', link: { href: '/sessions', label: 'Read the sessions' }, at: [-5.0, 0.32, 0.4], face: P / 2, seat: 0.55, desk: 0.74, reach: 0.4 },
  { id: 'hausner', model: 'hausner', group: 'prosecution', name: 'Gideon Hausner', role: 'Attorney General, chief prosecutor', likeness: 'photo', about: 'He opened the case for the prosecution on 17 April 1961.', link: { href: '/opening-statement', label: 'Read his opening statement' }, at: [0.05, 0, 2.5], face: P, seat: 0.55, desk: 0.765 },
  { id: 'bach', model: 'bach', group: 'prosecution', name: 'Gabriel Bach', role: 'Assistant prosecutor', likeness: 'eye', about: 'Later State Attorney and a justice of the Supreme Court.', at: [0.85, 0, 2.5], face: P, seat: 0.55, desk: 0.765 },
  { id: 'baror', model: 'baror', group: 'prosecution', name: 'Ya’akov Bar-Or', role: 'Assistant prosecutor', likeness: 'eye', about: 'He sat with Hausner and Bach at the prosecution table.', at: [1.75, 0, 2.5], face: P, seat: 0.55, desk: 0.765 },
  { id: 'robinson', model: 'robinson', group: 'prosecution', name: 'Jacob Robinson', role: 'Adviser to the prosecution', about: 'Jurist and historian.', at: [2.55, 0, 2.5], face: P, seat: 0.55, desk: 0.765 },
  { id: 'servatius', model: 'servatius', group: 'defence', name: 'Robert Servatius', role: 'Counsel for the defence', likeness: 'photo', about: 'A lawyer from Cologne who had also defended at Nuremberg.', at: [-2.35, 0, 2.5], face: P, seat: 0.55, desk: 0.765 },
  { id: 'wechtenbruch', model: 'wechtenbruch', group: 'defence', name: 'Dieter Wechtenbruch', role: 'Assistant to the defence', at: [-3.1, 0, 2.5], face: P, seat: 0.55, desk: 0.765, look: -0.3 },
  { id: 'witness_m', model: 'witness_m', group: 'witness', name: 'A witness', role: 'Testifying', about: 'More than a hundred witnesses spoke from this stand. This is a generic figure, not a portrait of any one of them.', link: { href: '/witnesses', label: 'Meet the witnesses' }, at: [5.02, 0.2, 0.95], face: -P / 2, seat: 0.55, look: 0.35 },
  { id: 'witness_f', model: 'witness_f', group: 'witness', name: 'A witness', role: 'Testifying', about: 'More than a hundred witnesses spoke from this stand. This is a generic figure, not a portrait of any one of them.', link: { href: '/witnesses', label: 'Meet the witnesses' }, at: [5.02, 0.2, 0.95], face: -P / 2, seat: 0.55, look: 0.35 },
  { id: 'interpreter1', model: 'interpreter1', group: 'staff', name: 'Interpreter', role: 'Simultaneous translation', about: 'The hearing was held in Hebrew and heard through headphones in other languages.', at: [-2.15, 0.45, -2.62], face: 0.25, seat: 0.55, desk: 0.74 },
  { id: 'interpreter2', model: 'interpreter2', group: 'staff', name: 'Interpreter', role: 'Simultaneous translation', at: [-2.85, 0.45, -2.6], face: 0.25, seat: 0.55, desk: 0.74 },
  { id: 'steno1', model: 'steno1', group: 'staff', name: 'Stenographer', role: 'Keeping the record', at: [2.1, 0.45, -2.62], face: -0.25, seat: 0.55, desk: 0.74 },
  { id: 'steno2', model: 'steno2', group: 'staff', name: 'Stenographer', role: 'Keeping the record', at: [2.85, 0.45, -2.6], face: -0.25, seat: 0.55, desk: 0.74 },
  { id: 'clerk1', model: 'clerk1', group: 'staff', name: 'Court official', role: 'Beside the bench', at: [-4.6, 0.72, -4.95], face: 0, seat: 0.55, desk: 0.8 },
  { id: 'clerk2', model: 'clerk2', group: 'staff', name: 'Court official', role: 'Beside the bench', at: [-3.85, 0.72, -4.95], face: 0, seat: 0.55, desk: 0.8, look: 0.3 },
  { id: 'guard1', model: 'guard1', group: 'police', name: 'Guard', role: 'In the booth', at: [-6.4, 0.32, 0.75], face: P / 2, seat: 0.55 },
  { id: 'guard2', model: 'guard2', group: 'police', name: 'Guard', role: 'In the booth', at: [-6.4, 0.32, 0], face: P / 2, seat: 0.55 },
  { id: 'guard3', model: 'guard2', group: 'police', name: 'Guard', role: 'Beside the booth', at: [-3.75, 0, -0.25], face: 0.3, seat: 0.55 },
  { id: 'officer1', model: 'officer', group: 'police', name: 'Policeman', role: 'By the witness stand', at: [6.5, 0, 0.1], face: -1.2, seat: 0.55 },
  { id: 'officer2', model: 'officer', group: 'police', name: 'Policeman', role: 'At the door of the hall', at: [-10.1, -0.78, 5.9], face: 1.9, stands: true },
  { id: 'public', model: '', group: 'public', name: 'The public and the press', role: 'In the seats of the hall', about: 'The hall of Beit Ha’am was new: a theatre, fitted out as a courtroom for the trial. Survivors, reporters and visitors filled it.', at: [0, -0.5, 11], face: P },
];

/** hands at rest on a table, relative to the hip: folded, one over the other, or either side of the papers */
const HANDS: ((y: number, z: number) => Pick<Pose, 'L' | 'R' | 'lean' | 'twist' | 'bow'>)[] = [
  (y, z) => ({ lean: 0.1, bow: 0.1, L: { at: [0.095, y, z - 0.03], point: [-0.86, 0, 0.5], palm: [0.05, -1, 0], curl: 0.42 }, R: { at: [-0.085, y + 0.028, z], point: [0.9, -0.08, 0.38], palm: [0, -1, 0.05], curl: 0.46 } }),
  (y, z) => ({ lean: 0.17, bow: 0.2, twist: 0.05, L: { at: [0.19, y, z - 0.05], point: [-0.72, -0.02, 0.7], palm: [0.1, -1, 0], curl: 0.34 }, R: { at: [-0.13, y + 0.012, z + 0.03], point: [0.42, -0.06, 0.9], palm: [0.55, -0.8, 0], curl: 0.6 } }),
  (y, z) => ({ lean: 0.04, bow: 0.05, twist: -0.06, L: { at: [0.13, y, z - 0.1], point: [-0.95, 0, 0.3], palm: [0.05, -1, 0], curl: 0.4 }, R: { at: [-0.2, y, z - 0.06], point: [0.6, -0.02, 0.8], palm: [-0.05, -1, 0], curl: 0.36 } }),
];
export function sitting(p: Person): Pose {
  const hip = p.seat ?? 0.55, v = p.hands ?? p.id.length % 3;
  if (p.desk) return { sit: 1, hip, turn: p.look ?? 0, jaw: 0, knees: 0.09, ...HANDS[v](p.desk - hip + 0.03, p.reach ?? 0.4) };
  // hands resting on the thighs, or folded in the lap
  return {
    sit: 1, hip, lean: v === 2 ? 0.05 : -0.03, bow: 0.05, turn: p.look ?? 0, jaw: 0, knees: 0.12,
    L: v ? { at: [0.115, 0.1, 0.24], point: [-0.3, -0.12, 1], palm: [0.12, -1, 0], curl: 0.4 } : { at: [0.075, 0.105, 0.17], point: [-0.9, -0.12, 0.45], palm: [0.05, -1, 0.1], curl: 0.45 },
    R: v ? { at: [-0.12, 0.1, 0.21], point: [0.28, -0.12, 1], palm: [-0.12, -1, 0], curl: 0.44 } : { at: [-0.07, 0.13, 0.18], point: [0.92, -0.14, 0.38], palm: [0, -1, 0.1], curl: 0.5 },
  };
}
export function standing(p: Person): Pose {
  const base = { sit: 0, hip: p.seat ?? 0.55, turn: p.look ?? 0, jaw: 0, knees: 0.06 };
  if (p.group === 'police') return { ...base, lean: -0.02, bow: 0, L: { at: [0.06, 0.0, -0.17], palm: [0, 0.1, -1], point: [-0.75, -0.65, 0], curl: 0.5 }, R: { at: [-0.05, 0.0, -0.19], palm: [0, 0.1, -1], point: [0.75, -0.65, 0], curl: 0.5 } };
  return { ...base, lean: 0.03, bow: 0.07, L: { at: [0.235, -0.03, 0.035], palm: [-1, 0, 0.15], point: [-0.05, -1, 0.12], curl: 0.42 }, R: { at: [-0.235, -0.025, 0.05], palm: [1, 0, 0.15], point: [0.05, -1, 0.14], curl: 0.46 } };
}

export type Scene = { id: string; label: string; note: string; show: 'all' | Group[]; hide?: string[]; stand?: string[]; speak?: string[]; view?: string };
export const SCENES: Scene[] = [
  { id: 'empty', label: 'Empty room', note: 'The hall before the court sits.', show: [], view: 'balcony' },
  { id: 'session', label: 'In session', note: 'The court is sitting.', show: 'all', hide: ['witness_m', 'witness_f'], view: 'balcony' },
  { id: 'opening', label: 'Opening for the prosecution', note: 'Gideon Hausner rises to address the bench.', show: 'all', hide: ['witness_m', 'witness_f'], stand: ['hausner'], speak: ['hausner'], view: 'prosecution' },
  { id: 'testimony', label: 'A witness testifies', note: 'The witness and the accused face each other across the room.', show: 'all', hide: ['witness_f'], stand: ['hausner'], speak: ['witness_m'], view: 'witness' },
  { id: 'accused', label: 'The accused stands', note: 'Eichmann stands in the booth to answer the court.', show: 'all', hide: ['witness_m', 'witness_f'], stand: ['eichmann'], view: 'booth' },
  { id: 'judgment', label: 'Judgment', note: 'December 1961. Eichmann stands as the presiding judge reads.', show: 'all', hide: ['witness_m', 'witness_f'], stand: ['eichmann', 'guard1', 'guard2'], speak: ['landau'], view: 'bench' },
];

export const VIEWS: { id: string; label: string; from: [number, number, number]; to: [number, number, number] }[] = [
  { id: 'balcony', label: 'Balcony', from: [6.6, 5.0, 9.4], to: [-1.4, 0.7, -1.4] },
  { id: 'hall', label: 'Public seats', from: [0.4, 2.3, 13.2], to: [0, 1.5, -3] },
  { id: 'bench', label: 'The bench', from: [-0.9, 2.15, 0.2], to: [0, 2.0, -4.7] },
  { id: 'booth', label: 'The booth', from: [-1.9, 1.85, 0.25], to: [-5.2, 1.5, 0.4] },
  { id: 'witness', label: 'Witness stand', from: [2.9, 1.95, -0.35], to: [5.1, 1.2, 0.95] },
  { id: 'prosecution', label: 'Counsel tables', from: [-0.5, 1.75, -0.4], to: [0.6, 1.05, 2.6] },
  { id: 'judge', label: 'From the bench', from: [0.78, 2.75, -5.35], to: [0, 0.75, 2.5] },
];
