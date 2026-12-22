// How each person held themselves, read off the photographs of the trial one figure at a time.
// Hands are wrists: x to the figure's left, y above the hip, z ahead; with `face` they are measured from the head.
import type { Hand, Pose } from './pose';

type H = [number, number, number];
const hand = (at: H, point: H, palm: H, curl: number, elbow?: H): Hand => ({ at, point, palm, curl, elbow });
const face = (at: H, point: H, palm: H, curl: number, elbow?: H): Hand => ({ at, point, palm, curl, elbow, face: 1 });
/** forearms crossed on the desk, right over left */
const crossed = (y: number, z: number) => ({ L: hand([-0.015, y, z], [-1, 0, 0.12], [0, -1, 0], 0.35, [1, -0.7, 0]), R: hand([0.03, y + 0.05, z + 0.035], [0.96, -0.12, 0.26], [0, -1, 0], 0.3, [-1, -0.7, 0]) });
/** hands folded into each other */
const clasped = (x: number, y: number, z: number) => ({ L: hand([x + 0.082, y, z], [-0.86, -0.02, 0.5], [-0.5, -0.8, -0.2], 0.62, [0.9, -0.8, -0.2]), R: hand([x - 0.072, y + 0.02, z + 0.012], [0.86, -0.06, 0.5], [0.35, -0.9, -0.1], 0.58, [-0.9, -0.8, -0.2]) });
const writing = (x: number, y: number, z: number) => hand([x, y + 0.012, z], [0.45, -0.1, 0.88], [0.62, -0.75, 0], 0.72, [-1, -0.7, -0.2]);
const flat = (x: number, y: number, z: number, s = 1) => hand([x, y, z], [-0.72 * s, -0.02, 0.7], [0, -1, 0], 0.22, [s, -0.7, -0.2]);
const thigh = (s: number, z = 0.24) => hand([0.125 * s, 0.1, z], [-0.25 * s, -0.16, 1], [0.1 * s, -1, 0], 0.38);

/** seated; `d` is the desk top above the hip */
export const SEATED: Record<string, (d: number) => Pose> = {
  // forearms crossed on the bench, chin down, eyes on counsel
  halevi: (d) => ({ lean: 0.2, twist: -0.12, bow: 0.16, tilt: 0.05, ...crossed(d + 0.03, 0.34) }),
  // shoulders rounded over clasped hands
  landau: (d) => ({ lean: 0.24, twist: -0.1, side: -0.04, bow: 0.1, tilt: -0.05, ...clasped(-0.02, d + 0.04, 0.37) }),
  // upright and easy, a pen in his right hand, the other hand on his notes
  raveh: (d) => ({ lean: 0.1, twist: -0.1, side: 0.03, bow: 0.05, tilt: 0.05, L: flat(0.1, d + 0.03, 0.33), R: hand([-0.2, d + 0.05, 0.34], [0.35, 0.25, 0.9], [0.8, -0.55, 0], 0.7, [-1, -0.7, -0.2]) }),
  // sat back against the chair, head tipped to his right and turned to the bench, hands together on the shelf
  eichmann: (d) => ({ lean: -0.1, side: 0.07, twist: 0.1, bow: 0.0, tilt: 0.2, knees: 0.07, ...clasped(0.02, Math.max(d + 0.03, 0.13), 0.3) }),
  // hunched forward, fist to the mouth
  hausner: (d) => ({ lean: 0.3, side: 0.08, twist: 0.08, bow: 0.12, tilt: 0.04, R: face([-0.035, -0.2, 0.15], [0.3, 0.9, 0.05], [0.25, 0.05, -1], 0.85, [-0.5, -1, 0.3]), L: hand([0.02, d + 0.03, 0.33], [-0.98, 0, 0.2], [0, -1, 0], 0.4, [1, -0.6, 0]) }),
  // bent over his papers
  bach: (d) => ({ lean: 0.36, bow: 0.44, twist: 0.05, tilt: -0.04, L: flat(0.17, d + 0.03, 0.3), R: writing(-0.12, d + 0.03, 0.31) }),
  // sat back, one hand at the beard, the other arm across him
  baror: () => ({ lean: -0.08, side: 0.06, twist: 0.12, bow: 0.02, tilt: 0.06, knees: 0.16, R: face([-0.045, -0.225, 0.13], [0.32, 0.92, 0.05], [0.35, 0.1, -1], 0.5, [-0.6, -1, 0.2]), L: hand([-0.04, 0.16, 0.17], [-0.98, 0.05, 0.12], [0, -0.7, -0.7], 0.35, [1, -0.6, -0.1]) }),
  // tilted back, hands in his lap, looking up at the bench
  robinson: () => ({ lean: -0.16, bow: -0.16, side: -0.03, tilt: -0.06, knees: 0.17, feet: [0.12, 0.04], ...clasped(0, 0.12, 0.2) }),
  // sunk in the chair, hands over the stomach
  servatius: () => ({ lean: -0.12, bow: 0.14, side: -0.05, twist: -0.12, tilt: -0.08, knees: 0.2, feet: [0.06, 0.16], ...clasped(0, 0.17, 0.215) }),
  // elbow on the table, pressing the headphone to his ear
  wechtenbruch: (d) => ({ lean: 0.2, bow: 0.12, side: 0.08, tilt: 0.1, R: face([-0.155, -0.1, 0.075], [0.28, 0.93, -0.2], [1, -0.1, -0.15], 0.25, [-0.5, -1, 0.35]), L: flat(0.12, d + 0.03, 0.33) }),
  // cheek on the hand, reading into the microphone
  interpreter1: (d) => ({ lean: 0.28, side: -0.1, bow: 0.16, tilt: -0.1, L: face([0.095, -0.205, 0.105], [-0.12, 0.96, -0.05], [-0.8, 0.1, -0.6], 0.55, [0.5, -1, 0.4]), R: flat(-0.1, d + 0.03, 0.36, -1) }),
  // bent low, hand to the headphone
  interpreter2: (d) => ({ lean: 0.34, bow: 0.42, tilt: 0.05, R: face([-0.155, -0.1, 0.075], [0.28, 0.93, -0.2], [1, -0.1, -0.15], 0.25, [-0.5, -1, 0.35]), L: flat(0.13, d + 0.03, 0.34) }),
  steno1: (d) => ({ lean: 0.24, bow: 0.16, twist: 0.1, ...crossed(d + 0.03, 0.36) }),
  steno2: (d) => ({ lean: 0.4, bow: 0.5, side: 0.05, L: flat(0.14, d + 0.03, 0.34), R: writing(-0.1, d + 0.03, 0.36) }),
  // slouched, one arm out along the desk
  clerk1: (d) => ({ lean: 0.04, side: -0.12, twist: -0.12, tilt: -0.05, L: hand([0.17, d + 0.03, 0.42], [-0.3, 0, 0.95], [0, -1, 0], 0.4, [1, -0.5, -0.2]), R: thigh(-1) }),
  clerk2: (d) => ({ lean: 0.34, bow: 0.22, twist: 0.18, ...crossed(d + 0.03, 0.36) }),
  guard1: () => ({ lean: -0.05, bow: 0.03, knees: 0.17, L: thigh(1), R: thigh(-1) }),
  guard2: () => ({ lean: -0.02, bow: 0.05, tilt: 0.04, knees: 0.13, ...clasped(0, 0.115, 0.2) }),
  // legs stretched out, hands in his lap
  guard3: () => ({ lean: -0.1, bow: 0.06, knees: 0.05, feet: [0.2, 0.26], ...clasped(0.01, 0.115, 0.19) }),
  // elbows on his knees, looking at the floor
  officer1: () => ({ lean: 0.34, bow: 0.3, side: 0.04, knees: 0.3, ...clasped(0, 0.1, 0.36) }),
  // leaning on the rail of the stand towards the microphone
  witness_m: () => ({ lean: 0.24, bow: 0.04, tilt: 0.05, L: flat(0.12, 0.42, 0.43), R: hand([-0.12, 0.43, 0.42], [0.6, 0, 0.8], [0.1, -1, 0], 0.4, [-1, -0.6, 0]) }),
  witness_f: () => ({ lean: 0.18, bow: 0.1, tilt: -0.06, ...clasped(0, 0.43, 0.41) }),
};

