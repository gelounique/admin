/* UB Admin – UNIQUEBABY-Effekte (portiert von uniquebaby.de/assets/ub-fx.js):
   Difference-Hover auf Buttons (folgt Maus/Finger), Cursor (Punkt+Ring), Spotlight-Glow auf Karten */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(pointer:fine)').matches;
const SEL = '.btn,.tabs a,.seg button,.chip.btnchip,.sheetGrid a,.mgrid button,.badge.btn,.demo';
const mk = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.setAttribute('aria-hidden', 'true'); if (html) e.innerHTML = html; document.body.append(e); return e; };

export function initFx() {
  if (window.__ubfx) return; window.__ubfx = 1;

  /* Difference-Kreis, der von der Berührungsstelle aus wächst (Maus: Hover, Touch: Tap) */
  const pos = (el, e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--x', (e.clientX - r.left) + 'px'); el.style.setProperty('--y', (e.clientY - r.top) + 'px'); el.style.setProperty('--d', (Math.hypot(r.width, r.height) * 2.2) + 'px'); };
  const ensure = el => { if (!el.querySelector(':scope>.hx')) { const s = document.createElement('span'); s.className = 'hx'; s.setAttribute('aria-hidden', 'true'); el.append(s); } };
  document.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch' || reduce) return;
    const el = e.target.closest && e.target.closest(SEL); if (!el || el.contains(e.relatedTarget) || el.matches('.tabs a')) return;
    ensure(el); pos(el, e); requestAnimationFrame(() => el.classList.add('hx-on'));
  });
  document.addEventListener('pointerout', e => { const el = e.target.closest && e.target.closest(SEL); if (!el || el.contains(e.relatedTarget)) return; pos(el, e); el.classList.remove('hx-on'); });
  document.addEventListener('pointerdown', e => {            // Touch: kurzer Difference-Puls am Tippunkt
    if (e.pointerType !== 'touch' || reduce) return;
    const el = e.target.closest && e.target.closest(SEL); if (!el || el.matches('.tabs a')) return;
    ensure(el); pos(el, e); el.classList.add('hx-on'); clearTimeout(el._hx); el._hx = setTimeout(() => el.classList.remove('hx-on'), 380);
  }, { passive: true });

  /* Spotlight-Glow: Karten leuchten dort, wo Maus/Finger ist */
  const glowEl = e => e.target.closest && e.target.closest('.card, .rows a, .mrows li, .kpi');
  const setG = (el, e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px'); };
  document.addEventListener('pointermove', e => { const el = glowEl(e); if (el) setG(el, e); }, { passive: true });
  document.addEventListener('pointerdown', e => { const el = glowEl(e); if (el) { setG(el, e); el.classList.add('glow-on'); setTimeout(() => el.classList.remove('glow-on'), 700); } }, { passive: true });

  /* Cursor nur mit Maus */
  if (!fine || reduce) return;
  const c = mk('ubc', '<i class="r"></i><i class="d"></i>'), d = c.children[1], rg = c.children[0]; let x = -99, y = -99, rx = -99, ry = -99, on = 0;
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return; x = e.clientX; y = e.clientY; if (!on) { on = 1; document.documentElement.classList.add('has-ubc'); rx = x; ry = y; }
    const t = e.target.closest ? e.target : null;
    c.classList.toggle('btn-h', !!(t && t.closest(SEL)));
    c.classList.toggle('link', !!(t && !t.closest(SEL) && t.closest('a,button,[role=button],label,select,summary,.rows a,.mrows li')));
  }, { passive: true });
  document.addEventListener('pointerleave', () => { document.documentElement.classList.remove('has-ubc'); on = 0; });
  (function f() { rx += (x - rx) * .2; ry += (y - ry) * .2; d.style.transform = `translate(${x}px,${y}px)`; rg.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(f); })();
}

/* Tabellen: Spaltenlabels für die Mobil-Kartenansicht */
export function tableLabels() {
  const run = () => document.querySelectorAll('table.tbl').forEach(t => {
    const hs = [...t.querySelectorAll('thead th')].map(x => x.textContent.trim());
    if (!hs.length) return;
    t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => { if (hs[i] && !td.dataset.l) td.dataset.l = hs[i]; }));
  });
  new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
  run();
}
