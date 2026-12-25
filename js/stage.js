// One shared 3D stage: a single canvas that moves between screens, plus still pictures for lists.
import * as T from '../vendor/three.js';
import { loadBody, hasPose } from './body.js?v=2612251536';

export { hasPose };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const VIEWS = { // x is where the camera looks along the mat
  profile: { yaw: 0.1, pitch: 0.08, y: 0.86, w: 1.0, h: 1.95 },
  side: { yaw: 0, pitch: 0.16, x: 0.06, y: 0.26, w: 2.3, h: 0.95 }, angle: { yaw: 0.62, pitch: 0.42, y: 0.2, w: 1.86, h: 1.2 },
  long: { yaw: 0.62, pitch: 0.36, x: 0.1, y: 0.24, w: 2.3, h: 1.3 },
  top: { yaw: 0.02, pitch: 1.2, y: 0.1, w: 2.1, h: 1.1 }, stand: { yaw: 1.05, pitch: 0.1, y: 0.86, w: 1.0, h: 1.95 }, back: { yaw: -Math.PI / 2, pitch: 0.03, y: 0.84, w: 0.9, h: 1.8 },
  mat: { yaw: 0.5, pitch: 0.24, y: 0.82, w: 1.7, h: 2.15 },
  spine: { yaw: 0, pitch: 0.1, x: -0.22, y: 0.24, w: 1.15, h: 0.8 },
};
export const PHASES = [0, 1.4, 3.6, 5.8, 8]; // rest, move, hold, return
const ease = (x) => x * x * (3 - 2 * x);
const amount = (t) => (t < 1.4 ? 0 : t < 3.6 ? ease((t - 1.4) / 2.2) : t < 5.8 ? 1 : ease(1 - (t - 5.8) / 2.2));

let r, scene, cam, body, mat, ground, ready, host = null, o = {}, raf = 0, last = 0;
const stills = new Map();

function init() {
  r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setClearColor(0, 0); r.shadowMap.enabled = true;
  r.domElement.className = 'stage-canvas'; r.domElement.setAttribute('aria-hidden', 'true');
  scene = new T.Scene(); cam = new T.PerspectiveCamera(26, 1, 0.1, 30);
  scene.add(new T.HemisphereLight('#ffffff', '#c9b6ff', 2.5));
  const glow = new T.DirectionalLight('#ffb7d0', 1.3); glow.position.set(-3, 1.2, -1.5); scene.add(glow);
  const sun = new T.DirectionalLight('#ffffff', 1.9);
  sun.position.set(-1.4, 3.2, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 9; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 1.6, bottom: -1.4, near: 0.5, far: 7 });
  scene.add(sun);
  // A soft white pad with rounded corners.
  const c = document.createElement('canvas'); c.width = 1024; c.height = 460;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(4, 4, 1016, 452, 110); x.fill();
  mat = new T.Mesh(new T.PlaneGeometry(2.06, 0.93).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ alphaMap: new T.CanvasTexture(c), color: '#ffffff', transparent: true, opacity: 0.62, roughness: 1 }));
  mat.position.y = 0.012; mat.receiveShadow = true;
  ground = new T.Mesh(new T.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: '#3b2a8c', opacity: 0.16 })); ground.receiveShadow = true;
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
  o = { ...spec, v: { x: 0, ...v }, to: { x: 0, ...v }, clock: 0, time: 0, playing: !calm.matches, x: 0, visible: true };
  if (old?.pose === spec.pose && old.view === spec.view) Object.assign(o, { clock: old.clock, time: old.time, v: old.v, touched: old.touched, to: old.to });
  if (calm.matches) o.clock = 4.5;
  el.prepend(r.domElement); size();
  seen.observe(el); sized.observe(el); kick();
  return control;
}
export function unmount() {
  cancelAnimationFrame(raf); raf = 0;
  if (host) { seen.unobserve(host); sized.unobserve(host); r.domElement.remove(); }
  host = null;
}

const control = {
  get playing() { return o.playing; },
  play(on) { o.playing = on; kick(); },
  xray(on) { o.xray = on; control.view(on ? o.spineView ?? 'spine' : o.view); kick(); },
  view(n) { o.to = { x: 0, ...VIEWS[n] }; kick(); },
  seek(f) { o.playing = false; o.seek = undefined; o.clock = Math.min(0.999, Math.max(0, f)) * PHASES[4]; kick(); },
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
  const steps = o.clock < PHASES[1] ? 0 : o.clock < PHASES[2] ? 1 : 2;
  if (steps !== o.lastStep) { o.lastStep = steps; o.onStep?.(steps); }
  const pulse = 1 + (o.playing ? Math.sin(o.time * 3) * 0.12 : 0);
  apply({ pose: o.pose, k: amount(o.clock), t: o.time, heat: (o.heat ?? []).map((h) => h * pulse), side: o.side, xray: o.x, matOn: o.view !== 'back' && !o.noPad });
  const sway = o.touched || o.view === 'back' || calm.matches ? 0 : Math.sin(o.time * 0.35) * 0.09;
  frameCam({ ...o.v, yaw: o.v.yaw + sway }, o.aspect);
  r.render(scene, cam);
  o.onFrame?.(o.clock / PHASES[4]);
  for (const m of o.marks ?? []) {
    const q = body.zone(m.dataset.zone, m.dataset.side).project(cam);
    m.style.left = `${(q.x + 1) * 50}%`; m.style.top = `${(1 - q.y) * 50}%`;
  }
  if (busy && o.visible && !document.hidden) raf = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

// Drag to turn.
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
  el.addEventListener('pointerup', () => { p = null; });
  el.addEventListener('pointercancel', () => { p = null; });
}
