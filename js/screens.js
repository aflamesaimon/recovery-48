// One function per screen. Each returns the HTML for <main>.
import { state, now, item, elapsed, due, lockReason, isDone, suspects, H, LOADS, ANSWERS } from './store.js?v=2612251536';
import { hasPose } from './stage.js?v=2612251536';
import { LIBRARY, PHASES, SOURCES, entry, steps } from './library.js?v=2612251536';

export const bn = (v) => String(v).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const icon = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  check: icon('M5 12.5l4.5 4.5L19 7.5'), lock: icon('M7 11V8a5 5 0 0110 0v3M5 11h14v9H5z'), next: icon('M9 5l7 7-7 7'), back: icon('M15 5l-7 7 7 7'),
  play: icon('M8 5l11 7-11 7z'), halt: icon('M9 6v12M15 6v12'), spine: icon('M12 3v18M8 6h8M7 10h10M7 14h10M8 18h8'), turn: icon('M19 12a7 7 0 11-2-5M19 4v4h-4'),
  start: icon('M12 5v14M5 12h14'), join: icon('M5 12.5l4.5 4.5L19 7.5'), pause: icon('M9 5v14M15 5v14'), physio: icon('M4 5h16v11H10l-5 4v-4H4z'),
  sit: icon('M7 4v9h9v7M7 13v7M7 9h6'), ride: icon('M4 16V7h16v9zM4 12h16M8 16v3M16 16v3'), lift: icon('M5 9h14l-1.5 11h-11zM9 9V7a3 3 0 016 0v2'), sleep: icon('M19 14.5A8 8 0 019.5 5 8 8 0 1019 14.5z'),
};
// Arrows carry the answer, so it never depends on colour alone.
const knot = (k) => `<svg class="mark ${k}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23"/><path d="${{ less: 'M24 14v19M15 25l9 9 9-9', same: 'M15 20h18M15 29h18', more: 'M24 34V15M15 23l9-9 9 9' }[k]}"/></svg>`;
// 48 hours as 48 strokes.
const meter = (h) => `<div class="meter" role="img" aria-label="৪৮ ঘণ্টার মধ্যে ${bn(h)} ঘণ্টা">${Array.from({ length: 48 }, (_, i) => `<i style="--h:${Math.round(46 + 26 * Math.sin(i * 0.9) + 20 * Math.sin(i * 2.3))};--i:${i}"${i < h ? ' class="on"' : ''}></i>`).join('')}</div>`;
export const heatOf = (area, power = 1) => ['back', 'hip', 'thigh', 'calf', 'foot'].map((z) => (area.includes(z) ? power : 0));
const back = (to, label) => `<a class="back" href="#${to}" aria-label="${label} পাতায় ফিরুন">${I.back}</a>`;
const ZONES = { back: 'কোমর', hip: 'নিতম্ব', thigh: 'উরু', calf: 'হাঁটুর নিচে', foot: 'পায়ের পাতা' };
const band = (tone, title, body, sub = '') => `<section class="card ${tone}"><h2>${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}${body}</section>`;
const pic = (i) => (hasPose(i.fig) ? `<span class="pic" data-still="${i.fig}"></span>` : `<span class="pic word" aria-hidden="true">${esc([...i.name][0])}</span>`);
const stage = (name, inner = '') => `<div class="stage" data-stage="${name}">${inner}</div>`;

const when = (t) => {
  const h = Math.round((now() - t) / H);
  return h < 1 ? 'এইমাত্র' : h < 24 ? `${bn(h)} ঘণ্টা আগে` : `${bn(Math.round(h / 24))} দিন আগে`;
};
const card = (i, extra = '') => `<li><a class="row" href="#ex/${i.id}">${pic(i)}<span><strong>${esc(i.name)}</strong><small>${esc(i.dose)}</small>${i.status === 'paused' ? `<small>${esc(i.reason)}</small>` : ''}</span>${I.next}</a>${extra}</li>`;

