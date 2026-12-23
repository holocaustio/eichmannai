// Who sits where, measured from two photographs of the court in session. Positions are metres on the stage plan: x to the right as the public sees it,
// z towards the public, `floor` the height of the tier. `face` 0 looks at the public, PI at the bench.
import type { Pose } from './pose';
import { SEATED, UPRIGHT } from './poses';

export type Group = 'bench' | 'dock' | 'prosecution' | 'defence' | 'witness' | 'staff' | 'police' | 'public';
export type Spot = [number, number, number];
export type Person = {
  id: string; model: string; group: Group; name: string; role: string; about?: string;
  link?: { href: string; label: string };
  at: [number, number, number]; face: number; seat?: number; desk?: number; reach?: number;
  likeness?: 'photo' | 'profile'; /** height against the average figure */ size?: number; stands?: boolean; /** where this person stands to speak: x, z and the way they face */ rise?: Spot; look?: number; /** which way the hands rest */ hands?: 0 | 1 | 2;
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
  { id: 'halevi', model: 'halevi', group: 'bench', name: 'Benjamin Halevi', role: 'Judge', likeness: 'photo', about: 'President of the Jerusalem District Court. He sat on the left of the bench, as the public saw it.', link: { href: '/verdict', label: 'Read the judgment' }, at: [-1.38, 1.08, -4.02], face: 0, seat: 0.61, desk: 0.9, reach: 0.42, look: -0.4 },
  { id: 'landau', model: 'landau', group: 'bench', name: 'Moshe Landau', role: 'Presiding judge', likeness: 'photo', about: 'Justice of the Supreme Court of Israel. He presided over the trial.', link: { href: '/verdict', label: 'Read the judgment' }, at: [0, 1.08, -4.02], face: 0, seat: 0.61, desk: 0.9, reach: 0.42, look: -0.3, size: 1.01 },
  { id: 'raveh', model: 'raveh', group: 'bench', name: 'Yitzhak Raveh', role: 'Judge', likeness: 'photo', about: 'Judge of the Tel Aviv District Court.', link: { href: '/verdict', label: 'Read the judgment' }, at: [1.38, 1.08, -4.02], face: 0, seat: 0.61, desk: 0.9, reach: 0.42, look: -0.3, size: 0.985 },
  { id: 'eichmann', model: 'eichmann', group: 'dock', name: 'Adolf Eichmann', role: 'The accused', likeness: 'photo', about: 'SS officer who organised the deportation of Jews to the ghettos and extermination camps. He sat in a bulletproof glass booth facing the witness stand, and followed the proceedings through headphones. Convicted in December 1961.', link: { href: '/sessions', label: 'Read the sessions' }, at: [-4.55, 0.42, 0.25], face: P / 2, seat: 0.55, desk: 0.66, reach: 0.42, look: 0.42 },
  { id: 'hausner', model: 'hausner', group: 'prosecution', name: 'Gideon Hausner', role: 'Attorney General, chief prosecutor', likeness: 'photo', about: 'He opened the case for the prosecution on 17 April 1961.', link: { href: '/opening-statement', label: 'Read his opening statement' }, at: [1.05, 0, 1.55], face: P - 0.145, seat: 0.55, desk: 0.765, rise: [0.63, 1.48, 3.93], look: -0.25, size: 0.96 },
  { id: 'bach', model: 'bach', group: 'prosecution', name: 'Gabriel Bach', role: 'Assistant prosecutor', likeness: 'profile', about: 'Later State Attorney and a justice of the Supreme Court.', at: [1.67, 0, 1.64], face: P - 0.145, seat: 0.55, desk: 0.765, look: 0, size: 1.04 },
  { id: 'baror', model: 'baror', group: 'prosecution', name: 'Ya’akov Bar-Or', role: 'Assistant prosecutor', likeness: 'profile', about: 'He sat with Hausner and Bach at the prosecution table.', at: [2.3, 0, 1.73], face: P - 0.145, seat: 0.55, desk: 0.765, look: 0.3, size: 1.03 },
  { id: 'robinson', model: 'robinson', group: 'prosecution', name: 'Jacob Robinson', role: 'Adviser to the prosecution', about: 'Jurist and historian.', at: [2.92, 0, 1.82], face: P - 0.145, seat: 0.55, desk: 0.765, look: 0.15, size: 0.96 },
  { id: 'servatius', model: 'servatius', group: 'defence', name: 'Robert Servatius', role: 'Counsel for the defence', likeness: 'photo', about: 'A lawyer from Cologne who had also defended at Nuremberg.', at: [-1.55, 0, 1.8], face: P, seat: 0.55, desk: 0.765, look: -0.4, size: 0.985 },
  { id: 'wechtenbruch', model: 'wechtenbruch', group: 'defence', name: 'Dieter Wechtenbruch', role: 'Assistant to the defence', at: [-2.4, 0, 1.8], face: P, seat: 0.55, desk: 0.765, look: -0.15 },
  { id: 'witness_m', model: 'witness_m', group: 'witness', name: 'A witness', role: 'Testifying', about: 'More than a hundred witnesses spoke from this stand. This is a generic figure, not a portrait of any one of them.', link: { href: '/witnesses', label: 'Meet the witnesses' }, at: [4.25, 0.2, 0.3], face: -P / 2, seat: 0.55, look: 0.1 },
  { id: 'witness_f', model: 'witness_f', group: 'witness', name: 'A witness', role: 'Testifying', about: 'More than a hundred witnesses spoke from this stand. This is a generic figure, not a portrait of any one of them.', link: { href: '/witnesses', label: 'Meet the witnesses' }, at: [4.25, 0.2, 0.3], face: -P / 2, seat: 0.55, look: -0.1 },
  { id: 'interpreter1', model: 'interpreter1', group: 'staff', name: 'Interpreter', role: 'Simultaneous translation', about: 'The hearing was held in Hebrew and heard through headphones in other languages.', at: [-2.48, 0.5, -1.8], face: P / 2, seat: 0.55, desk: 0.8, reach: 0.52, look: 0.1 },
  { id: 'interpreter2', model: 'interpreter2', group: 'staff', name: 'Interpreter', role: 'Simultaneous translation', at: [-2.48, 0.5, -2.42], face: P / 2, seat: 0.55, desk: 0.8, reach: 0.52, look: 0 },
  { id: 'steno1', model: 'steno1', group: 'staff', name: 'Stenographer', role: 'Keeping the record', at: [2.48, 0.5, -1.8], face: -P / 2, seat: 0.55, desk: 0.8, reach: 0.52, look: 0.45 },
  { id: 'steno2', model: 'steno2', group: 'staff', name: 'Stenographer', role: 'Keeping the record', at: [2.48, 0.5, -2.42], face: -P / 2, seat: 0.55, desk: 0.8, reach: 0.52, look: 0 },
  { id: 'clerk1', model: 'clerk1', group: 'staff', name: 'Court official', role: 'At the end of the bench', at: [-4.2, 0.74, -4.5], face: P / 2, seat: 0.55, desk: 0.79, reach: 0.5, look: -0.15 },
  { id: 'clerk2', model: 'clerk2', group: 'staff', name: 'Court official', role: 'At the end of the bench, behind the witness stand', at: [4.27, 0.74, -4.5], face: -P / 2, seat: 0.55, desk: 0.79, reach: 0.5, look: 0.4 },
  { id: 'guard1', model: 'guard1', group: 'police', name: 'Guard', role: 'In the booth', at: [-5.5, 0.42, 0.62], face: P / 2, seat: 0.55, look: 0.12 },
  { id: 'guard2', model: 'guard2', group: 'police', name: 'Guard', role: 'In the booth', at: [-5.55, 0.42, -0.22], face: P / 2, seat: 0.55, look: -0.1 },
  { id: 'guard3', model: 'guard2', group: 'police', name: 'Guard', role: 'Beside the booth', at: [-3.35, 0, -0.62], face: 0.3, seat: 0.55, look: 0.25 },
  { id: 'officer1', model: 'officer', group: 'police', name: 'Policeman', role: 'By the witness stand', at: [5.75, 0, -0.2], face: -0.75, seat: 0.55, look: 0.1 },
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
  const k = p.size ?? 1, hip = (p.seat ?? 0.55) / k, v = p.hands ?? p.id.length % 3;
  const own = SEATED[p.id]; if (own) return { sit: 1, hip, jaw: 0, knees: 0.1, ...own((p.desk ?? 0.7) / k - hip), turn: p.look ?? 0 };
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
  const own = UPRIGHT[p.id]; if (own) return { ...base, ...own };
  if (p.group === 'police') return { ...base, lean: -0.02, bow: 0, L: { at: [0.06, 0.0, -0.17], palm: [0, 0.1, -1], point: [-0.75, -0.65, 0], curl: 0.5 }, R: { at: [-0.05, 0.0, -0.19], palm: [0, 0.1, -1], point: [0.75, -0.65, 0], curl: 0.5 } };
  return { ...base, lean: 0.03, bow: 0.07, L: { at: [0.235, -0.03, 0.035], palm: [-1, 0, 0.15], point: [-0.05, -1, 0.12], curl: 0.42 }, R: { at: [-0.235, -0.025, 0.05], palm: [1, 0, 0.15], point: [0.05, -1, 0.14], curl: 0.46 } };
}

