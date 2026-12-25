import { screens, bn } from './screens.js?v=2612251302';
import { state, actions, due } from './store.js?v=2612251302';
import { animate } from './figure.js?v=2612251302';

const main = document.getElementById('screen');
const toast = document.getElementById('toast');
const TAB = { ex: 'exercises', add: 'exercises', checkin: 'today', good: 'today', suspects: 'timeline', physio: 'timeline' };
let fig = null, toastTimer = 0;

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
  const f = main.querySelector('[data-fig]');
  fig?.pause();
  fig = f ? animate(f, f.dataset.fig) : null;
  if (fig && !fig.playing) main.querySelector('[data-act=play]').textContent = 'চালান';
}

// Re-render in place and keep keyboard focus on the control that was used.
function refresh(btn) {
  const { act, id } = btn.dataset;
  render();
  main.querySelector(`[data-act="${act}"]${id ? `[data-id="${id}"]` : ''}`)?.focus({ preventScroll: true });
}
function go(hash) { if (location.hash === hash) navigate(); else location.hash = hash; }
function navigate() { render(); scrollTo(0, 0); main.focus({ preventScroll: true }); }
function say(text) {
  toast.textContent = text; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

const on = {
  skip() { actions.skip(12); render(); say(due() ? `${bn(due())} ঘণ্টার চেক-ইনের সময় হয়েছে` : 'সময় ১২ ঘণ্টা এগোল'); },
  reset() { actions.reset(); go('#today'); say('ডেমো আবার শুরু হলো'); },
  done(b) { actions.toggleDone(b.dataset.id); refresh(b); },
  load(b) { actions.addLoad(b.dataset.id); refresh(b); say('লেখা হয়েছে'); },
  undo() { actions.undoLoad(); render(); },
  start(b) { actions.start(b.dataset.id); go('#today'); say('৪৮ ঘণ্টার ঘড়ি শুরু হলো'); },
  answer(b) {
    if (b.dataset.id === 'more') return go('#worse');
    actions.check(b.dataset.id); go('#good');
  },
  area(b) { actions.area(b.dataset.id); refresh(b); },
  side(b) { actions.side(b.dataset.id); refresh(b); },
  emergency() { actions.worse(); actions.emergency(true); navigate(); },
  noemergency() { actions.worse(); go('#suspects'); },
  seen() { actions.emergency(false); go('#suspects'); },
  suspect(b) { actions.suspect(b.dataset.id); refresh(b); },
  play(b) { if (fig.playing) fig.pause(); else fig.play(); b.textContent = fig.playing ? 'থামান' : 'চালান'; },
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) on[b.dataset.act](b);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(e.target);
  if (e.target.dataset.form === 'add') { actions.add(d.get('name').trim(), d.get('dose').trim()); go('#exercises'); say('তালিকায় যোগ হলো'); }
  else { actions.physio(d.get('again') === '1', d.get('note').trim()); go('#exercises'); say('লক খুলে গেছে'); }
});
addEventListener('hashchange', navigate);
render();
