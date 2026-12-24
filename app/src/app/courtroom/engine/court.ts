// The courtroom itself: loads the room and the people, lights them, and moves the camera and the figures.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { Rig, type Hand, type Pose } from './pose';
import { PEOPLE, SHOTS, VIEWS, sitting, standing, type Person, type Spot } from './cast';
import { Relief, type Cut } from './relief';

const V3 = THREE.Vector3;
/** height of the hall floor, which rises towards the back */
const hallFloor = (z: number) => -0.78 + Math.max(0, z - 7.2) * 0.125;
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp;

type Shell = { material: THREE.Material; uFade: { value: number } };
type Figure = {
  p: Person; root: THREE.Object3D; rig: Rig | null; meshes: THREE.Object3D[]; fade: { value: number }; cloth: THREE.Mesh[];
  on: boolean; up: number; upTo: number; speak: number; speaking: boolean; turn: number; seed: number; rise?: Spot;
  chair?: THREE.Object3D; chairAt?: THREE.Vector3; proxy: THREE.Mesh; head: THREE.Vector3;
};
export type Quality = 'high' | 'low';
export type Events = {
  progress?: (k: number) => void;
  hover?: (id: string | null) => void;
  pick?: (id: string | null) => void;
  /** screen position of the tag above a figure, or null when it is out of sight */
  tag?: (id: string | null, x: number, y: number) => void;
  /** the viewer took hold of the camera */
  hold?: () => void;
};
export type LightmapInfo = { stage: number; hall: number };

const mixHand = (a: Hand | undefined, b: Hand | undefined, t: number): Hand | undefined => {
  if (!a || !b) return b ?? a;
  const m = (u: number[] | undefined, v: number[] | undefined) => (u && v ? (u.map((x, i) => lerp(x, v[i], t)) as [number, number, number]) : ((v ?? u) as [number, number, number] | undefined));
  return { at: m(a.at, b.at)!, palm: m(a.palm, b.palm), point: m(a.point, b.point), elbow: m(a.elbow ?? (b.elbow && [0, -1, -0.5]), b.elbow ?? (a.elbow && [0, -1, -0.5])), face: lerp(a.face ?? 0, b.face ?? 0, t), curl: lerp(a.curl ?? 0.25, b.curl ?? 0.25, t) };
};
const mixPose = (a: Pose, b: Pose, t: number): Pose => {
  const o: Pose = {};
  for (const k of ['sit', 'hip', 'lean', 'twist', 'bow', 'turn', 'tilt', 'side', 'jaw', 'knees'] as const) o[k] = lerp(a[k] ?? (k === 'knees' ? 0.16 : k === 'hip' ? 0.55 : 0), b[k] ?? (k === 'knees' ? 0.16 : k === 'hip' ? 0.55 : 0), t);
  if (a.feet) o.feet = [a.feet[0] * (1 - t), a.feet[1] * (1 - t)];
  o.L = mixHand(a.L, b.L, t); o.R = mixHand(a.R, b.R, t);
  return o;
};

