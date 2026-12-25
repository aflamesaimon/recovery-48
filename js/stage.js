// One shared 3D stage: a single canvas that moves between screens, plus still pictures for lists.
import * as T from '../vendor/three.js';
import { loadBody, hasPose } from './body.js?v=2612251349';
import { drawMat } from './mat.js?v=2612251349';

export { hasPose };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const VIEWS = { // x is where the camera looks along the mat
  side: { yaw: 0, pitch: 0.16, y: 0.26, w: 2.0, h: 0.95 }, angle: { yaw: 0.62, pitch: 0.42, y: 0.2, w: 1.86, h: 1.2 },
  top: { yaw: 0.02, pitch: 1.2, y: 0.1, w: 2.1, h: 1.1 }, stand: { yaw: 1.05, pitch: 0.1, y: 0.86, w: 1.0, h: 1.95 }, back: { yaw: -Math.PI / 2, pitch: 0.03, y: 0.85, w: 0.9, h: 1.84 },
  mat: { yaw: 0.5, pitch: 0.24, y: 0.82, w: 1.7, h: 2.15 },
  spine: { yaw: 0, pitch: 0.1, x: -0.22, y: 0.24, w: 1.15, h: 0.8 },
};
export const PHASES = [0, 1.4, 3.6, 5.8, 8]; // rest, move, hold, return
const ease = (x) => x * x * (3 - 2 * x);
const amount = (t) => (t < 1.4 ? 0 : t < 3.6 ? ease((t - 1.4) / 2.2) : t < 5.8 ? 1 : ease(1 - (t - 5.8) / 2.2));

let r, scene, cam, body, mat, matCanvas, matTex, ground, ready, host = null, o = {}, raf = 0, last = 0;
let woven = 0;
const stills = new Map();

function init() {
  r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setClearColor(0, 0); r.shadowMap.enabled = true;
  r.domElement.className = 'stage-canvas'; r.domElement.setAttribute('aria-hidden', 'true');
  scene = new T.Scene(); cam = new T.PerspectiveCamera(26, 1, 0.1, 30);
  scene.add(new T.HemisphereLight('#ffffff', '#d8b98a', 2.1));
  const sun = new T.DirectionalLight('#fff4de', 2.7);
  sun.position.set(-1.4, 3.2, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 1.6, bottom: -1.4, near: 0.5, far: 7 });
  scene.add(sun);
  matCanvas = document.createElement('canvas'); drawMat(matCanvas, 0);
  matTex = new T.CanvasTexture(matCanvas); matTex.colorSpace = T.SRGBColorSpace; matTex.anisotropy = 4;
  mat = new T.Mesh(new T.PlaneGeometry(2.1, 0.94).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: matTex, roughness: 0.9 }));
  mat.position.y = 0.012; mat.receiveShadow = true;
  ground = new T.Mesh(new T.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.2 })); ground.receiveShadow = true;
  scene.add(mat, ground);
  pointer(r.domElement);
}
export const prepare = () => (ready ||= (async () => {
  init();
  body = await loadBody(new URL('../model/', import.meta.url).href);
  scene.add(body.mesh, ...body.spine);
})());

function frameCam(v, aspect) {
  const t = Math.tan((cam.fov * Math.PI) / 360), d = Math.max(v.h / 2 / t, v.w / 2 / (t * aspect));
  cam.aspect = aspect; cam.updateProjectionMatrix();
  cam.position.set((v.x ?? 0) + Math.sin(v.yaw) * Math.cos(v.pitch) * d, v.y + Math.sin(v.pitch) * d, Math.cos(v.yaw) * Math.cos(v.pitch) * d);
  cam.lookAt(v.x ?? 0, v.y, 0);
}
function apply({ pose, k = 0, t = 0, heat = [], side = 'left', xray = 0, matOn = true }) {
  body.uni.xray.value = xray; body.uni.side.value = side === 'left' ? 1 : -1;
  body.uni.heat.value = Array.from({ length: 5 }, (_, i) => heat[i] ?? 0);
  for (const s of body.spine) { s.visible = xray > 0.02; s.material.opacity = Math.min(1, xray * 1.4); }
  mat.visible = matOn;
  body.pose(pose, k, t);
}

// ---- still pictures
export async function still(key, spec) {
  await prepare();
  if (!stills.has(key)) {
    const [w, h] = spec.size;
    r.setPixelRatio(1); r.setSize(w * 2, h * 2, false);
    ground.visible = false; apply({ matOn: false, ...spec }); frameCam({ ...VIEWS[spec.view], ...spec.cam }, w / h); r.render(scene, cam);
    stills.set(key, r.domElement.toDataURL('image/png'));
    ground.visible = true; if (host) size();
  }
  return stills.get(key);
}

// ---- live stage
function size() {
  const b = host.getBoundingClientRect();
  r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(Math.max(1, b.width), Math.max(1, b.height), false);
  o.aspect = b.width / Math.max(1, b.height);
}
const seen = new IntersectionObserver((e) => { o.visible = e.at(-1).isIntersecting; if (o.visible) kick(); });
const sized = new ResizeObserver(() => { if (host) { size(); kick(); } });
function kick() { if (!raf && host) { last = performance.now(); raf = requestAnimationFrame(tick); } }

