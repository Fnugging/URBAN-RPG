// ---------- Cursor ----------
// The mouse pointer all over the game: a pink triangle that points up and to the left, with an inky outline of one thickness all round,
// redrawn a few times a second like the characters'. Places to type, and the World Builder's sliding edges, keep their own.
const CORNERS = [[3.4, 3.4], [28.6, 14.2], [14.2, 28.6]], DRAWINGS = 4, EVERY = 160;   // EVERY: milliseconds between one drawing and the next
const noise = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
function drawing(k) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }), g = canvas.getContext('2d');
  g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#1a1024'; g.fillStyle = '#ff5fa8';   // (half the line is under the pink)
  g.beginPath(); CORNERS.forEach(([x, y], i) => g.lineTo(x + .7 * (noise(k * 13 + i) - .5), y + .7 * (noise(k * 17 + i) - .5))); g.closePath(); g.stroke(); g.fill();
  return `url(${canvas.toDataURL()}) 2 2,auto`;
}
const drawings = Array.from({ length: DRAWINGS }, (_, k) => drawing(k)), style = document.createElement('style');
style.textContent = 'html,html *:not(input:not([type=range]):not([type=checkbox]):not([type=color]):not([type=button])):not(textarea):not(.map-edge):not(.fine){cursor:auto}';
document.head.append(style);
const show = (k) => style.sheet.cssRules[0].style.setProperty('cursor', drawings[k], 'important'); show(0);
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { let k = 0; setInterval(() => { if (!document.hidden) show(k = (k + 1) % DRAWINGS); }, EVERY); }
