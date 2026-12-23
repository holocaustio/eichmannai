// Poses the rigged figures. Every bone rests with identity rotation in the figure's own frame
// (x = the figure's left, y = up, z = the way it faces), so a pose is written as directions and
// hand positions, not as bone angles.
import * as THREE from 'three';

/** `at` is the wrist. With `face` it is measured from the base of the skull and moves with the head; `elbow` is where the elbow points */
export type Hand = { at: [number, number, number]; face?: number; elbow?: [number, number, number]; palm?: [number, number, number]; point?: [number, number, number]; curl?: number };
export type Pose = {
  sit?: number;            // 0 standing … 1 seated
  hip?: number;            // height of the hip joint above the floor when seated
  lean?: number;           // torso forward, radians
  twist?: number;          // torso turn, radians
  bow?: number;            // head down, radians
  turn?: number;           // head turn, radians (+ = to the figure's left)
  tilt?: number;
  neck?: number;           // neck forward, radians
  jaw?: number;
  side?: number;           // torso sideways, radians (+ = towards the figure's right)
  knees?: number;          // spread
  feet?: [number, number]; // how far the left and right foot slide forward, metres
  L?: Hand; R?: Hand;      // hands, metres, in the figure frame, relative to the hip joint
};

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const basis = (d: THREE.Vector3, n: THREE.Vector3) => {
  const z = d.clone().normalize();
  const x = n.clone().addScaledVector(z, -n.dot(z)).normalize();
  const y = V().crossVectors(z, x);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};
const mapBasis = (d0: THREE.Vector3, n0: THREE.Vector3, d1: THREE.Vector3, n1: THREE.Vector3) => basis(d1, n1).multiply(basis(d0, n0).invert());

export class Rig {
  bones: Record<string, THREE.Bone> = {};
  rest: Record<string, THREE.Vector3> = {};
  q: Record<string, THREE.Quaternion> = {};
  hipRest: number;
  private palm: Record<string, THREE.Vector3> = {};
  private up: Record<string, string | undefined> = {}; // parent bone names

