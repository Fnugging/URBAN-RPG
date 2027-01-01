// ---------- The player's money ----------
// How much he has, in the top left corner, in fat, rounded figures of see-through baby blue plastic. In cents, so that nothing gets lost in the rounding. It starts afresh with every game, since games aren't saved yet.
import { svg } from './inked.js';

const START = 2000;
export const dollars = (cents) => '$' + (cents / 100).toFixed(2);
// each figure as the middle of a thick, round line, in a box 20 high, and how wide it is
const FAT = 5.6, GAP = 1.9, FIGURES = {
  0: ['M5 0H7A5 5 0 0 1 12 5V15A5 5 0 0 1 7 20H5A5 5 0 0 1 0 15V5A5 5 0 0 1 5 0Z', 12], 1: ['M0 3.5L4.5 0V20', 4.5], 2: ['M0 5A5 5 0 0 1 5 0H7A5 5 0 0 1 7 10H5A5 5 0 0 0 0 15V20H12', 12], 3: ['M0 0H7A5 5 0 0 1 7 10H4M7 10A5 5 0 0 1 7 20H0', 12],
  4: ['M0 0V7A5 5 0 0 0 5 12H11.5M11.5 0V20', 11.5], 5: ['M11 0H0V9H6.5A5.5 5.5 0 0 1 6.5 20H0', 12], 6: ['M10.5 0H6A6 6 0 0 0 0 6V15A5 5 0 0 0 5 20H7A5 5 0 0 0 7 10H0', 12], 7: ['M0 0H11.5L5 20', 11.5],
  8: ['M7 10H5A5 5 0 0 1 5 0H7A5 5 0 0 1 7 10A5 5 0 0 1 7 20H5A5 5 0 0 1 5 10', 12], 9: ['M1.5 20H6A6 6 0 0 0 12 14V5A5 5 0 0 0 7 0H5A5 5 0 0 0 5 10H12', 12],
  $: ['M12 4.5A4.5 4.5 0 0 0 7.5 0H5A5 5 0 0 0 5 10H7A5 5 0 0 1 7 20H4.5A4.5 4.5 0 0 1 0 15.5M6 -3.5V0M6 20V23.5', 12], '.': ['M0 20h.01', 0],
};
// The plastic: a soft shadow round it, a body that lets the city through, a denser edge, and light along the top of every curve
const PLASTIC = `<linearGradient id="money-blue" gradientUnits="userSpaceOnUse" x1="0" y1="-5" x2="0" y2="25"><stop offset="0" stop-color="#e2f7ff"/><stop offset=".5" stop-color="#a4defc"/><stop offset="1" stop-color="#84cdfa"/></linearGradient>
  <filter id="money-plastic" filterUnits="userSpaceOnUse" x="-12" y="-14" width="400" height="54" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="2.2"/><feOffset dx=".8" dy="2.6" result="under"/><feComposite in="under" in2="SourceAlpha" operator="out" result="around"/><feFlood flood-color="#120c38" flood-opacity=".6"/><feComposite in2="around" operator="in" result="shadow"/>
    <feComponentTransfer in="SourceGraphic" result="body"><feFuncA type="linear" slope=".7"/></feComponentTransfer>
    <feMorphology in="SourceAlpha" operator="erode" radius=".55"/><feGaussianBlur stdDeviation=".35" result="inside"/><feComposite in="SourceAlpha" in2="inside" operator="out" result="rim"/><feFlood flood-color="#5cb8f5" flood-opacity=".95"/><feComposite in2="rim" operator="in" result="edge"/>
    <feGaussianBlur in="SourceAlpha" stdDeviation="1.3"/><feSpecularLighting surfaceScale="4" specularConstant="1.05" specularExponent="24" lighting-color="#fff"><feDistantLight azimuth="250" elevation="48"/></feSpecularLighting><feComposite in2="inside" operator="in" result="gloss"/>
    <feMerge><feMergeNode in="shadow"/><feMergeNode in="body"/><feMergeNode in="edge"/><feMergeNode in="gloss"/></feMerge>
  </filter>`;

export function createMoney({ h }) {
  let cents = START;
  const sign = h('div', { class: 'money', role: 'status' }); document.body.append(sign);
  function draw() {
    const text = dollars(cents), marks = [], defs = svg('defs'); let x = FAT / 2; defs.innerHTML = PLASTIC;
    for (const c of text) { const [d, wide] = FIGURES[c]; marks.push(svg('path', { d, transform: `translate(${x} 0)` })); x += wide + FAT + GAP; }
    sign.setAttribute('aria-label', text + ' to spend');
    sign.replaceChildren(svg('svg', { viewBox: `0 -6.5 ${(x - FAT / 2 - GAP).toFixed(1)} 33`, 'aria-hidden': 'true' }, defs,
      svg('g', { filter: 'url(#money-plastic)', fill: 'none', stroke: 'url(#money-blue)', 'stroke-width': FAT, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, ...marks)));
  }
  draw();
  return {
    get cents() { return cents; },
    spend(n) { if (n > cents) return false; cents -= n; draw(); return true; },
    show(v) { sign.hidden = !v; },
  };
}
