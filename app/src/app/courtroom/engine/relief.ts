// A witness lifted out of the photograph taken of them at this stand in 1961: the outline cut out, the surface given depth, and the
// photograph itself left as it is. It is seen from about where the photographer stood; it turns a little with the viewer, and seen from
// too far round it gives way to a plain figure. How the pictures are made: pipeline/courtroom/README.md.
import * as THREE from 'three';

/** sizes in metres. x, y: the lower left corner from the point where the body meets the edge of the desk; ex, ey: the eyes */
export type Cut = { w: number; h: number; x: number; y: number; ex: number; ey: number; up: 0 | 1 };

/** the photographer: how far away, how high above the floor of the stage, and the direction from the witness (0 looks at the public) */
export const PRESS = { far: 3.4, high: 1.95, yaw: -0.72 };
/** the witness's place, and the height of the desk in front */
const STAND = new THREE.Vector3(4.14, 1.1, 0.3);
/** how far round one can go before the picture turns too, and before it gives way (radians) */
const GIVE = 0.3, RANGE = 1.15;

const VERT = `uniform sampler2D map; uniform vec3 eye; varying vec2 vUv;
  void main(){ vUv=uv; float d=texture2D(map,vec2((2.0+uv.x)/3.0,uv.y)).r*.64-.24; vec3 p=position; p+=(eye-p)*(d/eye.z);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`;
const FRAG = `uniform sampler2D map; uniform float fade,gain; varying vec2 vUv;
  float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  void main(){ vec2 u=clamp(vUv,.004,.996); float a=texture2D(map,vec2((1.0+u.x)/3.0,u.y)).r; a=clamp((a-.5)/max(fwidth(a),.02)+.5,0.0,1.0);
    if(a<.02||h(floor(gl_FragCoord.xy))>fade) discard; float g=texture2D(map,vec2(u.x/3.0,u.y)).r;
    g=pow(g,2.2)*gain; gl_FragColor=vec4(vec3(1.0,.965,.90)*g,a); }`;

export class Relief {
  readonly group = new THREE.Group(); readonly head = new THREE.Vector3();
  private mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private to = 1; private wanted = true;
  constructor(tex: THREE.Texture, readonly cut: Cut) {
    tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    const geo = new THREE.PlaneGeometry(cut.w, cut.h, 110, 150); geo.translate(cut.x + cut.w / 2, cut.y + cut.h / 2, 0);
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { map: { value: tex }, eye: { value: new THREE.Vector3(0, PRESS.high - STAND.y, PRESS.far) }, fade: { value: 0 }, gain: { value: 0.62 } } });
    mat.alphaToCoverage = true;
    this.mesh = new THREE.Mesh(geo, mat); this.mesh.frustumCulled = false; this.mesh.userData.noAO = true; this.group.add(this.mesh); this.group.position.copy(STAND); this.group.rotation.y = PRESS.yaw;
    this.head.copy(STAND).add(new THREE.Vector3(cut.ex * Math.cos(PRESS.yaw), cut.ey, -cut.ex * Math.sin(PRESS.yaw)));
  }
  /** true while the photograph is what one sees of the witness */
  get covers() { return this.wanted && this.to > 0; }
  leave() { this.wanted = false; }
  get gone() { return !this.wanted && this.mesh.material.uniforms.fade.value <= 0; }
  /** turns with the viewer; returns true while something changes */
  update(cam: THREE.Vector3, dt: number, still: boolean) {
    const a = Math.atan2(cam.x - STAND.x, cam.z - STAND.z) - PRESS.yaw, d = Math.atan2(Math.sin(a), Math.cos(a)), over = Math.abs(d) - GIVE;
    this.to = Math.abs(d) < RANGE ? 1 : 0; this.group.rotation.y = PRESS.yaw + (over > 0 ? Math.sign(d) * Math.min(over, RANGE - GIVE) : 0);
    const f = this.mesh.material.uniforms.fade, to = this.covers ? 1 : 0; if (f.value === to) return false;
    f.value = THREE.MathUtils.clamp(f.value + Math.sign(to - f.value) * dt * (still ? 99 : 1.8), 0, 1); return true;
  }
  dispose() { this.group.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.uniforms.map.value.dispose(); this.mesh.material.dispose(); }
}
