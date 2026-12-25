// One function per screen. Each returns the HTML for <main>.
import { state, now, item, elapsed, due, lockReason, isDone, suspects, H, LOADS, ANSWERS } from './store.js?v=2612251302';
import { figureHTML, hasFigure } from './figure.js?v=2612251302';

export const bn = (v) => String(v).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const icon = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  less: icon('M12 5v14M6 13l6 6 6-6'), same: icon('M5 9h14M5 15h14'), more: icon('M12 19V5M6 11l6-6 6 6'),
  check: icon('M5 12.5l4.5 4.5L19 7.5'), lock: icon('M7 11V8a5 5 0 0110 0v3M5 11h14v9H5z'), next: icon('M9 5l7 7-7 7'),
  start: icon('M12 5v14M5 12h14'), join: icon('M5 12.5l4.5 4.5L19 7.5'), pause: icon('M9 5v14M15 5v14'),
  load: icon('M12 4v4M12 16v4M4 12h4M16 12h4'), physio: icon('M4 5h16v11H10l-5 4v-4H4z'), back: icon('M15 5l-7 7 7 7'),
};
const back = (to, label) => `<a class="back" href="#${to}">${I.back}${label}</a>`;
const ZONES = { back: 'কোমর', hip: 'নিতম্ব', thigh: 'উরু', calf: 'হাঁটুর নিচে', foot: 'পায়ের পাতা' };

function ring() {
  const h = elapsed(), t = state().trial, d = due();
  const pct = Math.min(100, (h / 48) * 100);
  const left = Math.max(0, Math.ceil(48 - h));
  const text = t
    ? `<b>${bn(left)}</b><span>${left ? 'ঘণ্টা বাকি' : 'ঘণ্টা পূর্ণ'}</span>`
    : `<b>৪৮</b><span>কোনো বদল চলছে না</span>`;
  return `<div class="ring${d ? ' due' : ''}">
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="92"/>
      ${t ? `<circle class="arc" cx="100" cy="100" r="92" pathLength="100" style="--p:${pct}" transform="rotate(-90 100 100)"/>` : ''}
      <path class="half" d="M100 186v12"/>
    </svg><div>${text}</div></div>`;
}

function bodyMap() {
  const { area, side } = state();
  const on = (z) => (area.includes(z) ? 'on' : '');
  const x = side === 'left' ? 0 : 34; // back view: the person's left is on our left
  return `<svg class="body" viewBox="0 0 120 250" aria-hidden="true">
    <g class="base"><circle cx="60" cy="20" r="13"/><path d="M42 40h36l5 46-5 34H42l-5-34z"/><path d="M39 44L24 84l-5 36M81 44l15 40 5 36"/><path d="M50 122l-4 58-1 52M70 122l4 58 1 52"/></g>
    <g class="zones"><path class="${on('back')}" d="M46 88h28v18H46z"/>
    <g transform="translate(${x ? 24 : 0} 0)"><path class="${on('hip')}" d="M40 108h17v15H40z"/><path class="${on('thigh')}" d="M40 128h15v44H40z"/><path class="${on('calf')}" d="M39 180h13v38H39z"/><path class="${on('foot')}" d="M37 224h15v12H37z"/></g></g></svg>`;
}

const when = (t) => {
  const h = Math.round((now() - t) / H);
  return h < 1 ? 'এইমাত্র' : h < 24 ? `${bn(h)} ঘণ্টা আগে` : `${bn(Math.round(h / 24))} দিন আগে`;
};
const row = (i, extra = '') => `<li><a class="row" href="#ex/${i.id}"><span><strong>${esc(i.name)}</strong><small>${esc(i.dose)}${i.status === 'paused' ? `<br>${esc(i.reason)}` : ''}</small></span>${I.next}</a>${extra}</li>`;

