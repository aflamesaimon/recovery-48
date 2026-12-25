// One function per screen. Each returns the HTML for <main>.
import { state, now, item, elapsed, due, lockReason, isDone, suspects, H, LOADS, ANSWERS } from './store.js?v=2612251312';
import { figureHTML, hasFigure } from './figure.js?v=2612251312';
import { sceneHTML } from './scene.js?v=2612251312';

export const bn = (v) => String(v).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const icon = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  check: icon('M5 12.5l4.5 4.5L19 7.5'), lock: icon('M7 11V8a5 5 0 0110 0v3M5 11h14v9H5z'), next: icon('M9 5l7 7-7 7'), back: icon('M15 5l-7 7 7 7'),
  start: icon('M12 5v14M5 12h14'), join: icon('M5 12.5l4.5 4.5L19 7.5'), pause: icon('M9 5v14M15 5v14'), physio: icon('M4 5h16v11H10l-5 4v-4H4z'),
  sit: icon('M7 4v9h9v7M7 13v7M7 9h6'), ride: icon('M4 16V7h16v9zM4 12h16M8 16v3M16 16v3'), lift: icon('M5 9h14l-1.5 11h-11zM9 9V7a3 3 0 016 0v2'), sleep: icon('M19 14.5A8 8 0 019.5 5 8 8 0 1019 14.5z'),
};
// Faces carry the answer by shape, so it never depends on colour alone.
const face = (k) => `<svg class="face ${k}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><path d="M16 19v2M32 19v2"/><path d="${{ less: 'M14 28q10 11 20 0', same: 'M16 31h16', more: 'M15 34q9-9 18 0' }[k]}"/></svg>`;
const back = (to, label) => `<a class="back" href="#${to}">${I.back}${label}</a>`;
const ZONES = { back: 'কোমর', hip: 'নিতম্ব', thigh: 'উরু', calf: 'হাঁটুর নিচে', foot: 'পায়ের পাতা' };
const panel = (tone, title, body, sub = '') => `<section class="panel ${tone}"><h2>${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}${body}</section>`;
const thumb = (i) => (hasFigure(i.fig) ? `<span class="thumb" data-still="${i.fig}">${figureHTML()}</span>`
  : `<span class="thumb">${icon(i.id.startsWith('walk') ? 'M13 4.5h.01M12 8l-2 6 4 3 1 4M10 14l-3 6M12 8l4 3M12 8l-4 2' : 'M12 6v12M6 12h12')}</span>`);

const when = (t) => {
  const h = Math.round((now() - t) / H);
  return h < 1 ? 'এইমাত্র' : h < 24 ? `${bn(h)} ঘণ্টা আগে` : `${bn(Math.round(h / 24))} দিন আগে`;
};
const card = (i, extra = '') => `<li><a class="card" href="#ex/${i.id}">${thumb(i)}<span><strong>${esc(i.name)}</strong><small>${esc(i.dose)}</small>${i.status === 'paused' ? `<small>${esc(i.reason)}</small>` : ''}</span>${I.next}</a>${extra}</li>`;

