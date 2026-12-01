/* UB Admin – Theme (Auto/Hell/Dunkel) + kleine App-Effekte (Zahlen-Zähler, Pull-to-Refresh) */
const KEY = 'ubadm.theme';
const META = { light: '#f5f5f7', dark: '#050506' };
const mq = matchMedia('(prefers-color-scheme: light)');

export const getTheme = () => { try { const t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : 'auto'; } catch (e) { return 'auto'; } };
export const effective = (t = getTheme()) => t === 'auto' ? (mq.matches ? 'light' : 'dark') : t;

function paint(t) {
  const e = effective(t), r = document.documentElement;
  r.dataset.theme = t; r.dataset.eff = e; r.style.colorScheme = e;
  document.querySelectorAll('meta[name=theme-color]').forEach(m => m.setAttribute('content', META[e]));
  const cs = document.querySelector('meta[name=color-scheme]'); if (cs) cs.setAttribute('content', e);
  document.querySelectorAll('[data-themebtn]').forEach(syncBtn);
}

/* weicher Wechsel: View-Transition (Kreis ab Klickpunkt) oder Farb-Fade */
export function setTheme(t, ev) {
  try { t === 'auto' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, t); } catch (e) { }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, go = () => paint(t);
  if (document.startViewTransition && !reduce && ev && ev.clientX != null) {
    const x = ev.clientX, y = ev.clientY, rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(go);
    vt.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] }, { duration: 520, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { });
  } else {
    const r = document.documentElement; if (!reduce) { r.classList.add('tt'); setTimeout(() => r.classList.remove('tt'), 450); } go();
  }
}
mq.addEventListener && mq.addEventListener('change', () => { if (getTheme() === 'auto') paint('auto'); });

const NEXT = { auto: 'light', light: 'dark', dark: 'auto' }, LABEL = { auto: 'Automatisch', light: 'Hell', dark: 'Dunkel' };
const ICO = {
  auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>',
  light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
  dark: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>'
};
function syncBtn(b) { const t = getTheme(); b.innerHTML = `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICO[t]}</svg>` + (b.dataset.themebtn === 'label' ? `<span>${LABEL[t]}</span>` : ''); b.title = 'Design: ' + LABEL[t] + ' (tippen zum Wechseln)'; b.setAttribute('aria-label', b.title); }
/* Knopf, der Auto → Hell → Dunkel durchschaltet. mode 'label' zeigt zusätzlich den Namen */
export function themeBtn(mode = 'icon', cls = 'btn sm') {
  const b = document.createElement('button'); b.type = 'button'; b.className = cls + ' themebtn'; b.dataset.themebtn = mode; syncBtn(b);
  b.addEventListener('click', ev => setTheme(NEXT[getTheme()], ev)); return b;
}
/* Segment-Auswahl für die Einstellungen */
export function themeSeg() {
  const w = document.createElement('div'); w.className = 'seg';
  const draw = () => { w.replaceChildren(...[['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([v, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (getTheme() === v) b.className = 'on'; b.onclick = ev => { setTheme(v, ev); setTimeout(draw, 30); }; return b; })); };
  draw(); return w;
}
paint(getTheme());

/* ---------- Zahlen zählen hoch (nur reine Zahlen/€ in .num/.cu) ---------- */
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(el) {
  if (el._cu || reduceMotion()) return; el._cu = 1;
  const txt = el.textContent; const m = txt.match(/^(\D*?)(-?\d{1,3}(?:\.\d{3})*(?:,\d+)?|-?\d+(?:,\d+)?)(\D*)$/); if (!m) return;
  const dec = (m[2].split(',')[1] || '').length, val = parseFloat(m[2].replace(/\./g, '').replace(',', '.')); if (!isFinite(val) || Math.abs(val) < 2) return;
  const f = new Intl.NumberFormat('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec }), t0 = performance.now(), D = 700;
  const step = t => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = m[1] + f.format(val * e) + m[3]; if (k < 1) requestAnimationFrame(step); else el.textContent = txt; };
  requestAnimationFrame(step);
}
const scan = n => { if (n.nodeType !== 1) return; (n.matches && n.matches('.kpi .num, .cu') ? [n] : []).concat([...n.querySelectorAll ? n.querySelectorAll('.kpi .num, .cu') : []]).forEach(countUp); };
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(scan))).observe(document.documentElement, { childList: true, subtree: true });

/* ---------- Pull-to-Refresh (nur Touch, Hauptansicht) ---------- */
export function pullToRefresh(refresh) {
  if (!('ontouchstart' in window)) return;
  let y0 = null, d = 0, ind = null, busy = false;
  const mk = () => { ind = document.createElement('div'); ind.className = 'ptr'; ind.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/></svg>'; document.body.append(ind); };
  const set = (v, spin) => { if (!ind) mk(); ind.style.transform = `translate(-50%,${Math.min(v, 90) - 50}px) rotate(${v * 4}deg)`; ind.style.opacity = Math.min(1, v / 60); ind.classList.toggle('spin', !!spin); };
  const end = () => { if (ind) { ind.remove(); ind = null; } };
  addEventListener('touchstart', e => { if (busy || scrollY > 0 || document.querySelector('.modal, .sheet:not([hidden])') || e.touches.length > 1) { y0 = null; return; } y0 = e.touches[0].clientY; d = 0; }, { passive: true });
  addEventListener('touchmove', e => { if (y0 == null) return; d = (e.touches[0].clientY - y0) * .5; if (d > 4 && scrollY <= 0) set(d); else if (d <= 0) { end(); } }, { passive: true });
  addEventListener('touchend', async () => { if (y0 == null) return; const go = d > 62; y0 = null; if (!go) return end(); busy = true; set(62, true); try { await refresh(); } catch (e) { } setTimeout(() => { busy = false; end(); }, 450); });
}
