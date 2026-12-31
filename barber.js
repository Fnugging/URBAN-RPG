// ---------- The barber's price list ----------
// F, or a click on the prompt, talks to the barber when the player's near him, and brings it up on the right of the screen. It goes away again
// with F, Escape or Never mind, on walking off, and once something's paid for. Clicking something opens the character menu with only what
// that covers. Nothing's paid until Finished, and Cancel puts everything back as it was.
import { dollars } from './money.js';
import { inked } from './inked.js';

// tabs: which of the menu's tabs it covers (see MENU in creator.js). dye: whether the hair's colour can change too
const JOBS = [
  { name: 'Haircut', price: 300, tabs: ['hair', 'beard'] },
  { name: 'Cut and Color', price: 500, tabs: ['hair', 'beard'], dye: true },
  { name: 'Full Makeover', price: 1000, tabs: ['hair', 'beard', 'brows', 'head', 'nose', 'eyes', 'skin', 'face'], dye: true },
];

const NEAR = 2.3, LEFT = 3.2;   // metres: how near the barber he has to be to talk to him, and how far off he's walked away

export function createBarber({ h, btn }, { creator, money }) {
  let shown = false, talking = false, near = false, had = -1;
  const prompt = btn('F  Talk to the barber', () => use()); prompt.className = 'door-prompt'; prompt.hidden = true;
  function start(job) { if (shown && money.cents >= job.price) creator.open(false, { title: `${job.name} - ${dollars(job.price)}`, tabs: job.tabs, dye: job.dye, pay: () => { talking = false; return money.spend(job.price); } }); }
  function use() { if (!near && !shown) return false; talking = !talking; return true; }
  const items = JOBS.map((job) => [job, btn(`${job.name} - ${dollars(job.price)}`, () => start(job))]);
  const poor = h('p', { hidden: true }), panel = h('section', { class: 'shop-menu', hidden: true, 'aria-label': "The barber's prices" }, h('h1', {}, 'Barber'), h('p', {}, "What'll it be?"), items.map(([, b]) => b), poor, btn('Never mind', () => leave()));
  const leave = () => { if (shown) talking = false; };
  inked(panel); document.body.append(panel, prompt);
  return {
    use, leave,   // use: F was pressed. Gives whether that was for the barber
    frame(on, far) {   // on: he's walking about, and nothing else is open. far: how far away the barber is, if they're in the same room
      if (on && far > LEFT) talking = false;
      const here = on && talking; near = on && !talking && far < NEAR; prompt.hidden = !near;
      if (here !== shown) { shown = here; panel.hidden = !here; if (panel.contains(document.activeElement)) document.activeElement.blur(); }
      if (here && had !== money.cents) { had = money.cents; for (const [job, b] of items) b.disabled = job.price > had; poor.hidden = items.every(([, b]) => !b.disabled); poor.textContent = items.some(([, b]) => !b.disabled) ? "You can't afford the rest." : "You can't afford anything right now."; }
    },
  };
}
