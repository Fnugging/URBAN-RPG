// ---------- The barber's price list ----------
// It's on the right of the screen while the player's in the barber shop. Resting the mouse on something, or clicking it, opens the character menu with only what
// that covers. Nothing's paid until Finished, and Cancel puts everything back as it was.
import { dollars } from './money.js';
import { inked } from './inked.js';

// tabs: which of the menu's tabs it covers (see MENU in creator.js). dye: whether the hair's colour can change too
const JOBS = [
  { name: 'Haircut', price: 300, tabs: ['hair', 'beard'] },
  { name: 'Cut and Color', price: 500, tabs: ['hair', 'beard'], dye: true },
  { name: 'Full Makeover', price: 1000, tabs: ['hair', 'beard', 'brows', 'head', 'nose', 'eyes', 'skin', 'face'], dye: true },
];
const REST = 350;   // milliseconds

export function createBarber({ h, btn }, { creator, money }) {
  let timer = 0, armed = false, shown = false, had = -1;   // armed: the mouse has been moved somewhere else since the list came up, so that it doesn't open something by itself
  const calm = () => { clearTimeout(timer); timer = 0; };
  function start(job) { calm(); if (shown && money.cents >= job.price) creator.open(false, { title: `${job.name} - ${dollars(job.price)}`, tabs: job.tabs, dye: job.dye, pay: () => money.spend(job.price) }); }
  const items = JOBS.map((job) => [job, btn(`${job.name} - ${dollars(job.price)}`, () => start(job), { onpointermove: (e) => { if (armed && !e.buttons && !timer) timer = setTimeout(() => start(job), REST); }, onpointerleave: calm, onpointerdown: calm })]);
  const poor = h('p', { hidden: true }), panel = h('section', { class: 'shop-menu', hidden: true, 'aria-label': "The barber's prices" }, h('h1', {}, 'Barber'), items.map(([, b]) => b), poor);
  inked(panel); document.body.append(panel);
  addEventListener('pointermove', (e) => { if (shown && !panel.contains(e.target)) armed = true; });
  return {
    frame(here) {   // here: he's in the shop, and nothing else is open
      if (here !== shown) { shown = here; panel.hidden = !here; armed = false; calm(); if (panel.contains(document.activeElement)) document.activeElement.blur(); }
      if (here && had !== money.cents) { had = money.cents; for (const [job, b] of items) b.disabled = job.price > had; poor.hidden = items.every(([, b]) => !b.disabled); poor.textContent = items.some(([, b]) => !b.disabled) ? "You can't afford the rest." : "You can't afford anything right now."; }
    },
  };
}
