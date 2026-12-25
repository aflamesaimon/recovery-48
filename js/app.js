import { screens, bn, heatOf, chosen } from './screens.js?v=2612251536';
import { state, actions, due, item } from './store.js?v=2612251536';
import { entry } from './library.js?v=2612251536';
import { mount, unmount, still, hasPose } from './stage.js?v=2612251536';

const main = document.getElementById('screen');
const toast = document.getElementById('toast');
const TAB = { ex: 'exercises', add: 'exercises', library: 'exercises', checkin: 'today', where: 'today', good: 'today', suspects: 'timeline', physio: 'timeline' };
let toastTimer = 0;

function parse() {
  const [id, arg] = location.hash.slice(1).split('/');
  if (state().emergency) return ['hospital'];
  return Object.hasOwn(screens, id) && id !== 'hospital' ? [id, arg] : ['today'];
}

function render() {
  const [id, arg] = parse();
  main.innerHTML = screens[id](arg);
  main.dataset.screen = id;
  document.body.classList.toggle('stop', id === 'hospital');
  for (const a of document.querySelectorAll('.tabs a')) {
    if (a.hash === `#${TAB[id] ?? id}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  dress();
}

// Fill in the 3D stage and the still pictures for the screen just drawn.
const LYING = { size: [132, 88], view: 'angle', cam: { yaw: 0.45, pitch: 0.34, w: 1.75, h: 0.95, y: 0.24 }, k: 1 };
const FEEL = { less: ['stand', 0.22], same: ['stand', 0.5], more: ['ache', 1.2] };
function stillSpec(key) {
  if (key === 'walk') return { size: [132, 88], view: 'stand', cam: { yaw: 0.35, w: 1.1, h: 1.85, y: 0.86 }, t: 0.72 };
  if (key === 'standext') return { size: [132, 88], view: 'stand', cam: { yaw: 0.35, w: 1.1, h: 1.85, y: 0.86 }, k: 1 };
  if (LONG.includes(key)) return { ...LYING, cam: { yaw: 0.35, pitch: 0.2, w: key === 'birddog' ? 2.5 : 2.2, h: 1.3, y: 0.32 } };
  if (key === 'plank') return { ...LYING, cam: { yaw: 0.4, pitch: 0.26, w: 1.95, h: 1.3, y: 0.38 } };
  if (!key.startsWith('feel-')) return LYING;
  const [pose, p] = FEEL[key.slice(5)];
  return { pose, size: [150, 150], view: 'back', cam: { yaw: -1.25, w: 0.72, h: 0.92, y: 1.24, pitch: 0.05 }, heat: [p, 0, 0, 0, 0] };
}
const UPRIGHT = ['walk', 'standext'], LONG = ['elbows', 'pressup', 'hipext', 'birddog'];
const lying = (fig) => (LONG.includes(fig) ? 'long' : 'angle');
function stageSpec(name, arg) {
  const s = state(), t = s.trial && item(s.trial.id);
  if (name === 'where') return { pose: 'stand', view: 'back', heat: heatOf(s.area), side: s.side, marks: [...main.querySelectorAll('.dot-btn')] };
  if (name === 'good') return { pose: 'stand', view: 'mat' };
  if (name === 'ex') {
    const { fig } = item(arg) ?? entry(arg), up = UPRIGHT.includes(fig);
    return { pose: fig, view: up ? 'mat' : lying(fig), spineView: fig === 'standext' ? 'profile' : up ? 'stand' : ['plank', 'birddog'].includes(fig) ? 'side' : undefined, onStep: markStep, onFrame(f) { const r = main.querySelector('.scrub'); if (r && !r.matches(':active')) r.value = f * 1000; r?.style.setProperty('--f', r.value / 1000); } };
  }
  if (s.needPhysio) return { pose: 'ache', view: 'mat', heat: heatOf(s.area), side: s.side };
  if (t && hasPose(t.fig)) return { pose: t.fig, view: UPRIGHT.includes(t.fig) ? 'mat' : lying(t.fig) };
  return { pose: t ? 'walk' : 'stand', view: 'mat' };
}
function markStep(i) { main.querySelectorAll('.steps button').forEach((b, k) => b.toggleAttribute('data-on', k === i)); }
const playState = () => { const b = main.querySelector('[data-act=play]'); if (b) { b.classList.toggle('paused', !live?.playing); b.setAttribute('aria-label', live?.playing ? 'থামান' : 'চালান'); } };
let turn = 0, live = null, liveName = '';
async function dress() {
  const el = main.querySelector('[data-stage]'), [, arg] = parse();
  live = null; turn = 0;
  if (el) { live = await mount(el, stageSpec(el.dataset.stage, arg)); liveName = el.dataset.stage; playState(); } else unmount();
  for (const p of main.querySelectorAll('[data-still]')) {
    const key = p.dataset.still;
    still(key, { pose: key, ...stillSpec(key) }).then((u) => { p.style.backgroundImage = `url(${u})`; }).catch(() => p.classList.add('no3d'));
  }
}

// Re-render in place and keep keyboard focus on the control that was used.
function refresh(btn) {
  const { act, id } = btn.dataset;
  main.classList.add('still');
  if (main.dataset.screen === 'where') {
    const s = state();
    for (const b of main.querySelectorAll('.dot-btn')) b.setAttribute('aria-pressed', s.area.includes(b.dataset.zone) && (b.dataset.zone === 'back' || s.side === b.dataset.side));
    main.querySelector('.chosen').textContent = chosen();
    return live?.heat(heatOf(s.area), s.side);
  }
  render();
  main.querySelector(`button[data-act="${act}"]${id ? `[data-id="${id}"]` : ''}`)?.focus({ preventScroll: true });
}
function go(hash) { if (location.hash === hash) navigate(); else location.hash = hash; }
function navigate() { main.classList.remove('still'); render(); scrollTo(0, 0); main.focus({ preventScroll: true }); }
function say(text) {
  toast.textContent = text; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

const on = {
  skip() { main.classList.add('still'); actions.skip(12); render(); say(due() ? `${bn(due())} ঘণ্টা হলো, কেমন আছেন জানান` : 'সময় ১২ ঘণ্টা এগোল'); },
  reset() { actions.reset(); go('#today'); say('ডেমো আবার শুরু হলো'); },
  done(b) { actions.toggleDone(b.dataset.id); refresh(b); },
  load(b) { actions.addLoad(b.dataset.id); refresh(b); say('লেখা হয়েছে'); },
  undo() { main.classList.add('still'); actions.undoLoad(); render(); },
  start(b) { actions.start(b.dataset.id); go('#today'); say('৪৮ ঘণ্টা শুরু হলো'); },
  answer(b) {
    if (b.dataset.id === 'more') return go('#worse');
    actions.check(b.dataset.id); go('#where');
  },
  area(b) {
    const { zone, side } = b.dataset, s = state();
    // Leg zones belong to one side at a time; choosing the other side starts that side fresh.
    if (zone !== 'back' && side !== s.side) { for (const z of s.area.filter((z) => z !== 'back')) actions.area(z); actions.side(side); }
    actions.area(zone); refresh(b);
  },
  emergency() { actions.worse(); actions.emergency(true); navigate(); },
  noemergency() { actions.worse(); go('#where'); },
  where() { actions.where(); go(state().flare ? '#suspects' : '#good'); },
  seen() { actions.emergency(false); go('#suspects'); },
  suspect(b) { actions.suspect(b.dataset.id); refresh(b); },
  play() { if (!live) return; live.play(!live.playing); playState(); },
  xray(b) { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); live?.xray(on); },
  turn() { const { fig } = item(parse()[1]) ?? entry(parse()[1]); turn = (turn + 1) % 3; live?.view((UPRIGHT.includes(fig) ? ['mat', 'stand', 'back'] : [lying(fig), 'side', 'top'])[turn]); },
  step(b) { live?.step(+b.dataset.id); playState(); },
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) on[b.dataset.act](b);
});
document.addEventListener('input', (e) => { if (e.target.matches('.scrub')) { live?.seek(e.target.value / 1000); playState(); } });
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(e.target);
  if (e.target.dataset.form === 'add') { actions.add(d.get('name').trim(), d.get('dose').trim(), e.target.dataset.lib); go('#exercises'); say('তালিকায় যোগ হলো'); }
  else { actions.physio(d.get('again') === '1', d.get('note').trim()); go('#exercises'); say('সেভ হয়েছে'); }
});
addEventListener('hashchange', navigate);
render();