export async function mount(el, spec) {
  const old = host ? o : null;
  unmount();
  el.classList.add('loading');
  try { await prepare(); } catch (e) { console.error(e); el.classList.remove('loading'); el.classList.add('no3d'); return null; }
  if (!el.isConnected) return null;
  host = el; el.classList.remove('loading');
  const v = VIEWS[spec.view];
  o = { ...spec, v: { x: 0, ...v }, to: { x: 0, ...v }, clock: 0, time: 0, playing: !calm.matches, x: 0, visible: true, goal: spec.rows ?? 0, rows: Math.min(woven, spec.rows ?? 0) };
  if (old?.pose === spec.pose && old.view === spec.view) Object.assign(o, { clock: old.clock, time: old.time, v: old.v, touched: old.touched, to: old.to });
  if (calm.matches) { o.clock = 4.5; o.rows = spec.rows ?? 0; }
  el.prepend(r.domElement); size(); paintMat();
  seen.observe(el); sized.observe(el); kick();
  return control;
}
export function unmount() {
  cancelAnimationFrame(raf); raf = 0;
  if (host) { seen.unobserve(host); sized.unobserve(host); r.domElement.remove(); }
  host = null;
}
function paintMat() { drawMat(matCanvas, o.rows, o.rows % 1 || 1); matTex.needsUpdate = true; woven = o.rows; }

const control = {
  get playing() { return o.playing; },
  play(on) { o.playing = on; kick(); },
  xray(on) { o.xray = on; control.view(on ? o.spineView ?? 'spine' : o.view); kick(); },
  view(n) { o.to = { x: 0, ...VIEWS[n] }; kick(); },
  step(i) { o.playing = false; o.seek = [0.7, 3.0, 4.7][i]; kick(); },
  heat(h, side) { o.heat = h; o.side = side; kick(); },
};

function tick(ms) {
  raf = 0;
  if (!host?.isConnected) return unmount();
  const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
  let busy = false;
  if (o.playing) { o.clock = (o.clock + dt) % PHASES[4]; busy = true; }
  else if (o.seek !== undefined) {
    const d = o.seek - o.clock; o.clock += Math.sign(d) * Math.min(Math.abs(d), dt * 3.2); busy = Math.abs(d) > 0.001; if (!busy) o.seek = undefined;
  }
  if (!calm.matches && o.playing) o.time += dt;
  const near = (a, b) => Math.abs(a - b) > 0.002;
  const e = calm.matches ? 1 : 1 - Math.exp(-dt * 6);
  for (const k in o.to) { o.v[k] += (o.to[k] - o.v[k]) * e; busy ||= near(o.v[k], o.to[k]); }
  const xt = o.xray ? 1 : 0; o.x += (xt - o.x) * e; busy ||= near(o.x, xt);
  if (o.rows < o.goal) { o.rows = Math.min(o.goal, o.rows + dt * 14); paintMat(); busy = true; }
  const steps = o.clock < PHASES[1] ? 0 : o.clock < PHASES[2] ? 1 : 2;
  if (steps !== o.lastStep) { o.lastStep = steps; o.onStep?.(steps); }
  const pulse = 1 + (o.playing ? Math.sin(o.time * 3) * 0.12 : 0);
  apply({ pose: o.pose, k: amount(o.clock), t: o.time, heat: (o.heat ?? []).map((h) => h * pulse), side: o.side, xray: o.x, matOn: o.view !== 'back' });
  const sway = o.touched || o.view === 'back' || calm.matches ? 0 : Math.sin(o.time * 0.35) * 0.09;
  frameCam({ ...o.v, yaw: o.v.yaw + sway }, o.aspect);
  r.render(scene, cam);
  if (busy && o.visible && !document.hidden) raf = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

// Drag to turn, tap to pick a place on the body.
const ZONE = [['back', 0, 1.0, -0.05], ['hip', 0.09, 0.87, -0.06], ['thigh', 0.12, 0.66, 0], ['calf', 0.16, 0.32, 0], ['foot', 0.18, 0.05, 0.05]];
function pointer(el) {
  let p = null;
  el.addEventListener('pointerdown', (e) => { p = { x: e.clientX, y: e.clientY, moved: false }; el.setPointerCapture?.(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!p || !host) return;
    const dx = e.clientX - p.x;
    if (Math.abs(dx) + Math.abs(e.clientY - p.y) > 6) p.moved = true;
    if (!p.moved) return;
    o.touched = true; o.to.yaw -= dx * 0.011; o.v.yaw = o.to.yaw; p.x = e.clientX;
    if (e.pointerType === 'mouse') { o.to.pitch = Math.max(0, Math.min(1.35, o.to.pitch + (e.clientY - p.y) * 0.008)); }
    p.y = e.clientY; kick();
  });
  el.addEventListener('pointerup', (e) => {
    if (p && !p.moved && o.onTap) {
      const b = el.getBoundingClientRect(), ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam);
      body.mesh.boundingSphere = null; body.mesh.boundingBox = null;
      const hit = ray.intersectObject(body.mesh, false)[0];
      if (hit) {
        const at = body.mesh.geometry.attributes.position, x = at.getX(hit.face.a), y = at.getY(hit.face.a);
        if (y < 1.16 && Math.abs(x) < 0.27) { const z = ZONE.map(([n, zx, zy]) => [n, Math.abs(y - zy) + Math.max(0, zx - Math.abs(x)) * 0.3]).sort((a, c) => a[1] - c[1])[0][0]; o.onTap(z, x >= 0 ? 'left' : 'right'); }
      }
    }
    p = null;
  });
  el.addEventListener('pointercancel', () => { p = null; });
}
