/* UB Admin – Dashboard-Module: Layout, Übersicht, Inbox, Social, Mail, Einstellungen */
const API = 'https://uniquebaby.de/api/admin.php';
export const SITE_LABELS = {
  all: 'Alle Seiten', 'uniquebaby.de': 'Hauptseite', 'ubgrade.uniquebaby.de': 'UBGrade', 'flow.uniquebaby.de': 'flow', 'ubvfx.uniquebaby.de': 'UBVFX', 'ubdrip.uniquebaby.de': 'UBDrip', 'ubtune.uniquebaby.de': 'UBTune',
  'ubmaster.uniquebaby.de': 'UBMaster', 'ubopen.uniquebaby.de': 'UBOpen & Convert', 'gelo.uniquebaby.de': 'Portfolio', 'kic.uniquebaby.de': "KEEPITCOMIN'",
  'omahlay.uniquebaby.de': 'OMAH LAY', 'admin.uniquebaby.de': 'Admin'
};
const ST = { new: 'Neu', accepted: 'Angenommen', declined: 'Abgelehnt', replied: 'Beantwortet', quote: 'Angebot', running: 'Läuft', done: 'Erledigt', archived: 'Archiv' };
const TYPES = { beta: 'Beta', kontakt: 'Kontakt', auftrag: 'Aufträge' };
const FLOW = { beta: ['new', 'accepted', 'declined'], kontakt: ['new', 'replied', 'done'], auftrag: ['new', 'quote', 'running', 'done', 'declined'] };
const nf = new Intl.NumberFormat('de-DE');
const fmt = n => n == null ? '–' : nf.format(n);
const dt = t => new Date(typeof t === 'number' ? t * 1000 : t);
const hhmm = t => dt(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const dmy = t => dt(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
const dmyfull = t => dt(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

import { makeZen } from './zen.js';
import { themeBtn, themeSeg } from './theme.js';
export function makeDash(C) {
  const { h, S, toast, modal, copy, ago } = C;
  const D = { demo: false, forceDemo: false, apiOk: null, newCount: 0, timers: [] };
  try { D.forceDemo = localStorage.getItem('ubadm.demo') === '1'; S.site = localStorage.getItem('ubadm.site') || 'all'; S.range = localStorage.getItem('ubadm.range') || '7d'; } catch (e) { S.site = 'all'; S.range = '7d'; }
  const clearTimers = () => { D.timers.forEach(clearInterval); D.timers = []; };
  const every = (fn, ms) => { D.timers.push(setInterval(fn, ms)); };
  const svg = (html, vb = '0 0 24 24') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', vb); s.setAttribute('aria-hidden', 'true'); s.innerHTML = html; return s; };
  const ICON = {
    x: '<rect x="5" y="2.500" width="14" height="19" rx="2.500"/><circle cx="12" cy="13.500" r="4"/><circle cx="12" cy="13.500" r="1"/><path d="M12 6h.01"/>',
    o: '<path d="M4 13h6V4H4zM14 20h6v-9h-6zM14 8h6V4h-6zM4 20h6v-4H4z"/>', i: '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>', so: '<path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="9"/>',
    r: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    m: '<path d="m4 12 16-8-6 16-3-7z"/>', s: '<path d="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', a: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    h: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>', w: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', c: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', g: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5"/>', e: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>', u: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', set: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'
  };
  const ic = k => { const s = svg(ICON[k]); s.setAttribute('class', 'ico'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); return s; };

  /* ================= API ================= */
  async function api(a, p = {}) {
    if (D.forceDemo) { D.demo = true; return demoApi(a, p); }
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain', 'X-UB-Token': S.gh.t }, body: JSON.stringify({ a, ...p }) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || j.ok === false) { const e = new Error((j && j.error) || 'API-Fehler ' + r.status); e.status = r.status; throw e; }
      D.demo = false; D.apiOk = true; return j;
    } catch (e) {
      if (e.status) throw e;                               // echte API-Antwort mit Fehler (401, 429 …)
      // Senden/Speichern nie still als Demo „erfolgreich“ melden – sonst steht „gesendet“ da, obwohl nichts rausging
      if (/^(send|news_send|news_add|smtp_|settings_set|col_save|col_del|item_|inbox_|upload|release|backup)/.test(a)) throw new Error('Keine Verbindung zum Server – nichts gesendet/gespeichert. Bitte nochmal versuchen.');
      D.demo = true; D.apiOk = false; return demoApi(a, p); // nur Lesen: nicht erreichbar -> Demo-Daten, klar gekennzeichnet
    }
  }

  /* ================= Layout ================= */
  const NAV = [['#/', 'Heute', 'h'], ['#/inbox', 'Inbox', 'i'], ['#/work', 'Projekte', 'w'], ['#/cal', 'Kalender', 'c'], ['#/mail', 'E-Mail', 'm'], ['#/money', 'Geld', 'g'], ['#/ideas', 'Ideen', 'e'], ['#/stats', 'Übersicht', 'o'], ['#/social', 'Social', 'so'], ['#/releases', 'Releases', 'r'], ['#/react', 'UB REACT', 'x']];
  const NAV2 = [['#/sites', 'Seiten & HTTPS', 's'], ['#/activity', 'Aktivität', 'a'], ['#/users', 'Benutzer', 'u'], ['#/settings', 'Einstellungen & App', 'set']];
  const KEYS = { h: '#/', w: '#/work', c: '#/cal', g: '#/money', e: '#/ideas', o: '#/stats', i: '#/inbox', so: '#/social', r: '#/releases', x: '#/react', m: '#/mail', s: '#/sites', a: '#/activity', u: '#/users', set: '#/settings' };
  function siteSelect() {
    const sel = h('select', { class: 'siteSel', 'aria-label': 'Seite wählen', onchange() { S.site = sel.value; try { localStorage.setItem('ubadm.site', S.site); } catch (e) { } C.route(); } },
      Object.entries(SITE_LABELS).map(([k, v]) => h('option', { value: k, selected: S.site === k }, v)));
    return h('label', { class: 'siteSelW' }, h('i', { class: 'dot' }), sel);
  }
  function layout(active, ...content) {
    const nav = [...NAV]; const more = [...NAV.slice(4), ...NAV2.filter(n => n[2] !== 'u' || C.can('users'))];
    const link = (n, cls = '') => h('a', { href: n[0], class: cls + (n[2] === active ? ' on' : '') }, ic(n[2]), h('span', n[1]), n[2] === 'i' ? h('b', { class: 'badge', id: 'inboxBadge', hidden: !D.newCount }, D.newCount || '') : null);
    const moreOn = more.some(n => n[2] === active);
    const sheet = h('div', { class: 'sheet', hidden: true, onclick: e => { if (e.target === sheet) sheet.hidden = true; } },
      h('div', { class: 'sheetIn' }, h('div', { class: 'sheetGrid' }, more.map(n => h('a', { href: n[0], onclick: () => sheet.hidden = true }, ic(n[2]), h('span', n[1])))), h('div', { class: 'sheetTheme' }, h('span', 'Design'), themeSeg()), h('button', { onclick: () => C.logout() }, 'Abmelden')));
    return h('div', { class: 'app' },
      h('aside', { class: 'side' },
        h('a', { class: 'brand', href: '#/' }, h('img', { src: '/a/ub-small.png', alt: '' }), h('b', 'admin')),
        h('nav', {}, nav.map(n => link(n)), h('hr'), NAV2.filter(n => n[2] !== 'u' || C.can('users')).map(n => link(n))),
        h('div', { class: 'who' }, h('div', {}, h('b', S.user.name), h('small', S.user.role === 'admin' ? 'Admin' : S.user.role)), h('button', { class: 'btn sm', onclick: C.pwModal, title: 'Passwort ändern' }, 'Passwort'), h('button', { class: 'btn sm', onclick: () => C.logout() }, 'Logout'), themeBtn('label'))),
      h('div', { class: 'main' },
        h('header', { class: 'bar' }, h('a', { class: 'brand m', href: '#/' }, h('img', { src: '/a/ub-small.png', alt: '' })), siteSelect(), h('div', { class: 'sp' }), D.demo ? h('a', { class: 'demo', href: '#/settings', title: 'API nicht verbunden – es werden Beispieldaten angezeigt' }, 'Demo-Daten') : null, themeBtn('icon', 'btn')),
        h('main', { class: 'wrap' }, content)),
      h('nav', { class: 'tabs' }, NAV.slice(0, 4).map(n => link(n)), h('a', { href: '#', class: moreOn ? 'on' : '', onclick: e => { e.preventDefault(); sheet.hidden = !sheet.hidden; } }, ic('more'), h('span', 'Mehr'))), sheet);
  }
  async function refreshBadge() {
    try { const j = await api('inbox'); const n = (j.items || []).filter(i => i.status === 'new').length; D.newCount = n; const b = document.getElementById('inboxBadge'); document.querySelectorAll('#inboxBadge').forEach(b => { b.textContent = n || ''; b.hidden = !n; }); document.title = (n ? `(${n}) ` : '') + 'admin | UNIQUEBABY'; if (navigator.setAppBadge) { n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } return j; } catch (e) { }
  }

  /* ================= Mini-Grafiken ================= */
  function areaChart(series, opts = {}) {
    const W = 800, H = 250, P = 8, n = series.length;
    const maxV = Math.max(4, ...series.map(s => Math.max(s.views, s.visitors))) * 1.12;
    const x = i => P + (n < 2 ? 0 : i * (W - 2 * P) / (n - 1)), y = v => H - 22 - (v / maxV) * (H - 40);
    const line = k => series.map((s, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(s[k]).toFixed(1)).join('');
    const area = k => line(k) + `L${x(n - 1).toFixed(1)} ${H - 22}L${x(0).toFixed(1)} ${H - 22}Z`;
    const grid = [0, .25, .5, .75, 1].map(f => { const yy = H - 22 - f * (H - 40); return `<line x1="0" x2="${W}" y1="${yy}" y2="${yy}"/>`; }).join('');
    const w = h('div', { class: 'chart' });
    const s = svg(`<defs><linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><g class="grid">${grid}</g><path d="${area('visitors')}" fill="url(#gA)"/><path class="l2" d="${line('views')}"/><path class="l1" d="${line('visitors')}"/><line class="cur" y1="0" y2="${H - 22}" x1="-20" x2="-20"/>`, `0 0 ${W} ${H}`);
    s.setAttribute('preserveAspectRatio', 'none'); const cur = s.querySelector('.cur');
    const lab = h('div', { class: 'xl' }, series.map((p, i) => (i % Math.ceil(n / 6) === 0) ? h('span', { style: `left:${(x(i) / W * 100).toFixed(2)}%` }, opts.hourly ? hhmm(p.t) : dmy(p.t)) : null));
    const tip = h('div', { class: 'tip', hidden: true });
    w.append(s, lab, tip);
    w.addEventListener('pointermove', e => {
      const r = w.getBoundingClientRect(); const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); const i = Math.round(f * (n - 1)); const p = series[i];
      cur.setAttribute('x1', x(i)); cur.setAttribute('x2', x(i)); tip.hidden = false; tip.style.left = Math.min(r.width - 150, Math.max(0, x(i) / W * r.width - 70)) + 'px';
      tip.replaceChildren(h('b', opts.hourly ? hhmm(p.t) + ' Uhr' : dmy(p.t)), h('span', { class: 'k1' }, fmt(p.visitors) + ' Besucher'), h('span', { class: 'k2' }, fmt(p.views) + ' Aufrufe'));
    });
    w.addEventListener('pointerleave', () => { tip.hidden = true; cur.setAttribute('x1', -20); cur.setAttribute('x2', -20); });
    return w;
  }
  function spark(series, key) {
    const n = series.length, W = 100, H = 30, max = Math.max(1, ...series.map(s => s[key]));
    const d = series.map((s, i) => (i ? 'L' : 'M') + (i * W / Math.max(1, n - 1)).toFixed(1) + ' ' + (H - 3 - s[key] / max * (H - 6)).toFixed(1)).join('');
    const s = svg(`<path d="${d}"/>`, `0 0 ${W} ${H}`); s.setAttribute('class', 'spark'); s.setAttribute('preserveAspectRatio', 'none'); return s;
  }
  function bars(rows, { label = r => r.k, suffix = '' } = {}) {
    if (!rows || !rows.length) return h('p', { class: 'empty' }, 'Noch keine Daten.');
    const max = Math.max(...rows.map(r => r.n));
    return h('ul', { class: 'bars' }, rows.map(r => h('li', {}, h('i', { style: `width:${Math.max(3, r.n / max * 100)}%` }), h('span', { class: 'bl' }, label(r)), h('b', fmt(r.n) + suffix))));
  }
  function countUp(el, to) {
    if (typeof to !== 'number') { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 700; const step = t => { const f = Math.min(1, (t - t0) / dur); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - f, 3)))); if (f < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  const pageName = r => r.k.replace(/^uniquebaby\.de/, '') || '/';
  const head = (title, sub, ...right) => h('div', { class: 'head' }, h('div', {}, h('h1', title), sub ? h('p', { class: 'sub' }, sub) : null), h('div', { class: 'sp' }), ...right);

  /* ================= Übersicht ================= */
  async function overview() {
    clearTimers();
    const live = h('span', { class: 'livePill' }, h('i'), h('b', '–'), ' online');
    const dlCard = h('div', { class: 'card' }, h('h2', 'Downloads (GitHub)'), h('p', { class: 'empty' }, 'lädt …'));
    const kpis = h('div', { class: 'kpis' }), chartCard = h('div', { class: 'card chartCard' }), grid = h('div', { class: 'g3' }), lower = h('div', { class: 'g2' }), health = h('div', { class: 'card' });
    const hr = new Date().getHours(); const hello = hr < 5 ? 'Nachtschicht' : hr < 11 ? 'Guten Morgen' : hr < 18 ? 'Hey' : 'Guten Abend';
    const seg = h('div', { class: 'seg' }, [['24h', '24 Std.'], ['7d', '7 Tage'], ['30d', '30 Tage']].map(([v, t]) => h('button', { class: S.range === v ? 'on' : '', onclick() { S.range = v; try { localStorage.setItem('ubadm.range', v); } catch (e) { } C.route(); } }, t)));
    C.mount(layout('o', head(`${hello}, ${S.user.name.split(' ')[0]}.`, S.site === 'all' ? 'Alles auf einen Blick – Traffic, Anfragen, Social.' : SITE_LABELS[S.site] + ' – ' + S.site, live, seg), kpis, chartCard, grid, lower, health));
    kpis.append(...Array.from({ length: 6 }, () => h('div', { class: 'card kpi sk' })));
    const load = async first => {
      const [st, ib, so] = await Promise.all([api('stats', { site: S.site, range: S.range }), api('inbox'), first ? api('social') : Promise.resolve(null)]);
      paintStats(st, ib, so || D.lastSocial); if (so) D.lastSocial = so;
    };
    function paintStats(st, ib, so) {
      live.querySelector('b').textContent = fmt(st.totals.online);
      const items = ib.items || []; const count = (t, s) => items.filter(i => i.type === t && (!s || i.status === s) && (S.site === 'all' || i.site === S.site)).length;
      const T = [
        ['Besucher', st.totals.visitors, spark(st.series, 'visitors'), 'täglich eindeutig'],
        ['Seitenaufrufe', st.totals.views, spark(st.series, 'views'), ''],
        ['Beta offen', count('beta', 'new'), null, count('beta') + ' gesamt', '#/inbox'],
        ['Anfragen neu', count('kontakt', 'new') + count('auftrag', 'new'), null, count('auftrag', 'new') + ' Aufträge · ' + count('kontakt', 'new') + ' Kontakt', '#/inbox'],
        ['YouTube', so && so.youtube && so.youtube.subs, null, 'Abonnenten', '#/social'],
        ['Instagram', so && so.instagram && so.instagram.followers, null, '@uniquebabygermany', '#/social']
      ];
      kpis.replaceChildren(...T.map(([l, v, sp, sub, href]) => { const num = h('b', { class: 'num' }, '–'); const el = h(href ? 'a' : 'div', { class: 'card kpi', href }, h('span', { class: 'kl' }, l), num, h('small', sub || ''), sp); if (v != null) countUp(num, v); return el; }));
      chartCard.replaceChildren(h('div', { class: 'row' }, h('h2', 'Verlauf'), h('div', { class: 'sp' }), h('span', { class: 'lg' }, h('i', { class: 'a' }), 'Besucher'), h('span', { class: 'lg' }, h('i', { class: 'b' }), 'Aufrufe')), areaChart(st.series, { hourly: st.hourly }));
      const dev = st.devices || []; const dsum = dev.reduce((a, d) => a + d.n, 0) || 1;
      grid.replaceChildren(
        h('div', { class: 'card' }, h('h2', 'Top-Seiten'), bars(st.pages, { label: pageName })),
        h('div', { class: 'card' }, h('h2', 'Woher sie kommen'), bars(st.refs)),
        h('div', { class: 'card' }, h('h2', 'Geräte'),
          h('div', { class: 'stack' }, dev.map((d, i) => h('i', { style: `flex:${d.n};opacity:${1 - i * .3}`, title: d.k }))), h('div', { class: 'legend' }, dev.map((d, i) => h('span', {}, h('i', { style: `opacity:${1 - i * .3}` }), ({ mobile: 'Handy', desktop: 'Desktop', tablet: 'Tablet' })[d.k] || d.k, ' ', Math.round(d.n / dsum * 100) + ' %'))),
          h('div', { class: 'two', style: 'margin-top:16px' }, h('div', {}, h('h3', 'System'), bars((st.os || []).slice(0, 4))), h('div', {}, h('h3', 'Browser'), bars((st.browsers || []).slice(0, 4))))));
      grid.append(h('div', { class: 'card' }, h('h2', 'Klicks auf Plattformen'), (st.clicks || []).length ? bars(st.clicks) : h('p', { class: 'empty' }, 'Sobald jemand auf Spotify, YouTube & Co. klickt, siehst du es hier – ohne Cookies, nur die Ziel-Domain.')), dlCard);
      const wait = items.filter(i => i.status === 'new').slice(0, 5);
      lower.replaceChildren(
        h('div', { class: 'card' }, h('div', { class: 'row' }, h('h2', 'Wartet auf dich'), h('div', { class: 'sp' }), h('a', { class: 'btn sm', href: '#/inbox' }, 'Zur Inbox')),
          wait.length ? h('ul', { class: 'mini' }, wait.map(i => h('li', {}, h('a', { href: '#/inbox/' + i.id }, h('span', { class: 'chip t-' + i.type }, TYPES[i.type] === 'Aufträge' ? 'Auftrag' : TYPES[i.type]), h('b', i.name || i.email), h('small', (i.program || SITE_LABELS[i.site] || i.site) + ' · vor ' + ago(i.created)))))) : h('p', { class: 'empty' }, 'Alles abgearbeitet. 🤝')),
        h('div', { class: 'card' }, h('div', { class: 'row' }, h('h2', 'Live-Feed'), h('div', { class: 'sp' }), h('span', { class: 'livePill sm' }, h('i'), 'live')),
          st.feed && st.feed.length ? h('ul', { class: 'feed' }, st.feed.slice(0, 9).map(f => h('li', {}, h('time', hhmm(f.t)), h('span', { class: 'fp' }, (S.site === 'all' ? (SITE_LABELS[f.h] || f.h) + ' ' : '') + (f.p === '/' ? '' : f.p)), h('small', f.r === 'direkt' ? ({ mobile: '📱', desktop: '🖥️', tablet: '📱' })[f.d] || '' : f.r)))) : h('p', { class: 'empty' }, 'Noch keine Besucher – sobald jemand auf einer Seite landet, siehst du es hier in Echtzeit.')));
      if (S.site === 'all' && st.sites && st.sites.length > 1) lower.append(h('div', { class: 'card span2' }, h('h2', 'Seiten im Vergleich'), h('table', { class: 'tbl' }, h('thead', h('tr', {}, ['Seite', 'Aufrufe', 'Besucher'].map(t => h('th', t)))), h('tbody', st.sites.map(s => h('tr', {}, h('td', h('a', { href: '#', onclick: e => { e.preventDefault(); S.site = s.host; try { localStorage.setItem('ubadm.site', S.site); } catch (x) { } C.route(); } }, SITE_LABELS[s.host] || s.host)), h('td', fmt(s.views)), h('td', fmt(s.visitors))))))));
    }
    await load(true);
    api('downloads').then(r => dlCard.replaceChildren(h('div', { class: 'row' }, h('h2', 'Downloads (GitHub)'), h('div', { class: 'sp' }), h('b', fmt(r.total))), (r.list || []).length ? bars(r.list.slice(0, 8).map(x => ({ k: x.repo + (x.latest ? ' ' + x.latest.tag : ''), n: x.total }))) : h('p', { class: 'empty' }, 'Noch keine Release-Downloads gefunden.'))).catch(() => dlCard.replaceChildren(h('h2', 'Downloads (GitHub)'), h('p', { class: 'empty' }, 'nicht verfügbar')));
    every(() => { if (location.hash.replace(/^#\/?/, '') === 'stats') load(false).catch(() => { }); }, 20000);
    api('health').then(r => {
      health.replaceChildren(h('div', { class: 'row' }, h('h2', 'Systemstatus · HTTPS'), h('div', { class: 'sp' }), h('a', { class: 'btn sm', href: '#/sites' }, 'Details')),
        h('div', { class: 'hgrid' }, r.sites.map(s => h('div', { class: 'hs ' + (s.https ? 'ok' : 'bad') }, h('i'), h('b', SITE_LABELS[s.host] || s.host), h('small', s.https ? 'HTTPS ok' + (s.days != null ? ` · Zertifikat ${s.days} Tg.` : '') + ` · ${s.ms} ms` : 'Zertifikat fehlt / ungültig')))));
    }).catch(() => { });
  }

  /* ================= Inbox ================= */
  const firstName = i => ((i.name || '').trim().split(/\s+/)[0] || '');
  const hey = i => firstName(i) ? `Hey ${firstName(i)},` : 'Hey,';
  const TPL = {
    accept: (i, link) => ({ subject: `Deine Beta-Zusage für ${i.program || 'UNIQUEBABY'}`, body: `${hey(i)}\n\ngute Nachrichten: Du bist in der Beta von ${i.program || 'unserem Programm'} dabei – danke für dein Interesse!\n\n${link ? 'Hier kommst du an die Beta:\n' + link : 'Den Zugang bzw. Download schicke ich dir in Kürze zu.'}\n\nWenn dir etwas auffällt – Bug, Idee, komisches Verhalten – antworte einfach auf diese Mail. Genau dafür ist die Beta da.\n\nViel Spaß!` }),
    decline: i => ({ subject: `Deine Beta-Anfrage für ${i.program || 'UNIQUEBABY'}`, body: `${hey(i)}\n\nvielen Dank für dein Interesse an ${i.program || 'unserem Programm'}. Die Beta starten wir gerade bewusst klein, deshalb kann ich dich im Moment leider nicht berücksichtigen.\n\nSobald neue Plätze frei sind oder die finale Version erscheint, melde ich mich.\n\nBeste Grüße` }),
    reply: i => ({ subject: 'Re: ' + (i.extra && i.extra.subject ? i.extra.subject : i.type === 'auftrag' ? 'Deine Anfrage' : 'Deine Nachricht'), body: `${hey(i)}\n\nvielen Dank für deine Nachricht!\n\n\n\nBeste Grüße` }),
    quote: i => ({ subject: 'Dein Projekt – Rückfrage & Angebot', body: `${hey(i)}\n\ndanke für deine Anfrage${i.extra && i.extra.kind ? ' (' + i.extra.kind + ')' : ''}! Klingt spannend.\n\nDamit ich dir ein faires Angebot machen kann, brauche ich noch kurz:\n– Umfang / Länge / Anzahl der Stücke\n– Gewünschter Termin\n– Referenzen oder Beispiele, die dir gefallen\n\nSobald ich das habe, melde ich mich mit einem konkreten Angebot.\n\nBeste Grüße` }),
    blank: () => ({ subject: '', body: '' })
  };
  function composeModal({ to, item, tpl, status, withLink, onSent }) {
    const t = tpl; const toIn = h('input', { type: 'email', value: to || '', readOnly: !!item, placeholder: 'empfaenger@mail.de' }), subIn = h('input', { type: 'text', value: t.subject }), body = h('textarea', { rows: 12 }); body.value = t.body;
    const link = withLink ? h('input', { type: 'url', placeholder: 'https://… (Download / Zugang, optional)' }) : null;
    if (link) link.addEventListener('input', () => { const n = TPL.accept(item, link.value.trim()); body.value = n.body; });
    const nm = Z.nameField(); const ai = Z.aiBox({ ctx: () => (item ? `Antwort an ${item.name || item.email} (${item.type}${item.program ? ', ' + item.program : ''}). Original-Nachricht: ${(item.message || '').slice(0, 600)}` : (toIn.value ? 'Empfänger: ' + toIn.value : '')), apply: r => { if (r.subject) subIn.value = r.subject; body.value = r.body; } });
    const send = h('button', { class: 'btn pri', async onclick() {
      send.disabled = true; send.textContent = 'Sende …';
      try { const j = await api('send_mail2', { to: toIn.value.trim(), subject: subIn.value.trim(), body: body.value, id: item && item.id, status, name: nm.get() }); nm.remember(); m.close(); toast('Mail gesendet ✓'); onSent && onSent(j.item); }
      catch (e) { send.disabled = false; send.textContent = 'Senden'; toast(e.message); }
    } }, 'Senden');
    const m = modal(status === 'accepted' ? 'Beta annehmen' : status === 'declined' ? 'Beta ablehnen' : 'E-Mail senden', h('div', {},
      D.demo ? h('div', { class: 'note', style: 'margin-bottom:12px' }, 'Demo-Modus: Es wird nichts versendet.') : null,
      h('label', { class: 'fld' }, h('span', 'An'), toIn), nm.el, link ? h('label', { class: 'fld' }, h('span', 'Link zur Beta'), link) : null, h('label', { class: 'fld' }, h('span', 'Betreff'), subIn), h('label', { class: 'fld' }, h('span', 'Text (Signatur wird automatisch angehängt)'), body),
      ai, h('div', { class: 'note', style: 'margin-top:10px' }, 'Absender: ', h('b', 'support@uniquebaby.de'), ' · Signatur mit deinem Namen wird automatisch angehängt · Antworten landen im Postfach.')), [h('button', { class: 'btn', onclick: () => m.close() }, 'Abbrechen'), h('button', { class: 'btn', onclick: () => Z.sigPreview(nm.get()) }, 'Signatur'), send]);
    m.classList.add('wide');
    return m;
  }
  async function inbox(id, sub) {
    clearTimers();
    if (id === 'gesendet') {   // Gesendet-Ansicht innerhalb der Inbox
      const box = h('div', {}); C.mount(layout('i', head('Inbox', 'Alles, was du aus dem Panel über support@uniquebaby.de verschickt hast.'), box));
      box.append(h('div', { class: 'seg wide', style: 'margin-bottom:14px' }, h('a', { class: 'segl', href: '#/inbox' }, 'Anfragen'), h('a', { class: 'segl on', href: '#/inbox/gesendet' }, 'Gesendet')));
      const inner = h('div', {}); box.append(inner); return Z.sentPanel(inner, '#/inbox/gesendet', sub);
    }
    const box = h('div', { class: 'inbox' + (id ? ' det' : '') }); let items = [], counts = {};
    const F = { type: 'all', status: 'open' }; try { Object.assign(F, JSON.parse(sessionStorage.getItem('ubadm.if') || '{}')); } catch (e) { }
    C.mount(layout('i', head('Inbox', 'Beta-Anfragen, Kontaktanfragen und Aufträge von allen Seiten.', h('button', { class: 'btn sm', onclick: () => load() }, 'Neu laden')), box));
    box.append(h('div', { class: 'card sk', style: 'height:300px' }));
    const list = h('div', { class: 'card ilist' }), detail = h('div', { class: 'card idet' });
    const visible = () => items.filter(i => (S.site === 'all' || i.site === S.site) && (F.type === 'all' || i.type === F.type) && (F.status === 'all' || (F.status === 'open' ? ['new', 'quote', 'running'].includes(i.status) : i.status === F.status)));
    const saveF = () => { try { sessionStorage.setItem('ubadm.if', JSON.stringify(F)); } catch (e) { } };
    function drawList() {
      const vis = visible(); const cnt = t => items.filter(i => (S.site === 'all' || i.site === S.site) && (t === 'all' || i.type === t) && i.status === 'new').length;
      list.replaceChildren(
        h('div', { class: 'seg wide', style: 'margin-bottom:10px' }, h('a', { class: 'segl on', href: '#/inbox' }, 'Anfragen'), h('a', { class: 'segl', href: '#/inbox/gesendet' }, 'Gesendet')),
        h('div', { class: 'seg wide' }, [['all', 'Alle'], ['beta', 'Beta'], ['kontakt', 'Kontakt'], ['auftrag', 'Aufträge']].map(([v, t]) => h('button', { class: F.type === v ? 'on' : '', onclick() { F.type = v; saveF(); drawList(); } }, t, cnt(v) ? h('b', { class: 'n' }, cnt(v)) : null))),
        h('div', { class: 'chips fl' }, [['open', 'Offen'], ['new', 'Neu'], ['accepted', 'Angenommen'], ['declined', 'Abgelehnt'], ['done', 'Erledigt'], ['all', 'Alle']].map(([v, t]) => h('button', { class: 'chip btnchip' + (F.status === v ? ' sel' : ''), onclick() { F.status = v; saveF(); drawList(); } }, t))),
        vis.length ? h('ul', { class: 'rows' }, vis.map(i => h('li', {}, h('a', { href: '#/inbox/' + i.id, class: (i.id === id ? 'on ' : '') + (i.status === 'new' ? 'unread' : '') },
          h('div', { class: 'r1' }, h('b', i.name || i.email), h('small', ago(i.created))), h('div', { class: 'r2' }, h('span', { class: 'chip t-' + i.type }, i.type === 'auftrag' ? 'Auftrag' : TYPES[i.type]), h('span', { class: 'chip st-' + i.status }, ST[i.status]), h('small', i.program || SITE_LABELS[i.site] || i.site)),
          h('p', (i.message || '').slice(0, 90) || (i.type === 'beta' ? 'Möchte in die Beta.' : '…'))))))
          : h('p', { class: 'empty' }, 'Hier ist nichts – gut für dich. 🤝'));
    }
    function drawDetail() {
      const i = items.find(x => x.id === id);
      if (!i) { detail.replaceChildren(h('div', { class: 'emptyBig' }, ic('i'), h('p', 'Wähle links eine Anfrage aus.'))); return; }
      const extra = Array.isArray(i.extra) ? {} : (i.extra || {}); const LBL = { kind: 'Art', budget: 'Budget', deadline: 'Termin', link: 'Link', phone: 'Telefon', subject: 'Betreff', version: 'Version' };
      const setStatus = async s => { try { const j = await api('item_update', { id: i.id, status: s }); Object.assign(i, j.item || { status: s }); toast(ST[s]); refreshBadge(); drawList(); drawDetail(); } catch (e) { toast(e.message); } };
      const mailed = (it, st) => { if (it) Object.assign(i, it); else { i.status = st; (i.thread = i.thread || []).push({ t: new Date().toISOString(), dir: 'out', subject: 'Mail', body: '' }); } refreshBadge(); drawList(); drawDetail(); };
      const note = h('textarea', { rows: 3, placeholder: 'Interne Notiz (nur für dich) …' }); note.value = i.note || '';
      note.onblur = async () => { if (note.value !== (i.note || '')) { try { await api('item_update', { id: i.id, note: note.value }); i.note = note.value; toast('Notiz gespeichert'); } catch (e) { toast(e.message); } } };
      const act = [];
      if (i.type === 'beta') act.push(h('button', { class: 'btn pri', onclick: () => composeModal({ to: i.email, item: i, tpl: TPL.accept(i, ''), status: 'accepted', withLink: true, onSent: it => mailed(it, 'accepted') }) }, '✓ Annehmen'), h('button', { class: 'btn', onclick: () => composeModal({ to: i.email, item: i, tpl: TPL.decline(i), status: 'declined', onSent: it => mailed(it, 'declined') }) }, '✕ Ablehnen'),
        h('button', { class: 'btn sm ghost', onclick: () => setStatus('accepted') }, 'ohne Mail annehmen'), h('button', { class: 'btn sm ghost', onclick: () => setStatus('declined') }, 'ohne Mail ablehnen'));
      else act.push(h('button', { class: 'btn pri', onclick: () => composeModal({ to: i.email, item: i, tpl: TPL.reply(i), status: i.type === 'kontakt' ? 'replied' : 'quote', onSent: it => mailed(it, i.type === 'kontakt' ? 'replied' : 'quote') }) }, 'Antworten'),
        i.type === 'auftrag' ? h('button', { class: 'btn', onclick: () => composeModal({ to: i.email, item: i, tpl: TPL.quote(i), status: 'quote', onSent: it => mailed(it, 'quote') }) }, 'Angebot / Rückfrage') : null);
      if (i.type !== 'beta' || i.status === 'accepted') act.push(h('button', { class: 'btn sm', onclick: () => Z.convertInbox(i.id) }, '→ Projekt / Auftrag anlegen'));
      detail.replaceChildren(...[
        h('a', { class: 'back', href: '#/inbox' }, '← Zurück'),
        h('div', { class: 'dh' }, h('div', {}, h('h2', i.name || i.email), h('a', { class: 'dom', href: 'mailto:' + i.email }, i.email), ' ', h('button', { class: 'lnk', onclick: () => copy(i.email) }, 'kopieren')), h('div', { class: 'sp' }), h('span', { class: 'chip t-' + i.type }, i.type === 'auftrag' ? 'Auftrag' : TYPES[i.type]), h('span', { class: 'chip st-' + i.status }, ST[i.status])),
        h('div', { class: 'meta' }, [['Seite', SITE_LABELS[i.site] || i.site], i.program && ['Programm', i.program], i.system && ['System', i.system], ['Eingang', dmyfull(i.created)], ...Object.entries(extra).map(([k, v]) => [LBL[k] || k, v])].filter(Boolean).map(([k, v]) => h('div', {}, h('small', k), h('b', v)))),
        h('div', { class: 'msg' }, i.message || h('i', 'Keine Nachricht – nur Beta-Anfrage.')),
        (i.thread || []).length ? h('div', { class: 'thread' }, h('h3', 'Verlauf'), i.thread.map(t => h('div', { class: 'tm' }, h('small', (t.dir === 'out' ? 'Du' : i.name) + ' · ' + dmyfull(t.t)), h('b', t.subject), h('p', t.body)))) : null,
        h('div', { class: 'acts' }, act),
        FLOW[i.type] && i.type !== 'beta' ? h('div', { class: 'seg', style: 'margin-top:14px' }, FLOW[i.type].concat(['archived']).map(s => h('button', { class: i.status === s ? 'on' : '', onclick: () => setStatus(s) }, ST[s]))) : null,
        h('label', { class: 'fld', style: 'margin-top:18px' }, h('span', 'Notiz'), note),
        h('div', { class: 'row', style: 'margin-top:6px' }, h('button', { class: 'btn sm bad', onclick: async () => { if (!confirm('Anfrage endgültig löschen?')) return; try { await api('item_delete', { id: i.id }); items = items.filter(x => x !== i); toast('Gelöscht'); location.hash = '#/inbox'; } catch (e) { toast(e.message); } } }, 'Löschen'))].filter(Boolean));
      if (i.status === 'new' && !D.demo && false) setStatus('new');
    }
    async function load() {
      const j = await refreshBadge() || await api('inbox'); items = j.items || []; counts = j.counts || {};
      box.replaceChildren(list, detail); box.className = 'inbox' + (id ? ' det' : ''); drawList(); drawDetail();
    }
    await load(); every(() => { if (location.hash.startsWith('#/inbox')) refreshBadge().then(j => { if (j && j.items) { const prev = items.length; items = j.items; if (items.length !== prev) { drawList(); toast('Neue Anfrage eingetroffen'); } } }); }, 30000);
  }

  /* ================= Social ================= */
  async function social() {
    clearTimers();
    const wrap = h('div', { class: 'g2' }); const refresh = h('button', { class: 'btn sm', onclick: () => paint(true) }, 'Neu laden');
    C.mount(layout('so', head('Social', 'YouTube & Instagram – Zahlen und neueste Kommentare.', refresh), wrap)); wrap.append(h('div', { class: 'card sk', style: 'height:260px' }), h('div', { class: 'card sk', style: 'height:260px' }));
    async function paint(force) {
      refresh.disabled = true; let so; try { so = await api('social', { force }); } catch (e) { toast(e.message); refresh.disabled = false; return; } refresh.disabled = false; D.lastSocial = so;
      const y = so.youtube || {}, g = so.instagram || {};
      const src = s => ({ api: 'Live · API', scrape: 'Live · öffentlich', public: 'Live · öffentlich', manual: 'manuell' })[s] || '';
      const ytCard = h('div', { class: 'card soc' },
        h('div', { class: 'sh' }, y.thumb ? h('img', { src: y.thumb, alt: '', referrerpolicy: 'no-referrer' }) : null, h('div', {}, h('h2', y.title || 'YouTube'), h('a', { class: 'dom', href: y.url, target: '_blank', rel: 'noopener' }, '@' + (y.handle || '') + ' ↗')), h('div', { class: 'sp' }), y.source ? h('span', { class: 'chip ok' }, h('i'), src(y.source)) : null),
        h('div', { class: 'big' }, h('b', fmt(y.subs)), h('span', 'Abonnenten')),
        y.views != null ? h('div', { class: 'stats3' }, h('div', {}, h('b', fmt(y.views)), h('small', 'Aufrufe')), h('div', {}, h('b', fmt(y.videos)), h('small', 'Videos'))) : null,
        y.error ? h('div', { class: 'note' }, y.error) : null,
        !y.configured && !D.demo ? h('div', { class: 'note' }, h('b', 'Kommentare & Video-Stats freischalten: '), 'kostenlosen YouTube-Data-API-Key in ', h('code', 'api/config.php'), ' eintragen (Feld ', h('code', 'yt_api_key'), ').') : null,
        y.latest && y.latest.length ? h('div', {}, h('h3', 'Neueste Videos'), h('div', { class: 'vids' }, y.latest.slice(0, 4).map(v => h('a', { href: 'https://youtu.be/' + v.id, target: '_blank', rel: 'noopener', class: 'vid' }, h('img', { src: v.thumb, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }), h('b', v.title), h('small', fmt(v.views) + ' Aufrufe · ' + fmt(v.likes) + ' ♥'))))) : null);
      const cm = y.comments || [];
      const comCard = h('div', { class: 'card' }, h('div', { class: 'row' }, h('h2', 'Neueste Kommentare'), h('div', { class: 'sp' }), y.url ? h('a', { class: 'btn sm', href: 'https://studio.youtube.com/', target: '_blank', rel: 'noopener' }, 'Im Studio antworten ↗') : null),
        cm.length ? h('ul', { class: 'cmts' }, cm.slice(0, 12).map(c => h('li', {}, c.img ? h('img', { src: c.img, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : h('i', { class: 'av' }), h('div', {}, h('div', { class: 'ch' }, h('b', c.author), h('small', 'vor ' + ago(c.at) + (c.likes ? ' · ' + c.likes + ' ♥' : ''))), h('p', c.text), c.url ? h('a', { class: 'lnk', href: c.url, target: '_blank', rel: 'noopener' }, 'Ansehen ↗') : null))))
          : h('p', { class: 'empty' }, y.comments_error || 'Kommentare erscheinen hier, sobald der YouTube-API-Key hinterlegt ist.'));
      const mf = h('input', { type: 'number', min: 0, placeholder: 'Follower', value: g.followers || '' }), mg = h('input', { type: 'number', min: 0, placeholder: 'Folge ich', value: g.following || '' }), mp = h('input', { type: 'number', min: 0, placeholder: 'Beiträge', value: g.posts || '' });
      const igCard = h('div', { class: 'card soc' },
        h('div', { class: 'sh' }, g.thumb ? h('img', { src: g.thumb, alt: '', referrerpolicy: 'no-referrer' }) : null, h('div', {}, h('h2', 'Instagram'), h('a', { class: 'dom', href: g.url, target: '_blank', rel: 'noopener' }, '@' + (g.user || '') + ' ↗')), h('div', { class: 'sp' }), g.source ? h('span', { class: 'chip ' + (g.source === 'manual' ? 'warn' : 'ok') }, h('i'), src(g.source)) : null),
        h('div', { class: 'big' }, h('b', fmt(g.followers)), h('span', 'Follower')),
        g.following != null ? h('div', { class: 'stats3' }, h('div', {}, h('b', fmt(g.following)), h('small', 'Folge ich')), h('div', {}, h('b', fmt(g.posts)), h('small', 'Beiträge'))) : null,
        g.error ? h('div', { class: 'note' }, g.error) : null,
        h('details', { class: 'man' }, h('summary', 'Zahlen manuell setzen'), h('div', { class: 'three' }, mf, mg, mp), h('button', { class: 'btn sm', style: 'margin-top:10px', onclick: async () => { try { await api('social_set', { followers: +mf.value, following: +mg.value, posts: +mp.value }); toast('Gespeichert'); paint(true); } catch (e) { toast(e.message); } } }, 'Speichern')),
        h('div', { class: 'note' }, 'Instagram erlaubt automatische Abfragen nur über ein Business-Konto mit Graph-API. Bis dahin: öffentlicher Abruf (wenn Instagram ihn zulässt) oder deine manuell gesetzte Zahl.'));
      wrap.replaceChildren(ytCard, igCard, h('div', { class: 'span2' }, comCard));
    }
    await paint(false); every(() => { if (location.hash === '#/social') paint(false); }, 300000);
  }

  /* ================= E-Mail ================= */
  function mail(tab) { return Z.mail(tab); }

  /* ================= Einstellungen / App ================= */
  let deferred = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; document.getElementById('installBtn')?.removeAttribute('hidden'); });
  async function settings() {
    clearTimers();
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone; const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    let self = /(^|; )ub_self=1/.test(document.cookie);
    const selfBtn = h('button', { class: 'btn', onclick() { self = !self; document.cookie = self ? 'ub_self=1; domain=.uniquebaby.de; path=/; max-age=31536000; SameSite=Lax; Secure' : 'ub_self=; domain=.uniquebaby.de; path=/; max-age=0; SameSite=Lax; Secure'; selfBtn.textContent = self ? 'Aktiv – dieses Gerät wird nicht gezählt' : 'Dieses Gerät vom Zählen ausnehmen'; selfBtn.classList.toggle('pri', !self); } }, self ? 'Aktiv – dieses Gerät wird nicht gezählt' : 'Dieses Gerät vom Zählen ausnehmen'); selfBtn.classList.toggle('pri', !self);
    const demoBtn = h('button', { class: 'btn', onclick() { D.forceDemo = !D.forceDemo; try { localStorage.setItem('ubadm.demo', D.forceDemo ? '1' : '0'); } catch (e) { } C.route(); } }, D.forceDemo ? 'Demo-Daten aus' : 'Demo-Daten zeigen');
    const stat = h('span', { class: 'chip' }, 'prüfe …'); api('me').then(r => { stat.className = 'chip ' + (D.demo ? 'warn' : 'ok'); stat.replaceChildren(h('i'), D.demo ? 'nicht verbunden (Demo)' : 'verbunden · ' + r.user.login); }).catch(e => { stat.className = 'chip bad'; stat.replaceChildren(h('i'), e.message); });
    const snippet = '<script defer src="https://uniquebaby.de/api/t.js"></script>';
    C.mount(layout('set', head('Einstellungen & App'), h('div', { class: 'g2' },
      h('div', { class: 'card' }, h('h2', 'Als App installieren'), h('p', { class: 'sub' }, standalone ? 'Du nutzt das Panel gerade als installierte App. ✓' : 'Eigenes Fenster, eigenes Icon, Badge für neue Anfragen.'),
        h('div', { class: 'row', style: 'margin:14px 0' }, h('button', { class: 'btn pri', id: 'installBtn', hidden: !deferred || standalone, async onclick() { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; C.route(); } }, 'Jetzt installieren')),
        h('ul', { class: 'steps' }, h('li', h('b', 'Brave / Chrome (Windows, Mac): '), 'Adressleiste → Installieren-Symbol (Monitor mit Pfeil) oder Menü ⋮ → „Speichern und teilen“ → „Seite als App installieren“.'), h('li', h('b', 'iPhone (Safari): '), 'Teilen-Symbol → „Zum Home-Bildschirm“ → „Hinzufügen“. Öffnet dann ohne Browserleiste. (Nur in Safari, nicht im Brave-iOS-Browser.)'), h('li', h('b', 'Android: '), 'Menü ⋮ → „App installieren“.')), ios && !standalone ? h('div', { class: 'note', style: 'margin-top:12px' }, 'Du bist auf dem iPhone: Safari → Teilen → „Zum Home-Bildschirm“.') : null),
      h('div', { class: 'card' }, h('h2', 'Design'), h('p', { class: 'sub' }, 'Hell, Dunkel oder automatisch nach iPhone/Windows-Einstellung. Gilt für die ganze Zentrale.'), h('div', { class: 'row', style: 'margin-top:12px' }, themeSeg())),
      h('div', { class: 'card' }, h('h2', 'Verbindung'), h('div', { class: 'row', style: 'margin:10px 0 14px' }, h('span', 'Backend uniquebaby.de/api'), stat), h('div', { class: 'row' }, demoBtn), h('p', { class: 'sub', style: 'margin-top:12px' }, 'Ohne erreichbare API zeigt das Panel Beispieldaten – deutlich gekennzeichnet als „Demo-Daten“.')),
      h('div', { class: 'card' }, h('h2', 'Eigene Besuche ausblenden'), h('p', { class: 'sub' }, 'Setzt ein Cookie auf .uniquebaby.de nur für dich, damit deine Klicks die Statistik nicht verfälschen. Besucher bekommen nie ein Cookie.'), h('div', { class: 'row', style: 'margin-top:14px' }, selfBtn)),
      h('div', { class: 'card' }, h('h2', 'Tracking für neue Seiten'), h('p', { class: 'sub' }, 'Cookiefrei, ohne IP-Speicherung, respektiert „Do Not Track“. Smart-Link-Seiten bekommen den Zähler automatisch. Für alles andere vor ', h('code', '</body>'), ':'), h('pre', { class: 'code' }, snippet), h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: () => copy(snippet) }, 'Kopieren'))))));
    const g2 = document.querySelector('.wrap .g2'); if (g2) { Z.settingsCards(g2); if (C.accountCards) C.accountCards(g2); }
  }

  /* ================= Demo-Daten (nur wenn API nicht erreichbar) ================= */
  function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function demoApi(a, p) {
    const now = Math.floor(Date.now() / 1000), r = rng(42);
    if (a === 'me') return { ok: true, user: { login: 'demo' } };
    if (a === 'stats') {
      const hourly = p.range === '24h', n = hourly ? 24 : p.range === '30d' ? 30 : 7; const series = [];
      for (let i = n - 1; i >= 0; i--) { const t = hourly ? now - i * 3600 : now - i * 86400; const base = hourly ? 12 + 30 * Math.max(0, Math.sin((new Date(t * 1000).getHours() - 6) / 24 * Math.PI * 2)) : 90 + 70 * r(); const v = Math.round(base * (0.7 + r() * 0.6)); series.push({ t, views: Math.round(v * 2.3), visitors: v }); }
      const sum = k => series.reduce((a, s) => a + s[k], 0);
      return { ok: true, series, hourly, totals: { views: sum('views'), visitors: sum('visitors'), online: 4 }, pages: [['/', 840], ['ubgrade.uniquebaby.de/', 512], ['flow.uniquebaby.de/', 377], ['ubtune.uniquebaby.de/', 290], ['/lab', 221], ['ubopen.uniquebaby.de/', 140], ['/studios', 96]].map(([k, n]) => ({ k, n })), refs: [['direkt', 640], ['instagram.com', 410], ['youtube.com', 260], ['google.com', 180], ['tiktok.com', 120]].map(([k, n]) => ({ k, n })), devices: [{ k: 'mobile', n: 1180 }, { k: 'desktop', n: 720 }, { k: 'tablet', n: 60 }], os: [['iOS', 820], ['Windows', 560], ['Android', 340], ['macOS', 190]].map(([k, n]) => ({ k, n })), browsers: [['Safari', 880], ['Chrome/Brave', 760], ['Firefox', 110], ['Edge', 90]].map(([k, n]) => ({ k, n })), sites: [['uniquebaby.de', 1200, 640], ['ubgrade.uniquebaby.de', 512, 301], ['flow.uniquebaby.de', 377, 220], ['ubtune.uniquebaby.de', 290, 160]].map(([host, views, visitors]) => ({ host, views, visitors })), feed: ['/', '/lab', '/studios', '/merch', '/', '/universum', '/lab', '/'].map((p, i) => ({ t: now - i * 37, h: 'uniquebaby.de', p, r: ['instagram.com', 'direkt', 'youtube.com', 'direkt'][i % 4], d: ['mobile', 'desktop'][i % 2] })) };
    }
    if (a === 'inbox') { const mk = (i, type, name, email, program, system, message, status, extra = {}) => ({ id: '2026113000' + String(i).padStart(4, '0') + '-aaaaaa', type, status, created: new Date(Date.now() - i * 5400000).toISOString(), site: program ? ({ UBGrade: 'ubgrade.uniquebaby.de', flow: 'flow.uniquebaby.de', UBTune: 'ubtune.uniquebaby.de' })[program] || 'uniquebaby.de' : 'uniquebaby.de', program, system, name, email, message, extra, thread: [], note: '' });
      D.demoItems = D.demoItems || [mk(1, 'beta', 'Max Beispiel', 'max@example.com', 'UBGrade', 'Windows', 'Würde das gern in Premiere testen.', 'new'), mk(2, 'auftrag', 'Lena Muster', 'lena@example.com', '', '', 'Wir brauchen ein 30-Sek-Recap-Video für unser Event am 14.12. mit Drohnenaufnahmen.', 'new', { kind: 'Video', budget: '800–1200 €', deadline: '20.12.' }), mk(3, 'kontakt', 'Tom Demo', 'tom@example.com', '', '', 'Habt ihr noch Merch aus Drop 2 auf Lager?', 'new'), mk(4, 'beta', 'Sara Test', 'sara@example.com', 'flow', 'macOS', '', 'accepted'), mk(5, 'auftrag', 'Jonas K.', 'jonas@example.com', '', '', 'Logo + Cover für unsere EP.', 'quote', { kind: 'Grafikdesign', budget: '300 €' })];
      return { ok: true, items: D.demoItems, counts: {} }; }
    if (a === 'item_update') { const it = (D.demoItems || []).find(i => i.id === p.id); if (it) { if (p.status) it.status = p.status; if (p.note != null) it.note = p.note; } return { ok: true, item: it }; }
    if (a === 'item_delete') { D.demoItems = (D.demoItems || []).filter(i => i.id !== p.id); return { ok: true }; }
    if (a === 'send_mail') { const it = (D.demoItems || []).find(i => i.id === p.id); if (it) { it.thread.push({ t: new Date().toISOString(), dir: 'out', subject: p.subject, body: p.body }); if (p.status) it.status = p.status; } return { ok: true, item: it }; }
    if (a === 'social') return { ok: true, youtube: { handle: 'uniquebabygermany', url: 'https://www.youtube.com/@uniquebabygermany', title: 'UNIQUEBABY', subs: 415, views: 52340, videos: 38, source: 'api', configured: true, latest: [], comments: [{ author: '@beispiel', text: 'Der Beat geht richtig hart 🔥', likes: 3, at: new Date(Date.now() - 3600e3).toISOString(), url: 'https://youtube.com' }, { author: '@demo_user', text: 'Wann kommt das Video zu KEEPITCOMIN’?', likes: 1, at: new Date(Date.now() - 8 * 3600e3).toISOString(), url: 'https://youtube.com' }] }, instagram: { user: 'uniquebabygermany', url: 'https://www.instagram.com/uniquebabygermany/', followers: 1280, following: 310, posts: 96, source: 'manual' } };
    if (a === 'health') return { ok: true, sites: Object.keys(SITE_LABELS).filter(k => k !== 'all').map(host => ({ host, https: host !== 'admin.uniquebaby.de', days: 62, ms: 80 + Math.round(r() * 90), code: 200 })) };
    return Z.demo(a, p);
  }

  D.clearTimers = clearTimers; D.every = every;
  const Z = makeZen({ C, D, api, layout, head, ic, bars, fmt, dmyfull, composeModal, TPL, backupPut: C.backupPut });
  return { layout, overview, inbox, social, mail, settings, refreshBadge, clearTimers, D, today: Z.today, work: Z.work, cal: Z.cal, money: Z.money, ideas: Z.ideas };
}