export const screens = {
  today() {
    const s = state(), d = due(), t = s.trial && item(s.trial.id);
    const left = Math.max(0, Math.ceil(48 - elapsed()));
    let title, sub, act = '';
    if (s.needPhysio) [title, sub, act] = ['এখন একটু বিশ্রাম', 'ব্যথা বেড়েছিল, তাই নতুন কিছু শুরু হবে না।', '<a class="btn" href="#suspects">কী কী বদলেছিল দেখুন</a>'];
    else if (d) [title, sub, act] = ['এখন কেমন আছেন?', `${esc(t.name)} শুরুর পর ${bn(d)} ঘণ্টা হয়েছে।`, '<a class="btn" href="#checkin">জানান</a>'];
    else if (t) [title, sub] = [`আর ${bn(left)} ঘণ্টা`, `${esc(t.name)} কেমন যাচ্ছে দেখছি। পরের প্রশ্ন ${bn(Math.ceil((s.trial.checked ? 48 : 24) - elapsed()))} ঘণ্টা পরে।`];
    else [title, sub, act] = ['নতুন পথ শুরু?', 'তালিকা থেকে একটা ব্যায়াম বেছে নিন।', '<a class="btn" href="#exercises">ব্যায়াম বাছুন</a>'];
    const routine = s.items.filter((i) => i.status === 'routine' || i.status === 'trial');
    const count = routine.filter((i) => isDone(i.id)).length;
    const loads = s.events.filter((e) => e.type === 'load' && e.t > now() - 24 * H);
    return `
    <section class="hero" data-walk="${t ? Math.min(100, (elapsed() / 48) * 100) : 0}">
      <h1>${title}</h1><p>${sub}</p>${sceneHTML(d ? 'due' : '')}
      <div class="ground">${act || `<p>${bn(48 - left)} ঘণ্টা পেরিয়েছেন</p>`}</div>
    </section>
    ${panel('green', 'আজকের ব্যায়াম', `<ul class="list">${routine.map((i) => `
      <li><button class="card" data-act="done" data-id="${i.id}" aria-pressed="${isDone(i.id)}">${thumb(i)}<span><strong>${esc(i.name)}</strong><small>${esc(i.dose)}</small></span><span class="box">${I.check}</span></button></li>`).join('')}</ul>`,
    count === routine.length ? 'আজকের সব শেষ।' : `${bn(routine.length)}টার মধ্যে ${bn(count)}টা হয়েছে। করা হলে চাপুন।`)}
    ${panel('yellow', 'আজ কি এমন হয়েছে?', `<div class="tiles">${Object.entries(LOADS).map(([k, v]) => {
      const n = loads.filter((e) => e.load === k).length;
      return `<button data-act="load" data-id="${k}">${I[k]}<span>${v}</span>${n ? `<b>${bn(n)} বার</b>` : ''}</button>`;
    }).join('')}</div>${loads.length ? '<button class="link" data-act="undo">শেষেরটা মুছে দিন</button>' : ''}`, 'হলে চাপুন। ব্যথা বাড়লে কারণ খুঁজতে কাজে লাগবে।')}`;
  },

  exercises() {
    const s = state(), lock = lockReason();
    const by = (st) => s.items.filter((i) => i.status === st);
    const list = (l, extra = () => '') => `<ul class="list">${l.map((i) => card(i, extra(i))).join('')}</ul>`;
    return `<h1>ব্যায়াম</h1><p class="lead">আপনার ফিজিও যেগুলো দিয়েছেন।</p>
    ${by('trial').length ? panel('blue', 'এখন দেখা হচ্ছে', list(by('trial'))) : ''}
    ${panel('yellow', 'এরপর', `${lock ? `<p class="locked">${I.lock}<span>${esc(lock)}</span></p>` : ''}${list(by('waiting'), (i) => (lock ? '' : `<button class="btn" data-act="start" data-id="${i.id}" aria-label="${esc(i.name)} শুরু করুন">শুরু করুন</button>`))}
      <a class="btn plain" href="#add">ব্যায়াম যোগ করুন</a>`)}
    ${by('routine').length ? panel('green', 'নিয়মিত চলছে', list(by('routine'))) : ''}
    ${by('paused').length ? panel('violet', 'থামিয়ে রাখা', list(by('paused'))) : ''}`;
  },

  ex(id) {
    const i = item(id);
    if (!i) return screens.exercises();
    const label = { routine: 'নিয়মিত চলছে', trial: 'এখন দেখা হচ্ছে', waiting: 'এরপর', paused: 'থামিয়ে রাখা' }[i.status];
    return `${back('exercises', 'ব্যায়াম')}<h1>${esc(i.name)}</h1><p class="lead">${esc(i.dose)} · ${label}</p>
    ${hasFigure(i.fig) ? `<figure class="fig" data-fig="${i.fig}">${figureHTML()}<button class="btn" data-act="play">থামান</button></figure>
      <p class="warn">খসড়া ছবি, ফিজিও এখনো দেখেননি। দেখে ব্যায়াম করবেন না।</p>` : '<p class="warn">এটার জন্য ছবি নেই।</p>'}
    ${i.reason ? panel('violet', 'নোট', `<p>${esc(i.reason)}</p>`) : ''}
    ${panel('blue', 'মনে রাখুন', '<p>ফিজিও যেভাবে দেখিয়েছেন, সেভাবেই করুন। ব্যথা বাড়লে থামুন।</p>')}`;
  },

  add: () => `${back('exercises', 'ব্যায়াম')}<h1>ব্যায়াম যোগ করুন</h1><p class="lead">ফিজিও যা দিয়েছেন, শুধু সেটাই।</p>
    <form data-form="add"><label>নাম<input name="name" required maxlength="60" autocomplete="off"></label>
    <label>কতবার বা কতক্ষণ<input name="dose" required maxlength="60" autocomplete="off"></label>
    <button class="btn">তালিকায় রাখুন</button></form>`,

  checkin() {
    if (!due()) return `${back('today', 'আজ')}<h1>এখন কোনো প্রশ্ন নেই</h1><p class="lead">সময় হলে "আজ" পাতায় জানানো হবে।</p>`;
    return `${back('today', 'আজ')}<h1>ব্যথা এখন কেমন?</h1><p class="lead">${esc(item(state().trial.id).name)} শুরুর আগের তুলনায়।</p>
    <div class="answers">${['less', 'same', 'more'].map((k) => `<button class="${k}" data-act="answer" data-id="${k}">${face(k)}<strong>${ANSWERS[k]}</strong></button>`).join('')}</div>`;
  },

  where() {
    const { area, side, flare } = state();
    const zone = (k, d) => `<path data-act="area" data-id="${k}" class="${area.includes(k) ? 'on' : ''}" d="${d}"/>`;
    return `<h1>কোথায় ব্যথা?</h1><p class="lead">পেছন থেকে দেখা শরীর। এক বা একাধিক জায়গা চাপুন।</p>
    <div class="seg" role="group" aria-label="কোন পাশে">${[['left', 'বাঁ পাশ'], ['right', 'ডান পাশ']].map(([k, v]) => `<button data-act="side" data-id="${k}" aria-pressed="${side === k}">${v}</button>`).join('')}</div>
    <div class="where"><svg class="body" viewBox="0 0 120 250" aria-hidden="true">
      <g class="skin"><circle cx="60" cy="20" r="13"/><path class="arms" d="M39 46L25 84l-5 34M81 46l14 38 5 34"/><path class="legs" d="M50 122l-4 58-1 52M70 122l4 58 1 52"/></g>
      <path class="hair" d="M46 20a14 14 0 0128 0q0 10-5 12H51q-5-2-5-12z"/>
      <path class="shirt" d="M42 38q18-6 36 0l6 46-4 38H40l-4-38z"/>
      <g class="zones">${zone('back', 'M46 88h28v16H46z')}<g transform="${side === 'left' ? '' : 'translate(120 0) scale(-1 1)'}">${zone('hip', 'M42 110h13v12H42z')}${zone('thigh', 'M43 132h9v38h-9z')}${zone('calf', 'M41 182h9v32h-9z')}${zone('foot', 'M39 226h11v9H39z')}</g></g></svg>
      <div class="picks">${Object.entries(ZONES).map(([k, v]) => `<button data-act="area" data-id="${k}" aria-pressed="${area.includes(k)}">${v}</button>`).join('')}</div></div>
    <button class="btn" data-act="where">${flare ? 'এরপর' : 'সেভ করুন'}</button>`;
  },

  good: () => `<section class="result">
    <svg class="bloom" viewBox="0 0 300 210" aria-hidden="true"><path fill="#2f9e6a" d="M0 180Q150 146 300 180v30H0z"/>
      ${[[60, 172, 62, '#ff8fb8'], [106, 166, 92, '#ffc233'], [150, 164, 124, '#e8713c'], [196, 166, 84, '#7a4fd0'], [240, 172, 66, '#3b6fe0']].map(([x, y, h, c], i) => `<g transform="translate(${x} ${y})"><g class="grow" style="--d:${i * 0.12}s"><path d="M0 0V${-h}" stroke="#1d8157" stroke-width="6" stroke-linecap="round"/><path d="M0 ${-h / 2}q16-14 24-6-6 14-24 6z" fill="#1d8157"/>${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cy="-17" rx="9" ry="13" fill="${c}" transform="translate(0 ${-h}) rotate(${a})"/>`).join('')}<circle cy="${-h}" r="9" fill="#fff3c4"/></g></g>`).join('')}</svg>
    <h1>${state().trial ? 'ভালো, আরেকটু দেখি' : 'এটা এখন আপনার রুটিনে'}</h1>
    <p>${state().trial ? '৪৮ ঘণ্টায় শেষ প্রশ্ন। তার আগে নতুন কিছু শুরু করবেন না।' : 'এবার চাইলে পরের ব্যায়ামটা শুরু করা যাবে।'}</p>
    <a class="btn" href="#${state().trial ? 'today' : 'exercises'}">${state().trial ? 'ঠিক আছে' : 'পরেরটা দেখুন'}</a></section>`,

  worse: () => `${back('today', 'আজ')}<h1>আগে একটা জরুরি প্রশ্ন</h1>
    <section class="panel white"><h2>কোমর ব্যথার সঙ্গে এর কোনোটা আছে?</h2>
    <ul class="signs"><li>নিতম্ব বা যৌনাঙ্গের চারপাশ অবশ</li><li>প্রস্রাব আটকে যাওয়া</li><li>প্রস্রাব বা পায়খানা নিয়ন্ত্রণে না থাকা</li><li>হাত বা পা ঠিকমতো নাড়াতে না পারা, আর সেটা বাড়ছে</li><li>এক বা দুই পায়ে অনুভূতি না থাকা</li><li>বড় দুর্ঘটনার পর ব্যথা শুরু</li></ul></section>
    <button class="btn danger" data-act="emergency">হ্যাঁ, আছে</button>
    <button class="btn plain" data-act="noemergency">না, কোনোটাই নেই</button>`,

  hospital: () => `<section class="alert"><h1>এখনই হাসপাতালে যান</h1><p>নিকটস্থ হাসপাতালের জরুরি বিভাগে যান। সম্ভব হলে কাউকে সঙ্গে নিন।</p>
    <a class="btn" href="tel:999">৯৯৯-এ কল করুন</a><p>কোনো ব্যায়াম করবেন না। চিকিৎসক দেখানো পর্যন্ত অ্যাপে ব্যায়াম দেখানো হবে না।</p></section>
    <button class="btn plain" data-act="seen">চিকিৎসক দেখিয়েছি</button>`,

  suspects() {
    const f = state().flare, l = suspects();
    if (!f) return screens.timeline();
    return `${back('today', 'আজ')}<h1>কী বদলেছিল?</h1><p class="lead">ব্যথা বাড়ার আগের ৪৮ ঘণ্টা। যেটা নিয়ে সন্দেহ, সেটা চাপুন।</p>
    <ol class="trail"><li class="now">${face('more')}<strong>ব্যথা বেড়েছে</strong></li>
    ${l.map((x) => `<li><button data-act="suspect" data-id="${x.key}" aria-pressed="${x.on}"><span><small>${x.hours < 1 ? 'ঠিক আগে' : `${bn(x.hours)} ঘণ্টা আগে`}</small><strong>${esc(x.name)}</strong></span><em>${x.on ? 'সন্দেহ আছে' : 'চাপুন'}</em></button></li>`).join('')}</ol>
    ${l.length ? '<p class="lead">এগুলো সম্ভাব্য কারণ, নিশ্চিত কিছু না।</p>' : '<p class="lead">এই সময়ে কোনো বদল লেখা নেই।</p>'}
    ${panel('violet', 'এবার ফিজিওকে জানান', `<p>${f.trialId ? `${esc(item(f.trialId).name)} থামিয়ে রাখা হয়েছে।` : 'তাঁর সঙ্গে কথা না হওয়া পর্যন্ত নতুন কিছু শুরু হবে না।'}</p><a class="btn" href="#physio">ফিজিও যা বললেন লিখুন</a>`)}`;
  },

  physio: () => `${back('suspects', 'পেছনে')}<h1>ফিজিও কী বললেন?</h1>
    <form data-form="physio"><fieldset><legend>থামিয়ে রাখা ব্যায়ামটা</legend>
      <label class="opt"><input type="radio" name="again" value="0" checked>আপাতত বন্ধ থাকবে</label>
      <label class="opt"><input type="radio" name="again" value="1">পরে আবার চেষ্টা করা যাবে</label></fieldset>
    <label>তাঁর কথা লিখে রাখুন<textarea name="note" rows="3" maxlength="300"></textarea></label>
    <button class="btn">সেভ করুন</button></form>`,

  timeline() {
    const s = state(), day = (t) => new Date(t).toDateString(), fmt = (t, o) => new Intl.DateTimeFormat('bn-BD', o).format(t);
    const days = Array.from({ length: 7 }, (_, k) => now() - (6 - k) * 24 * H);
    const last = (t) => s.events.filter((e) => e.type === 'check' && day(e.t) === day(t)).at(-1);
    const groups = {};
    for (const e of [...s.events].reverse()) (groups[day(e.t)] ||= []).push(e);
    const text = (e) => (e.type === 'check' ? `ব্যথা ${ANSWERS[e.ans]}` : e.type === 'load' ? LOADS[e.load] : esc(e.text));
    return `<h1>দিনলিপি</h1><p class="lead">কোন দিন ব্যথা কেমন ছিল।</p>
    <section class="panel white"><h2>গত ৭ দিন</h2><ol class="week">${days.map((t) => { const e = last(t); return `<li><small>${fmt(t, { weekday: 'narrow' })}</small>${e ? face(e.ans) : '<i class="none"></i>'}<small>${fmt(t, { day: 'numeric' })}</small><em>${e ? ANSWERS[e.ans] : 'লেখা নেই'}</em></li>`; }).join('')}</ol>
    <p class="key">${['less', 'same', 'more'].map((k) => `<span>${face(k)}${ANSWERS[k]}</span>`).join('')}</p></section>
    ${Object.values(groups).map((g) => `<section class="day"><h2>${fmt(g[0].t, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><ul class="log">${g.map((e) => `<li>${e.type === 'check' ? face(e.ans) : `<span class="dot ${e.type}">${I[e.load ?? e.type]}</span>`}<strong>${text(e)}</strong><small>${when(e.t)}</small></li>`).join('')}</ul></section>`).join('')}`;
  },

  me: () => `<h1>আমি</h1>
    ${panel('blue', 'এটা ডেমো', '<p>সব তথ্য নমুনা। কিছুই কোথাও পাঠানো হয় না। ওপরের "১২ ঘণ্টা এগোন" চাপলে সময় এগোয়।</p><button class="btn plain" data-act="reset">ডেমো আবার শুরু করুন</button>')}
    ${panel('white', 'ব্যাকআপ ও রিপোর্ট', '<p>এখনো তৈরি হয়নি।</p>')}`,
};
