// The 48-hour walk: a person walks from the start to home. Their place on the path is the time passed.
const TRAIL = 'M40 176C96 150 138 196 200 170S300 134 344 146';
export const sceneHTML = (mode) => `
<svg class="scene ${mode}" viewBox="0 0 400 240" aria-hidden="true">
  <circle class="sun" cx="318" cy="52" r="26"/>
  <g class="cloud a"><path d="M40 62h62a15 15 0 000-30 24 24 0 00-44-6 18 18 0 00-18 36z"/></g>
  <g class="cloud b"><path d="M190 40h46a11 11 0 000-22 18 18 0 00-33-4 13 13 0 00-13 26z"/></g>
  <path fill="#a9e2b9" d="M0 128Q70 74 150 120T300 104T400 116V240H0z"/>
  <path fill="#6fcb93" d="M0 158Q90 112 190 146T400 128V240H0z"/>
  <path fill="#2f9e6a" d="M0 200Q110 176 210 196T400 178V240H0z"/>
  <path class="trail-bg" d="${TRAIL}"/><path class="trail-on" d="${TRAIL}" pathLength="100"/>
  <g class="mark" transform="translate(196 204)"><rect x="-25" y="-15" width="50" height="30" rx="15"/><text y="8">২৪</text></g>
  <g transform="translate(340 148)"><path d="M-6 0v-38h50V0z" fill="#fff"/><path d="M-16-34L19-64l35 30z" fill="#e8713c"/><path d="M10 0v-22h16V0z" fill="#3b6fe0"/></g>
  <g class="mark" transform="translate(358 178)"><rect x="-25" y="-15" width="50" height="30" rx="15"/><text y="8">৪৮</text></g>
  <g class="tree"><path d="M300 212v-34" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/><circle cx="300" cy="166" r="22" fill="#1d8157"/><circle cx="286" cy="176" r="13" fill="#1d8157"/></g>
  ${[[24, 216], [66, 224], [128, 218], [246, 226], [340, 220], [382, 224]].map(([x, y], i) => `<g class="flower" style="--d:${i * 0.3}s" transform="translate(${x} ${y})"><g><path d="M0 0v-12" stroke="#1d8157" stroke-width="3"/><circle cy="-15" r="6" fill="${['#ffc233', '#ff8fb8', '#fff'][i % 3]}"/><circle cy="-15" r="2.4" fill="#e8713c"/></g></g>`).join('')}
  <g class="walker"><g class="bob">
    <path class="leg l1" d="M0-24V0h6"/><path class="leg l2" d="M0-24V0h6"/>
    <path class="arm a2" d="M0-44l-3 18"/><path d="M-9-46Q0-53 9-46l3 28h-24z" fill="#e8713c"/>
    <path class="arm a1" d="M7-43l4 20"/><circle cy="-60" r="10" fill="#c98a5b"/><path d="M-10-59a10 10 0 0119-5q-8 1-11 0-2 7-8 5z" fill="#2a2320"/>
  </g></g>
</svg>`;

let at = 0;
export function walk(root, pct) {
  const svg = root.querySelector('.scene');
  if (!svg) return;
  const trail = svg.querySelector('.trail-on'), me = svg.querySelector('.walker');
  const len = trail.getTotalLength();
  const put = (p) => {
    const q = trail.getPointAtLength((len * p) / 100);
    me.setAttribute('transform', `translate(${q.x} ${q.y}) scale(1.4)`);
    trail.style.strokeDasharray = `${p} 200`;
  };
  const from = Math.min(at, pct); at = pct;
  if (from === pct || matchMedia('(prefers-reduced-motion: reduce)').matches) return put(pct);
  svg.classList.add('walking');
  const time = 900 + (pct - from) * 28, t0 = performance.now();
  put(from);
  const step = (t) => {
    if (!svg.isConnected) return;
    const k = Math.min(1, Math.max(0, (t - t0) / time));
    put(from + (pct - from) * k);
    if (k < 1) requestAnimationFrame(step); else svg.classList.remove('walking');
  };
  requestAnimationFrame(step);
}