/** how much of a photographed face is its own light, and how much the room's */
const FACE = { own: 0.23, lit: 0.27, contrast: 1.16, mid: 0.27 };
/** length of each man's hair, in metres: grown from the hairline in his photograph */
const HAIR: Record<string, number> = { eichmann: 0.007, landau: 0.0035, raveh: 0.005, halevi: 0.011, hausner: 0.004, servatius: 0.013, bach: 0.008, baror: 0.008 };
const LookShader = {
  uniforms: { tDiffuse: { value: null }, mono: { value: 0 }, time: { value: 0 }, aspect: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float mono,time,aspect; varying vec2 vUv;
    float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; vec2 d=(vUv-.5)*vec2(min(aspect,1.4),1.0);
      float g=dot(c,vec3(.30,.56,.14)); g=smoothstep(-.03,.90,g); vec3 bw=vec3(g)*vec3(1.0,.985,.955);
      c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12); c=mix(c,c*c*(3.0-2.0*c),.62);
      float n=h(floor(gl_FragCoord.xy*.7)+floor(time*18.0)*7.13)-.5;
      c=mix(c,bw+n*.09*(1.0-abs(g*2.0-1.0)*.5),mono); c*=1.0-dot(d,d)*mix(.32,.75,mono);
      c+=(h(gl_FragCoord.xy)-.5)/255.0; gl_FragColor=vec4(c,1.0); }`,
};

const GRAIN = `varying vec3 vCut;
  float hh(vec3 p){ p=fract(p*.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;

/** averages many slightly different frames of a still view, the way a camera exposes a photograph */
class ExposurePass extends Pass {
  n = 0; private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget;
  private quad: FullScreenQuad; private mat = new THREE.ShaderMaterial({
    uniforms: { now: { value: null }, sum: { value: null }, w: { value: 1 } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
    fragmentShader: 'uniform sampler2D now,sum; uniform float w; varying vec2 vUv; void main(){ vec4 c=texture2D(now,vUv); gl_FragColor=w>=1.0?c:mix(texture2D(sum,vUv),c,w); }' });
  constructor(type: THREE.TextureDataType) { super(); const o = { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.NearestFilter }; o.minFilter = THREE.NearestFilter as never; this.a = new THREE.WebGLRenderTarget(4, 4, o); this.b = this.a.clone(); this.quad = new FullScreenQuad(this.mat); }
  setSize(w: number, h: number) { this.a.setSize(w, h); this.b.setSize(w, h); this.n = 0; }
  render(r: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
    const u = this.mat.uniforms; u.now.value = read.texture; u.sum.value = this.a.texture; u.w.value = 1 / (this.n + 1);
    r.setRenderTarget(this.b); this.quad.render(r); [this.a, this.b] = [this.b, this.a];
    u.now.value = this.a.texture; u.w.value = 1; r.setRenderTarget(write); this.quad.render(r); this.n++;
  }
  dispose() { this.a.dispose(); this.b.dispose(); this.mat.dispose(); this.quad.dispose(); }
}
/** low-discrepancy sample positions */
const halton = (i: number, b: number) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const EXPOSURE = 56;

/** small devices: the scanned materials at half size, a quarter of the memory */
const halved = new WeakSet<object>();
function halve(t: THREE.Texture) {
  const im = t.source.data as ImageBitmap | null; if (!im || halved.has(t.source) || im.width < 512) return; halved.add(t.source);
  const c = document.createElement('canvas'); c.width = im.width >> 1; c.height = im.height >> 1; const x = c.getContext('2d'); if (!x) return;
  x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); t.source.data = c; t.needsUpdate = true; im.close?.();
}

export class Court {
  private film: ExposurePass | null = null; private rest = 0; private holding = false; private full = 1; private seen = new Float32Array(9);
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls; private composer: EffectComposer | null = null; private ao: GTAOPass | null = null; private look = new ShaderPass(LookShader);
  private figures = new Map<string, Figure>(); private spots: THREE.SpotLight[] = []; private crowd: THREE.InstancedMesh[] = []; private crowdFade = { value: 0 }; private crowdOn = false;
  private keys = new Set<string>(); private raf = 0; private last = 0; private t = 0; private frame = 0; private dead = false; private visible = true;
  private fly: { a: THREE.Vector3; b: THREE.Vector3; ta: THREE.Vector3; tb: THREE.Vector3; t: number; d: number } | null = null;
  private seated: string | null = null; private walking = false; private hovered: string | null = null; private selected: string | null = null; private still: boolean;
  private ro: ResizeObserver; private io: IntersectionObserver; private off: (() => void)[] = []; private shadowsDirty = 3; private slow = 0; private scale = 1;
  private ray = new THREE.Raycaster(); private relief: Relief | null = null; private leaving: Relief[] = []; private asked = ''; private lens = 42; private lensTo = 42; private drift = 0;

  constructor(private host: HTMLElement, private url: (name: string) => string, private lm: LightmapInfo, private ev: Events, public quality: Quality) {
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    this.scale = this.full = Math.min(window.devicePixelRatio || 1, 2); if (quality !== 'high') this.scale = Math.min(this.scale, 1.5);
    r.setPixelRatio(this.scale); r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.75;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none'; r.domElement.tabIndex = 0;
    r.domElement.setAttribute('role', 'img'); r.domElement.setAttribute('aria-label', 'A 3D model of the courtroom. Drag to look around, arrow keys to walk.');
    host.appendChild(r.domElement);
    this.scene.background = new THREE.Color(0x0b0a09);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.06, 60);
    const c = (this.controls = new OrbitControls(this.camera, r.domElement));
    c.enableDamping = true; c.dampingFactor = 0.09; c.screenSpacePanning = true; c.minDistance = 0.4; c.maxDistance = 22; c.maxPolarAngle = Math.PI * 0.94; c.zoomToCursor = true; c.zoomSpeed = 0.7;
    c.addEventListener('start', () => { this.fly = null; this.drift = 0; this.ev.hold?.(); });
    this.still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const v = VIEWS[0]; this.camera.position.set(...v.from); c.target.set(...v.to); c.update();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host);
    this.io = new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; if (this.visible) this.kick(); }); this.io.observe(host);
    this.listen();
  }

  // ---------------------------------------------------------------- loading
  async load() {
    const names = ['room.glb', 'people.glb', 'crowd.glb', 'lm_stage.webp', 'lm_hall.webp']; const share = [0.22, 0.5, 0.14, 0.08, 0.06]; const got = names.map(() => 0);
    const report = () => this.ev.progress?.(got.reduce((s, g, i) => s + g * share[i], 0));
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const glb = (i: number) => loader.loadAsync(this.url(names[i]), (e) => { got[i] = e.total ? Math.min(1, e.loaded / e.total) : 0.5; report(); }).then((g) => { got[i] = 1; report(); return g; });
    const tex = (i: number) => new THREE.TextureLoader().loadAsync(this.url(names[i])).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.channel = 1; t.anisotropy = 4; got[i] = 1; report(); return t; });
    const [room, people, crowd, lmStage, lmHall] = await Promise.all([glb(0), glb(1), glb(2), tex(3), tex(4)]);
    if (this.dead) return;
    this.buildRoom(room.scene, lmStage, lmHall); this.lights();
    this.probe();
    this.buildPeople(people.scene); this.buildCrowd(crowd.scene);
    this.post(); this.resize(); this.kick();
  }

  private bakedMaterial(m: THREE.MeshStandardMaterial, map: THREE.Texture, k: number) {
    m.lightMap = map; m.lightMapIntensity = k * Math.PI;
    // the baked light already holds the bounce, so the probe only adds reflections here
    // a light map knows nothing of the grain: let the relief of the scan lean towards or away from the light bars overhead
    const relief = `\n #ifdef USE_NORMALMAP_TANGENTSPACE\n { vec3 up = normalize( ( viewMatrix * vec4( 0.0, 0.86, 0.5, 0.0 ) ).xyz ); float a = dot( nonPerturbedNormal, up ), b = dot( normal, up ); irradiance *= clamp( 1.0 + 1.5 * ( b - a ), 0.45, 1.6 ); }\n #endif\n`;
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n irradiance = vec3( 0.0 );').replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '') + relief); };
    m.customProgramCacheKey = () => 'baked';
  }
  private chairs: THREE.Object3D[] = []; private seat: THREE.Object3D | null = null; private hallMats = new Set<THREE.MeshStandardMaterial>();
  private buildRoom(g: THREE.Object3D, stage: THREE.Texture, hall: THREE.Texture) {
    const max = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const under = (o: THREE.Object3D, n: string) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (q.name === n) return true; return false; };
    for (const o of [...g.children]) {
      const kind = o.name;
      if (/^seat/.test(kind)) { this.seat = o; g.remove(o); continue; }
      if (/^chair_/.test(kind)) { g.remove(o); continue; }
      if (/^c[a-z]\d/.test(kind)) this.chairs.push(o);
    }
    g.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const mat = (m.material as THREE.MeshStandardMaterial); const s = under(m, 'stage'), h = under(m, 'hall');
      for (const t of [mat.map, mat.normalMap, mat.roughnessMap]) if (t) { t.anisotropy = max; if (this.quality === 'low') halve(t); }
      if (s || h) {
        const c = mat.clone(); m.material = c;
        if (/lamp|light|glow/.test(mat.name) || (mat.emissive && mat.emissive.getHex())) { m.receiveShadow = false; return; }
        this.bakedMaterial(c, s ? stage : hall, s ? this.lm.stage : this.lm.hall); if (h) this.hallMats.add(c); m.receiveShadow = true; m.castShadow = s;
      } else if (/glass/.test(mat.name)) {
        const c = new THREE.MeshPhysicalMaterial({ color: 0xdfeeea, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.045, depthWrite: false, side: /pane|glass/.test(mat.name) && mat.side === THREE.FrontSide ? THREE.FrontSide : THREE.DoubleSide, envMapIntensity: 0.9 }); m.material = c; m.userData.noAO = true; m.renderOrder = 5;
      } else if (mat.transparent) {
        m.castShadow = false; m.receiveShadow = true; m.userData.noAO = true; mat.depthWrite = false; m.renderOrder = 4;
      } else if (under(m, 'booth_roof')) {
        m.castShadow = false; m.userData.noAO = true;
      } else { m.castShadow = m.receiveShadow = true; }
    });
    this.scene.add(g);
  }

  private lights() {
    for (const [x, tx] of [[-5.2, -1.5], [5.2, 1.5]]) {
      const l = new THREE.SpotLight(new THREE.Color(1, 0.95, 0.88), 900 / (4 * Math.PI), 0, 1.15 / 2, 0.8, 2);
      l.position.set(x, 6.5, 6.2); l.target.position.set(tx, 0.8, -1.2); l.castShadow = true;
      const n = this.quality === 'high' ? 2048 : 1024; l.shadow.mapSize.set(n, n); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.018; l.shadow.radius = 3; l.shadow.camera.near = 2; l.shadow.camera.far = 20;
      this.scene.add(l, l.target); this.spots.push(l);
    }
  }
  private fill = new THREE.HemisphereLight(0xfff9f2, 0x4a4340, 0.95);
  /** what the room looks like from the stage and from the hall: this lights the figures */
  private probe() {
    const pm = new THREE.PMREMGenerator(this.renderer); this.renderer.shadowMap.needsUpdate = true;
    const at = (x: number, y: number, z: number) => {
      const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: false }); const cam = new THREE.CubeCamera(0.1, 50, rt); cam.position.set(x, y, z); this.scene.add(cam);
      const tone = this.renderer.toneMapping; this.renderer.toneMapping = THREE.NoToneMapping; cam.update(this.renderer, this.scene); this.renderer.toneMapping = tone; this.scene.remove(cam);
      const env = pm.fromCubemap(rt.texture).texture; rt.dispose(); return env;
    };
    const hall = at(0, 1.4, 11), stage = at(0, 1.7, -0.3);
    this.scene.add(this.fill); this.scene.environment = stage; this.hallEnv = hall; this.hallMats.forEach((m) => { m.envMap = hall; });
    pm.dispose();
  }
  private hallEnv: THREE.Texture | null = null;

  /** figures appear and leave through a fine dissolve */
  private shell(m: THREE.Material, fade: { value: number }, grain = { value: 1 }, strand?: { k: number; len: number }): THREE.Material {
    const skin = /^skin/.test(m.name), wool = !skin && !/^(face|hair|eyes|brow|lens|plastic|tortoise|metal|shoes|cap_peak)/.test(m.name);
    let c = m.clone() as THREE.MeshStandardMaterial;
    if (wool) {
      const f = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(f, m as THREE.MeshStandardMaterial); f.defines = { STANDARD: '', PHYSICAL: '' };
      // black cloth shows its folds only by what it catches of the light: gowns a little more than suits
      const gown = m.name.startsWith('robe'); if (/navy/.test(m.name)) f.normalScale.setScalar(0.6); f.roughness = gown ? 0.78 : 0.86; f.sheen = gown ? 0.6 : /navy/.test(m.name) ? 0.18 : 0.4; f.sheenRoughness = 0.5; f.sheenColor = new THREE.Color(0.34, 0.335, 0.35); c = f;
    }
    c.onBeforeCompile = (s) => {
      if (skin) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'vec3 irradiance = dotNL * directLight.color; vec3 wrapNL = clamp( ( dot( geometryNormal, directLight.direction ) + vec3( .08, .05, .04 ) ) / ( 1.0 + vec3( .08, .05, .04 ) ), 0.0, 1.0 ); vec3 bleed = wrapNL * directLight.color; reflectedLight.directDiffuse += max( bleed - irradiance, 0.0 ) * BRDF_Lambert( material.diffuseColor ) * .6;'));
      s.uniforms.uFade = fade;
      if (/^face/.test(m.name)) for (const [k, v] of [['map', 'diffuseColor'], ['emissivemap', 'totalEmissiveRadiance']]) s.fragmentShader = s.fragmentShader.replace(`#include <${k}_fragment>`, `#include <${k}_fragment>\n ${v}.rgb *= pow( max( dot( ${k === 'map' ? 'sampledDiffuseColor' : 'emissiveColor'}.rgb, vec3( .3, .6, .1 ) ), .002 ) / ${FACE.mid}, ${(FACE.contrast - 1).toFixed(2)} );`);
      // hair takes no shine from the lamps
      if (/^face/.test(m.name) && c.vertexColors) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor *= 1.0 - .85 * vColor.a; material.specularColorBlended *= 1.0 - .85 * vColor.a; material.specularF90 *= 1.0 - .85 * vColor.a;');
      if (strand) {
        // one of several thin layers over the scalp: together they read as separate hairs
        s.uniforms.uK = { value: strand.k }; s.uniforms.uLen = { value: strand.len };
        s.vertexShader = 'uniform float uK, uLen;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float back = smoothstep( .25, -.5, objectNormal.z ); transformed += normalize( objectNormal + vec3( 0.0, mix( -.45, -1.9, back ), mix( -.35, .1, back ) ) * uK ) * uLen * uK * color.a * mix( .3, 1.0, smoothstep( -.1, .75, objectNormal.y ) );');
        s.fragmentShader = 'uniform float uK;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n vec2 hc = vMapUv * 640.0, hq = fract( hc ) - .5; float hn = fract( sin( dot( floor( hc ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); if ( hn < uK * .9 || dot( hq, hq ) > .32 * ( 1.0 - .55 * uK ) || vColor.a < .3 + .4 * hn ) discard; diffuseColor.rgb *= .72 + .5 * uK;');
      }
      if (skin || wool) {
        // threads and pores: worked out from the garment's own cut, so they hold up at any distance
        s.uniforms.uGrain = grain;
        s.vertexShader = 'varying vec3 vCut; uniform float uGrain;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCut = position * uGrain;');
        s.fragmentShader = GRAIN + s.fragmentShader
          .replace('#include <map_fragment>', '#include <map_fragment>\n' + (skin ? 'float sl = dot( diffuseColor.rgb, vec3( .3, .6, .1 ) ); diffuseColor.rgb = mix( vec3( sl ), diffuseColor.rgb, .68 ) * vec3( .98, 1.0, 1.02 ); diffuseColor.rgb *= 1.0 + .07 * ( vn( vCut * 260.0 ) - .5 ) + .06 * ( vn( vCut * 60.0 ) - .5 );' : 'vec3 th = vCut * 2600.0; float tk = 1.0 - smoothstep( .35, 1.6, length( fwidth( th ) ) ); float tw = sin( th.x + th.z + th.y ) * .6 + sin( th.y * 1.9 - th.x ) * .4; diffuseColor.rgb *= 1.0 + tk * .16 * tw + .16 * ( vn( vCut * 38.0 ) - .5 ) + .12 * ( vn( vCut * 420.0 ) - .5 );'))
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (skin ? 'float pk = 1.0 - smoothstep( .4, 1.8, length( fwidth( vCut * 900.0 ) ) ); normal = normalize( normal + pk * .16 * ( vec3( vn( vCut * 900.0 ), vn( vCut * 900.0 + 17.0 ), .5 ) - .5 ) );' : 'normal = normalize( normal + tk * .10 * vec3( cos( th.x + th.z + th.y ), cos( th.y * 1.9 - th.x ), 0.0 ) );'));
      }
      s.fragmentShader = 'uniform float uFade;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float dz=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); if(dz>uFade) discard;');
    };
    c.customProgramCacheKey = () => (skin ? 'skin' : wool ? 'wool' : strand ? 'strand' : /^face/.test(m.name) ? 'face' : 'figure'); return c;
  }
  private dress(root: THREE.Object3D, fade: { value: number }) {
    const out: THREE.Object3D[] = [], soft: THREE.Mesh[] = []; const cache = new Map<THREE.Material, THREE.Material>(); const heads: [THREE.SkinnedMesh, THREE.Material, number][] = [];
    root.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return; const src = m.material as THREE.MeshStandardMaterial, n = src.name;
      let c = cache.get(src) as THREE.MeshStandardMaterial | undefined;
      if (!c) {
        const sk = m as THREE.SkinnedMesh, col = new V3().setFromMatrixColumn(sk.isSkinnedMesh ? sk.skeleton.boneInverses[0] : m.matrix, 0);
        const unit = col.length() * root.getWorldScale(new V3()).x;
        c = this.shell(src, fade, { value: unit }) as THREE.MeshStandardMaterial; cache.set(src, c); if (/^face/.test(n) && m.geometry.getAttribute('color')) heads.push([sk, src, unit]);
        if (/^skin/.test(n)) { c.roughness = 0.5; c.bumpMap = c.map; c.bumpScale = 0.5; }
        // the photographed heads already hold the light of the day: the room only tints and shades them
        if (/^face/.test(n)) { c.color.setScalar(FACE.lit); c.emissive.setScalar(FACE.own); c.emissiveMap = c.map; c.roughness = 0.62; c.envMapIntensity = 0.5; if (c.map) c.map.anisotropy = 8; }
        if (/^hair/.test(n)) { c.transparent = false; c.alphaTest = 0.5; c.roughness = 0.5; }
        if (n === 'lens') { c.opacity = 0.05; c.depthWrite = false; }
        if (c.map && !/^face/.test(n)) c.map.anisotropy = 4;
      }
      m.material = c; const fine = /^(hair|brow|lens|eyes)/.test(n); m.userData.noAO = fine; m.castShadow = !/^(brow|lens|eyes)/.test(n); m.receiveShadow = n !== 'lens'; m.frustumCulled = false; out.push(m);
      if (/^hair/.test(n)) soft.push(m);
    });
    for (const [m, src, unit] of heads) {
      const g = m.geometry, a = g.getAttribute('color'), ix = g.index!, keep: number[] = [];
      for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (t.some((v) => a.getW(v) > 0.3)) keep.push(...t); }
      const part = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) part.setAttribute(k, g.attributes[k]); part.setIndex(keep);
      const len = (HAIR[src.name.split('@')[1]] ?? 0.005) / unit, n = this.quality === 'high' ? 7 : 3;
      for (let i = 1; i <= n; i++) {
        const c = this.shell(src, fade, undefined, { k: i / n, len }) as THREE.MeshStandardMaterial, w = m.material as THREE.MeshStandardMaterial;
        c.color.copy(w.color); c.emissive.copy(w.emissive); c.emissiveMap = c.map; c.roughness = 0.6; c.envMapIntensity = 0.5;
        const e = new THREE.SkinnedMesh(part, c); e.bind(m.skeleton, m.bindMatrix); e.position.copy(m.position); e.quaternion.copy(m.quaternion); e.scale.copy(m.scale); e.castShadow = false; e.receiveShadow = true; e.frustumCulled = false; e.userData.noAO = true; e.userData.strand = true; m.parent!.add(e); out.push(e);
      }
    }
    // hair: a solid core, then the fine ends blended over it
    for (const m of soft) {
      const c = this.shell(m.material as THREE.Material, fade) as THREE.MeshStandardMaterial; c.name = 'hair_ends'; c.transparent = true; c.depthWrite = false; c.alphaTest = 0.03;
      const e = m.clone() as THREE.Mesh; e.material = c; e.castShadow = false; e.renderOrder = 2; e.userData.noAO = true; if ((m as THREE.SkinnedMesh).isSkinnedMesh) (e as THREE.SkinnedMesh).bind((m as THREE.SkinnedMesh).skeleton, (m as THREE.SkinnedMesh).bindMatrix); m.parent!.add(e); out.push(e);
    }
    return out;
  }

  private buildPeople(g: THREE.Object3D) {
    const src = new Map(g.children.map((o) => [o.name, o]));
    // second copies are taken before anyone is posed
    const count = new Map<string, number>(); const body = PEOPLE.map((p) => { const o = src.get(p.model), n = count.get(p.model) ?? 0; count.set(p.model, n + 1); return o && n ? cloneSkinned(o) : o; });
    PEOPLE.forEach((p, i) => {
      const fade = { value: 0 }; const root = new THREE.Group(); root.position.set(...p.at); root.rotation.y = p.face; root.scale.setScalar(p.size ?? 1); let rig: Rig | null = null; let meshes: THREE.Object3D[] = [];
      const s = body[i];
      if (s) { const o = s; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); root.add(o); rig = new Rig(o); }
      const proxy = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.75, 4, 10), new THREE.MeshBasicMaterial()); proxy.visible = false; proxy.userData.id = p.id; proxy.position.y = 0.68;
      if (s) root.add(proxy);
      this.scene.add(root); if (rig) meshes = this.dress(rig.root, fade);
      const f: Figure = { p, root, rig, meshes, fade, cloth: meshes.filter((m) => (m as THREE.Mesh).morphTargetInfluences?.length) as THREE.Mesh[], on: false, rise: p.rise, up: p.stands ? 1 : 0, upTo: p.stands ? 1 : 0, speak: 0, speaking: false, turn: p.look ?? 0, seed: i * 1.7, proxy, head: new V3(0, 1.3, 0) };
      const w = new V3(...p.at); let best = 0.5;
      for (const c of this.chairs) { const d = Math.hypot(c.position.x - w.x, c.position.z - w.z); if (d < best) { best = d; f.chair = c; f.chairAt = c.position.clone(); } }
      root.visible = false; this.figures.set(p.id, f); this.pose(f);
    });
  }

  private buildCrowd(g: THREE.Object3D) {
    const rnd = mulberry(7); const seats: { x: number; y: number; z: number }[] = [];
    for (let r = 0; r < 16; r++) { const z = 7.6 + r * 0.98; for (const [a, b] of [[-9.6, -4.7], [-3.6, 3.6], [4.7, 9.6]]) { const n = Math.floor((b - a) / 0.56); for (let k = 0; k < n; k++) seats.push({ x: a + ((k + 0.5) * (b - a)) / n, y: hallFloor(z), z }); } }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new V3(1, 1, 1), P = new V3(), up = new V3(0, 1, 0);
    if (this.seat) {
      this.seat.updateMatrixWorld(true);
      this.seat.traverse((o) => {
        const m = o as THREE.Mesh; if (!m.isMesh) return; const mat = (m.material as THREE.MeshStandardMaterial).clone(); mat.envMap = this.hallEnv;
        const geo = m.geometry.clone();
        // the file stores compressed integers: unpack them before scaling
        for (const k of ['position', 'normal']) { const s = geo.getAttribute(k); if (!s) continue; const a = new Float32Array(s.count * 3); for (let i = 0; i < s.count; i++) a.set([s.getX(i), s.getY(i), s.getZ(i)], i * 3); geo.setAttribute(k, new THREE.BufferAttribute(a, 3)); }
        geo.applyMatrix4(m.matrixWorld); const im = new THREE.InstancedMesh(geo, mat, seats.length);
        Q.setFromAxisAngle(up, Math.PI); seats.forEach((s, i) => im.setMatrixAt(i, M.compose(P.set(s.x, s.y, s.z), Q, S))); im.frustumCulled = false; this.scene.add(im);
      });
    }
    const kinds = [...g.children]; const who: number[][] = kinds.map(() => []);
    const every = this.quality === 'high' ? 0.86 : 0.5; seats.forEach((s, i) => { if (rnd() < every) who[Math.floor(rnd() * 0.999 * kinds.length * (rnd() < 0.2 ? 1 : 0.99))].push(i); });
    const tint = new THREE.Color();
    kinds.forEach((k, ki) => {
      k.position.set(0, 0, 0); k.updateMatrixWorld(true); const rig = new Rig(k);
      rig.apply({ sit: 1, hip: 0.5, lean: ki % 2 ? 0.06 : -0.04, bow: 0.05 + 0.04 * (ki % 3), knees: 0.14, L: { at: [0.12, 0.13, 0.28], palm: [0, -1, 0], point: [-0.6, -0.2, 0.8], curl: 0.4 }, R: { at: [-0.12, ki % 3 === 0 ? 0.16 : 0.13, 0.3], palm: [0, -1, 0], point: [0.6, -0.2, 0.8], curl: 0.4 } });
      k.updateMatrixWorld(true);
      k.traverse((o) => {
        const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; m.skeleton.update();
        const src = m.geometry, pos = src.getAttribute('position'), a = new Float32Array(pos.count * 3), v = new V3(); const inv = k.matrixWorld.clone().invert();
        for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); a.set([v.x, v.y, v.z], i * 3); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(a, 3)); if (src.getAttribute('uv')) geo.setAttribute('uv', src.getAttribute('uv')); geo.setIndex(src.index); geo.computeVertexNormals();
        const base = m.material as THREE.MeshStandardMaterial; const mat = this.shell(base, this.crowdFade) as THREE.MeshStandardMaterial; mat.envMap = this.hallEnv; mat.envMapIntensity = 1.15;
        const im = new THREE.InstancedMesh(geo, mat, who[ki].length); const r2 = mulberry(ki + 50); const cloth = !/^(skin|eyes|hair|brow|shoes|lens|plastic)/.test(base.name);
        who[ki].forEach((si, i) => { const s = seats[si]; Q.setFromAxisAngle(up, Math.PI + clamp(s.x * 0.05, -0.45, 0.45) + (r2() - 0.5) * 0.35); const h = 0.95 + r2() * 0.09; S.set(h, h, h); im.setMatrixAt(i, M.compose(P.set(s.x, s.y - 0.02, s.z - 0.04), Q, S)); const l = r2(); im.setColorAt(i, cloth ? tint.setRGB(0.55 + l * 0.6, 0.55 + l * 0.57, 0.55 + l * 0.52) : tint.setRGB(1, 1, 1)); });
        S.set(1, 1, 1); im.frustumCulled = false; im.visible = false; if (/^(hair|brow|lens)/.test(base.name)) im.userData.noAO = true; this.scene.add(im); this.crowd.push(im);
      });
    });
  }

  private post() {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); const c = (this.composer = new EffectComposer(this.renderer, rt));
    c.addPass(new RenderPass(this.scene, this.camera));
    if (this.quality === 'high') {
    const ao = (this.ao = new GTAOPass(this.scene, this.camera, 4, 4)); ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.2, thickness: 0.6, scale: 1.0, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, radiusExponent: 1, rings: 2, samples: 12 }); ao.blendIntensity = 0.85;
    // hair cards, lenses and glass would leave dark cut-outs in the occlusion
    const hidden: THREE.Object3D[] = []; const pass = ao.render.bind(ao); const skip: THREE.Object3D[] = []; this.scene.traverse((o) => { if (o.userData.noAO) skip.push(o); });
    ao.render = (...a: Parameters<typeof pass>) => { hidden.length = 0; for (const o of [...skip, ...(this.relief ? [this.relief.group] : []), ...this.leaving.map((x) => x.group)]) if (o.visible) { hidden.push(o); o.visible = false; } pass(...a); for (const o of hidden) o.visible = true; };
    c.addPass(ao);
    }
    c.addPass(new OutputPass()); c.addPass((this.film = new ExposurePass(this.renderer.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType))); c.addPass(this.look);
  }

  // ---------------------------------------------------------------- figures
  private bodyPose(f: Figure): Pose {
    const { p } = f; const u = ease(clamp(f.up, 0, 1)); const pose = mixPose(sitting(p), standing(p), u);
    const t = this.t + f.seed * 7; const live = this.still ? 0 : 1;
    pose.lean = (pose.lean ?? 0) + live * Math.sin(t * 1.35) * 0.006 + (f.up > 0.02 && f.up < 0.98 && !p.stands ? Math.sin(Math.PI * f.up) * 0.42 : 0);
    pose.turn = f.turn + live * (Math.sin(t * 0.23) * 0.05 + Math.sin(t * 0.61) * 0.02); pose.bow = (pose.bow ?? 0) + live * Math.sin(t * 0.37) * 0.025;
    if (f.speak > 0.01) {
      const k = f.speak, a = live ? 0.5 + 0.5 * Math.sin(t * 0.9) * Math.sin(t * 1.7 + 1) : 0.6;
      pose.jaw = k * (live ? Math.max(0, 0.035 + 0.07 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1 + 0.6)) + 0.03 * Math.sin(t * 12.7)) : 0.05); pose.bow = lerp(pose.bow, 0.02 + 0.05 * Math.sin(t * 1.9), k);
      const desk = lerp(p.desk ? p.desk - (p.seat ?? 0.55) : 0.1, 0, u);
      const G: Hand = { at: [-0.2, desk + 0.07 + 0.06 * a, 0.36 + 0.02 * Math.sin(t * 1.1)], palm: [0.75, -0.45, 0.1], point: [0.25, 0.05 + 0.22 * a, 1], curl: 0.34 };
      pose.R = mixHand(pose.R, G, k * (0.55 + 0.45 * a));
    }
    return pose;
  }
  private pose(f: Figure) {
    if (!f.rig) return; const u = ease(clamp(f.up, 0, 1)), fw = f.p.stands ? 0 : 0.2 * u; const o = f.rig.root;
    const r = f.rise; if (r) { f.root.position.set(lerp(f.p.at[0], r[0], u), f.p.at[1], lerp(f.p.at[2], r[1], u)); f.root.rotation.y = lerp(f.p.face, r[2], u); }
    f.rig.apply(this.bodyPose(f)); o.position.z = r ? 0 : fw; for (const m of f.cloth) m.morphTargetInfluences![0] = 1 - u;
    if (f.chair && f.chairAt) f.chair.position.set(f.chairAt.x - Math.sin(f.p.face) * 0.2 * u, f.chairAt.y, f.chairAt.z - Math.cos(f.p.face) * 0.2 * u);
    f.root.updateMatrixWorld(true); const h = f.rig.bones.head; if (h) f.head.setFromMatrixPosition(h.matrixWorld); f.proxy.scale.y = lerp(1, 1.35, u); f.proxy.position.y = lerp(0.68, 0.92, u);
  }

  private step(dt: number): boolean {
    const speaker = [...this.figures.values()].find((f) => f.speaking && f.on); let busy = false, any = !!speaker; this.frame++;
    let i = 0;
    for (const f of this.figures.values()) {
      i++; if (!f.rig) continue; const to = f.on && !(f.p.group === 'witness' && this.relief?.covers) ? 1 : 0;
      if (f.fade.value !== to) { const n = f.fade.value + Math.sign(to - f.fade.value) * dt * (this.still ? 99 : 1.9); f.fade.value = clamp(n, 0, 1); busy = true; }
      f.root.visible = f.fade.value > 0; if (!f.root.visible) continue; const near = f.head.distanceToSquared(this.camera.position) < 30; for (const m of f.meshes) if (m.userData.strand) m.visible = near;
      let moving = false;
      if (f.up !== f.upTo) { f.up = clamp(f.up + Math.sign(f.upTo - f.up) * dt * (this.still ? 99 : 0.75), 0, 1); moving = busy = true; }
      const s = f.speaking ? 1 : 0; if (Math.abs(f.speak - s) > 0.001) { f.speak = damp(f.speak, s, 4, dt); moving = true; }
      const own = lerp(f.p.look ?? 0, standing(f.p).turn ?? 0, f.upTo), facing = f.rise && f.upTo ? f.rise[2] : f.p.face; let turn = own;
      if (speaker && speaker !== f && f.p.group !== 'staff') { const a = Math.atan2(speaker.head.x - f.head.x, speaker.head.z - f.head.z) - facing; turn = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.95, 0.95) * 0.7 + own * 0.2; }
      if (Math.abs(turn - f.turn) > 0.002) { f.turn = damp(f.turn, turn, 2.2, dt); moving = true; }
      if (moving || f.speak > 0.01) any = true;
      if (moving || f.speak > 0.01 || (!this.still && !this.holding && (i + this.frame) % 3 === 0)) this.pose(f);
    }
    if (this.relief?.update(this.camera.position, dt, this.still)) any = true;
    if (this.leaving.length) { any = true; this.leaving = this.leaving.filter((x) => { x.update(this.camera.position, dt, this.still); if (x.gone) x.dispose(); return !x.gone; }); }
    const c = this.crowdOn ? 1 : 0; if (this.crowdFade.value !== c) { this.crowdFade.value = clamp(this.crowdFade.value + Math.sign(c - this.crowdFade.value) * dt * (this.still ? 99 : 1.2), 0, 1); this.crowd.forEach((m) => { m.visible = this.crowdFade.value > 0; }); any = true; }
    if (busy) this.shadowsDirty = 2;
    if (this.shadowsDirty > 0 || (speaker && this.frame % 4 === 0)) { this.renderer.shadowMap.needsUpdate = true; this.shadowsDirty--; }
    return any || busy;
  }

  // ---------------------------------------------------------------- public controls
  has(id: string) { return this.figures.has(id); }
  show(id: string, on: boolean) { const f = this.figures.get(id); if (!f) return; f.on = on; if (id === 'public') this.crowdOn = on; if (!on) f.speaking = false; }
  stand(id: string, on: boolean) { const f = this.figures.get(id); if (f && !f.p.stands) f.upTo = on ? 1 : 0; }
  /** somewhere else to stand for this scene; null goes back to the usual place */
  spot(id: string, at: Spot | null) { const f = this.figures.get(id); if (!f) return; const to = at ?? f.p.rise; if (to !== f.rise) { f.rise = to; if (f.up >= 1 && !f.p.stands) f.up = 0; this.wake(); } }
  speak(id: string | null) { this.figures.forEach((f) => { f.speaking = f.p.id === id; }); }
  /** calls a witness to the stand: from their photograph where there is one, otherwise as a plain figure. null clears the stand */
  async witness(photo: { file: string; cut: Cut } | null, woman = false, present = true) {
    const id = photo?.file ?? (present ? (woman ? '-f' : '-m') : ''); if (id === this.asked) return; this.asked = id;
    const tex = photo ? await new THREE.TextureLoader().loadAsync(this.url(`witnesses/${photo.file}.webp`)).catch(() => null) : null; if (this.dead || this.asked !== id) { tex?.dispose(); return; }
    if (this.relief) { this.relief.leave(); this.leaving.push(this.relief); this.relief = null; }
    if (tex && photo) { this.relief = new Relief(tex, photo.cut); this.scene.add(this.relief.group); }
    const on = !!photo || present; for (const [k, w] of [['witness_m', false], ['witness_f', true]] as const) { this.show(k, on && w === woman); this.stand(k, !!photo?.cut.up); }
    this.wake();
  }
  /** a ready-made shot: `cut` jumps there, otherwise the camera travels. The picture then closes in very slowly while `drift` is on */
  shot(id: string, o: { cut?: boolean; drift?: boolean } = {}) {
    const s = SHOTS[id]; if (!s) return; this.leaveSeat(); if (this.walking) this.walk(false); const to = new V3(...s.to), from = new V3(...s.from);
    if (this.relief && id.startsWith('witness')) to.y = this.relief.head.y - (id === 'witness' ? 0.16 : 0.05);
    this.lensTo = s.lens; if (o.cut || this.still) this.lens = s.lens; this.go(from, to, o.cut); this.fit(); this.drift = o.drift && !this.still ? 1 : 0; this.wake();
  }
  /** redraw: something changed that is not a movement */
  private wake() { this.rest = 0; }
  mono(on: boolean) { this.wake(); this.look.uniforms.mono.value = on ? 1 : 0; this.host.style.filter = on && !this.composer ? 'grayscale(1) contrast(1.12)' : ''; }
  select(id: string | null) { this.selected = id; this.wake(); }
  view(id: string, now = false) { const v = VIEWS.find((x) => x.id === id); if (v) { this.leaveSeat(); this.lensTo = 42; this.drift = 0; this.go(new V3(...v.from), new V3(...v.to), now); } }
  /** look at the room through someone's eyes */
  sitIn(id: string) {
    const f = this.figures.get(id); if (!f) return; this.leaveSeat(); this.lensTo = 42; this.drift = 0; const h = id === 'public' ? new V3(0.5, hallFloor(9.6) + 1.2, 9.6) : f.head.clone().add(new V3(Math.sin(f.p.face) * 0.13, 0.09, Math.cos(f.p.face) * 0.13));
    const a = f.p.face, d = id === 'public' ? new V3(-0.05, 0.03, -1) : id.startsWith('witness') ? new V3(-1, -0.02, -0.12) : new V3(Math.sin(a), f.p.group === 'bench' ? -0.2 : 0.02, Math.cos(a));
    this.go(h, h.clone().addScaledVector(d.normalize(), 0.5)); this.seated = id; this.inside(true); if (f.rig) f.rig.root.visible = false;
  }
  leaveSeat() { if (!this.seated) return; const f = this.figures.get(this.seated); if (f?.rig) f.rig.root.visible = true; this.seated = null; if (!this.walking) this.inside(false); }
  /** close-up of one figure, from the side it faces */
  focus(id: string) {
    const f = this.figures.get(id); if (!f) return; if (f.p.group === 'witness' && this.relief) return this.shot('witness');
    this.leaveSeat(); if (this.walking) this.walk(false); this.lensTo = 42; this.drift = 0; if (id === 'public') return this.go(new V3(0, 2.1, 4.6), new V3(0, 0.6, 11));
    const a = f.p.face + (f.p.at[0] > 0 || f.p.group === 'dock' ? -0.35 : 0.35); const d = f.p.group === 'bench' ? 1.75 : f.p.group === 'dock' ? 2.4 : 1.6; const t = f.head.clone().add(new V3(0, 0.0, 0));
    if (f.upTo !== f.up) { const k = f.upTo - f.up; t.y += k * 0.45; if (f.rise) { t.x += k * (f.rise[0] - f.p.at[0]); t.z += k * (f.rise[1] - f.p.at[2]); } } this.go(t.clone().add(new V3(Math.sin(a) * d, 0.12, Math.cos(a) * d)), t);
  }
  walk(on: boolean) {
    this.leaveSeat(); this.walking = on; this.lensTo = 42; this.drift = 0;
    if (on) { const d = new V3(); this.camera.getWorldDirection(d); d.y = 0; d.normalize(); const p = this.camera.position.clone(); p.y = this.ground(p) + 1.62; this.inside(true); this.go(p, p.clone().addScaledVector(d, 0.5)); }
    else { this.inside(false); const d = new V3(); this.camera.getWorldDirection(d); this.controls.target.copy(this.camera.position).addScaledVector(d, 4); }
  }
  private inside(on: boolean) { const c = this.controls; c.rotateSpeed = on ? -0.32 : 1; c.enableZoom = !on; c.enablePan = !on; c.minDistance = on ? 0.01 : 0.4; }
  private go(b: THREE.Vector3, tb: THREE.Vector3, now = false) {
    if (now || this.still) { this.camera.position.copy(b); this.controls.target.copy(tb); this.fly = null; return; }
    this.fly = { a: this.camera.position.clone(), b, ta: this.controls.target.clone(), tb, t: 0, d: clamp(0.9 + this.camera.position.distanceTo(b) * 0.1, 1, 2.2) };
  }
  /** the floor under a point: hall, stage, the middle tier or the judges' dais */
  private ground(p: THREE.Vector3) {
    if (p.z > 3.6) return hallFloor(p.z); if (p.z < -2.87 && Math.abs(p.x) < 2.86) return 1.08; if (p.z < -3.96 && Math.abs(p.x) < 4.85) return 0.74; if (p.z < -1.05) return 0.5; return 0;
  }
  private keep(p: THREE.Vector3) {
    p.z = clamp(p.z, -5.2, 23); const w = p.z < 3.2 ? 4.65 + ((p.z + 5.4) / 8.6) * 3.9 : 9.9; p.x = clamp(p.x, -w, w); p.y = clamp(p.y, this.ground(p) + 0.25, 5.5);
  }

  // ---------------------------------------------------------------- input
  private listen() {
    const el = this.renderer.domElement; const on = <K extends keyof HTMLElementEventMap>(t: HTMLElement | Window, k: K | string, fn: (e: never) => void, o?: AddEventListenerOptions) => { t.addEventListener(k, fn as unknown as EventListener, o); this.off.push(() => t.removeEventListener(k, fn as unknown as EventListener, o)); };
    let down: [number, number, number] | null = null; const m = new THREE.Vector2();
    const hit = (e: PointerEvent) => {
      const b = el.getBoundingClientRect(); m.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); this.ray.setFromCamera(m, this.camera);
      const list = [...this.figures.values()].filter((f) => f.on && f.rig && f.p.id !== this.seated).map((f) => f.proxy); const h = this.ray.intersectObjects(list, false)[0]; return h ? (h.object.userData.id as string) : null;
    };
    on(el, 'pointerdown', (e: PointerEvent) => { down = [e.clientX, e.clientY, performance.now()]; });
    on(el, 'pointerup', (e: PointerEvent) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6 && performance.now() - down[2] < 500) this.ev.pick?.(hit(e)); down = null; });
    on(el, 'pointermove', (e: PointerEvent) => { if (e.pointerType === 'touch' || e.buttons) return; const h = hit(e); if (h !== this.hovered) { this.hovered = h; el.style.cursor = h ? 'pointer' : 'grab'; this.ev.hover?.(h); } });
    on(el, 'pointerleave', () => { if (this.hovered) { this.hovered = null; this.ev.hover?.(null); } });
    on(el, 'wheel', (e: WheelEvent) => { if (!this.walking) return; e.preventDefault(); this.advance(-Math.sign(e.deltaY) * 0.25, 0); }, { passive: false });
    const K = /^(Arrow(Up|Down|Left|Right)|Key[WASDQE]|ShiftLeft)$/;
    on(el, 'keydown', (e: KeyboardEvent) => { if (K.test(e.code) && !e.metaKey && !e.ctrlKey && !e.altKey) { this.keys.add(e.code); if (e.code !== 'ShiftLeft') e.preventDefault(); } });
    on(window, 'keyup', (e: KeyboardEvent) => { this.keys.delete(e.code); }); on(window, 'blur', () => this.keys.clear());
    const vis = () => { if (!document.hidden) this.kick(); }; document.addEventListener('visibilitychange', vis); this.off.push(() => document.removeEventListener('visibilitychange', vis));
  }
  private advance(f: number, s: number, y = 0) {
    const d = new V3(); this.camera.getWorldDirection(d); d.y = 0; if (d.lengthSq() < 1e-6) return; d.normalize(); const v = d.clone().multiplyScalar(f).addScaledVector(new V3(-d.z, 0, d.x), s); v.y = y; this.camera.position.add(v); this.controls.target.add(v);
  }
  /** keep the subject above a card that covers the lower part of the picture */
  inset(k: number) { this.lift = k; this.resize(); }
  private lift = 0;
  /** on-screen walking buttons */
  press(code: 'ArrowUp' | 'ArrowDown' | 'KeyA' | 'KeyD', on: boolean) { if (on) this.keys.add(code); else this.keys.delete(code); }

  // ---------------------------------------------------------------- frame
  private resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1; this.renderer.setPixelRatio(this.scale); this.renderer.setSize(w, h, false); this.composer?.setPixelRatio(this.scale); this.composer?.setSize(w, h);
    this.camera.aspect = w / h; this.fit(); if (this.lift) this.camera.setViewOffset(w, h, 0, h * this.lift, w, h); else this.camera.clearViewOffset(); this.camera.updateProjectionMatrix(); this.look.uniforms.aspect.value = w / h; this.wake();
  }
  /** the lens: a tall screen needs a wider one to hold the same width */
  private fit() { const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1, k = w / h < 0.8 ? 1.565 : 1; this.camera.fov = 2 * THREE.MathUtils.RAD2DEG * Math.atan(Math.tan((this.lens / 2) * THREE.MathUtils.DEG2RAD) * k); this.camera.updateProjectionMatrix(); }
  private kick() { if (this.raf || this.dead || !this.spots.length) return; this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); }
  private tick = (now: number) => {
    this.raf = 0; if (this.dead || !this.visible || document.hidden) return; const raw = (now - this.last) / 1000, dt = Math.min(raw, 0.1); this.last = now; if (!this.holding) this.t += dt;
    // a slow graphics chip gets fewer pixels rather than a slideshow
    if (!this.holding) this.slow = raw > 0.045 ? this.slow + 1 : Math.max(0, this.slow - 1); if (this.slow > 40 && this.scale > 1) { this.scale = Math.max(1, this.scale * 0.8); this.slow = 0; if (this.scale < 1.1 && this.ao) this.ao.enabled = false; this.resize(); }
    if (this.fly) {
      const f = this.fly; f.t = Math.min(1, f.t + dt / f.d); const k = ease(f.t); this.camera.position.lerpVectors(f.a, f.b, k); this.controls.target.lerpVectors(f.ta, f.tb, k); if (f.t >= 1) this.fly = null;
    } else if (this.keys.size && !this.seated) {
      const k = this.keys, s = (k.has('ShiftLeft') ? 4.4 : 2.2) * dt; const has = (a: string, b: string) => (k.has(a) || k.has(b) ? 1 : 0);
      this.advance((has('ArrowUp', 'KeyW') - has('ArrowDown', 'KeyS')) * s, (has('ArrowRight', 'KeyD') - has('ArrowLeft', 'KeyA')) * s, this.walking ? 0 : (has('KeyE', '') - has('KeyQ', '')) * s);
    }
    if (Math.abs(this.lens - this.lensTo) > 0.01) { this.lens = this.fly ? lerp(this.lens, this.lensTo, clamp((dt / this.fly.d) * 2.6, 0, 1)) : damp(this.lens, this.lensTo, 6, dt); if (Math.abs(this.lens - this.lensTo) <= 0.05) this.lens = this.lensTo; this.fit(); }
    if (!this.fly && this.drift > 0.9) { const k = dt * 0.0045; this.camera.position.lerp(this.controls.target, k); this.drift -= k; }
    if (!this.fly) {
      const p = this.camera.position.clone(); this.keep(p); if (this.walking) p.y = damp(this.camera.position.y, this.ground(p) + 1.62, 7, dt);
      const d = p.clone().sub(this.camera.position); if (d.lengthSq() > 1e-9) { this.camera.position.copy(p); if (this.walking) this.controls.target.add(d); }
    }
    this.controls.update(dt); const moved = this.step(dt) || this.shifted(); this.tag(); this.look.uniforms.time.value = this.t;
    this.rest = moved || this.fly ? 0 : this.rest + dt;
    if (this.rest > 0.35 && this.film) this.expose(); else { if (this.holding) this.release(); if (this.film) this.film.n = 0; this.composer?.render(dt); }
    this.raf = requestAnimationFrame(this.tick);
  };
  private shifted() {
    const p = this.camera.position, q = this.camera.quaternion, s = this.seen; const v = [p.x, p.y, p.z, q.x, q.y, q.z, q.w, this.camera.fov, this.seated ? 1 : 0]; let d = false;
    for (let i = 0; i < 9; i++) { if (Math.abs(v[i] - s[i]) > 4e-5) d = true; } if (d) s.set(v); return d;
  }
  private pixels(k: number) { const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1; this.renderer.setPixelRatio(k); this.renderer.setSize(w, h, false); this.composer?.setPixelRatio(k); this.composer?.setSize(w, h); }
  /** nothing moves: keep adding frames with the lens, the pixel grid and the lamps shifted a little, then stop drawing */
  private expose() {
    const film = this.film!; if (!this.holding) { this.holding = true; if (this.scale !== this.full) this.pixels(this.full); film.n = 0; }
    if (film.n >= EXPOSURE) return;
    const n = film.n + 1, cam = this.camera, w = this.host.clientWidth || 1, h = this.host.clientHeight || 1; const jx = (halton(n, 2) - 0.5) / this.full * 1.15, jy = (halton(n, 3) - 0.5) / this.full * 1.15;
    cam.setViewOffset(w, h, jx, h * this.lift + jy, w, h); const at = cam.position.clone(), q = cam.quaternion.clone(); const far = at.distanceTo(this.controls.target);
    if (far > 0.8 && far < 4 && this.selected) { const a = halton(n, 5) * Math.PI * 2, r = Math.sqrt(halton(n, 7)) * 0.0045 * far; cam.translateX(Math.cos(a) * r); cam.translateY(Math.sin(a) * r); cam.lookAt(this.controls.target); }
    cam.updateMatrixWorld();
    const home = this.spots.map((l) => l.position.clone()); this.spots.forEach((l, i) => { const a = halton(n + i * 9, 3) * Math.PI * 2, r = Math.sqrt(halton(n + i * 9, 2)) * 0.2; l.position.x += Math.cos(a) * r; l.position.y += Math.sin(a) * r; l.updateMatrixWorld(); });
    this.renderer.shadowMap.needsUpdate = true; this.composer!.render(0);
    this.spots.forEach((l, i) => { l.position.copy(home[i]); l.updateMatrixWorld(); }); cam.position.copy(at); cam.quaternion.copy(q); this.unshift();
  }
  private unshift() { const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1; if (this.lift) this.camera.setViewOffset(w, h, 0, h * this.lift, w, h); else this.camera.clearViewOffset(); this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld(); }
  private release() { this.holding = false; if (this.scale !== this.full) this.pixels(this.scale); this.shadowsDirty = 1; }
  private tag() {
    if (!this.ev.tag) return; const id = this.hovered ?? this.selected; const f = id ? this.figures.get(id) : null; if (!f || !f.rig || !f.on || this.seated === id) return this.ev.tag(null, 0, 0);
    const v = (f.p.group === 'witness' && this.relief ? this.relief.head : f.head).clone(); v.y += 0.3; v.project(this.camera); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1.05) return this.ev.tag(null, 0, 0); this.ev.tag(id, ((v.x + 1) / 2) * this.host.clientWidth, ((1 - v.y) / 2) * this.host.clientHeight);
  }
  dispose() {
    this.dead = true; this.relief?.dispose(); this.leaving.forEach((x) => x.dispose()); cancelAnimationFrame(this.raf); this.off.forEach((f) => f()); this.ro.disconnect(); this.io.disconnect(); this.controls.dispose(); this.composer?.dispose();
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => { for (const v of Object.values(x)) if (v instanceof THREE.Texture) v.dispose(); x.dispose(); }); });
    this.renderer.dispose(); this.renderer.domElement.remove();
  }
}

function mulberry(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** a second copy of a rigged figure with its own skeleton */
function cloneSkinned(src: THREE.Object3D) {
  const out = src.clone(true); const a: THREE.Object3D[] = [], b: THREE.Object3D[] = []; src.traverse((o) => a.push(o)); out.traverse((o) => b.push(o)); const map = new Map(a.map((o, i) => [o, b[i]]));
  a.forEach((o, i) => { const s = o as THREE.SkinnedMesh; if (!s.isSkinnedMesh) return; const d = b[i] as THREE.SkinnedMesh; d.bind(new THREE.Skeleton(s.skeleton.bones.map((x) => map.get(x) as THREE.Bone), s.skeleton.boneInverses), s.bindMatrix); }); return out;
}
export type { Shell };
