// The 48-row pati (woven mat). One row is woven for every hour that passes.
const INK = ['#f6dfa6', '#c2185b', '#0b6b4a', '#1d3f94', '#e88a00'];
const cell = (i, j) => {
  const a = Math.abs((i % 16) - 8), b = Math.abs((j % 16) - 8), d = a + b;
  if (d === 8) return 1;
  if (d < 3) return 4;
  if (d === 4) return 3;
  if (d > 12) return 2;
  return (i + j) % 8 === 0 ? 4 : 0;
};
export function drawMat(canvas, rows, frac = 1) {
  const R = 48, C = 32, s = 20;
  canvas.width = R * s; canvas.height = C * s;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fbf3dc'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#d9c48f';
  for (let j = 0; j < C; j++) c.fillRect(0, j * s + s / 2 - 1.5, canvas.width, 3);
  for (let i = 0; i < R; i += 12) { c.fillStyle = '#b89a55'; c.fillRect(i * s, 0, 2, canvas.height); }
  for (let i = 0; i < Math.min(R, Math.ceil(rows)); i++) for (let j = 0; j < C; j++) {
    if (i === Math.ceil(rows) - 1 && j / C > frac) break;
    c.fillStyle = INK[cell(i, j)]; c.fillRect(i * s, j * s, s, s);
    // over-under strands
    c.fillStyle = 'rgba(0,0,0,.16)';
    if ((i + j) % 2) c.fillRect(i * s, j * s, 2, s); else c.fillRect(i * s, j * s, s, 2);
    c.fillStyle = 'rgba(255,255,255,.16)';
    if ((i + j) % 2) c.fillRect(i * s + s * .4, j * s, s * .22, s); else c.fillRect(i * s, j * s + s * .4, s, s * .22);
  }
}
// A narrow strip of the same weave, used as the border between sections.
export function borderURL() {
  const k = document.createElement('canvas'), s = 6; k.width = 16 * s; k.height = 5 * s;
  const c = k.getContext('2d');
  for (let i = 0; i < 16; i++) for (let j = 0; j < 5; j++) {
    const d = Math.abs((i % 8) - 4) + Math.abs(j - 2);
    c.fillStyle = INK[d === 4 ? 1 : d < 2 ? (i < 8 ? 2 : 3) : d === 3 ? 4 : 0]; c.fillRect(i * s, j * s, s, s);
    c.fillStyle = 'rgba(0,0,0,.14)'; if ((i + j) % 2) c.fillRect(i * s, j * s, 1, s); else c.fillRect(i * s, j * s, s, 1);
  }
  return k.toDataURL();
}
