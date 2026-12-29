// Small helpers for building panels: elements, buttons and sliders.
export const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) e.append(c);
  return e;
};
export const btn = (label, fn, props = {}) => h('button', { type: 'button', onclick: fn, ...props }, label);
const fmt = (v, step) => (step >= 1 ? String(Math.round(v)) : (+v).toFixed(step >= 0.1 ? 1 : 2));

export function slider(label, { min, max, step, get, set, reset }) {
  const range = h('input', { type: 'range', min, max, step, title: 'Double-click to reset' });
  const num = h('input', { class: 'num', type: 'text', inputMode: 'decimal', title: 'Click to type a value' });
  let drag = false;
  const refresh = () => {
    const v = get();
    if (!drag) range.value = v;
    if (document.activeElement !== num) num.value = fmt(v, step);
  };
  range.addEventListener('pointerdown', () => { drag = true; });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
    range.addEventListener(event, () => { drag = false; });
  range.addEventListener('input', () => { set(+range.value); refresh(); });
  range.addEventListener('change', () => { drag = false; });
  range.addEventListener('dblclick', () => { reset(); refresh(); });
  num.addEventListener('focus', () => num.select());
  num.addEventListener('blur', () => {
    const value=Number(num.value);
    if(num.value.trim()&&Number.isFinite(value)&&num.value!==fmt(get(),step))set(Math.min(max,Math.max(min,value)));
    refresh();
  });
  num.addEventListener('keydown', e => {
    if(e.key!=='Enter'&&e.key!=='Escape')return;
    e.preventDefault();e.stopPropagation();
    if(e.key==='Escape')num.value='';
    num.blur();
  });
  refresh();
  return { row: h('div', { class: 'row' }, h('label', { title: label }, label), range, num), refresh };
}