export const screens = {
  today() {
    const s = state(), d = due(), t = s.trial && item(s.trial.id);
    const loads = s.events.filter((e) => e.type === 'load' && e.t > now() - 24 * H);
    let action = '';
    if (s.needPhysio) action = `<p class="lead">ব্যথা বেড়েছিল, তাই নতুন বদল বন্ধ আছে।</p><a class="btn" href="#suspects">কী কী বদলেছিল দেখুন</a>`;
    else if (d) action = `<p class="lead">${bn(d)} ঘণ্টা হয়েছে। এখন কেমন আছেন?</p><a class="btn" href="#checkin">চেক-ইন করুন</a>`;
    else if (t) action = `<p class="lead">পরের চেক-ইন ${bn(Math.ceil((s.trial.checked ? 48 : 24) - elapsed()))} ঘণ্টা পরে।</p>`;
    else action = `<p class="lead">নতুন একটা বদল শুরু করা যাবে।</p><a class="btn" href="#exercises">তালিকা থেকে বাছুন</a>`;
    return `
    <h1>${t ? esc(t.name) : 'আজ'}</h1>
    <p class="lead">${t ? `এই বদলটা দেখা হচ্ছে: ${esc(t.dose)}` : 'একবারে একটাই বদল।'}</p>
    ${ring()}
    <div class="center">${action}</div>
    <h2>আজকের রুটিন</h2>
    <ul class="list">${s.items.filter((i) => i.status === 'routine' || i.status === 'trial').map((i) => `
      <li><button class="tick" data-act="done" data-id="${i.id}" aria-pressed="${isDone(i.id)}"><span class="box">${I.check}</span><span><strong>${esc(i.name)}</strong><small>${esc(i.dose)}</small></span></button></li>`).join('')}</ul>
    <h2>আজ বাড়তি চাপ পড়েছে?</h2>
    <div class="chips">${Object.entries(LOADS).map(([k, v]) => `<button data-act="load" data-id="${k}">${v}</button>`).join('')}</div>
    ${loads.length ? `<p class="note">২৪ ঘণ্টায় লেখা: ${loads.map((e) => LOADS[e.load]).join(', ')} <button class="link" data-act="undo">শেষেরটা মুছুন</button></p>` : ''}`;
  },

  exercises() {
    const s = state(), lock = lockReason();
    const group = (title, st, empty, extra) => {
      const l = s.items.filter((i) => i.status === st);
      return `<h2>${title}</h2>${l.length ? `<ul class="list">${l.map((i) => row(i, extra?.(i))).join('')}</ul>` : `<p class="empty">${empty}</p>`}`;
    };
    return `<h1>ব্যায়াম</h1><p class="lead">আপনার ফিজিও যেগুলো দিয়েছেন।</p>
    ${group('এখন দেখা হচ্ছে', 'trial', 'কিছু চলছে না।')}
    <h2>অপেক্ষায়</h2>
    ${lock ? `<p class="locked">${I.lock}<span>${esc(lock)}</span></p>` : ''}
    <ul class="list">${s.items.filter((i) => i.status === 'waiting').map((i) => row(i, lock ? '' : `<button class="btn small" data-act="start" data-id="${i.id}" aria-label="${esc(i.name)} শুরু করুন">শুরু করুন</button>`)).join('')}</ul>
    <a class="btn quiet" href="#add">ব্যায়াম যোগ করুন</a>
    ${group('আমার রুটিন', 'routine', 'রুটিন খালি।')}
    ${group('বিরতিতে', 'paused', 'কিছু বিরতিতে নেই।')}`;
  },

  ex(id) {
    const i = item(id);
    if (!i) return screens.exercises();
    const label = { routine: 'রুটিনে আছে', trial: 'এখন দেখা হচ্ছে', waiting: 'অপেক্ষায়', paused: 'বিরতিতে' }[i.status];
    return `${back('exercises', 'ব্যায়াম')}<h1>${esc(i.name)}</h1><p class="lead">${esc(i.dose)} · ${label}</p>
    ${hasFigure(i.fig) ? `<figure class="fig" data-fig="${i.fig}">${figureHTML()}
      <figcaption>খসড়া অ্যানিমেশন। ফিজিও এখনো দেখেননি, তাই দেখে ব্যায়াম করবেন না।</figcaption></figure>
      <button class="btn quiet" data-act="play">থামান</button>` : '<p class="empty">এটার জন্য অ্যানিমেশন নেই।</p>'}
    ${i.reason ? `<h2>নোট</h2><p>${esc(i.reason)}</p>` : ''}
    <h2>মনে রাখুন</h2><p>ফিজিও যেভাবে দেখিয়েছেন, সেটাই নিয়ম। করার সময় ব্যথা বাড়লে থামুন।</p>`;
  },

  add: () => `${back('exercises', 'ব্যায়াম')}<h1>ব্যায়াম যোগ করুন</h1><p class="lead">ফিজিও যা দিয়েছেন, শুধু সেটাই।</p>
    <form data-form="add"><label>নাম<input name="name" required maxlength="60" autocomplete="off"></label>
    <label>কতবার বা কতক্ষণ<input name="dose" required maxlength="60" autocomplete="off"></label>
    <button class="btn">অপেক্ষার তালিকায় রাখুন</button></form>`,

  checkin() {
    if (!due()) return `${back('today', 'আজ')}<h1>এখন চেক-ইন নেই</h1><p class="lead">সময় হলে "আজ" পাতায় জানানো হবে।</p>`;
    return `${back('today', 'আজ')}<h1>ব্যথা এখন কেমন?</h1><p class="lead">${esc(item(state().trial.id).name)} শুরুর আগের তুলনায়।</p>
    <div class="answers">
      <button data-act="answer" data-id="less">${I.less}<strong>কমেছে</strong></button>
      <button data-act="answer" data-id="same">${I.same}<strong>একই আছে</strong></button>
      <button data-act="answer" data-id="more">${I.more}<strong>বেড়েছে</strong></button>
    </div>
    <h2>কোথায় ব্যথা?</h2>
    <div class="where">${bodyMap()}<div>
      <div class="seg" role="group" aria-label="কোন পাশে"><button data-act="side" data-id="left" aria-pressed="${state().side === 'left'}">বাঁ</button><button data-act="side" data-id="right" aria-pressed="${state().side === 'right'}">ডান</button></div>
      <div class="chips col">${Object.entries(ZONES).map(([k, v]) => `<button data-act="area" data-id="${k}" aria-pressed="${state().area.includes(k)}">${v}</button>`).join('')}</div>
    </div></div>`;
  },

  good: () => `<div class="result"><div class="full">${I.check}</div><h1>${state().trial ? 'ভালো, আরও একটু দেখি' : 'রুটিনে যোগ হলো'}</h1>
    <p class="lead">${state().trial ? '৪৮ ঘণ্টায় শেষ চেক-ইন। তার আগে নতুন কিছু যোগ করবেন না।' : 'লক খুলে গেছে। এবার তালিকা থেকে পরের বদলটা শুরু করা যাবে।'}</p>
    <a class="btn" href="#${state().trial ? 'today' : 'exercises'}">${state().trial ? 'আজকের পাতায় যান' : 'পরের বদল দেখুন'}</a></div>`,

  worse: () => `${back('today', 'আজ')}<h1>আগে একটা জরুরি প্রশ্ন</h1><p class="lead">কোমর ব্যথার সঙ্গে এর কোনোটা আছে?</p>
    <ul class="signs"><li>নিতম্ব বা যৌনাঙ্গের চারপাশ অবশ</li><li>প্রস্রাব আটকে যাওয়া</li><li>প্রস্রাব বা পায়খানা নিয়ন্ত্রণে না থাকা</li><li>হাত বা পা ঠিকমতো নাড়াতে না পারা, আর সেটা বাড়ছে</li><li>এক বা দুই পায়ে অনুভূতি না থাকা</li><li>বড় দুর্ঘটনার পর ব্যথা শুরু</li></ul>
    <button class="btn danger" data-act="emergency">হ্যাঁ, আছে</button>
    <button class="btn quiet" data-act="noemergency">না, কোনোটাই নেই</button>`,

  hospital: () => `<div class="alert"><h1>এখনই হাসপাতালে যান</h1><p>এই লক্ষণগুলো দ্রুত দেখানো দরকার। নিকটস্থ হাসপাতালের জরুরি বিভাগে যান, সম্ভব হলে কাউকে সঙ্গে নিন।</p>
    <a class="btn danger" href="tel:999">৯৯৯-এ কল করুন</a><p>কোনো ব্যায়াম করবেন না। চিকিৎসক দেখানো পর্যন্ত অ্যাপে ব্যায়াম দেখানো হবে না।</p></div>
    <button class="btn quiet" data-act="seen">চিকিৎসক দেখিয়েছি</button>`,

  suspects() {
    const l = suspects();
    if (!state().flare) return screens.timeline();
    return `${back('today', 'আজ')}<h1>৪৮ ঘণ্টায় কী বদলেছিল</h1><p class="lead">এগুলো শুধু সম্ভাব্য কারণ, রায় না। যেটা নিয়ে সন্দেহ, সেটা চিহ্নিত করুন।</p>
    <ol class="trail"><li class="now">${I.more}<strong>ব্যথা বেড়েছে</strong></li>
    ${l.map((x) => `<li><button data-act="suspect" data-id="${x.key}" aria-pressed="${x.on}"><small>${x.hours < 1 ? 'ঠিক আগে' : `${bn(x.hours)} ঘণ্টা আগে`}</small><strong>${esc(x.name)}</strong><em>${x.on ? 'সন্দেহ আছে' : 'চিহ্নিত করুন'}</em></button></li>`).join('')}</ol>
    ${l.length ? '' : '<p class="empty">এই সময়ে কোনো বদল লেখা নেই।</p>'}
    <p class="note">${state().flare.trialId ? 'চলমান বদলটা বিরতিতে রাখা হয়েছে। ' : ''}এবার ফিজিওকে জানান।</p>
    <a class="btn" href="#physio">ফিজিও যা বললেন লিখুন</a>`;
  },

  physio: () => `${back('suspects', 'পেছনে')}<h1>ফিজিও কী বললেন?</h1>
    <form data-form="physio"><fieldset><legend>বিরতিতে রাখা বদলটা</legend>
      <label class="opt"><input type="radio" name="again" value="0" checked>আপাতত বন্ধ থাকবে</label>
      <label class="opt"><input type="radio" name="again" value="1">পরে আবার চেষ্টা করা যাবে</label></fieldset>
    <label>নোট<textarea name="note" rows="3" maxlength="300"></textarea></label>
    <button class="btn">সেভ করুন, লক খুলুন</button></form>`,

  timeline() {
    const s = state(), day = (t) => new Date(t).toDateString();
    const days = Array.from({ length: 8 }, (_, k) => now() - (7 - k) * 24 * H);
    const last = (t) => s.events.filter((e) => e.type === 'check' && day(e.t) === day(t)).at(-1);
    const groups = Object.groupBy ? Object.groupBy([...s.events].reverse(), (e) => day(e.t)) : [...s.events].reverse().reduce((g, e) => ((g[day(e.t)] ||= []).push(e), g), {});
    const text = (e) => (e.type === 'check' ? `ব্যথা ${ANSWERS[e.ans]}` : e.type === 'load' ? LOADS[e.load] : esc(e.text));
    const date = (t) => new Intl.DateTimeFormat('bn-BD', { weekday: 'long', day: 'numeric', month: 'long' }).format(t);
    return `<h1>টাইমলাইন</h1><p class="lead">কোন বদলের পর ব্যথা কেমন ছিল।</p>
    <ol class="week">${days.map((t) => { const e = last(t); return `<li class="${e?.ans ?? 'none'}"><span>${e ? I[e.ans] : ''}</span><small>${new Intl.DateTimeFormat('bn-BD', { day: 'numeric' }).format(t)}</small><em>${e ? ANSWERS[e.ans] : 'লেখা নেই'}</em></li>`; }).join('')}</ol>
    <p class="key"><span>${I.less}কমেছে</span><span>${I.same}একই</span><span>${I.more}বেড়েছে</span></p>
    ${Object.values(groups).map((g) => `<h2>${date(g[0].t)}</h2><ul class="log">${g.map((e) => `<li class="${e.type} ${e.ans ?? ''}">${I[e.type === 'check' ? e.ans : e.type]}<span>${text(e)}</span><small>${when(e.t)}</small></li>`).join('')}</ul>`).join('')}`;
  },

  me: () => `<h1>আমি</h1><p class="lead">এটা ডেমো। সব তথ্য নমুনা, কিছুই কোথাও পাঠানো হয় না।</p>
    <h2>ডেমো</h2><p>ওপরের "১২ ঘণ্টা এগোন" চাপলে সময় এগোয়, তাই পুরো চক্রটা এখনই দেখা যায়।</p>
    <button class="btn quiet" data-act="reset">ডেমো আবার শুরু করুন</button>
    <h2>ব্যাকআপ ও রিপোর্ট</h2><p class="empty">এখনো তৈরি হয়নি।</p>`,
};
