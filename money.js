// ---------- The player's money ----------
// How much he has, scratched in green in the top left corner. In cents, so that nothing gets lost in the rounding. It starts afresh with every game, since games aren't saved yet.
import { FRAMES, path, shaky, svg } from './inked.js';

const START = 2000;
export const dollars = (cents) => '$' + (cents / 100).toFixed(2);
// each figure as strokes of a pen, in a box 10 wide and 16 high
const STROKES = {
  0: [[[5, 0], [8.6, 2.6], [9.5, 8], [8.6, 13.4], [5, 16], [1.4, 13.4], [.5, 8], [1.4, 2.6], [5.6, -.4]]], 1: [[[2, 3.8], [5.6, 0], [5.2, 16]], [[2, 16], [8.6, 15.7]]], 2: [[[1, 4], [3, .5], [7, .5], [9, 3.8], [7.6, 7.8], [.8, 15.8], [9.8, 15.2]]],
  3: [[[1, .8], [9, .4], [4.8, 6.4], [8.6, 8.6], [8.8, 13], [4.6, 16], [.4, 13.4]]], 4: [[[6.8, 16.4], [7, 0], [.4, 10.8], [10.2, 10.4]]], 5: [[[9, .3], [2, .6], [1.5, 7], [6, 5.9], [9.2, 9], [8.4, 14], [4.4, 16], [.4, 14]]],
  6: [[[8, 0], [3, 4.6], [.6, 10.6], [2.8, 15.4], [7, 15.6], [9.4, 12], [7, 8.6], [3.2, 8.6], [.9, 11.4]]], 7: [[[.4, .6], [9.6, .4], [4, 16.2]]], 8: [[[5.2, 7.4], [1.4, 4], [4.6, 0], [8.6, 3.6], [4.8, 7.6], [.6, 12], [4.6, 16], [9.4, 12], [4.6, 7.2]]],
  9: [[[9, 5], [6, 8.2], [2, 7.2], [1, 3.6], [4, 0], [8, 1], [9.2, 5], [8, 11], [4.6, 16.2]]], $: [[[9, 3.4], [5.4, 1], [1.2, 3.6], [2.6, 7], [7.2, 8.8], [9, 12], [5.4, 15.2], [.6, 12.8]], [[5.4, -2.6], [4.8, 18.8]]], '.': [[[1, 14.8], [1.8, 15.6], [1.2, 15.9]]],
};

export function createMoney({ h }) {
  let cents = START;
  const sign = h('div', { class: 'money', role: 'status' }); document.body.append(sign);
  function draw() {
    const text = dollars(cents); let x = 5; const marks = [];
    for (const c of text) { for (const s of STROKES[c]) marks.push(s.map(([u, v]) => [x + u, 6 + v])); x += c === '.' ? 6.5 : 14; }
    sign.setAttribute('aria-label', text + ' to spend');
    sign.replaceChildren(svg('svg', { class: 'boil', viewBox: `0 0 ${x} 28`, 'aria-hidden': 'true' }, ...Array.from({ length: FRAMES }, (_, i) => {
      const shake = shaky(i + 1), again = (wild) => marks.map((s) => path(s.map(([u, v]) => [u + shake(wild), v + shake(wild)]))).join(''), line = (d, stroke, w) => svg('path', { d, stroke, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), body = again(.35);
      return svg('g', {}, line(body, '#1c1030', 7.4), line(again(.7), '#1c1030', 6), line(body, '#3fd65a', 3.1), line(again(.9), '#3fd65a', 1), line(again(.8), '#a6ff9a', .55), line(again(1), '#128a3c', .5));   // gone over a few times, never quite in the same place
    })));
  }
  draw();
  return {
    get cents() { return cents; },
    spend(n) { if (n > cents) return false; cents -= n; draw(); return true; },
    show(v) { sign.hidden = !v; },
  };
}
