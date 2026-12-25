import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { asset } from '../asset';
import { CLOTHS, LININGS, ROPES, TECHNIQUES, TONES, type Technique } from './tones';

/**
 * The live photo studio. Models are baked from the same Blender scenes as the product pictures.
 * While the visitor turns the piece it draws one quick frame at a time. When they stop, it adds up many
 * exposures with the light, the lens and the pixels moved slightly each time, which gives the soft
 * shadows, depth of field and clean edges of a studio photograph.
 */
const DEFAULT_EXPOSURES = 72;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const hex = (list: [string, string, string][], id: string) => list.find(x => x[0] === id)?.[2] ?? list[0][2];
type Std = T.MeshStandardMaterial;
interface Was { map: T.Texture | null; rough: number; color: T.Color }
export interface Mark { canvas: HTMLCanvasElement; ratio: number; technique: Technique; size: number; turn: number; /** plain words, so a print may choose its own ink */ words?: boolean }
export interface BoxLook { cloth: string; lining: string; rope: string; lid: string }

export class Studio {
  private gl: T.WebGLRenderer; private scene = new T.Scene(); private cam = new T.PerspectiveCamera(24, 1, 0.02, 12); private orbit: OrbitControls;
  private sun = new T.DirectionalLight('#ffe9cf', 3.1); private sunAt = new T.Vector3(-1.05, 1.15, 0.35); private target = new T.Vector3();
  private stage = new T.Group(); private loader = new GLTFLoader(); private cache = new Map<string, Promise<T.Group>>();
  private sum!: T.WebGLRenderTarget; private frame!: T.WebGLRenderTarget; private quad: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>; private quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); private add: T.ShaderMaterial; private show: T.ShaderMaterial;
  private n = 0; private dirty = true; private dead = false; private raf = 0; private visible = true; private moves = new Set<(now: number) => void>(); private ro: ResizeObserver; private io: IntersectionObserver;
  private brand: T.Mesh | null = null; private root: T.Object3D | null = null; private decal: T.Mesh | null = null; private spot: { p: T.Vector3; n: T.Vector3; uv?: T.Vector2 } | null = null; private mark: Mark | null = null;
  private box: { base: T.Object3D; lid: T.Object3D; thread: T.Object3D | null; open: number; home: T.Vector3; lidText: T.Mesh | null } | null = null;
  private neutral = new Map<T.Texture, T.Texture>(); private job = 0;
  exposures = DEFAULT_EXPOSURES; onState?: (s: 'live' | 'developing' | 'ready') => void;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = (this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.AgXToneMapping; gl.toneMappingExposure = 1.12;
    this.scene.background = new T.Color('#b9cfd4'); this.scene.add(this.stage, this.sun, this.sun.target, this.sweep());
    const rim = new T.DirectionalLight('#fff4ee', 0.9); rim.position.set(0.8, 0.7, -0.9); this.scene.add(rim);
    Object.assign(this.sun.shadow.camera, { left: -0.42, right: 0.42, top: 0.42, bottom: -0.42, near: 0.2, far: 3.2 }); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.0012; this.sun.position.copy(this.sunAt);
    const o = (this.orbit = new OrbitControls(this.cam, canvas)); o.enableDamping = !still(); o.dampingFactor = 0.07; o.enablePan = false; o.minPolarAngle = 0.12; o.maxPolarAngle = 1.5; o.addEventListener('change', () => this.touch());
    const verts = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
    this.add = new T.ShaderMaterial({ uniforms: { t: { value: null }, a: { value: 1 } }, vertexShader: verts, fragmentShader: 'uniform sampler2D t;uniform float a;varying vec2 v;void main(){gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(24.)),a);}', transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    this.show = new T.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: verts, fragmentShader: 'uniform sampler2D t;varying vec2 v;void main(){vec2 c=v-.5;float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(texture2D(t,v).rgb*(1.-dot(c,c)*.34),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\nvec3 k=gl_FragColor.rgb;k=mix(k,k*k*(3.-2.*k),.42);float l=dot(k,vec3(.3,.59,.11));gl_FragColor.rgb=mix(vec3(l),k,1.14)+g*.012;}', depthTest: false, depthWrite: false });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.add); this.quad.frustumCulled = false;
    new HDRLoader().loadAsync(asset('/models/light.hdr')).then(t => { t.mapping = T.EquirectangularReflectionMapping; const p = new T.PMREMGenerator(gl); this.scene.environment = p.fromEquirectangular(t).texture; this.scene.environmentIntensity = 0.62; this.scene.environmentRotation.y = 0.6; t.dispose(); p.dispose(); this.touch(); }, () => { this.scene.add(new T.HemisphereLight('#fff', '#b9cfd4', 1.6)); this.touch(); });
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(canvas); this.io = new IntersectionObserver(e => { this.visible = e[0].isIntersecting; this.touch(); }); this.io.observe(canvas); this.fit();
    const loop = (now: number) => { if (this.dead) return; this.raf = requestAnimationFrame(loop); if (!this.visible || document.hidden) return; for (const m of [...this.moves]) m(now); this.orbit.update(); this.draw(); }; this.raf = requestAnimationFrame(loop);
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); this.orbit.dispose(); this.sum?.dispose(); this.frame?.dispose(); this.gl.dispose(); }

  /* ---------- drawing ---------- */
  touch() { this.n = 0; this.dirty = true; }
  private fit() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio, 2); this.gl.setPixelRatio(d); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.sum?.dispose(); this.frame?.dispose(); const W = Math.round(w * d), H = Math.round(h * d); this.frame = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: 4 }); this.sum = new T.WebGLRenderTarget(W, H, { type: this.gl.extensions.has('EXT_float_blend') ? T.FloatType : T.HalfFloatType, depthBuffer: false }); this.frameUp(); this.touch();
  }
  private draw() {
    if (this.dirty) { this.dirty = false; this.n = 0; this.sun.position.copy(this.sunAt); this.shoot(); this.print(this.frame.texture); this.onState?.('live'); return; }
    if (this.moves.size || this.n >= this.exposures) return;
    if (!this.n) this.onState?.('developing');
    this.expose(this.n++);
    this.print(this.sum.texture);
    if (this.n === this.exposures) this.onState?.('ready');
  }
  private shoot() { const tone = this.gl.toneMapping; this.gl.toneMapping = T.NoToneMapping; this.gl.setRenderTarget(this.frame); this.gl.render(this.scene, this.cam); this.gl.toneMapping = tone; }
  /** tone, contrast, a little vignette and grain, then on to the screen */
  private print(t: T.Texture) { this.quad.material = this.show; this.show.uniforms.t.value = t; this.gl.setRenderTarget(null); this.gl.render(this.quad, this.quadCam); }
  /** one exposure: nudge the light across a softbox, the eye across the lens and the pixel grid by a fraction */
  private expose(i: number) {
    const g = 1.32471795724, a = (i / g) % 1, b = (i / g / g) % 1, r = Math.sqrt((i + 0.5) / this.exposures), th = i * 2.399963, { width: W, height: H } = this.frame, eye = this.cam.position.clone(), q = this.cam.quaternion.clone();
    const right = new T.Vector3(1, 0, 0).applyQuaternion(q), up = new T.Vector3(0, 1, 0).applyQuaternion(q), lens = eye.distanceTo(this.target) * 0.0042;
    this.sun.position.copy(this.sunAt).add(new T.Vector3((a - 0.5) * 0.52, (b - 0.5) * 0.44, (((i * 0.618) % 1) - 0.5) * 0.52));
    this.cam.setViewOffset(W, H, a - 0.5, b - 0.5, W, H); this.cam.position.addScaledVector(right, Math.cos(th) * r * lens).addScaledVector(up, Math.sin(th) * r * lens); this.cam.lookAt(this.target); this.cam.updateMatrixWorld();
    this.shoot();
    this.cam.clearViewOffset(); this.cam.position.copy(eye); this.cam.quaternion.copy(q); this.cam.updateMatrixWorld();
    this.quad.material = this.add; this.add.uniforms.t.value = this.frame.texture; this.add.uniforms.a.value = 1 / (i + 1); const auto = this.gl.autoClear; this.gl.autoClear = i === 0; this.gl.setRenderTarget(this.sum); this.gl.render(this.quad, this.quadCam); this.gl.autoClear = auto;
  }
  /** A finished picture as a PNG. */
  async photograph(): Promise<Blob | null> {
    this.orbit.enabled = false; this.moves.clear(); if (this.dirty) { this.dirty = false; this.n = 0; }
    while (this.n < this.exposures) { this.expose(this.n++); if (this.n % 8 === 0) await new Promise(r => setTimeout(r)); }
    this.print(this.sum.texture);
    const b = await new Promise<Blob | null>(r => this.canvas.toBlob(r, 'image/png')); this.orbit.enabled = true; this.onState?.('ready'); return b;
  }
  private animate(ms: number, f: (k: number) => void, done?: () => void) {
    if (still()) { f(1); done?.(); this.touch(); return; } const t0 = performance.now();
    const step = (now: number) => { const k = Math.min(1, Math.max(0, (now - t0) / ms)); f(k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2); this.touch(); if (k >= 1) { this.moves.delete(step); done?.(); } }; this.moves.add(step);
  }

  /* ---------- set ---------- */
  private sweep() {
    const p: T.Vector2[] = [new T.Vector2(0, 2.4), new T.Vector2(0, -0.9)]; for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI / 2; p.push(new T.Vector2(0.8 - 0.8 * Math.cos(a), -0.9 - 0.8 * Math.sin(a))); } p.push(new T.Vector2(3, -1.7));
    const v: number[] = [], ix: number[] = []; p.forEach((q, i) => { v.push(-4, q.x, q.y, 4, q.x, q.y); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#9dbac0', roughness: 0.92, side: T.DoubleSide })); m.receiveShadow = true; return m;
  }
  private get(url: string) { let p = this.cache.get(url); if (!p) { p = this.loader.loadAsync(asset(url)).then(g => g.scene); this.cache.set(url, p); p.catch(() => this.cache.delete(url)); } return p; }
  /** every copy gets its own materials so colours never leak between pieces */
  private async copy(url: string) {
    const o = (await this.get(url)).clone(true), seen = new Map<T.Material, T.Material>(), max = this.gl.capabilities.getMaxAnisotropy();
    o.traverse(c => { if (c instanceof T.Mesh) { c.castShadow = c.receiveShadow = true; const own = (m: T.Material) => { if (!seen.has(m)) { const k = m.clone() as Std; for (const t of [k.map, k.normalMap, k.roughnessMap]) if (t) t.anisotropy = max; if ((k as T.MeshPhysicalMaterial).transmission) { const p = k as T.MeshPhysicalMaterial; p.transmission = 0; p.transparent = true; p.opacity = 0.1; p.roughness = 0.05; c.castShadow = false; } seen.set(m, k); } return seen.get(m)!; }; c.material = Array.isArray(c.material) ? c.material.map(own) : own(c.material); } });
    return o;
  }
  private named(o: T.Object3D, name: string) { const out: Std[] = []; o.traverse(c => { if (c instanceof T.Mesh) for (const m of [c.material].flat()) if ((m.name as string).split('.')[0] === name && !out.includes(m)) out.push(m); }); return out; }
  /** grey copy of a baked colour map with an average of one, so any tone can be laid over the same grain */
  private grey(t: T.Texture) {
    let g = this.neutral.get(t); if (g) return g; const im = t.image as CanvasImageSource & { width: number; height: number }, c = document.createElement('canvas'), w = (c.width = Math.min(1024, im.width)), h = (c.height = Math.min(1024, im.height)), x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h), p = d.data; let s = 0, k = 0; for (let i = 0; i < p.length; i += 64) { const l = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; if (l > 6) { s += l; k++; } } const mean = Math.max(20, s / Math.max(1, k));
    for (let i = 0; i < p.length; i += 4) { const l = Math.min(255, ((p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / mean) * 190); p[i] = p[i + 1] = p[i + 2] = l; } x.putImageData(d, 0, 0);
    g = new T.CanvasTexture(c); g.colorSpace = T.SRGBColorSpace; g.wrapS = t.wrapS; g.wrapT = t.wrapT; g.flipY = t.flipY; g.channel = t.channel; g.anisotropy = t.anisotropy; this.neutral.set(t, g); return g;
  }
  private paint(m: Std, color: string, o: { metal?: number; rough?: number } = {}) {
    const base = (m.userData.was ??= { map: m.map, rough: m.roughness, color: m.color.clone() }) as Was; if (base.map) { m.map = this.grey(base.map); m.color.set(color).multiplyScalar(1.9); } else m.color.set(color); if (o.metal !== undefined) m.metalness = o.metal; m.roughness = base.rough * (o.rough ?? 1); m.needsUpdate = true;
  }

  /* ---------- a single piece ---------- */
  async piece(url: string, hex?: string, low = 0.06) {
    this.low = low;     const id = ++this.job, o = this.level(await this.copy(url)); if (id !== this.job || this.dead) return; if (hex) for (const m of this.finishes(o)) this.paint(m, hex); this.place(o);
  }
  /** lay another colour over the piece, or give it back the one it was photographed in */
  finish(hex?: string) { if (!this.root) return; for (const m of this.finishes(this.root)) { const was = m.userData.was as Was | undefined; if (hex) this.paint(m, hex); else if (was) { m.map = was.map; m.color.copy(was.color); m.roughness = was.rough; m.needsUpdate = true; } } this.stamp(); this.touch(); }
  /** studio models name the part that changes colour. In any other model the first material changes. */
  private finishes(o: T.Object3D) { const f = this.named(o, 'finish'); if (f.length) return f; let first: Std | null = null; o.traverse(c => { if (!first && c instanceof T.Mesh) first = [c.material].flat()[0] as Std; }); return first ? [first as Std] : []; }
  /** studio models are in metres and stand on the table. Models from elsewhere are brought to a sensible size first. */
  private level(o: T.Object3D) { const b = new T.Box3().setFromObject(o), s = b.getSize(new T.Vector3()), big = Math.max(s.x, s.y, s.z); if (big > 0.015 && big < 0.9 && Math.abs(b.min.y) < big * 0.05) return o; const g = new T.Group(), c = b.getCenter(new T.Vector3()), k = 0.2 / big; o.position.set(-c.x * k, -b.min.y * k, -c.z * k); o.scale.multiplyScalar(k); g.add(o); return g; }
  private place(o: T.Object3D, keepView = false) {
    this.stage.clear(); this.box = null; this.decal = null; this.spot = null; this.brand = null; this.root = o; this.stage.add(o); o.traverse(c => { if (!this.brand && c instanceof T.Mesh && c.name.split('_')[0].split('.')[0] === 'brand') this.brand = c; }); if (!this.brand) { let big = 0; o.traverse(c => { if (c instanceof T.Mesh) { c.geometry.computeBoundingSphere(); if (c.geometry.boundingSphere!.radius > big) { big = c.geometry.boundingSphere!.radius; this.brand = c; } } }); }
    if (!keepView) this.view(o); this.frontSpot(); this.stamp(); this.touch();
  }
  private size = 0.2; private look = new T.Vector3(); private flat = false;
  private view(o: T.Object3D, dir?: T.Vector3) {
    o.updateWorldMatrix(true, true); const b = new T.Box3().setFromObject(o), s = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()); this.size = Math.max(s.x, s.y * 1.05, s.z * 0.9); this.flat = s.y < Math.max(s.x, s.z) * 0.34; this.look.set(c.x, b.min.y + s.y * 0.46, c.z);
    this.cam.position.copy(this.look).add((dir ?? new T.Vector3(0.28, this.flat ? 1.05 : 0.42, 1)).clone().normalize()); this.frameUp();
  }
  private frameUp() {
    if (!this.root) return; const a = this.cam.aspect, fit = this.size * (a < 1 ? 1.25 / a : 1.35), d = fit / (2 * Math.tan(T.MathUtils.degToRad(this.cam.fov / 2))) * 1.12, dir = this.cam.position.clone().sub(this.look).normalize(); this.target.copy(this.look); this.orbit.target.copy(this.look); this.cam.position.copy(this.look).addScaledVector(dir, d); this.orbit.minDistance = d * 0.42; this.orbit.maxDistance = d * 1.45; this.orbit.update();
    const r = Math.max(0.25, this.size * 1.15); Object.assign(this.sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r }); this.sun.shadow.camera.updateProjectionMatrix(); this.touch();
  }

  /* ---------- the mark ---------- */
  private ray = new T.Raycaster();
  private hit(ndc: T.Vector2) { if (!this.brand) return false; this.ray.setFromCamera(ndc, this.cam); const h = this.ray.intersectObject(this.root ?? this.brand, true).find(x => x.object !== this.decal && x.object === this.brand); if (!h?.face) return false; const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(this.ray.ray.direction) > 0) n.negate(); this.spot = { p: h.point.clone(), n, uv: h.uv?.clone() }; return true; }
  /** where a maker would put a name when the visitor has not chosen */
  private low = 0.06;
  private frontSpot() {
    this.scene.updateMatrixWorld(true); this.cam.updateMatrixWorld(); const hx = 0.17 / Math.max(0.6, this.cam.aspect), hy = 0.07, tries: [number, number][] = [];
    for (let y = -0.6; y <= 0.45; y += 0.07) for (let x = -0.45; x <= 0.46; x += 0.09) tries.push([x, y]);
    // nearest to the middle first, a little below it. The place has to be flat enough for the whole mark.
    tries.sort((a, b) => Math.hypot(a[0], a[1] + this.low) - Math.hypot(b[0], b[1] + this.low)); let best = -1, at: [number, number] = [0, 0];
    for (const [x, y] of tries) {
      if (!this.hit(new T.Vector2(x, y))) continue; const n = this.spot!.n.clone(), p = this.spot!.p.clone(); let score = 1;
      for (const [dx, dy] of [[-hx, 0], [hx, 0], [0, -hy], [0, hy]]) score = Math.min(score, this.hit(new T.Vector2(x + dx, y + dy)) && this.spot!.p.distanceTo(p) < this.size * 0.3 ? n.dot(this.spot!.n) : -1);
      if (score > best + 0.02) { best = score; at = [x, y]; } if (score > 0.8) break;
    }
    this.hit(new T.Vector2(...at));
  }
  /** colour of a texture around one point of the model, from 0 to 1 */
  private at(t: T.Texture | null, uv?: T.Vector2): number[] {
    const im = t?.image as (CanvasImageSource & { width: number; height: number }) | undefined; if (!t || !im) return [1, 1, 1]; const k = document.createElement('canvas'), x = k.getContext('2d')!, s = [0, 0, 0], r = Math.max(4, im.width * 0.02); k.width = k.height = 8;
    try { if (uv) { const u = ((uv.x % 1) + 1) % 1, v = (((t.flipY ? 1 - uv.y : uv.y) % 1) + 1) % 1; x.drawImage(im, u * im.width - r / 2, v * im.height - r / 2, r, r, 0, 0, 8, 8); } else x.drawImage(im, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; for (let i = 0; i < d.length; i += 4) for (const c of [0, 1, 2]) s[c] += d[i + c] / 64 / 255; } catch { return [1, 1, 1]; } return s;
  }
  /** what the surface under the mark looks like: its colour in linear light, and whether it is metal */
  private under(m: Std) { const [r, g, b] = this.at(m.map, this.spot?.uv), c = new T.Color(m.color.r * r ** 2.2, m.color.g * g ** 2.2, m.color.b * b ** 2.2); return { c, light: c.r * 0.3 + c.g * 0.59 + c.b * 0.11, metal: m.metalness * this.at(m.metalnessMap, this.spot?.uv)[2] > 0.5 }; }
  /** move the mark to where the visitor tapped, returns false when they tapped beside the piece */
  tap(x: number, y: number) { const r = this.canvas.getBoundingClientRect(); const ok = this.hit(new T.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2)); if (ok) { this.stamp(); this.touch(); } return ok; }
  setMark(m: Mark | null) { this.mark = m; this.stamp(); this.touch(); }
  private stamp() {
    if (this.decal) { this.decal.removeFromParent(); this.decal.geometry.dispose(); (this.decal.material as T.Material).dispose(); this.decal = null; }
    const m = this.mark, s = this.spot; if (!m || !s || !this.brand || this.box) return; const t = TECHNIQUES[m.technique], ext = new T.Box3().setFromObject(this.brand).getSize(new T.Vector3()), room = Math.max(ext.x, ext.z), w = Math.min(this.size * m.size, room < this.size * 0.45 ? room * 0.84 * (m.size / 0.26) : 1), h = w / m.ratio, look = new T.Object3D(); look.position.copy(s.p);
    if (Math.abs(s.n.y) > 0.93) { const z = s.n.clone(), f = new T.Vector3().subVectors(this.cam.position, s.p); f.y = 0; f.normalize(); const y = f.negate(), x = new T.Vector3().crossVectors(y, z).normalize(); y.crossVectors(z, x).normalize(); look.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); } else look.lookAt(s.p.clone().add(s.n));
    look.rotateZ(T.MathUtils.degToRad(m.turn)); const g = new DecalGeometry(this.brand, s.p, look.rotation, new T.Vector3(w, h, Math.max(w, h) * 0.9)), pos = g.attributes.position, nor = g.attributes.normal; for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) + nor.getX(i) * 2.5e-4, pos.getY(i) + nor.getY(i) * 2.5e-4, pos.getZ(i) + nor.getZ(i) * 2.5e-4);
    const map = new T.CanvasTexture(m.canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = this.gl.capabilities.getMaxAnisotropy(); const src = [this.brand.material].flat()[0] as Std;
    const base = this.under(src), pale = m.technique === 'engrave' && !base.metal && base.light < 0.12, mat = new T.MeshPhysicalMaterial({ color: pale ? '#d8c9b4' : m.technique === 'print' && m.words && base.light > 0.2 ? '#2a1a12' : t.color, map: m.technique === 'print' ? map : null, alphaMap: null, metalness: pale ? 0 : t.metal, roughness: t.rough, transparent: true, opacity: t.opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, bumpMap: t.depth ? map : null, bumpScale: t.depth * 1.2 });
    if (m.technique !== 'print') { mat.map = map; mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a*=texture2D(map,vMapUv).a;'); }; if (m.technique === 'deboss') { mat.color.copy(base.c).multiplyScalar(0.2); mat.specularIntensity = 0.25; } }
    this.decal = new T.Mesh(g, mat); this.decal.receiveShadow = true; this.decal.renderOrder = 2; this.stage.add(this.decal);
  }

  /* ---------- the visitor's own model ---------- */
  async own(file: File) {
    const id = ++this.job, ext = file.name.split('.').pop()!.toLowerCase(), buf = await file.arrayBuffer(); let o: T.Object3D; const clay = () => new T.MeshStandardMaterial({ name: 'finish', color: '#d9d4ca', roughness: 0.55 });
    if (ext === 'glb' || ext === 'gltf') o = (await new GLTFLoader().parseAsync(ext === 'glb' ? buf : new TextDecoder().decode(buf), '')).scene;
    else if (ext === 'stl') { const { STLLoader } = await import('three/addons/loaders/STLLoader.js'), { mergeVertices, toCreasedNormals } = await import('three/addons/utils/BufferGeometryUtils.js'), raw = new STLLoader().parse(buf); raw.deleteAttribute('normal'); const g = toCreasedNormals(mergeVertices(raw, 1e-4), 0.6); o = new T.Group().add(new T.Mesh(g, clay())); o.children[0].rotation.x = -Math.PI / 2; }
    else if (ext === 'obj') { const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js'); o = new OBJLoader().parse(new TextDecoder().decode(buf)); const m = clay(); o.traverse(c => { if (c instanceof T.Mesh) { if (!c.geometry.attributes.normal) c.geometry.computeVertexNormals(); c.material = m; } }); }
    else throw new Error('type');
    if (id !== this.job || this.dead) return 0; let tris = 0; o.traverse(c => { if (c instanceof T.Mesh) { c.castShadow = c.receiveShadow = true; tris += (c.geometry.index?.count ?? c.geometry.attributes.position.count) / 3; } }); if (!tris) throw new Error('empty');
    o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), s = b.getSize(new T.Vector3()), k = 0.2 / Math.max(s.x, s.y, s.z), g = new T.Group(); o.scale.multiplyScalar(k); o.updateMatrixWorld(true); const b2 = new T.Box3().setFromObject(o), c = b2.getCenter(new T.Vector3()); o.position.sub(new T.Vector3(c.x, b2.min.y, c.z)); g.add(o); this.place(g); return Math.round(tris);
  }
  /** lay a studio finish over an uploaded model, or give it back its own */
  cover(name: string | null) { if (!this.root) return; this.root.traverse(c => { if (c instanceof T.Mesh && c !== this.decal) { c.userData.own ??= c.material; if (!name) c.material = c.userData.own; else { const t = TONES[name]; c.material = new T.MeshPhysicalMaterial({ color: t.color, metalness: t.metal ?? 0, roughness: t.metal ? 0.3 * (t.rough ?? 1) : 0.5, clearcoat: t.gloss ? 0.8 : 0, clearcoatRoughness: 0.15 }); } } }); this.stamp(); this.touch(); }

  /* ---------- the box ---------- */
  async pack(items: { model: string; shelf: string }[], look: BoxLook) {
    const id = ++this.job, [b, ...got] = await Promise.all([this.copy('/models/box.glb'), ...items.map(i => this.copy(i.model).catch(() => null))]); if (id !== this.job || this.dead) return; const open = this.box?.open ?? 1, was = !!this.box;
    // compartments, in metres, as in the Blender scene: centre x, centre z, width, depth
    const iw = 0.343, idp = 0.243, sp = 0.03, H = 0.085, fl = 0.0095, cell: Record<string, number[]> = { keep: [(-iw / 2 + sp) / 2, 0, sp + iw / 2 - 0.014, idp - 0.014], use: [(sp + iw / 2) / 2, -idp / 4, iw / 2 - sp - 0.012, idp / 2 - 0.012], finish: [(sp + iw / 2) / 2, idp / 4, iw / 2 - sp - 0.012, idp / 2 - 0.012] };
    got.forEach((o, i) => { if (!o) return; const c = cell[items[i].shelf], inner = new T.Group().add(o), size = () => { inner.updateMatrixWorld(true); return new T.Box3().setFromObject(inner); }; let s = size().getSize(new T.Vector3()); if (s.y > 0.1) { o.rotation.set(0, 0, Math.PI / 2); s = size().getSize(new T.Vector3()); } if (s.x > s.z !== c[2] > c[3] && Math.max(s.x, s.z) / Math.min(s.x, s.z) > 1.15) { inner.rotation.y = Math.PI / 2; s = size().getSize(new T.Vector3()); }
      inner.scale.setScalar(Math.min(1, c[2] / s.x, c[3] / s.z, 0.078 / s.y)); const bb = size(), m = bb.getCenter(new T.Vector3()), h = bb.max.y - bb.min.y, y = Math.max(fl, H - 0.012 - h); inner.position.set(c[0] - m.x, y - bb.min.y, c[1] - m.z); b.add(inner);
      if (y > fl + 0.004) { const bed = new T.Mesh(new T.BoxGeometry(c[2] + 0.004, y - fl, c[3] + 0.004), new T.MeshStandardMaterial({ name: 'lining', roughness: 0.95 })); bed.position.set(c[0], (y + fl) / 2, c[1]); bed.receiveShadow = true; b.add(bed); } });
    const find = (n: string) => { let r: T.Object3D | null = null; b.traverse(c => { if (!r && c.name.split('.')[0] === n) r = c; }); return r as T.Object3D | null; }, lid = find('lid') ?? new T.Group(), cam = this.cam.position.clone();
    this.place(b, true); this.brand = null; this.box = { base: find('base') ?? b, lid, thread: find('thread'), open, home: lid.position.clone(), lidText: null }; if (!was) { this.size = 0.415; this.look.set(0.005, 0.082, -0.06); this.cam.position.copy(this.look).add(new T.Vector3(0.1, 1.0, 1).normalize()); this.frameUp(); } else this.cam.position.copy(cam); this.dress(look); this.setLid(open);
  }
  dress(l: BoxLook) {
    if (!this.root || !this.box) return; for (const [name, c] of [['paper', hex(CLOTHS, l.cloth)], ['lining', hex(LININGS, l.lining)], ['thread', hex(ROPES, l.rope)]] as const) for (const m of this.named(this.root, name)) this.paint(m, c);
    const b = this.box; b.lidText?.removeFromParent(); b.lidText = null; if (l.lid.trim()) { const c = lines(l.lid, 1024, 700), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const dark = ['shell', 'chalk', 'marigold'].includes(l.lining), p = new T.Mesh(new T.PlaneGeometry(0.3, 0.205), new T.MeshStandardMaterial({ map: t, color: dark ? '#2f1f17' : '#f2ece2', transparent: true, roughness: 0.9, depthWrite: false })); p.rotation.x = Math.PI / 2; p.position.set(0, this.ceiling(b.lid) - 0.0006, 0); b.lid.add(p); b.lidText = p; } this.touch();
  }
  /** height of the lining inside the lid, measured straight up from its middle in the lid's own space */
  private ceiling(lid: T.Object3D) {
    lid.updateWorldMatrix(true, true); const q = lid.getWorldQuaternion(new T.Quaternion()), up = new T.Vector3(0, 1, 0).applyQuaternion(q), from = lid.localToWorld(new T.Vector3(0.002, -0.05, 0.002)), ray = new T.Raycaster(from, up), sides: [T.Material, T.Side][] = []; lid.traverse(c => { if (c instanceof T.Mesh) for (const m of [c.material].flat() as T.Material[]) { sides.push([m, m.side]); m.side = T.DoubleSide; } }); const h = ray.intersectObject(lid, true)[0]; sides.forEach(([m, v]) => { m.side = v; }); return h ? lid.worldToLocal(h.point.clone()).y : 0.025;
  }
  private setLid(k: number) { const b = this.box!; b.open = k; if (b.thread) b.thread.visible = k < 0.01; const rise = Math.sin(k * Math.PI) * 0.1; b.lid.position.set(b.home.x, b.home.y * (1 - k) + 0.165 * k + rise, b.home.z - 0.176 * k); b.lid.rotation.x = -1.83 * k; }
  toggle(open: boolean) { if (!this.box) return; const from = this.box.open, to = open ? 1 : 0; if (from === to) return; this.animate(1300, k => this.box && this.setLid(from + (to - from) * k)); }
}

/** Words set large and centred on a clear canvas, for the lid and for names. */
export function lines(text: string, w: number, h: number, px = 0) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = w; c.height = h; const family = getComputedStyle(document.documentElement).getPropertyValue('--font-fam').trim() || 'sans-serif'; let size = px || h * 0.13, rows: string[] = [];
  for (; size > 10; size *= 0.92) { g.font = `500 ${size}px ${family}, sans-serif`; rows = []; for (const para of text.split('\n')) { let row = ''; for (const word of para.split(/\s+/)) { const next = row ? `${row} ${word}` : word; if (g.measureText(next).width > w * 0.86 && row) { rows.push(row); row = word; } else row = next; } rows.push(row); } if (rows.length * size * 1.35 < h * 0.86 && rows.every(r => g.measureText(r).width <= w * 0.94)) break; }
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; rows.forEach((r, i) => g.fillText(r, w / 2, h / 2 + (i - (rows.length - 1) / 2) * size * 1.35)); return c;
}
export { logoFrom } from './logo';
