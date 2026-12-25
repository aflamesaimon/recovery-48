import { screens } from './screens.js';

const main = document.getElementById('screen');
const links = document.querySelectorAll('.tabs a');

function show(moveFocus) {
  const asked = location.hash.slice(1);
  const id = Object.hasOwn(screens, asked) ? asked : 'today';
  main.innerHTML = screens[id]();
  for (const link of links) {
    if (link.hash === `#${id}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  scrollTo(0, 0);
  if (moveFocus) main.focus({ preventScroll: true });
}

addEventListener('hashchange', () => show(true));
show(false);