export const UPRIGHT: Record<string, Pose> = {
  // right arm along the lectern, left hand on the hip, head to the bench
  hausner: { lean: 0.05, side: 0.05, twist: 0.05, bow: 0.02, tilt: 0.03, turn: -0.5, L: hand([0.205, 0.1, 0.0], [-0.72, -0.5, 0.48], [-1, 0, -0.1], 0.5, [1, -0.1, -0.7]), R: hand([-0.17, 0.235, 0.33], [0.25, -0.08, 0.96], [0, -1, 0], 0.35, [-1, -0.5, -0.2]) },
  // stiff, a little bent, fingertips on the shelf
  eichmann: { lean: 0.09, bow: 0.06, tilt: 0.06, turn: 0.35, L: hand([0.17, -0.165, 0.2], [-0.05, -0.8, 0.6], [0, -0.5, -0.86], 0.18), R: hand([-0.17, -0.165, 0.2], [0.05, -0.8, 0.6], [0, -0.5, -0.86], 0.18) },
  // one hand spread on the table, as he waits to speak
  bach: { lean: 0.12, bow: 0.02, turn: -0.1, L: hand([0.24, -0.1, 0.22], [0.1, -0.5, 0.86], [0, -1, -0.2], 0.12), R: hand([-0.23, -0.03, 0.04], [0.05, -1, 0.14], [1, 0, 0.15], 0.45) },
  // reading from a sheet held in front of him
  baror: { lean: 0.06, bow: 0.45, L: hand([0.13, 0.17, 0.27], [-0.5, 0.15, 0.86], [-0.2, 0.9, -0.3], 0.55), R: hand([-0.13, 0.17, 0.27], [0.5, 0.15, 0.86], [0.2, 0.9, -0.3], 0.55) },
  servatius: { lean: 0.14, bow: 0.1, tilt: 0.04, L: hand([0.17, -0.06, 0.27], [-0.3, -0.35, 0.9], [0, -1, 0], 0.2), R: hand([-0.17, -0.06, 0.27], [0.3, -0.35, 0.9], [0, -1, 0], 0.2) },
};
