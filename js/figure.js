// Side-view figure moving between two poses. Draft drawings: a physiotherapist has not reviewed them.
const rad = Math.PI / 180;
const LYING = { hip: [176, 138], torso: 180, head: 187, bend: 22, upper: 6, fore: 1, thigh: -46, shin: 62, foot: 4 };
const POSES = {
  tilt: [LYING, { ...LYING, bend: -4 }],
  knee: [LYING, { ...LYING, bend: 4, upper: -36, fore: -39, thigh: -125, shin: 27, foot: -10 }],
  plank: [
    { hip: [156, 138], torso: 228, head: 262, bend: 0, upper: 102, fore: 102, thigh: 1, shin: 1, foot: -80 },
    { hip: [163, 105], torso: 199.4, head: 215, bend: 0, upper: 90, fore: 90, thigh: 19, shin: 19, foot: -62 },
  ],
};
const go = ([x, y], a, l) => [x + Math.cos(a * rad) * l, y + Math.sin(a * rad) * l];
const line = (...p) => `M${p.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}`;

function draw(p) {
  const sh = go(p.hip, p.torso, 92);
  const mid = [(p.hip[0] * 2 + sh[0]) / 3, (p.hip[1] * 2 + sh[1]) / 3 - p.bend];
  const elbow = go(sh, p.upper, 36), hand = go(elbow, p.fore, 38);
  const knee = go(p.hip, p.thigh, 66), ankle = go(knee, p.shin, 59), toe = go(ankle, p.foot, 20);
  const spine = `M${sh.map((v) => v.toFixed(1)).join(' ')}Q${mid.map((v) => v.toFixed(1)).join(' ')} ${p.hip.map((v) => v.toFixed(1)).join(' ')}`;
  return { head: go(sh, p.head, 28), spine, arm: line(sh, elbow, hand), leg: line(p.hip, knee, ankle, toe) };
}

export const hasFigure = (k) => k in POSES;
export const figureHTML = () => `
  <svg viewBox="0 0 320 172" aria-hidden="true">
    <path class="floor" d="M22 160H298"/>
    <path class="far" data-p="far"/><path class="limb" data-p="leg"/><path class="spine" data-p="spine"/>
    <circle class="hair" r="15" data-p="hair"/><circle class="head" r="13" data-p="head"/><path class="limb arm" data-p="arm"/>
  </svg>`;

export function animate(root, key, still) {
  const [a, b] = POSES[key];
  const part = (n) => root.querySelector(`[data-p=${n}]`);
  const put = (k) => {
    const mix = {};
    for (const f in a) mix[f] = Array.isArray(a[f]) ? a[f].map((v, i) => v + (b[f][i] - v) * k) : a[f] + (b[f] - a[f]) * k;
    const d = draw(mix);
    part('head').setAttribute('cx', d.head[0]); part('head').setAttribute('cy', d.head[1]);
    part('hair').setAttribute('cx', d.head[0] - 3); part('hair').setAttribute('cy', d.head[1] - 3);
    for (const n of ['spine', 'arm', 'leg']) part(n).setAttribute('d', d[n]);
    part('far').setAttribute('d', key === 'plank' ? d.leg : draw(a).leg);
  };
  // 6s loop: move, hold, return, rest.
  const curve = (t) => {
    const e = (x) => x * x * (3 - 2 * x);
    return t < 2 ? e(t / 2) : t < 3.5 ? 1 : t < 5.5 ? e((5.5 - t) / 2) : 0;
  };
  let clock = 0, last = 0, raf = 0;
  const tick = (ms) => {
    if (!root.isConnected) return;
    clock = (clock + Math.min(100, ms - last) / 1000) % 6; last = ms;
    put(curve(clock)); raf = requestAnimationFrame(tick);
  };
  const ctl = {
    playing: false,
    play() { ctl.playing = true; last = performance.now(); raf = requestAnimationFrame(tick); },
    pause() { ctl.playing = false; cancelAnimationFrame(raf); },
  };
  if (still) { put(1); return null; }
  put(0);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) ctl.play();
  return ctl;
}
