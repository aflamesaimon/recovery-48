// Demo store: sample data only, kept for this browser tab. Real data will move to IndexedDB.
const KEY = 'r48-demo-3';
export const H = 3600e3;
export const LOADS = { sit: 'বেশিক্ষণ বসা', ride: 'যাতায়াতের ঝাঁকুনি', lift: 'ভার তোলা', sleep: 'কম ঘুম' };
export const ANSWERS = { less: 'কমেছে', same: 'একই আছে', more: 'বেড়েছে' };

function seed() {
  const n = Date.now();
  return {
    offset: 0, emergency: false, needPhysio: false, flare: null, area: ['back'], side: 'left',
    items: [
      { id: 'tilt', name: 'পেলভিক টিল্ট', dose: '১০ বার, ২ সেট', status: 'routine', fig: 'tilt' },
      { id: 'walk', name: 'হাঁটা', dose: '৩০০০ স্টেপ', status: 'routine', fig: 'walk' },
      { id: 'knee', name: 'নি টু চেস্ট', dose: '৫ বার, দুই পায়ে', status: 'trial', fig: 'knee' },
      { id: 'walk2', name: 'হাঁটা বাড়ানো', dose: '৩২০০ স্টেপ', status: 'waiting', replaces: 'walk', fig: 'walk' },
      { id: 'plank', name: 'রিভার্স প্ল্যাঙ্ক', dose: '৩ বার, ৫ সেকেন্ড', status: 'waiting', fig: 'plank' },
    ],
    trial: { id: 'knee', start: n - 25 * H, checked: null },
    done: {},
    events: [
      { t: n - 170 * H, type: 'start', text: 'পেলভিক টিল্ট শুরু' },
      { t: n - 146 * H, type: 'check', ans: 'same' },
      { t: n - 122 * H, type: 'check', ans: 'less' },
      { t: n - 121 * H, type: 'join', text: 'পেলভিক টিল্ট রুটিনে এল' },
      { t: n - 98 * H, type: 'load', load: 'ride' },
      { t: n - 97 * H, type: 'start', text: 'হাঁটা ৩০০০ স্টেপ শুরু' },
      { t: n - 73 * H, type: 'check', ans: 'same' },
      { t: n - 49 * H, type: 'check', ans: 'less' },
      { t: n - 48 * H, type: 'join', text: 'হাঁটা ৩০০০ স্টেপ রুটিনে এল' },
      { t: n - 25 * H, type: 'start', text: 'নি টু চেস্ট শুরু' },
      { t: n - 9 * H, type: 'load', load: 'sit' },
    ],
  };
}

let s;
try { s = JSON.parse(sessionStorage.getItem(KEY)); } catch { /* storage blocked */ }
s ||= seed();
export const state = () => s;
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* demo still works */ } };

export const now = () => Date.now() + s.offset;
export const item = (id) => s.items.find((i) => i.id === id);
export const elapsed = () => (s.trial ? Math.max(0, (now() - s.trial.start) / H) : 0);
export function due() {
  if (!s.trial) return 0;
  if (elapsed() >= 48) return 48;
  return elapsed() >= 24 && !s.trial.checked ? 24 : 0;
}
export function lockReason() {
  if (s.needPhysio) return 'ফিজিও কী বললেন লিখলে লক খুলবে।';
  if (s.trial) return `${item(s.trial.id).name} এখন দেখা হচ্ছে। শেষ হলে নতুনটা শুরু করা যাবে।`;
  return '';
}
const log = (e) => { s.events.push({ t: now(), ...e }); };
const today = () => new Date(now()).toDateString();
export const isDone = (id) => s.done[id] === today();

export const actions = {
  skip(h) { s.offset += h * H; save(); },
  reset() { s = seed(); save(); },
  toggleDone(id) { s.done[id] = isDone(id) ? null : today(); save(); },
  addLoad(load) { log({ type: 'load', load }); save(); },
  undoLoad() { const i = s.events.findLastIndex((e) => e.type === 'load'); if (i >= 0) s.events.splice(i, 1); save(); },
  start(id) {
    if (lockReason()) return;
    const it = item(id);
    it.status = 'trial';
    s.trial = { id, start: now(), checked: null };
    log({ type: 'start', text: `${it.name} শুরু` });
    save();
  },
  // Less or same. Returns true when the change has earned its place in the routine.
  check(ans) {
    const final = due() === 48;
    log({ type: 'check', ans });
    if (final) {
      const it = item(s.trial.id);
      it.status = 'routine';
      if (it.replaces) s.items = s.items.filter((i) => i.id !== it.replaces);
      log({ type: 'join', text: `${it.name} রুটিনে এল` });
      s.trial = null;
    } else s.trial.checked = 24;
    save();
    return final;
  },
  worse() {
    log({ type: 'check', ans: 'more' });
    s.flare = { t: now(), suspects: [], trialId: s.trial?.id ?? s.flare?.trialId ?? null, trialStart: s.trial?.start ?? s.flare?.trialStart ?? null };
    if (s.trial) {
      const it = item(s.trial.id);
      it.status = 'paused';
      it.reason = 'ব্যথা বেড়েছিল';
      log({ type: 'pause', text: `${it.name} বিরতিতে` });
      s.trial = null;
    }
    s.needPhysio = true;
    save();
  },
  emergency(on) { s.emergency = on; save(); },
  suspect(key) { const a = s.flare.suspects; const i = a.indexOf(key); if (i < 0) a.push(key); else a.splice(i, 1); save(); },
  physio(again, note) {
    const it = s.flare?.trialId && item(s.flare.trialId);
    if (it && again) it.status = 'waiting';
    if (it) it.reason = note || it.reason;
    log({ type: 'physio', text: note || (again ? 'ফিজিও: পরে আবার চেষ্টা' : 'ফিজিও: আপাতত বন্ধ') });
    s.needPhysio = false;
    s.flare = null;
    save();
  },
  where() { const e = s.events.findLast((x) => x.type === 'check'); if (e) Object.assign(e, { area: [...s.area], side: s.side }); save(); },
  area(z) { const i = s.area.indexOf(z); if (i < 0) s.area.push(z); else s.area.splice(i, 1); save(); },
  side(v) { s.side = v; save(); },
  add(name, dose, lib) { s.items.push({ id: `u${Date.now()}`, name, dose, status: 'waiting', ...(lib && { lib, fig: lib }) }); save(); },
};

// Everything that changed in the 48 hours before the pain went up.
export function suspects() {
  const f = s.flare;
  if (!f) return [];
  const out = s.events
    .filter((e) => (e.type === 'load' || e.type === 'start') && e.t <= f.t && e.t >= f.t - 48 * H)
    .map((e) => ({ key: String(e.t), t: e.t, name: e.type === 'load' ? LOADS[e.load] : e.text }));
  if (f.trialId && f.trialStart < f.t - 48 * H) out.push({ key: 'trial', t: f.trialStart, name: `${item(f.trialId).name} শুরু` });
  return out.sort((a, b) => b.t - a.t).map((x) => ({ ...x, hours: Math.round((f.t - x.t) / H), on: f.suspects.includes(x.key) }));
}
