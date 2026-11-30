// Themed calendar for every <input type="date"> on desktop.
// The input stays a real date input (value "YYYY-MM-DD", typing dd-mm-yyyy still works, forms unchanged);
// only the browser's own pop-up calendar is replaced. Phones keep their native date wheel.
// The calendar is a top-layer popover, so it shows above sheets/dialogs and is never clipped.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const todayISO = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10); // India time
const parse = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? { y: Number(m[1]), m: Number(m[2]) - 1, d: Number(m[3]) } : null;
};
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const shift = (s: string, days: number) => {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export function initDatePicker() {
  const supported = typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (!supported || coarse) return; // native picker on phones / old browsers
  document.documentElement.classList.add('dp-on');

  const pop = document.createElement('div');
  pop.className = 'dp';
  pop.setAttribute('popover', 'manual');
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Choose a date');
  document.body.appendChild(pop);

  let input: HTMLInputElement | null = null;
  let view = { y: 2026, m: 0 };
  let focus = '';          // day with keyboard focus (ISO)
  let mode: 'days' | 'months' | 'years' = 'days';

  const inRange = (s: string) => (!input?.min || s >= input.min) && (!input?.max || s <= input.max);

  function render() {
    if (!input) return;
    const sel = input.value;
    const today = todayISO();
    let body = '';
    if (mode === 'days') {
      const first = (new Date(Date.UTC(view.y, view.m, 1)).getUTCDay() + 6) % 7; // Monday first
      const prevDays = daysIn(view.y, view.m - 1 < 0 ? 11 : view.m - 1);
      const cells: string[] = [];
      const total = Math.ceil((first + daysIn(view.y, view.m)) / 7) * 7; // 5 or 6 weeks, never an empty row
      for (let i = 0; i < total; i++) {
        let y = view.y; let m = view.m; let d = i - first + 1; let out = false;
        if (d < 1) { m -= 1; if (m < 0) { m = 11; y -= 1; } d = prevDays + d; out = true; }
        else if (d > daysIn(view.y, view.m)) { d -= daysIn(view.y, view.m); m += 1; if (m > 11) { m = 0; y += 1; } out = true; }
        const v = iso(y, m, d);
        const cls = ['dp-day', out ? 'out' : '', v === sel ? 'sel' : '', v === today ? 'today' : '', v === focus ? 'focus' : ''].filter(Boolean).join(' ');
        cells.push(`<button type="button" class="${cls}" data-d="${v}" ${inRange(v) ? '' : 'disabled'} tabindex="-1" aria-label="${d} ${MONTHS[m]} ${y}" aria-pressed="${v === sel}">${d}</button>`);
      }
      body = `<div class="dp-week">${DAYS.map((d) => `<span>${d}</span>`).join('')}</div><div class="dp-grid">${cells.join('')}</div>`;
    } else if (mode === 'months') {
      body = `<div class="dp-grid months">${SHORT.map((n, i) => `<button type="button" class="dp-cell ${i === view.m ? 'sel' : ''}" data-mo="${i}">${n}</button>`).join('')}</div>`;
    } else {
      const start = view.y - 6;
      body = `<div class="dp-grid months">${Array.from({ length: 12 }, (_, i) => start + i).map((y) => `<button type="button" class="dp-cell ${y === view.y ? 'sel' : ''}" data-yr="${y}">${y}</button>`).join('')}</div>`;
    }
    const title = mode === 'days' ? `${MONTHS[view.m]} ${view.y}` : mode === 'months' ? String(view.y) : `${view.y - 6} – ${view.y + 5}`;
    pop.innerHTML = `
      <div class="dp-head">
        <button type="button" class="dp-title" data-act="mode" aria-label="Change month or year">${title}<svg viewBox="0 0 24 24"><path d="m7 10 5 5 5-5"/></svg></button>
        <span class="dp-nav">
          <button type="button" data-act="prev" aria-label="Previous"><svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg></button>
          <button type="button" data-act="next" aria-label="Next"><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button>
        </span>
      </div>
      ${body}
      <div class="dp-foot">
        <button type="button" data-act="clear" ${input.required ? 'hidden' : ''}>Clear</button>
        <button type="button" data-act="today" ${inRange(today) ? '' : 'disabled'}>Today</button>
      </div>`;
  }

  function place() {
    if (!input) return;
    const r = input.getBoundingClientRect();
    const w = pop.offsetWidth || 300;
    const h = pop.offsetHeight || 340;
    let left = Math.min(r.left, window.innerWidth - w - 8);
    left = Math.max(8, left);
    let top = r.bottom + 6;
    if (top + h > window.innerHeight - 8 && r.top - h - 6 > 8) top = r.top - h - 6; // open upwards when needed
    pop.style.setProperty('left', `${Math.round(left)}px`);
    pop.style.setProperty('top', `${Math.round(top)}px`);
  }

  function open(el: HTMLInputElement) {
    if (el.disabled || el.readOnly) return;
    // A modal sheet makes everything outside it unclickable, so the calendar must live inside
    // the same sheet as its field (or on the page when the field is not in a sheet).
    const host = el.closest('dialog') || document.body;
    if (pop.parentElement !== host) {
      if (pop.matches(':popover-open')) pop.hidePopover();
      host.appendChild(pop);
    }
    input = el;
    const p = parse(el.value) || parse(todayISO())!;
    view = { y: p.y, m: p.m };
    focus = el.value || todayISO();
    mode = 'days';
    render();
    if (!pop.matches(':popover-open')) pop.showPopover();
    place();
    el.setAttribute('aria-expanded', 'true');
  }
  function close(refocus = false) {
    if (pop.matches(':popover-open')) pop.hidePopover();
    if (input) { input.setAttribute('aria-expanded', 'false'); if (refocus) input.focus(); }
    input = null;
  }
  function choose(v: string) {
    if (!input) return;
    const el = input;
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    close(true);
  }
  function moveFocus(days: number) {
    focus = shift(focus || todayISO(), days);
    const p = parse(focus)!;
    view = { y: p.y, m: p.m };
    render();
  }

  // Open on click (instead of the browser calendar) and with Alt+↓ / F4 / Space.
  document.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest?.('input[type="date"]') as HTMLInputElement | null;
    if (el) { e.preventDefault(); open(el); return; }
    if (input && !pop.contains(e.target as Node)) close();
  });
  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (t instanceof HTMLInputElement && t.type === 'date' && ((e.altKey && e.key === 'ArrowDown') || e.key === 'F4' || (e.key === ' ' && !pop.matches(':popover-open')))) {
      e.preventDefault(); open(t); return;
    }
    if (!input || !pop.matches(':popover-open')) return;
    const keys: Record<string, () => void> = {
      Escape: () => close(true),
      ArrowLeft: () => moveFocus(-1), ArrowRight: () => moveFocus(1),
      ArrowUp: () => moveFocus(-7), ArrowDown: () => moveFocus(7),
      PageUp: () => { const p = parse(focus)!; focus = iso(p.m === 0 ? p.y - 1 : p.y, (p.m + 11) % 12, Math.min(p.d, daysIn(p.m === 0 ? p.y - 1 : p.y, (p.m + 11) % 12))); moveFocus(0); },
      PageDown: () => { const p = parse(focus)!; focus = iso(p.m === 11 ? p.y + 1 : p.y, (p.m + 1) % 12, Math.min(p.d, daysIn(p.m === 11 ? p.y + 1 : p.y, (p.m + 1) % 12))); moveFocus(0); },
      Enter: () => { if (mode === 'days' && inRange(focus)) choose(focus); },
    };
    if (keys[e.key] && mode === 'days') { e.preventDefault(); e.stopPropagation(); keys[e.key](); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (e.key === 'Tab') close();
  }, true);

  pop.addEventListener('click', (e) => {
    e.stopPropagation();
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    if (b.dataset.d) { choose(b.dataset.d); return; }
    if (b.dataset.mo) { view.m = Number(b.dataset.mo); mode = 'days'; render(); place(); return; }
    if (b.dataset.yr) { view.y = Number(b.dataset.yr); mode = 'months'; render(); place(); return; }
    const act = b.dataset.act;
    if (act === 'prev' || act === 'next') {
      const k = act === 'prev' ? -1 : 1;
      if (mode === 'days') { view.m += k; if (view.m < 0) { view.m = 11; view.y -= 1; } if (view.m > 11) { view.m = 0; view.y += 1; } }
      else if (mode === 'months') view.y += k;
      else view.y += 12 * k;
      render(); place();
    } else if (act === 'mode') { mode = mode === 'days' ? 'months' : mode === 'months' ? 'years' : 'days'; render(); place(); }
    else if (act === 'today') choose(todayISO());
    else if (act === 'clear' && input) {
      const el = input;
      el.value = '';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      close(true);
    }
  });
  // Keep it attached to its field while scrolling (sheets scroll inside themselves).
  window.addEventListener('scroll', () => { if (input) place(); }, true);
  window.addEventListener('resize', () => { if (input) place(); });
  // A sheet closing takes its fields with it.
  document.addEventListener('close', () => { if (input && !input.isConnected) close(); }, true);
}