export function chosen() {
  const { area, side } = state();
  return area.length ? Object.keys(ZONES).filter((z) => area.includes(z)).map((z) => (z === 'back' ? '' : side === 'left' ? 'বাঁ ' : 'ডান ') + ZONES[z]).join(', ') : 'এখনো কিছু বাছা হয়নি';
}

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
    const hours = t ? Math.min(48, Math.floor(elapsed())) : 0;
    return `
    <section class="hero"><h1>${title}</h1><p>${sub}</p>${stage('today')}</section>
    ${act ? `<div class="cta">${act}</div>` : ''}
    ${t ? `<section class="card time"><p><span>${esc(t.name)}</span><b>${bn(hours)}<small>/৪৮ ঘণ্টা</small></b></p>${meter(hours)}</section>` : ''}
    ${band('green', 'আজকের ব্যায়াম', `<ul class="list">${routine.map((i) => `
      <li><button class="row" data-act="done" data-id="${i.id}" aria-pressed="${isDone(i.id)}">${pic(i)}<span><strong>${esc(i.name)}</strong><small>${esc(i.dose)}</small></span><span class="box">${I.check}</span></button></li>`).join('')}</ul>`,
    count === routine.length ? 'আজকের সব শেষ।' : `${bn(routine.length)}টার মধ্যে ${bn(count)}টা হয়েছে। করা হলে চাপুন।`)}
    ${band('yellow', 'আজ কি এমন হয়েছে?', `<div class="loads">${Object.entries(LOADS).map(([k, v]) => {
      const n = loads.filter((e) => e.load === k).length;
      return `<button data-act="load" data-id="${k}">${I[k]}<span>${v}</span>${n ? `<b>${bn(n)} বার</b>` : ''}</button>`;
    }).join('')}</div>${loads.length ? '<button class="link" data-act="undo">শেষেরটা মুছে দিন</button>' : ''}`, 'হলে চাপুন। ব্যথা বাড়লে কারণ খুঁজতে কাজে লাগবে।')}`;
  },

  exercises() {
    const s = state(), lock = lockReason();
    const by = (st) => s.items.filter((i) => i.status === st);
    const list = (l, extra = () => '') => `<ul class="list">${l.map((i) => card(i, extra(i))).join('')}</ul>`;
    return `<header><h1>ব্যায়াম</h1><p>আপনার ফিজিও যেগুলো দিয়েছেন।</p></header>
    <a class="card tolib" href="#library"><span class="trio"><span class="pic" data-still="birddog"></span><span class="pic" data-still="pressup"></span></span><span><strong>ব্যায়ামের লাইব্রেরি</strong><small>${bn(LIBRARY.length)}টা ব্যায়াম, 3D-তে দেখুন</small></span>${I.next}</a>
    ${by('trial').length ? band('blue', 'এখন দেখা হচ্ছে', list(by('trial'))) : ''}
    ${band('yellow', 'এরপর', `${lock ? `<p class="locked">${I.lock}<span>${esc(lock)}</span></p>` : ''}${list(by('waiting'), (i) => (lock ? '' : `<button class="btn" data-act="start" data-id="${i.id}" aria-label="${esc(i.name)} শুরু করুন">শুরু করুন</button>`))}
      <a class="btn plain" href="#add">ব্যায়াম যোগ করুন</a>`)}
    ${by('routine').length ? band('green', 'নিয়মিত চলছে', list(by('routine'))) : ''}
    ${by('paused').length ? band('violet', 'থামিয়ে রাখা', list(by('paused'))) : ''}`;
  },

  library() {
    const mine = (id) => state().items.some((i) => i.id === id || i.lib === id);
    return `<header>${back('exercises', 'ব্যায়াম')}<h1>ব্যায়ামের লাইব্রেরি</h1><p>চেনার জন্য, নিজে বেছে করার জন্য না। ফিজিও যেটা দিয়েছেন শুধু সেটাই করবেন।</p></header>
    ${PHASES.map(([title, sub], p) => band('', title, `<ul class="list">${LIBRARY.filter((x) => x.phase === p).map((x) => `<li><a class="row" href="#ex/${x.id}">${pic(x)}<span><strong>${x.name}</strong><small lang="en">${x.en}</small>${mine(x.id) ? '<small class="mine">আপনার তালিকায় আছে</small>' : ''}</span>${I.next}</a></li>`).join('')}</ul>`, sub)).join('')}
    ${band('', 'কোথা থেকে নেওয়া', `<ul class="sources">${SOURCES.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul>`, 'ভঙ্গি আর লেখা আমাদের সাজানো। কোনো ফিজিও এখনো দেখেননি।')}`;
  },

  ex(id) {
    const own = item(id), lib = entry(id), i = own ?? lib;
    if (!i) return screens.exercises();
    const label = own ? { routine: 'নিয়মিত চলছে', trial: 'এখন দেখা হচ্ছে', waiting: 'এরপর', paused: 'থামিয়ে রাখা' }[own.status] : '';
    const about = entry(i.fig), added = own || state().items.some((x) => x.lib === id);
    const has = hasPose(i.fig);
    return `<header>${own ? back('exercises', 'ব্যায়াম') : back('library', 'লাইব্রেরি')}<h1>${esc(i.name)}</h1><p>${own ? `${esc(i.dose)} · ${label}` : `<span lang="en">${i.en}</span>`}</p></header>
    ${has ? `${stage('ex')}
      <div class="player">
        <div class="tools"><button data-act="play" aria-label="থামান">${I.halt}${I.play}</button><button data-act="xray" aria-pressed="false">${I.spine}<span>মেরুদণ্ড</span></button><button data-act="turn">${I.turn}<span>অন্য দিক</span></button></div>
        ${steps(i.fig) ? '<input class="scrub" type="range" min="0" max="1000" value="0" aria-label="ব্যায়ামের সময়রেখা">' : ''}</div>
      ${steps(i.fig) ? `<section class="card"><ol class="steps">${steps(i.fig).map((x, k) => `<li><button data-act="step" data-id="${k}"><b>${bn(k + 1)}</b><span>${x}</span></button></li>`).join('')}</ol></section>` : ''}
      <p class="warn">খসড়া। ফিজিও এখনো দেখেননি, তাই এটা দেখে ব্যায়াম করবেন না। মেরুদণ্ডের ছবিটা শুধু ধারণা দেওয়ার জন্য।</p>` : '<p class="warn">এটার জন্য ছবি নেই।</p>'}
    ${about?.caution ? band('', 'সাবধান', `<p>${about.caution}</p>`) : ''}
    ${added ? '' : `<div class="cta"><a class="btn" href="#add/${id}">ফিজিও এটা দিয়েছেন</a></div>`}
    ${i.reason ? band('violet', 'নোট', `<p>${esc(i.reason)}</p>`) : ''}
    ${band('blue', 'মনে রাখুন', '<p>ফিজিও যেভাবে দেখিয়েছেন, সেভাবেই করুন। ব্যথা বাড়লে থামুন।</p>')}`;
  },

  add(id) {
    const lib = entry(id);
    return `<header>${lib ? back(`ex/${id}`, lib.name) : back('exercises', 'ব্যায়াম')}<h1>ব্যায়াম যোগ করুন</h1><p>ফিজিও যা দিয়েছেন, শুধু সেটাই।</p></header>
    <form data-form="add" data-lib="${lib ? id : ''}"><label>নাম<input name="name" value="${lib ? lib.name : ''}" required maxlength="60" autocomplete="off"></label>
    <label>কতবার বা কতক্ষণ<input name="dose" required maxlength="60" autocomplete="off"></label>
    <button class="btn">তালিকায় রাখুন</button></form>`;
  },

  checkin() {
    if (!due()) return `<header>${back('today', 'আজ')}<h1>এখন কোনো প্রশ্ন নেই</h1><p>সময় হলে "আজ" পাতায় জানানো হবে।</p></header>`;
    return `<header>${back('today', 'আজ')}<h1>ব্যথা এখন কেমন?</h1><p>${esc(item(state().trial.id).name)} শুরুর আগের তুলনায়।</p></header>
    <div class="answers">${['less', 'same', 'more'].map((k) => `<button class="${k}" data-act="answer" data-id="${k}"><span class="pic" data-still="feel-${k}"></span><strong>${ANSWERS[k]}</strong>${knot(k)}</button>`).join('')}</div>`;
  },

  where() {
    const { area, side, flare } = state();
    const dot = (z, sd) => { const label = `${z === 'back' ? '' : sd === 'left' ? 'বাঁ ' : 'ডান '}${ZONES[z]}`; return `<button class="dot-btn" data-act="area" data-id="${z}-${sd}" data-zone="${z}" data-side="${sd}" aria-pressed="${area.includes(z) && (z === 'back' || side === sd)}"><span>${label}</span></button>`; };
    return `<header><h1>কোথায় ব্যথা?</h1><p>গোল দাগে চাপুন। একাধিক জায়গা বাছা যায়।</p></header>
    ${stage('where', dot('back', 'left') + ['hip', 'thigh', 'calf', 'foot'].map((z) => dot(z, 'left') + dot(z, 'right')).join(''))}
    <p class="chosen" role="status">${chosen()}</p>
    <div class="cta"><button class="btn" data-act="where">${flare ? 'এরপর' : 'সেভ করুন'}</button></div>`;
  },

  good() {
    const t = state().trial;
    return `<section class="hero"><h1>${t ? 'অর্ধেক পথ পেরিয়েছেন' : '৪৮ ঘণ্টা পূর্ণ'}</h1>
    <p>${t ? '৪৮ ঘণ্টায় শেষ প্রশ্ন। তার আগে নতুন কিছু শুরু করবেন না।' : 'এই ব্যায়াম এখন আপনার নিয়মিত তালিকায়। চাইলে পরেরটা শুরু করা যাবে।'}</p>${stage('good')}</section>
    <section class="card time">${meter(t ? 24 : 48)}</section>
    <div class="cta"><a class="btn" href="#${t ? 'today' : 'exercises'}">${t ? 'ঠিক আছে' : 'পরেরটা দেখুন'}</a></div>`;
  },

  worse: () => `<header>${back('today', 'আজ')}<h1>আগে একটা জরুরি প্রশ্ন</h1></header>
    <section class="card"><h2>কোমর ব্যথার সঙ্গে এর কোনোটা আছে?</h2>
    <ul class="signs"><li>নিতম্ব বা যৌনাঙ্গের চারপাশ অবশ</li><li>প্রস্রাব আটকে যাওয়া</li><li>প্রস্রাব বা পায়খানা নিয়ন্ত্রণে না থাকা</li><li>হাত বা পা ঠিকমতো নাড়াতে না পারা, আর সেটা বাড়ছে</li><li>এক বা দুই পায়ে অনুভূতি না থাকা</li><li>বড় দুর্ঘটনার পর ব্যথা শুরু</li></ul></section>
    <div class="cta"><button class="btn danger" data-act="emergency">হ্যাঁ, আছে</button>
    <button class="btn plain" data-act="noemergency">না, কোনোটাই নেই</button></div>`,

  hospital: () => `<section class="alert"><h1>এখনই হাসপাতালে যান</h1><p>নিকটস্থ হাসপাতালের জরুরি বিভাগে যান। সম্ভব হলে কাউকে সঙ্গে নিন।</p>
    <a class="btn" href="tel:999">৯৯৯-এ কল করুন</a><p>কোনো ব্যায়াম করবেন না। চিকিৎসক দেখানো পর্যন্ত অ্যাপে ব্যায়াম দেখানো হবে না।</p></section>
    <div class="cta"><button class="btn plain" data-act="seen">চিকিৎসক দেখিয়েছি</button></div>`,

  suspects() {
    const f = state().flare, l = suspects();
    if (!f) return screens.timeline();
    return `<header>${back('today', 'আজ')}<h1>কী বদলেছিল?</h1><p>ব্যথা বাড়ার আগের ৪৮ ঘণ্টা। যেটা নিয়ে সন্দেহ, সেটা চাপুন।</p></header><div class="pad">
    <ol class="trail"><li class="now">${knot('more')}<strong>ব্যথা বেড়েছে</strong></li>
    ${l.map((x) => `<li><button data-act="suspect" data-id="${x.key}" aria-pressed="${x.on}"><span><small>${x.hours < 1 ? 'ঠিক আগে' : `${bn(x.hours)} ঘণ্টা আগে`}</small><strong>${esc(x.name)}</strong></span><em>${x.on ? 'সন্দেহ আছে' : 'চাপুন'}</em></button></li>`).join('')}</ol>
    ${l.length ? '<p class="lead">এগুলো সম্ভাব্য কারণ, নিশ্চিত কিছু না।</p>' : '<p class="lead">এই সময়ে কোনো বদল লেখা নেই।</p>'}</div>
    ${band('violet', 'এবার ফিজিওকে জানান', `<p>${f.trialId ? `${esc(item(f.trialId).name)} থামিয়ে রাখা হয়েছে।` : 'তাঁর সঙ্গে কথা না হওয়া পর্যন্ত নতুন কিছু শুরু হবে না।'}</p><a class="btn" href="#physio">ফিজিও যা বললেন লিখুন</a>`)}`;
  },

  physio: () => `<header>${back('suspects', 'পেছনে')}<h1>ফিজিও কী বললেন?</h1></header>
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
    return `<header><h1>দিনলিপি</h1><p>কোন দিন ব্যথা কেমন ছিল।</p></header>
    <section class="card"><h2>গত ৭ দিন</h2><ol class="week">${days.map((t) => { const e = last(t); return `<li><small>${fmt(t, { weekday: 'narrow' })}</small><span class="tube ${e?.ans ?? ''}">${e ? knot(e.ans) : ''}</span><small>${fmt(t, { day: 'numeric' })}</small><em>${e ? ANSWERS[e.ans] : 'লেখা নেই'}</em></li>`; }).join('')}</ol>
    <p class="key">${['less', 'same', 'more'].map((k) => `<span>${knot(k)}${ANSWERS[k]}</span>`).join('')}</p></section>
    ${Object.values(groups).map((g) => `<section class="card day"><h2>${fmt(g[0].t, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><ul class="log">${g.map((e) => `<li>${e.type === 'check' ? knot(e.ans) : `<span class="dot ${e.type}">${I[e.load ?? e.type]}</span>`}<strong>${text(e)}</strong><small>${when(e.t)}</small></li>`).join('')}</ul></section>`).join('')}`;
  },

  me: () => `<header><h1>আমি</h1></header>
    ${band('blue', 'এটা ডেমো', '<p>সব তথ্য নমুনা। কিছুই কোথাও পাঠানো হয় না। ওপরের "১২ ঘণ্টা এগোন" চাপলে সময় এগোয়।</p><button class="btn plain" data-act="reset">ডেমো আবার শুরু করুন</button>')}
    ${band('white', 'ব্যাকআপ ও রিপোর্ট', '<p>এখনো তৈরি হয়নি।</p>')}
    ${band('blue', 'কৃতজ্ঞতা', '<p>শরীরের মডেল: MakeHuman, CC0।</p>')}`,
};
