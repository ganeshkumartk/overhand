// A plain look at a GLB: can it be opened, how large is it, does the colour change, where does the logo go.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface ModelFacts { size: [number, number, number]; finish: boolean; brand: boolean; warnings: string[]; triangles: number }
const named = (n: string, w: string) => n.split(/[_.]/)[0] === w;
export function showModel(canvas: HTMLCanvasElement, url: string, ready: (f: ModelFacts) => void, fail: (m: string) => void) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.001, 100), orbit = new OrbitControls(cam, canvas), pm = new T.PMREMGenerator(gl); let dead = false, raf = 0, dirty = true;
  scene.background = new T.Color('#e1eaeb'); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; gl.toneMapping = T.AgXToneMapping; const sun = new T.DirectionalLight('#fff', 1.6); sun.position.set(-1, 2, 1.2); scene.add(sun); orbit.enablePan = false; orbit.addEventListener('change', () => { dirty = true; });
  const skins: T.MeshStandardMaterial[] = [], brands: T.Mesh[] = [], was = new Map<T.Material, { color: T.Color; map: T.Texture | null }>(), mark = new T.MeshBasicMaterial({ color: '#f2b134' }), own = new Map<T.Mesh, T.Material | T.Material[]>();
  const fit = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true; }, ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const loop = () => { if (dead) return; raf = requestAnimationFrame(loop); if (dirty) { dirty = false; gl.render(scene, cam); } }; loop();
  new GLTFLoader().loadAsync(url).then(g => {
    if (dead) return; const o = g.scene, box = new T.Box3().setFromObject(o), s = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3()), r = Math.max(s.length() / 2, 1e-4); let triangles = 0; scene.add(o);
    o.traverse(m => { if (!(m instanceof T.Mesh)) return; triangles += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; if (named(m.name, 'brand') || (m.parent && named(m.parent.name, 'brand'))) brands.push(m); for (const x of [m.material].flat()) if (x instanceof T.MeshStandardMaterial && named(x.name, 'finish') && !skins.includes(x)) { skins.push(x); was.set(x, { color: x.color.clone(), map: x.map }); } });
    cam.near = r / 100; cam.far = r * 40; cam.position.set(c.x + r * 1.6, c.y + r * 1.3, c.z + r * 3.4); orbit.target.copy(c); orbit.update(); cam.updateProjectionMatrix(); dirty = true;
    const floor = new T.Mesh(new T.CircleGeometry(r * 1.6, 64), new T.MeshStandardMaterial({ color: '#c3d6da', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -r * 0.002; scene.add(floor); const big = Math.max(s.x, s.y, s.z), w: string[] = [];
    if (big > 2) w.push(`It is ${big.toFixed(1)} m large. The file is probably in millimetres or centimetres. Export it in metres.`); if (big < 0.01) w.push('It is smaller than 1 cm. Export it in metres.');
    if (Math.abs(box.min.y) > big * 0.03) w.push('It does not stand on the ground. Move the origin to the centre of its base.'); if (Math.hypot(c.x, c.z) > big * 0.15) w.push('It is not in the middle. Move the origin to the centre of its base.'); if (triangles > 400000) w.push(`It has ${Math.round(triangles / 1000)} thousand triangles, which is slow on phones. Aim for less than 150 thousand.`);
    ready({ size: [s.x, s.y, s.z], finish: skins.length > 0, brand: brands.length > 0, warnings: w, triangles: Math.round(triangles) });
  }).catch(() => { if (!dead) fail('The model could not be opened. Export it again as glTF binary (.glb) without compression.'); });
  return {
    paint(hex: string | null) { for (const m of skins) { const w = was.get(m)!; m.color.copy(hex ? new T.Color(hex) : w.color); m.map = hex ? null : w.map; m.needsUpdate = true; } dirty = true; },
    brand(on: boolean) { for (const m of brands) { if (on) { own.set(m, m.material); m.material = mark; } else if (own.has(m)) m.material = own.get(m)!; } dirty = true; },
    dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); orbit.dispose(); pm.dispose(); scene.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat() as T.Material[]) m.dispose(); } }); gl.dispose(); },
  };
}