export const VIEWS: { id: string; label: string; from: [number, number, number]; to: [number, number, number] }[] = [
  { id: 'balcony', label: 'Balcony', from: [-5.6, 4.2, 9.6], to: [-0.35, 0.95, -1.1] },
  { id: 'hall', label: 'Public seats', from: [0.4, 2.3, 12.2], to: [0, 1.4, -3] },
  { id: 'bench', label: 'The bench', from: [-0.8, 2.3, 0.5], to: [0, 2.15, -4.2] },
  { id: 'booth', label: 'The booth', from: [-1.6, 1.8, 0.3], to: [-4.9, 1.45, 0.25] },
  { id: 'witness', label: 'Witness stand', from: [1.7, 2.0, -0.45], to: [4.3, 1.2, 0.35] },
  { id: 'prosecution', label: 'Counsel tables', from: [-0.4, 1.8, -1.0], to: [0.9, 1.05, 1.8] },
  { id: 'judge', label: 'From the bench', from: [0.72, 2.8, -4.7], to: [0, 0.75, 2.2] },
];

/** the shots of the running trial, most of them where press photographers and the television cameras stood. `lens` is the vertical angle in degrees */
export const SHOTS: Record<string, { from: Spot; to: Spot; lens: number }> = {
  room: { from: [-5.6, 4.2, 9.6], to: [-0.35, 0.95, -1.1], lens: 42 },
  hall: { from: [0.4, 2.3, 12.2], to: [0, 1.4, -3], lens: 36 },
  bench: { from: [-0.6, 2.35, 1.6], to: [0, 2.0, -4.1], lens: 34 },
  landau: { from: [-0.55, 2.3, 0.2], to: [0, 2.06, -4.02], lens: 22 },
  halevi: { from: [-0.4, 2.3, 0.2], to: [-1.38, 2.06, -4.02], lens: 22 },
  raveh: { from: [0.4, 2.3, 0.2], to: [1.38, 2.06, -4.02], lens: 22 },
  eichmann: { from: [-1.5, 1.85, 0.7], to: [-4.75, 1.5, 0.2], lens: 27 },
  hausner: { from: [-1.2, 1.75, -1.7], to: [0.95, 1.4, 1.5], lens: 30 },
  bach: { from: [-0.2, 1.7, -1.4], to: [1.67, 1.3, 1.64], lens: 28 },
  baror: { from: [0.4, 1.7, -1.4], to: [2.3, 1.3, 1.73], lens: 28 },
  robinson: { from: [1.0, 1.7, -1.3], to: [2.92, 1.25, 1.82], lens: 28 },
  servatius: { from: [0.6, 1.75, -1.2], to: [-1.55, 1.35, 1.75], lens: 28 },
  witness: { from: [1.9, 1.95, 2.86], to: [4.14, 1.5, 0.3], lens: 27 },
  witnessClose: { from: [1.9, 1.95, 2.86], to: [4.14, 1.62, 0.3], lens: 16 },
  eichmannClose: { from: [-1.7, 1.75, 0.35], to: [-4.75, 1.62, 0.2], lens: 15 },
  interpreter1: { from: [0.2, 1.9, -1.2], to: [-2.48, 1.55, -1.95], lens: 28 },
  clerk1: { from: [-1.8, 2.2, -2.2], to: [-4.2, 1.75, -4.5], lens: 28 },
};