  constructor(public root: THREE.Object3D) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert();
    // glTF loaders strip the dots and de-duplicate names, so the bone's own name is kept in userData
    root.traverse((o) => {
      if (!(o as THREE.Bone).isBone) return;
      const n = ((o.userData.name as string) || o.name).replace(/\./g, '').replace(/_\d+$/, '');
      this.bones[n] = o as THREE.Bone;
      this.rest[n] = V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);
    });
    const nameOf = new Map(Object.entries(this.bones).map(([k, b]) => [b as THREE.Object3D, k]));
    for (const k in this.bones) this.up[k] = nameOf.get(this.bones[k].parent!);
    this.hipRest = this.rest.upperleg01L.y;
    for (const s of ['L', 'R']) {
      const w = this.rest['wrist' + s], i = this.rest['finger2-1' + s], p = this.rest['finger5-1' + s];
      const n = V().crossVectors(i.clone().sub(w), p.clone().sub(w)).normalize();
      this.palm[s] = s === 'L' ? n.negate() : n; // points out of the palm
    }
  }

  private set(n: string, world: THREE.Quaternion) {
    const b = this.bones[n]; if (!b) return;
    const pn = this.up[n];
    const pq = (pn && this.q[pn]) || new THREE.Quaternion();
    this.q[n] = world.clone();
    b.quaternion.copy(pq.clone().invert().multiply(world));
  }
  private follow(n: string) { // rest of the chain simply follows its parent
    const b = this.bones[n]; const pn = this.up[n];
    this.q[n] = ((pn && this.q[pn]) || new THREE.Quaternion()).clone(); b.quaternion.identity();
  }
  /** where a bone sits after the rotations set so far (figure frame) */
  private pos(n: string): THREE.Vector3 {
    const chain: string[] = [];
    for (let k: string | undefined = n; k; k = this.up[k]) chain.unshift(k);
    const p = this.bones[chain[0]].position.clone();
    for (let i = 1; i < chain.length; i++) p.add(this.bones[chain[i]].position.clone().applyQuaternion(this.q[chain[i - 1]] || new THREE.Quaternion()));
    return p;
  }

  apply(o: Pose) {
    const sit = o.sit ?? 0;
    const hip = THREE.MathUtils.lerp(this.hipRest, o.hip ?? 0.52, sit);
    this.q = {};
    const root = this.bones.root;
    root.position.copy(this.rest.root).add(V(0, hip - this.hipRest, 0));
    const lean = o.lean ?? 0, tw = o.twist ?? 0, side = o.side ?? 0;
    const E = (x: number, y: number, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
    this.set('root', E(-0.16 * sit, 0));
    ['spine05', 'spine04', 'spine03', 'spine02', 'spine01'].forEach((n, i) => { const k = (i + 1) / 5; this.set(n, E(-0.16 * sit * (1 - k) + (lean + 0.10 * sit) * Math.sin((k * Math.PI) / 2), tw * k, side * k)); });
    const bow = o.bow ?? 0, turn = o.turn ?? 0, tilt = o.tilt ?? 0;
    const fw = o.neck ?? 0.2; // the neck slants forward, the head stays level on it
    ['neck01', 'neck02', 'neck03', 'head'].forEach((n, i) => { const k = (i + 1) / 4; this.set(n, E(lean * (1 - k) + bow * k + fw * [0.8, 1, 0.6, 0][i], tw + turn * k, side * (1 - k) + tilt * k)); });
    this.follow('jaw'); this.set('jaw', this.q.head.clone().multiply(E(o.jaw ?? 0, 0)));
    this.set('eyeL', this.q.head.clone()); this.set('eyeR', this.q.head.clone());
    for (const s of ['L', 'R'] as const) {
      const sx = s === 'L' ? 1 : -1;
      this.follow('pelvis' + s);
      const legDir = (a: string, b: string) => this.rest[b].clone().sub(this.rest[a]).normalize();
      const spread = (o.knees ?? 0.1) * sx;
      const thigh = V(spread, -0.08, 1).normalize().multiplyScalar(sit).add(V(0.03 * sx, -1, 0.02).multiplyScalar(1 - sit)).normalize();
      const slide = (o.feet?.[s === 'L' ? 0 : 1] ?? -0.02) * sit;
      const shin = V(0.02 * sx - (slide > 0.1 ? spread * 0.8 : 0), -1, slide / 0.42).normalize();
      const fwd = V(0, 0, 1);
      const qT = mapBasis(legDir('upperleg01' + s, 'lowerleg01' + s), fwd, thigh, V(0, sit, 1 - sit + 0.001).normalize());
      this.set('upperleg01' + s, qT); this.set('upperleg02' + s, qT);
      const qS = mapBasis(legDir('lowerleg01' + s, 'foot' + s), fwd, shin, fwd);
      this.set('lowerleg01' + s, qS); this.set('lowerleg02' + s, qS);
      this.set('foot' + s, E(0, spread * 0.6));
      this.arm(s, o[s] ?? { at: [0.3 * sx, 0.02, 0.05], palm: [-sx, 0, 0], point: [0, -1, 0.15], curl: 0.35 }, hip);
    }
  }

  private arm(s: 'L' | 'R', h: Hand, hip: number) {
    const sx = s === 'L' ? 1 : -1, r = this.rest, n = (b: string) => b + s;
    this.follow(n('clavicle')); this.follow(n('shoulder01'));
    const A = this.pos(n('upperarm01')); const T = V(h.at[0], h.at[1] + hip, h.at[2]);
    if (h.face) T.lerp(V(...h.at).applyQuaternion(this.q.head).add(this.pos('head')), h.face);
    const l1 = r[n('upperarm01')].distanceTo(r[n('lowerarm01')]), l2 = r[n('lowerarm01')].distanceTo(r[n('wrist')]);
    const d = T.clone().sub(A); const L = Math.min(d.length(), (l1 + l2) * 0.995); d.normalize();
    const c = THREE.MathUtils.clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1);
    const pole = h.elbow ? V(...h.elbow) : V(0.34 * sx, -1, -0.5); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const elbow = A.clone().addScaledVector(d, l1 * c).addScaledVector(pole, l1 * Math.sqrt(1 - c * c));
    const wrist = A.clone().addScaledVector(d, L);
    const uD = elbow.clone().sub(A).normalize(), fD = wrist.clone().sub(elbow).normalize();
    const uR = r[n('lowerarm01')].clone().sub(r[n('upperarm01')]).normalize(), fR = r[n('wrist')].clone().sub(r[n('lowerarm01')]).normalize();
    // keep the elbow hinge's plane so sleeves do not wring
    const hingeR = V().crossVectors(uR, fR); if (hingeR.length() < 0.05) hingeR.set(-sx, 0, 0).cross(uR);
    const hinge = V().crossVectors(uD, fD); if (hinge.length() < 0.02) hinge.copy(V().crossVectors(uD, pole)).negate();
    const qU = mapBasis(uR, hingeR.normalize(), uD, hinge.normalize());
    const qF = mapBasis(fR, hingeR, fD, hinge);
    this.set(n('upperarm01'), new THREE.Quaternion().slerpQuaternions(new THREE.Quaternion().setFromUnitVectors(uR, uD), qU, 0.6)); this.set(n('upperarm02'), qU);
    this.set(n('lowerarm01'), qF);
    const hR = r[n('finger3-1')].clone().sub(r[n('wrist')]).normalize();
    const point = h.point ? V(...h.point).normalize() : fD.clone().setY(Math.min(fD.y, 0) * 0.2).normalize();
    const palm = h.palm ? V(...h.palm) : V(0, -1, 0);
    const qH = mapBasis(hR, this.palm[s], point, palm);
    this.set(n('lowerarm02'), new THREE.Quaternion().slerpQuaternions(qF, qH.clone().multiply(new THREE.Quaternion().setFromUnitVectors(hR, fR).invert()), 0.3));
    this.set(n('wrist'), qH);
    const curl = h.curl ?? 0.25; const mid = r[n('finger3-3')].clone().sub(r[n('finger3-1')]).normalize();
    for (let f = 1; f <= 5; f++) {
      const dir = r[n(`finger${f}-3`)].clone().sub(r[n(`finger${f}-1`)]).normalize(); const thumb = f === 1;
      const close = thumb ? new THREE.Quaternion() : new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(dir, mid), 0.72); const d2 = dir.clone().applyQuaternion(close);
      const ax = V().crossVectors(d2, this.palm[s]).normalize(); const bend = thumb ? [0.12, 0.2, 0.3] : [0.55, 1.35, 1.9]; const k = curl * (thumb ? 1 : 0.86 + 0.11 * (f - 2));
      for (let j = 1; j <= 3; j++) this.set(n(`finger${f}-${j}`), qH.clone().multiply(new THREE.Quaternion().setFromAxisAngle(ax, k * bend[j - 1])).multiply(close));
    }
  }
}
