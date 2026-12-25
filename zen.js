/* UNIQUEBABY Zentrale – Heute, Projekte, Kalender, Geld, Ideen, Mail/Newsletter, Einstellungen */
export function makeZen(X) {
  const { C, D, api, layout, head, ic, bars, fmt, dmyfull, composeModal } = X; const { h, S, toast, modal, copy } = C;
  const Z = {};
  /* ---------- Helfer ---------- */
  const eur = n => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0);
  const num = s => { if (typeof s === 'number') return s; s = String(s || '').trim().replace(/[€\s]/g, ''); if (!s) return 0; if (s.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); const n = parseFloat(s); return isFinite(n) ? n : 0; };
  const pad = n => String(n).padStart(2, '0');
  const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayS = () => dstr(new Date());
  const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const nice = s => { if (!s) return ''; const d = new Date(s.length <= 10 ? s + 'T12:00' : s); return `${WD[d.getDay()]}, ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${s.length > 10 ? ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : ''}`; };
  const dayDiff = s => Math.round((new Date(s.slice(0, 10) + 'T12:00') - new Date(todayS() + 'T12:00')) / 864e5);
  const since = s => { const n = -dayDiff(s); return n <= 0 ? 'heute' : n + ' Tg.'; };
  const rel = s => { const n = dayDiff(s); return n === 0 ? 'heute' : n === 1 ? 'morgen' : n === -1 ? 'gestern' : n > 0 ? `in ${n} Tg.` : `${-n} Tg. überfällig`; };
  const countdown = ms => { if (ms <= 0) return 'jetzt'; const m = Math.floor(ms / 6e4), d = Math.floor(m / 1440), hh = Math.floor(m % 1440 / 60); return d ? `${d} Tg. ${hh} Std.` : hh ? `${hh} Std. ${m % 60} Min.` : `${m} Min.`; };
  const PST = { neu: 'Neu', angebot: 'Angebot', laeuft: 'In Arbeit', abnahme: 'Abnahme', fertig: 'Fertig', archiv: 'Archiv' };
  const confirmDel = t => confirm(t + '\nDas kann nicht rückgängig gemacht werden.');
  const save = async (c, item) => (await api('col_save', { c, item })).item;
  const del = async (c, id) => api('col_del', { c, id });
  const pageBox = (key, title, sub, ...right) => { const box = h('div', { class: 'zen' }); C.mount(layout(key, head(title, sub, ...right), box)); box.append(h('div', { class: 'card sk', style: 'height:240px' })); return box; };
  const chip = (t, cls = '') => h('span', { class: 'chip ' + cls }, t);
  const field = (label, el, cls = '') => h('label', { class: 'fld ' + cls }, h('span', label), el);
  const inp = (type, value = '', ph = '') => { const e = h('input', { type, placeholder: ph }); e.value = value || ''; return e; };
  const area = (value = '', rows = 4, ph = '') => { const e = h('textarea', { rows, placeholder: ph }); e.value = value || ''; return e; };
  const sel = (opts, value) => { const e = h('select', {}, opts.map(([v, t]) => h('option', { value: v }, t))); e.value = value; return e; };
  const gcalDate = s => { const d = new Date(s.length <= 10 ? s + 'T12:00' : s); return s.length <= 10 ? s.replace(/-/g, '') : d.toISOString().replace(/[-:]|\.\d{3}/g, ''); };
  const gcalUrl = e => { const st = e.start, en = e.end || (st.length <= 10 ? '' : new Date(new Date(st).getTime() + 36e5).toISOString()); const dates = st.length <= 10 ? gcalDate(st) + '/' + gcalDate(new Date(new Date(st + 'T12:00').getTime() + 864e5).toISOString().slice(0, 10)) : gcalDate(st) + '/' + gcalDate(en); return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title || 'Termin') + '&dates=' + dates + '&location=' + encodeURIComponent(e.place || '') + '&details=' + encodeURIComponent(e.note || ''); };
  const toLocalInput = s => (s || '').slice(0, 16);

  /* ---------- Bild/Beleg-Upload (Handy-Fotos werden vorher verkleinert) ---------- */
  async function shrink(file, max = 1600) {
    if (file.type === 'application/pdf') { if (file.size > 5e6) throw new Error('PDF zu groß (max. 5 MB).'); return { mime: file.type, data: await b64(file) }; }
    const bmp = await createImageBitmap(file).catch(() => null); if (!bmp) throw new Error('Bild konnte nicht gelesen werden – bitte als JPG/PNG.');
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)); const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height); const url = cv.toDataURL('image/jpeg', .82); return { mime: 'image/jpeg', data: url.split(',')[1] };
  }
  const b64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(f); });
  async function uploadFile(file) { const s = await shrink(file); return api('upload', s); }
  const filePick = (label, onFile, multiple = false) => {
    const i = h('input', { type: 'file', accept: 'image/*,application/pdf', hidden: true, multiple });
    const b = h('button', { class: 'btn sm', type: 'button', onclick: () => i.click() }, label);
    i.onchange = async () => { b.disabled = true; try { for (const f of i.files) await onFile(await uploadFile(f)); } catch (e) { toast(e.message); } b.disabled = false; i.value = ''; };
    return h('span', {}, b, i);
  };

  /* ---------- Absender-Name + KI-Buttons (für alle Mails) ---------- */
  const NAMES_KEY = 'ubadm.names', SEND_KEY = 'ubadm.sendname';
  const knownNames = () => { let l = []; try { l = JSON.parse(localStorage.getItem(NAMES_KEY) || '[]'); } catch (e) { } return [...new Set([S.user.name, ...l, 'UNIQUEBABY Support'].filter(Boolean))]; };
  Z.nameField = (from = 'support@uniquebaby.de') => {
    let v = S.user.name; try { v = localStorage.getItem(SEND_KEY) || S.user.name; } catch (e) { }
    const dl = 'nm' + Math.random().toString(36).slice(2, 7); const i = h('input', { type: 'text', value: v, list: dl, placeholder: 'Dein Name' });
    const el = h('label', { class: 'fld' }, h('span', 'Absender-Name (kommt in die Signatur)'), i, h('datalist', { id: dl }, knownNames().map(n => h('option', { value: n }))),
      h('div', { class: 'note' }, 'Die Mail geht immer von ', h('b', from), ' – mit deinem Namen in Signatur' + (from.startsWith('support') ? ' & Absender' : '') + '.'));
    return { el, get: () => i.value.trim() || S.user.name, remember() { try { localStorage.setItem(SEND_KEY, i.value.trim()); const l = knownNames().filter(n => n !== S.user.name && n !== 'UNIQUEBABY Support'); if (i.value.trim() && !knownNames().includes(i.value.trim())) l.push(i.value.trim()); localStorage.setItem(NAMES_KEY, JSON.stringify(l.slice(-8))); } catch (e) { } } };
  };
  const parseAI = t => { t = String(t || '').trim(); const m = t.match(/BETREFF\s*:\s*(.+?)\s*\n+\s*-{3,}\s*\n([\s\S]+)/i); if (m) return { subject: m[1].trim().replace(/^\*+|\*+$/g, ''), body: m[2].trim() }; return null; };
  let aiPending = null;
  addEventListener('focus', async () => {
    if (!aiPending || !aiPending.box.isConnected) return; try { const t = await navigator.clipboard.readText(); const r = parseAI(t); if (r) { aiPending.apply(r); aiPending = null; toast('KI-Mail eingefügt ✨'); } } catch (e) { }
  });
  Z.aiBox = ({ kind = 'mail', ctx = () => '', apply }) => {
    const brief = area('', 2, 'Worum geht’s? z. B. „Beta-Zusage, locker, Download-Link kommt gleich“ …');
    const prompt = () => `Schreibe eine ${kind === 'news' ? 'Newsletter-Mail an alle Abonnenten' : 'E-Mail'} für UNIQUEBABY (Musik- & Tool-Marke von Gelo „unique“ aus Pforzheim: UBGrade, UBFlow, UBvfx, UBDrip, UBTune, UBMaster …).\nAbsender: ${X.senderName()}.\n${ctx() ? 'Kontext: ' + ctx() + '\n' : ''}Auftrag: ${brief.value.trim() || 'Schlage einen passenden Text vor.'}\n\nStil: locker, persönlich, du-Form, kurz und klar, deutsch, keine Floskeln. Keine Signatur und keinen Namen unter den Gruß setzen (Signatur wird automatisch angehängt).\nAntworte NUR in genau diesem Format, ohne Erklärung davor oder danach:\nBETREFF: <Betreff>\n---\n<Mailtext>`;
    const box = h('div', { class: 'aibox' });
    const go = base => { const p = prompt(); aiPending = { box, apply }; window.open(base + encodeURIComponent(p), '_blank', 'noopener'); toast('Antwort kopieren → zurück hierher: wird automatisch eingefügt'); };
    const paste = async () => { try { const t = await navigator.clipboard.readText(); const r = parseAI(t); if (r) { apply(r); toast('Eingefügt ✨'); } else if (t.trim()) { apply({ subject: '', body: t.trim() }); toast('Als Text eingefügt'); } else toast('Zwischenablage ist leer'); } catch (e) { toast('Einfügen nicht erlaubt – bitte von Hand einfügen'); } };
    box.append(h('div', { class: 'aihead' }, h('b', '✨ Mit KI schreiben'), h('small', 'Claude/ChatGPT öffnen sich mit fertigem Prompt – Antwort kopieren, hier einfügen.')), brief,
      h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;margin-top:8px' },
        h('button', { class: 'btn sm', type: 'button', onclick: () => go('https://claude.ai/new?q=') }, 'Mit Claude schreiben'),
        h('button', { class: 'btn sm', type: 'button', onclick: () => go('https://chatgpt.com/?q=') }, 'Mit ChatGPT schreiben'),
        h('button', { class: 'btn sm ghost', type: 'button', onclick: paste }, '📋 Antwort einfügen')));
    return box;
  };
  X.senderName = () => { try { return localStorage.getItem(SEND_KEY) || S.user.name; } catch (e) { return S.user.name; } };

  /* ================= HEUTE ================= */
  Z.today = async function () {
    D.clearTimers(); const box = pageBox('h', '…', '…'); let B;
    const load = async () => { B = await api('bundle'); paint(); };
    function paint() {
      const hr = new Date().getHours(); const hello = hr < 5 ? 'Nachtschicht' : hr < 11 ? 'Guten Morgen' : hr < 18 ? 'Hey' : 'Guten Abend';
      const now = Date.now(); const evs = (B.events || []).filter(e => e.start && new Date(e.start).getTime() >= now - 36e5).sort((a, b) => a.start.localeCompare(b.start));
      const nextEv = evs[0]; const todos = (B.todos || []).filter(t => !t.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
      const act = (B.projects || []).filter(p => !['fertig', 'archiv'].includes(p.status)).sort((a, b) => (a.deadline || '9').localeCompare(b.deadline || '9'));
      const over = todos.filter(t => t.due && dayDiff(t.due) < 0).length;
      document.querySelector('.head h1').textContent = `${hello}, ${S.user.name.split(' ')[0]}.`; document.querySelector('.head .sub').textContent = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) + ' – das steht heute an.';
      const rl = B.release && B.release.date ? B.release : null; const rd = rl ? dayDiff(rl.date) : null;
      const cd = h('b', { class: 'num' }, nextEv ? countdown(new Date(nextEv.start).getTime() - now) : '–'); if (nextEv) { D.timers.push(setInterval(() => { cd.textContent = countdown(new Date(nextEv.start).getTime() - Date.now()); }, 30000)); }
      const kp = [
        h('a', { class: 'card kpi', href: '#/cal' }, h('span', { class: 'kl' }, 'Nächster Termin'), cd, h('small', nextEv ? nextEv.title + ' · ' + nice(nextEv.start) : 'Nichts eingetragen')),
        h('a', { class: 'card kpi', href: '#/settings' }, h('span', { class: 'kl' }, rl ? (rl.label || 'Release') : 'Release'), h('b', { class: 'num' }, rl ? (rd > 0 ? rd + ' Tg.' : rd === 0 ? 'HEUTE' : 'live') : '–'), h('small', rl ? nice(rl.date) : 'Datum in Einstellungen setzen')),
        h('a', { class: 'card kpi', href: '#/inbox' }, h('span', { class: 'kl' }, 'Neue Anfragen'), h('b', { class: 'num' }, String(B.inbox_new || 0)), h('small', B.inbox_new ? 'warten auf dich' : 'alles beantwortet 🤝')),
        h('div', { class: 'card kpi' }, h('span', { class: 'kl' }, 'Zu klären'), h('b', { class: 'num' }, String(todos.length)), h('small', over ? over + ' überfällig' : 'nichts überfällig'))
      ];
      // To-do
      const tin = inp('text', '', 'Was muss noch geklärt / zugesagt werden?'), tdate = inp('date');
      const add = async e => { e.preventDefault(); const t = tin.value.trim(); if (!t) return; try { const it = await save('todos', { text: t, due: tdate.value || '' }); B.todos.unshift(it); tin.value = tdate.value = ''; paint(); } catch (x) { toast(x.message); } };
      const tl = h('div', { class: 'card' }, h('div', { class: 'row' }, h('h2', 'Zu klären'), h('div', { class: 'sp' }), h('small', { class: 'mu' }, 'abhaken = weg')),
        h('form', { class: 'qadd', onsubmit: add }, tin, tdate, h('button', { class: 'btn pri sm', type: 'submit' }, '+')),
        todos.length ? h('ul', { class: 'todos' }, todos.slice(0, 12).map(t => { const li = h('li', {}, h('button', { class: 'tick', 'aria-label': 'erledigt', onclick: async () => { li.classList.add('gone'); try { await save('todos', { id: t.id, done: true }); t.done = true; setTimeout(paint, 280); } catch (x) { li.classList.remove('gone'); toast(x.message); } } }), h('span', t.text), t.due ? h('small', { class: dayDiff(t.due) < 0 ? 'bad' : dayDiff(t.due) === 0 ? 'warn' : '' }, rel(t.due)) : null); return li; })) : h('p', { class: 'empty' }, 'Leer. So muss das aussehen. 🤝'));
      // Termine
      const soon = evs.filter(e => dayDiff(e.start) <= 7).slice(0, 5);
      const el = h('div', { class: 'card' }, h('div', { class: 'row' }, h('h2', 'Nächste Termine'), h('div', { class: 'sp' }), h('a', { class: 'btn sm', href: '#/cal' }, 'Kalender')),
        soon.length ? h('ul', { class: 'mini' }, soon.map(e => h('li', {}, h('a', { href: '#/cal' }, chip(rel(e.start)), h('b', e.title), h('small', nice(e.start) + (e.place ? ' · ' + e.place : '')))))) : h('p', { class: 'empty' }, 'Die nächsten 7 Tage sind frei.'));
      // Projekte
      const pl = h('div', { class: 'card span2' }, h('div', { class: 'row' }, h('h2', 'Läuft gerade'), h('div', { class: 'sp' }), h('a', { class: 'btn sm', href: '#/work' }, 'Alle Projekte')),
        act.length ? h('div', { class: 'pgrid' }, act.slice(0, 6).map(p => projCard(p))) : h('p', { class: 'empty' }, 'Kein aktives Projekt – lege eins an oder übernimm eine Anfrage aus der Inbox.'));
      const nl = h('div', { class: 'card' }, h('div', { class: 'row' }, h('h2', 'Wartet in der Inbox'), h('div', { class: 'sp' }), h('a', { class: 'btn sm', href: '#/inbox' }, 'Zur Inbox')),
        (B.inbox || []).length ? h('ul', { class: 'mini' }, B.inbox.map(i => h('li', {}, h('a', { href: '#/inbox/' + i.id }, chip(i.type === 'auftrag' ? 'Auftrag' : i.type === 'beta' ? 'Beta' : 'Kontakt', 't-' + i.type), h('b', i.name || i.email), h('small', (i.program || i.site) + ' · vor ' + C.ago(i.created)))))) : h('p', { class: 'empty' }, 'Nichts Neues – gut für dich.'));
      const q = h('form', { class: 'card qadd idea', onsubmit: async e => { e.preventDefault(); const t = qi.value.trim(); if (!t) return; try { await save('ideas', { text: t, tag: '' }); qi.value = ''; toast('In der Ideen-Inbox 💡'); } catch (x) { toast(x.message); } } }, h('b', '💡'));
      const qi = inp('text', '', 'Schnelle Idee festhalten … (Mikro-Taste auf der iPhone-Tastatur = diktieren)'); q.append(qi, h('button', { class: 'btn pri sm', type: 'submit' }, 'Merken'));
      box.replaceChildren(h('div', { class: 'kpis' }, kp), q, h('div', { class: 'g2' }, tl, el, nl, pl));
    }
    await load(); D.every(() => { if (location.hash.replace(/^#\/?/, '') === '') load().catch(() => { }); }, 45000);
    Z.autoBackup();
  };
  function projCard(p, onclick) {
    const tasks = p.tasks || []; const dn = tasks.filter(t => t.done).length;
    return h('a', { class: 'pc', href: '#/work/' + p.id, onclick: onclick }, h('div', { class: 'r1' }, h('b', p.title || 'Ohne Titel'), chip(PST[p.status] || p.status, 'ps-' + p.status)),
      h('small', [p.customer, p.kind === 'auftrag' && p.price ? eur(num(p.price)) : null].filter(Boolean).join(' · ') || (p.kind === 'auftrag' ? 'Auftrag' : 'Projekt')),
      tasks.length ? h('div', { class: 'pbar' }, h('i', { style: `width:${dn / tasks.length * 100}%` })) : null,
      h('div', { class: 'r2' }, p.deadline ? h('small', { class: p.status !== 'fertig' && dayDiff(p.deadline) < 0 ? 'bad' : '' }, '⏰ ' + rel(p.deadline)) : h('small', ''), tasks.length ? h('small', `${dn}/${tasks.length} Aufgaben`) : null,
        p.wishes && p.wishes.length ? h('small', '✉︎ ' + p.wishes.length) : null, p.approved ? h('small', { class: 'ok' }, '✓ freigegeben') : null));
  }

  /* ================= PROJEKTE / AUFTRÄGE ================= */
  Z.work = async function (id) {
    D.clearTimers(); const F = { f: 'aktiv' }; try { F.f = sessionStorage.getItem('ubadm.wf') || 'aktiv'; } catch (e) { }
    const nb = h('button', { class: 'btn pri sm', onclick: () => projectModal({}) }, '+ Neu');
    const box = pageBox('w', 'Projekte & Aufträge', 'Aufgaben, Notizen, Links, Status – und pro Auftrag eine Kundenseite.', nb); let rows = [];
    const draw = () => {
      const vis = rows.filter(p => F.f === 'alle' || (F.f === 'aktiv' ? !['fertig', 'archiv'].includes(p.status) : ['fertig', 'archiv'].includes(p.status)));
      const sum = rows.filter(p => p.kind === 'auftrag' && !['fertig', 'archiv'].includes(p.status)).reduce((a, p) => a + num(p.price), 0);
      box.replaceChildren(h('div', { class: 'row', style: 'margin-bottom:14px;gap:10px;flex-wrap:wrap' }, h('div', { class: 'seg' }, [['aktiv', 'Aktiv'], ['fertig', 'Fertig'], ['alle', 'Alle']].map(([v, t]) => h('button', { class: F.f === v ? 'on' : '', onclick() { F.f = v; try { sessionStorage.setItem('ubadm.wf', v); } catch (e) { } draw(); } }, t))), h('div', { class: 'sp' }), sum ? h('small', { class: 'mu' }, 'Offene Auftragssumme: ', h('b', eur(sum))) : null),
        vis.length ? h('div', { class: 'pgrid big' }, vis.map(p => projCard(p, e => { e.preventDefault(); projectModal(p); }))) : h('div', { class: 'card' }, h('p', { class: 'empty' }, 'Noch nichts hier. Mit „+ Neu“ legst du ein Projekt an – oder in der Inbox „→ Auftrag anlegen“.')));
    };
    rows = (await api('col_list', { c: 'projects' })).rows; rows.sort((a, b) => (b.updated || '').localeCompare(a.updated || '')); draw();
    const reload = async () => { rows = (await api('col_list', { c: 'projects' })).rows; rows.sort((a, b) => (b.updated || '').localeCompare(a.updated || '')); draw(); };
    Z._workReload = reload; if (id) { const p = rows.find(x => x.id === id); if (p) { history.replaceState(null, '', '#/work'); projectModal(p); } }
  };
  function projectModal(p) {
    const isNew = !p.id; p = JSON.parse(JSON.stringify(p)); p.tasks = p.tasks || []; p.links = p.links || [];
    const f = { title: inp('text', p.title, 'z. B. Musikvideo für …'), kind: sel([['projekt', 'Projekt'], ['auftrag', 'Auftrag (Kunde)']], p.kind || 'projekt'), status: sel(Object.entries(PST), p.status || 'neu'),
      customer: inp('text', p.customer), email: inp('email', p.email), price: inp('text', p.price, '1.200 €'), deadline: inp('date', p.deadline), notes: area(p.notes, 5, 'Interne Notizen …'), videoUrl: inp('url', p.videoUrl, 'https://… Video-Link zur Freigabe'), clientNote: area(p.clientNote, 3, 'Nachricht, die der Kunde auf seiner Seite sieht …') };
    const tl = h('div', { class: 'tasks' }), ti = inp('text', '', 'Neue Aufgabe + Enter');
    const drawT = () => tl.replaceChildren(...p.tasks.map((t, i) => h('div', { class: 'trow' }, h('input', { type: 'checkbox', checked: !!t.done, onchange: e => t.done = e.target.checked }), (() => { const x = inp('text', t.t); x.oninput = () => t.t = x.value; return x; })(), h('button', { class: 'lnk', type: 'button', onclick: () => { p.tasks.splice(i, 1); drawT(); } }, '✕'))));
    ti.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (ti.value.trim()) { p.tasks.push({ id: Math.random().toString(36).slice(2, 8), t: ti.value.trim(), done: false }); ti.value = ''; drawT(); } } }; drawT();
    const ll = h('div', { class: 'tasks' }), lt = inp('text', '', 'Titel'), lu = inp('url', '', 'https://…');
    const drawL = () => ll.replaceChildren(...p.links.map((l, i) => h('div', { class: 'trow' }, h('a', { href: l.u, target: '_blank', rel: 'noopener' }, l.t || l.u), h('button', { class: 'lnk', type: 'button', onclick: () => { p.links.splice(i, 1); drawL(); } }, '✕')))); drawL();
    const addL = h('button', { class: 'btn sm', type: 'button', onclick: () => { if (lu.value.trim()) { p.links.push({ t: lt.value.trim(), u: lu.value.trim() }); lt.value = lu.value = ''; drawL(); } } }, 'Link hinzufügen');
    const url = p.token ? 'https://uniquebaby.de/api/kunde.php?t=' + p.token : '';
    const cust = p.id ? h('div', { class: 'card inner' }, h('b', 'Kundenseite'), h('p', { class: 'sub' }, 'Status, Video-Link zur Freigabe und Wunschfeld – der Kunde braucht keinen Login.'), h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
      h('a', { class: 'btn sm', href: url, target: '_blank', rel: 'noopener' }, 'Öffnen'), h('button', { class: 'btn sm', type: 'button', onclick: () => copy(url) }, 'Link kopieren'),
      h('button', { class: 'btn sm', type: 'button', onclick: () => composeModal({ to: f.email.value, item: null, tpl: { subject: `Deine Projektseite: ${f.title.value}`, body: `Hey${f.customer.value ? ' ' + f.customer.value.split(' ')[0] : ''},\n\nhier siehst du jederzeit den Stand zu deinem Projekt, kannst das Video freigeben und Wünsche hinterlassen:\n\n${url}\n\nMelde dich, wenn etwas unklar ist!\n` } }) }, 'Per Mail senden')),
      p.approved ? h('p', { class: 'ok', style: 'margin-top:10px' }, '✓ Freigegeben am ' + new Date(p.approved).toLocaleDateString('de-DE')) : null,
      (p.wishes || []).length ? h('div', { style: 'margin-top:12px' }, h('b', 'Wünsche vom Kunden'), (p.wishes || []).map(w => h('div', { class: 'wish' }, h('small', dmyfull(w.t)), h('p', w.text)))) : null) : null;
    const body = h('div', { class: 'pform' }, field('Titel', f.title), h('div', { class: 'two3' }, field('Art', f.kind), field('Status', f.status), field('Deadline', f.deadline)),
      h('div', { class: 'two3' }, field('Kunde', f.customer), field('E-Mail', f.email), field('Preis', f.price)), field('Notizen (intern)', f.notes),
      h('div', { class: 'fld' }, h('span', 'Aufgaben'), tl, ti), h('div', { class: 'fld' }, h('span', 'Links'), ll, h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, lt, lu, addL)),
      field('Video-Link zur Freigabe (Kundenseite)', f.videoUrl), field('Nachricht an den Kunden (Kundenseite)', f.clientNote), cust);
    const gather = () => ({ id: p.id, title: f.title.value.trim() || 'Ohne Titel', kind: f.kind.value, status: f.status.value, customer: f.customer.value.trim(), email: f.email.value.trim(), price: f.price.value.trim(), deadline: f.deadline.value, notes: f.notes.value, videoUrl: f.videoUrl.value.trim(), clientNote: f.clientNote.value, tasks: p.tasks, links: p.links });
    const sv = h('button', { class: 'btn pri', onclick: async () => { sv.disabled = true; try { await save('projects', gather()); m.close(); toast('Gespeichert'); if (location.hash.startsWith('#/work')) Z.work(); else if (location.hash.replace(/^#\/?/, '') === '') Z.today(); } catch (e) { sv.disabled = false; toast(e.message); } } }, 'Speichern');
    const acts = [h('button', { class: 'btn', onclick: () => m.close() }, 'Schließen'), sv]; if (!isNew) acts.unshift(h('button', { class: 'btn bad sm', onclick: async () => { if (!confirmDel(`„${p.title}“ löschen?`)) return; try { await del('projects', p.id); m.close(); toast('Gelöscht'); Z.work(); } catch (e) { toast(e.message); } } }, 'Löschen'));
    const m = modal(isNew ? 'Neues Projekt' : p.title, body, acts); m.classList.add('wide'); return m;
  }
  Z.convertInbox = async id => { try { const r = await api('convert_inbox', { id }); toast(r.existing ? 'Gibt es schon als Projekt' : 'Projekt angelegt ✓'); location.hash = '#/work/' + r.item.id; } catch (e) { toast(e.message); } };

  /* ================= KALENDER ================= */
  Z.cal = async function () {
    D.clearTimers(); let B, month = new Date(); month.setDate(1); let selDay = todayS();
    const nb = h('button', { class: 'btn pri sm', onclick: () => eventModal({ start: selDay + 'T18:00' }) }, '+ Termin');
    const box = pageBox('c', 'Kalender', 'Termine, Deadlines und Fälliges an einem Ort – als Abo auch im iPhone-Kalender.', nb);
    const all = () => {
      const L = []; (B.events || []).forEach(e => e.start && L.push({ d: e.start, t: e.title, sub: e.place, kind: 'ev', src: e }));
      (B.projects || []).forEach(p => p.deadline && !['fertig', 'archiv'].includes(p.status) && L.push({ d: p.deadline, t: '⏰ ' + p.title, sub: p.customer || 'Deadline', kind: 'pj', src: p }));
      (B.todos || []).forEach(t => t.due && !t.done && L.push({ d: t.due, t: '☐ ' + t.text, sub: 'To-do', kind: 'td', src: t }));
      if (B.release && B.release.date) L.push({ d: B.release.date, t: '🚀 ' + (B.release.label || 'Release'), sub: 'Release', kind: 'rl' });
      return L.sort((a, b) => a.d.localeCompare(b.d));
    };
    function paint() {
      const L = all(); const y = month.getFullYear(), mo = month.getMonth(); const first = new Date(y, mo, 1); const startOff = (first.getDay() + 6) % 7; const dim = new Date(y, mo + 1, 0).getDate();
      const cells = []; for (let i = 0; i < startOff; i++) cells.push(h('i', { class: 'x' }));
      for (let d = 1; d <= dim; d++) { const s = `${y}-${pad(mo + 1)}-${pad(d)}`; const n = L.filter(x => x.d.slice(0, 10) === s).length; cells.push(h('button', { class: (s === todayS() ? 'td ' : '') + (s === selDay ? 'sel' : ''), onclick() { selDay = s; paint(); } }, String(d), n ? h('em', {}, '•'.repeat(Math.min(n, 3))) : null)); }
      const grid = h('div', { class: 'card' }, h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick() { month = new Date(y, mo - 1, 1); paint(); } }, '‹'), h('h2', { style: 'flex:1;text-align:center' }, month.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })), h('button', { class: 'btn sm', onclick() { month = new Date(y, mo + 1, 1); paint(); } }, '›')),
        h('div', { class: 'mgrid' }, ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(x => h('b', x)), cells));
      const dayL = L.filter(x => x.d.slice(0, 10) === selDay);
      const dayCard = h('div', { class: 'card' }, h('h2', nice(selDay)), dayL.length ? h('ul', { class: 'mini' }, dayL.map(x => h('li', {}, h('a', { href: '#', onclick: e => { e.preventDefault(); if (x.kind === 'ev') eventModal(x.src); else if (x.kind === 'pj') location.hash = '#/work/' + x.src.id; else if (x.kind === 'td') location.hash = '#/'; } }, chip(x.d.length > 10 ? x.d.slice(11, 16) : 'ganztägig'), h('b', x.t), h('small', x.sub || ''))))) : h('p', { class: 'empty' }, 'Nichts an diesem Tag.'));
      const up = L.filter(x => dayDiff(x.d) >= 0 && dayDiff(x.d) <= 60).slice(0, 14);
      const upCard = h('div', { class: 'card' }, h('h2', 'Als Nächstes'), up.length ? h('ul', { class: 'mini' }, up.map(x => h('li', {}, h('a', { href: '#', onclick: e => { e.preventDefault(); selDay = x.d.slice(0, 10); month = new Date(selDay + 'T12:00'); month.setDate(1); paint(); } }, chip(rel(x.d)), h('b', x.t), h('small', nice(x.d)))))) : h('p', { class: 'empty' }, 'Die nächsten 60 Tage sind leer.'));
      const sub = h('div', { class: 'card span2' }, h('h2', 'Im iPhone-Kalender abonnieren'), h('p', { class: 'sub' }, 'Termine, Projekt-Deadlines, fällige To-dos und das Release-Datum erscheinen automatisch in der Kalender-App (aktualisiert sich stündlich).'), h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' }, h('button', { class: 'btn pri sm', onclick: async () => { const s = (await api('settings_get')).settings; copy(s.ics_url.replace('https://', 'webcal://')); } }, 'Abo-Link kopieren'), h('button', { class: 'btn sm', onclick: async () => { const s = (await api('settings_get')).settings; window.open('https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(s.ics_url.replace('https://', 'webcal://')), '_blank', 'noopener'); } }, 'Zu Google Kalender hinzufügen'), h('a', { class: 'btn sm', href: '#/settings' }, 'Mehr in Einstellungen')),
        h('ol', { class: 'steps' }, h('li', 'iPhone: Einstellungen → Kalender → Accounts → Account hinzufügen → Andere → Kalenderabo hinzufügen.'), h('li', 'Link einfügen (webcal://…) → Sichern. Fertig.'), h('li', 'Google Kalender: Button „Zu Google Kalender hinzufügen“ (oder in Google „Weitere Kalender → Per URL“). Google aktualisiert Abos nur alle paar Stunden – für einen einzelnen Termin sofort: Termin öffnen → „In Google Kalender“.')));
      box.replaceChildren(h('div', { class: 'g2' }, grid, h('div', { class: 'stackc' }, dayCard, upCard), sub));
    }
    B = await api('bundle'); paint(); Z._calReload = async () => { B = await api('bundle'); paint(); };
  };
  function eventModal(e) {
    const isNew = !e.id; const f = { title: inp('text', e.title, 'Dreh, Call, Release …'), start: inp('datetime-local', toLocalInput(e.start)), end: inp('datetime-local', toLocalInput(e.end)), place: inp('text', e.place, 'Ort'), note: area(e.note, 3, 'Notiz') };
    const sv = h('button', { class: 'btn pri', async onclick() { if (!f.title.value.trim() || !f.start.value) return toast('Titel und Start fehlen.'); sv.disabled = true; try { await save('events', { id: e.id, title: f.title.value.trim(), start: f.start.value, end: f.end.value, place: f.place.value.trim(), note: f.note.value }); m.close(); toast('Gespeichert'); Z.cal(); } catch (x) { sv.disabled = false; toast(x.message); } } }, 'Speichern');
    const acts = [h('button', { class: 'btn', onclick: () => m.close() }, 'Abbrechen'), sv]; if (!isNew) { acts.unshift(h('button', { class: 'btn sm', onclick: () => window.open(gcalUrl(e), '_blank', 'noopener') }, 'In Google Kalender')); acts.unshift(h('button', { class: 'btn bad sm', async onclick() { if (!confirmDel('Termin löschen?')) return; await del('events', e.id); m.close(); Z.cal(); } }, 'Löschen')); }
    const m = modal(isNew ? 'Neuer Termin' : 'Termin', h('div', {}, field('Titel', f.title), h('div', { class: 'two3' }, field('Start', f.start), field('Ende (optional)', f.end), field('Ort', f.place)), field('Notiz', f.note)), acts); return m;
  }

  /* ================= GELD ================= */
  Z.money = async function () {
    D.clearTimers(); const F = { tab: 'belege', year: String(new Date().getFullYear()) }; try { F.tab = sessionStorage.getItem('ubadm.mt') || 'belege'; } catch (e) { }
    const nb = h('button', { class: 'btn pri sm', onclick: () => moneyModal({}) }, '+ Beleg');
    const box = pageBox('g', 'Geld', 'Einnahmen, Ausgaben, Belegfotos – nur UNIQUEBABY.', nb); let M = [];
    const draw = () => { box.replaceChildren(belege()); };
    const belege = () => {
      const years = [...new Set(M.map(x => (x.date || '').slice(0, 4)).concat(F.year))].filter(Boolean).sort().reverse(); const ys = M.filter(x => (x.date || '').startsWith(F.year)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      const inc = ys.filter(x => x.kind === 'in').reduce((a, x) => a + num(x.amount), 0), out = ys.filter(x => x.kind === 'out').reduce((a, x) => a + num(x.amount), 0);
      const ysel = sel(years.map(y => [y, y]), F.year); ysel.onchange = () => { F.year = ysel.value; draw(); };
      const csv = h('button', { class: 'btn sm', onclick: () => exportCsv(ys) }, 'CSV exportieren');
      return h('div', {}, h('div', { class: 'kpis' }, h('div', { class: 'card kpi' }, h('span', { class: 'kl' }, 'Einnahmen ' + F.year), h('b', { class: 'num ok' }, eur(inc))), h('div', { class: 'card kpi' }, h('span', { class: 'kl' }, 'Ausgaben ' + F.year), h('b', { class: 'num' }, eur(out))), h('div', { class: 'card kpi' }, h('span', { class: 'kl' }, 'Saldo'), h('b', { class: 'num ' + (inc - out < 0 ? 'bad' : '') }, eur(inc - out)))),
        h('div', { class: 'card' }, h('div', { class: 'row' }, h('h2', 'Belege'), h('div', { class: 'sp' }), ysel, csv),
          ys.length ? h('ul', { class: 'mrows' }, ys.map(x => h('li', { onclick: () => moneyModal(x) }, h('span', { class: 'md' }, nice(x.date).replace(/^.*?, /, '')), h('div', {}, h('b', x.title), h('small', x.cat || '')), x.receiptUrl ? h('a', { class: 'rcp', href: x.receiptUrl, target: '_blank', rel: 'noopener', onclick: e => e.stopPropagation(), title: 'Beleg ansehen' }, x.receiptUrl.includes('.pdf') || /\.pdf/.test(x.receipt || '') ? 'PDF' : h('img', { src: x.receiptUrl, alt: '' })) : h('span'), h('b', { class: x.kind === 'in' ? 'ok' : '' }, (x.kind === 'in' ? '+' : '−') + eur(num(x.amount)))))) : h('p', { class: 'empty' }, 'Noch keine Einträge für ' + F.year + '. Beleg-Foto direkt mit dem iPhone machen: „+ Beleg“ → Foto.')));
    };
    const exportCsv = rows => { const q = s => '"' + String(s ?? '').replace(/"/g, '""') + '"'; const lines = [['Datum', 'Art', 'Titel', 'Kategorie', 'Betrag (EUR)', 'Beleg'].map(q).join(';')]; rows.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach(x => lines.push([x.date, x.kind === 'in' ? 'Einnahme' : 'Ausgabe', x.title, x.cat || '', String(num(x.amount)).replace('.', ','), x.receiptUrl || ''].map(q).join(';'))); const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }); const a = h('a', { href: URL.createObjectURL(blob), download: `uniquebaby-geld-${F.year}.csv` }); document.body.append(a); a.click(); a.remove(); };
    const load = async () => { M = (await api('col_list', { c: 'money' })).rows; draw(); };
    await load(); Z._moneyReload = load;
    function moneyModal(x) {
      const isNew = !x.id; const f = { kind: sel([['out', 'Ausgabe'], ['in', 'Einnahme']], x.kind || 'out'), date: inp('date', x.date || todayS()), title: inp('text', x.title, 'z. B. Kamera-Akku, Rechnung Lena …'), amount: inp('text', x.amount, '49,90'), cat: inp('text', x.cat, 'Material, Software, Fahrt …') };
      let receipt = x.receipt || '', rUrl = x.receiptUrl || ''; const prev = h('div', { class: 'rprev' }); const drawR = () => prev.replaceChildren(rUrl ? h('a', { href: rUrl, target: '_blank', rel: 'noopener' }, /\.pdf/.test(receipt) ? 'PDF ansehen' : h('img', { src: rUrl, alt: '' })) : h('small', { class: 'mu' }, 'Noch kein Beleg')); drawR();
      const dl = h('datalist', { id: 'cats' }, ['Material', 'Software', 'Fahrt', 'Equipment', 'Marketing', 'Gebühren', 'Auftrag', 'Musik'].map(c => h('option', { value: c }))); f.cat.setAttribute('list', 'cats');
      const sv = h('button', { class: 'btn pri', async onclick() { if (!f.title.value.trim() || !f.date.value) return toast('Titel und Datum fehlen.'); sv.disabled = true; try { await save('money', { id: x.id, kind: f.kind.value, date: f.date.value, title: f.title.value.trim(), amount: String(num(f.amount.value)), cat: f.cat.value.trim(), receipt }); m.close(); toast('Gespeichert'); load(); } catch (e) { sv.disabled = false; toast(e.message); } } }, 'Speichern');
      const acts = [h('button', { class: 'btn', onclick: () => m.close() }, 'Abbrechen'), sv]; if (!isNew) acts.unshift(h('button', { class: 'btn bad sm', async onclick() { if (!confirmDel('Eintrag löschen?')) return; await del('money', x.id); m.close(); load(); } }, 'Löschen'));
      const m = modal(isNew ? 'Neuer Beleg' : 'Beleg', h('div', {}, h('div', { class: 'two3' }, field('Art', f.kind), field('Datum', f.date), field('Betrag (€)', f.amount)), field('Titel', f.title), field('Kategorie', f.cat), dl, h('div', { class: 'fld' }, h('span', 'Beleg (Foto oder PDF)'), prev, filePick('📷 Foto / Datei wählen', r => { receipt = r.f; rUrl = r.url; drawR(); toast('Beleg hochgeladen'); }))), acts); return m;
    }
  };

  /* ================= IDEEN ================= */
  Z.ideas = async function () {
    D.clearTimers(); const box = pageBox('e', 'Ideen-Inbox', 'Text, Links, Fotos – alles rein, später sortieren. Diktieren geht mit der Mikro-Taste der iPhone-Tastatur.'); let rows = []; const F = { q: '', done: false }; let pending = [];
    const draw = () => {
      const txt = area('', 3, 'Was geht dir durch den Kopf? …'), link = inp('url', '', 'Link (optional)'); const thumbs = h('div', { class: 'thumbs' });
      const dT = () => thumbs.replaceChildren(...pending.map((p, i) => h('span', { class: 'th' }, h('img', { src: p.url, alt: '' }), h('button', { type: 'button', onclick: () => { pending.splice(i, 1); dT(); } }, '✕')))); dT();
      const add = h('button', { class: 'btn pri', onclick: async () => { if (!txt.value.trim() && !link.value.trim() && !pending.length) return; add.disabled = true; try { const it = await save('ideas', { text: txt.value.trim(), link: link.value.trim(), imgs: pending.map(p => p.f) }); pending = []; rows.unshift(it); toast('Gemerkt 💡'); draw(); } catch (e) { add.disabled = false; toast(e.message); } } }, 'Merken');
      const form = h('div', { class: 'card' }, txt, h('div', { class: 'row', style: 'gap:8px;margin-top:8px;flex-wrap:wrap' }, link), thumbs, h('div', { class: 'row', style: 'gap:8px;margin-top:10px;flex-wrap:wrap' }, filePick('📷 Foto', r => { pending.push(r); dT(); }, true), h('div', { class: 'sp' }), add));
      const q = inp('search', F.q, 'Suchen …'); q.oninput = () => { F.q = q.value; list(); };
      const lst = h('div', { class: 'ideas' }); const list = () => {
        const v = rows.filter(r => !!r.done === F.done && (!F.q || (r.text + ' ' + (r.link || '')).toLowerCase().includes(F.q.toLowerCase())));
        lst.replaceChildren(...(v.length ? v.map(r => h('div', { class: 'card idc' }, r.text ? h('p', r.text) : null, r.link ? h('a', { href: r.link, target: '_blank', rel: 'noopener', class: 'dom' }, r.link.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)) : null,
          (r.imgUrls || []).length ? h('div', { class: 'thumbs' }, r.imgUrls.map(u => h('a', { href: u, target: '_blank', rel: 'noopener' }, h('img', { src: u, alt: '' })))) : null,
          h('div', { class: 'row', style: 'gap:6px;margin-top:10px;flex-wrap:wrap' }, h('small', { class: 'mu' }, C.ago(r.created) + ' her'), h('div', { class: 'sp' }),
            h('button', { class: 'btn sm', onclick: async () => { await save('todos', { text: (r.text || r.link || 'Idee').slice(0, 140) }); toast('Als To-do übernommen'); } }, '→ To-do'),
            h('button', { class: 'btn sm', onclick: async () => { await save('ideas', { id: r.id, done: !r.done }); r.done = !r.done; list(); } }, r.done ? 'Zurück' : 'Erledigt'),
            h('button', { class: 'btn sm bad', onclick: async () => { if (!confirmDel('Idee löschen?')) return; await del('ideas', r.id); rows = rows.filter(x => x.id !== r.id); list(); } }, '✕'))))
          : [h('p', { class: 'empty' }, F.done ? 'Nichts erledigt.' : 'Noch leer – tipp oben was rein.')]));
      };
      list(); box.replaceChildren(form, h('div', { class: 'row', style: 'margin:16px 0;gap:10px;flex-wrap:wrap' }, h('div', { class: 'seg' }, [[false, 'Offen'], [true, 'Erledigt']].map(([v, t]) => h('button', { class: F.done === v ? 'on' : '', onclick() { F.done = v; draw(); } }, t))), h('div', { class: 'sp' }), q), lst);
    };
    rows = (await api('col_list', { c: 'ideas' })).rows; draw();
  };

  /* ================= MAIL + NEWSLETTER ================= */
  Z.mail = async function (tab, sub) {
    D.clearTimers(); tab = ['einzeln', 'gesendet', 'news', 'subs'].includes(tab) ? tab : 'einzeln';
    const box = pageBox('m', 'E-Mail', 'Einzelmails und Newsletter – immer mit deiner Signatur.');
    const tabs = h('div', { class: 'seg', style: 'margin-bottom:14px;flex-wrap:wrap;max-width:100%' }, [['einzeln', 'Schreiben'], ['gesendet', 'Gesendet'], ['news', 'Newsletter'], ['subs', 'Abos']].map(([v, t]) => h('a', { class: 'segl' + (tab === v ? ' on' : ''), href: '#/mail/' + v }, t)));
    const body = h('div', {}); box.replaceChildren(tabs, body);
    if (tab === 'einzeln') single(body); else if (tab === 'gesendet') Z.sentPanel(body, '#/mail/gesendet', sub); else { const N = await api('news_list'); tab === 'news' ? newsletter(body, N) : subscribers(body, N); }
  };
  /* Gesendet: Liste + Detail (wird in Inbox und E-Mail genutzt) */
  Z.sentPanel = async function (host, base, sel) {
    host.replaceChildren(h('div', { class: 'card sk', style: 'height:300px' }));
    let j; try { j = await api('sent_list'); } catch (e) { host.replaceChildren(h('div', { class: 'card' }, h('p', { class: 'sub' }, e.message))); return; }
    const rows = j.rows || []; let q = '';
    const box = h('div', { class: 'inbox' + (sel ? ' det' : '') }), list = h('div', { class: 'card ilist' }), det = h('div', { class: 'card idet' });
    const search = h('input', { type: 'search', placeholder: 'Suchen (Empfänger, Betreff) …', style: 'width:100%;margin-bottom:10px;background:var(--p2);border:1px solid var(--ln);border-radius:14px;padding:11px 14px;outline:none', oninput() { q = search.value.trim().toLowerCase(); drawL(); } });
    const stat = r => !r.ok ? h('span', { class: 'chip bad' }, 'Fehler') : r.old ? h('span', { class: 'chip' }, 'alt') : r.imap === true ? h('span', { class: 'chip ok' }, h('i'), 'gesendet') : h('span', { class: 'chip warn' }, 'gesendet · nicht im Postfach');
    function drawL() {
      const vis = rows.filter(r => !q || (r.to + ' ' + r.subject + ' ' + (r.item_name || '')).toLowerCase().includes(q));
      list.replaceChildren(search, vis.length ? h('ul', { class: 'rows' }, vis.map(r => h('li', {}, h('a', { href: base + '/' + encodeURIComponent(r.id), class: r.id === sel ? 'on' : '' },
        h('div', { class: 'r1' }, h('b', r.item_name || r.to), h('small', dmyfull(r.t))), h('div', { class: 'r2' }, stat(r)), h('p', r.subject || '(ohne Betreff)'))))) : h('p', { class: 'empty' }, rows.length ? 'Nichts gefunden.' : 'Noch nichts gesendet.'));
    }
    function drawD() {
      const r = rows.find(x => x.id === sel);
      if (!r) { det.replaceChildren(h('div', { class: 'emptyBig' }, h('p', 'Wähle links eine gesendete Mail aus.'))); return; }
      det.replaceChildren(...[h('a', { class: 'back', href: base }, '← Zurück'),
        h('div', { class: 'dh' }, h('div', {}, h('h2', r.subject || '(ohne Betreff)'), h('span', { class: 'dom' }, 'an ', h('a', { href: 'mailto:' + r.to }, r.to))), h('div', { class: 'sp' }), stat(r)),
        h('div', { class: 'meta' }, [['Gesendet', dmyfull(r.t)], ['Von', (r.name ? r.name + ' · ' : '') + (r.from || 'support@uniquebaby.de')], r.item_name && ['Anfrage', r.item_name], ['Postfach', r.imap === true ? 'in „Gesendet“ gespeichert ✓' : r.old ? 'vor diesem Update gesendet' : (r.imap || 'nicht gespeichert')]].filter(Boolean).map(([k, v]) => h('div', {}, h('small', k), h('b', v)))),
        r.ok ? null : h('div', { class: 'note warn', style: 'margin:12px 0' }, 'Nicht zugestellt: ' + (r.err || 'unbekannter Fehler')),
        h('div', { class: 'msg', style: 'white-space:pre-wrap' }, r.text != null ? r.text : h('i', 'Text wurde vor diesem Update nicht gespeichert.')),
        h('div', { class: 'acts' }, r.item ? h('a', { class: 'btn sm', href: '#/inbox/' + r.item }, 'Zur Anfrage') : null,
          h('button', { class: 'btn sm', onclick: () => X.composeModal({ to: r.to, tpl: { subject: /^(re|aw):/i.test(r.subject || '') ? r.subject : 'Re: ' + (r.subject || ''), body: '' } }) }, 'Neue Mail an ' + r.to.split('@')[0]),
          r.text != null ? h('button', { class: 'btn sm', onclick: () => X.composeModal({ to: r.to, tpl: { subject: r.subject, body: r.text } }) }, 'Nochmal senden') : null)].filter(Boolean));
    }
    box.replaceChildren(list, det); host.replaceChildren(...[box, j.folder ? h('p', { class: 'sub', style: 'margin-top:10px' }, 'Kopien landen im Postfach-Ordner „' + j.folder + '“ – sichtbar im united-domains-Webmailer.') : null].filter(Boolean)); drawL(); drawD();
  };
  const TPLS = (typeof X.TPL === 'object') ? X.TPL : {};
  function single(body) {
    const to = inp('email', '', 'empfaenger@mail.de'), sub = inp('text', '', 'Betreff'), txt = area('', 12, 'Deine Nachricht …'); const nm = Z.nameField();
    const tplSel = h('select', { onchange() { const k = tplSel.value; if (!k || !TPLS[k]) return; const t = TPLS[k]({ name: '', program: 'UBGrade', extra: {} }, ''); sub.value = t.subject; txt.value = t.body; } }, h('option', { value: '' }, 'Vorlage wählen …'), h('option', { value: 'accept' }, 'Beta-Zusage'), h('option', { value: 'decline' }, 'Beta-Absage'), h('option', { value: 'reply' }, 'Antwort'), h('option', { value: 'quote' }, 'Angebot / Rückfrage'));
    const ai = Z.aiBox({ ctx: () => to.value ? 'Empfänger: ' + to.value : '', apply: r => { if (r.subject) sub.value = r.subject; txt.value = r.body; } });
    const prevBtn = h('button', { class: 'btn', type: 'button', onclick: () => sigPreview(nm.get()) }, 'Signatur ansehen');
    const send = h('button', { class: 'btn pri', async onclick() { send.disabled = true; try { await api('send_mail2', { to: to.value.trim(), subject: sub.value.trim(), body: txt.value, name: nm.get() }); nm.remember(); toast('Mail gesendet ✓'); sub.value = txt.value = ''; } catch (e) { toast(e.message); } send.disabled = false; } }, 'Senden');
    body.append(h('div', { class: 'g2' }, h('div', { class: 'card' }, field('Vorlage', tplSel), field('An', to), nm.el, field('Betreff', sub), field('Text', txt), D.demo ? h('div', { class: 'note' }, 'Demo-Modus: Es wird nichts versendet.') : null, h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' }, send, prevBtn)), h('div', { class: 'card' }, ai, h('p', { class: 'sub', style: 'margin-top:14px' }, 'Tipp: Schreib unter „Worum geht’s?“ nur Stichworte – die KI macht daraus die Mail. Betreff und Text landen direkt in den Feldern links.'))));
  }
  function sigPreview(name) { api('sig_preview', { name }).then(r => { const fr = h('iframe', { class: 'sigfr', sandbox: '', srcdoc: `<body style="margin:16px;background:#fff">${r.html}</body>` }); modal('Deine Signatur (automatisch unter jeder Mail)', fr, [h('button', { class: 'btn', onclick: e => e.target.closest('.modal').remove() }, 'Schließen')]); }).catch(e => toast(e.message)); }
  Z.sigPreview = sigPreview;
  function newsletter(body, N) {
    const aud = sel([['news', `Newsletter-Abonnenten (${N.counts.active || 0})`], ['beta', `Beta-Tester (${N.beta || 0})`]], 'news'); const prog = sel([['', 'alle Programme'], ...Object.keys(N.betaPrograms || {}).map(k => [k, k + ' (' + N.betaPrograms[k] + ')'])], ''); const progF = field('Programm', prog); progF.style.display = 'none'; aud.onchange = () => progF.style.display = aud.value === 'beta' ? '' : 'none';
    const sub = inp('text', '', 'Betreff'), txt = area('', 14, 'Text des Newsletters …'); const nm = Z.nameField(N.from); let testTo = ''; try { testTo = localStorage.getItem('ubadm.testmail') || ''; } catch (e) { }
    const ai = Z.aiBox({ kind: 'news', ctx: () => aud.value === 'beta' ? 'Zielgruppe: Beta-Tester' + (prog.value ? ' von ' + prog.value : '') + ' (z. B. neue Version, was ist neu, wo lade ich sie)' : 'Zielgruppe: Newsletter-Abonnenten', apply: r => { if (r.subject) sub.value = r.subject; txt.value = r.body; } });
    const prog2 = h('div', { class: 'sub' });
    const test = h('button', { class: 'btn', async onclick() { const t = prompt('Testmail an welche Adresse?', testTo); if (!t) return; testTo = t; try { localStorage.setItem('ubadm.testmail', t); } catch (e) { } test.disabled = true; try { await api('news_send', { subject: sub.value.trim(), body: txt.value, name: nm.get(), test_to: t }); toast('Testmail raus ✓'); } catch (e) { toast(e.message); } test.disabled = false; } }, 'Testmail an mich');
    const send = h('button', { class: 'btn pri', async onclick() {
      if (!sub.value.trim() || !txt.value.trim()) return toast('Betreff und Text fehlen.');
      const n = aud.value === 'beta' ? (prog.value ? N.betaPrograms[prog.value] : N.beta) : N.counts.active; if (!n) return toast('Keine Empfänger in dieser Gruppe.');
      if (!confirm(`Newsletter an ${n} Empfänger senden?\n\nBetreff: ${sub.value.trim()}\nAbsender: ${N.from} (Signatur: ${nm.get()})\n\nDas lässt sich nicht zurückholen.`)) return;
      send.disabled = true; test.disabled = true; try {
        let r = (await api('news_send', { subject: sub.value.trim(), body: txt.value, name: nm.get(), audience: aud.value, program: prog.value })).campaign; nm.remember();
        while (r.status !== 'done') { prog2.textContent = `Sende … ${r.sent + r.failed} / ${r.total}`; r = (await api('news_continue', { id: r.id, name: nm.get() })).campaign; }
        prog2.textContent = ''; toast(`Fertig: ${r.sent} gesendet${r.failed ? ', ' + r.failed + ' Fehler' : ''}`); sub.value = txt.value = ''; Z.mail('news');
      } catch (e) { toast(e.message); prog2.textContent = 'Abgebrochen: ' + e.message + ' – Fortsetzen über die Kampagnen-Liste.'; send.disabled = false; test.disabled = false; } } }, 'Newsletter senden');
    const camps = (N.campaigns || []);
    const hist = h('div', { class: 'card span2' }, h('h2', 'Gesendet'), camps.length ? h('ul', { class: 'mrows hist' }, camps.map(c => h('li', {}, h('span', { class: 'md' }, dmyfull(c.created).slice(0, 8)), h('div', {}, h('b', c.subject), h('small', (c.audience === 'beta' ? 'Beta-Tester' : 'Newsletter') + ' · von ' + (c.by || '–'))), h('span'), h('b', `${c.sent}/${c.total}`), c.status !== 'done' ? h('button', { class: 'btn sm', onclick: async () => { try { let r = (await api('news_continue', { id: c.id, name: nm.get() })).campaign; while (r.status !== 'done') r = (await api('news_continue', { id: c.id, name: nm.get() })).campaign; toast('Fortgesetzt ✓'); Z.mail('news'); } catch (e) { toast(e.message); } } }, 'Fortsetzen') : null))) : h('p', { class: 'empty' }, 'Noch kein Newsletter gesendet.'));
    body.append(h('div', { class: 'g2' }, h('div', { class: 'card' },
      !N.smtp ? h('div', { class: 'note warn', style: 'margin-bottom:12px' }, 'Versand läuft über den Server (mail()). Für beste Zustellung: ', h('a', { href: '#/settings' }, 'Passwort von news@uniquebaby.de in den Einstellungen hinterlegen'), '.') : null,
      field('Empfänger', aud), progF, nm.el, field('Betreff', sub), field('Text', txt), h('div', { class: 'note' }, 'Unter jeder Mail: deine Signatur + Abmelde-Link + Impressum – automatisch.'), prog2, h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;margin-top:8px' }, send, test, h('button', { class: 'btn', type: 'button', onclick: () => sigPreview(nm.get()) }, 'Signatur ansehen'))),
      h('div', { class: 'card' }, ai, h('p', { class: 'sub', style: 'margin-top:14px' }, 'Absender: ', h('b', N.from), '. Beta-Tester = alle angenommenen Beta-Anfragen aus der Inbox (mit Abmelde-Link).')), hist));
  }
  function subscribers(body, N) {
    const em = inp('email', '', 'email@beispiel.de'), nmI = inp('text', '', 'Name (optional)'); const link = 'https://uniquebaby.de/api/news.php';
    const st = { active: ['aktiv', 'ok'], pending: ['wartet auf Bestätigung', 'warn'], unsub: ['abgemeldet', 'bad'] };
    body.append(h('div', { class: 'g2' }, h('div', { class: 'card' }, h('h2', 'Abonnenten'), h('div', { class: 'chips', style: 'margin:10px 0 14px' }, chip(`${N.counts.active || 0} aktiv`, 'ok'), chip(`${N.counts.pending || 0} offen`, 'warn'), chip(`${N.counts.unsub || 0} abgemeldet`)),
      (N.subs || []).length ? h('ul', { class: 'mrows subs' }, N.subs.map(s => h('li', {}, h('span', { class: 'md' }, dmyfull(s.created).slice(0, 8)), h('div', {}, h('b', s.email), h('small', [s.name, s.source, (s.tags || []).join('/')].filter(Boolean).join(' · '))), chip(...st[s.status] || [s.status]), h('button', { class: 'lnk', title: 'Löschen', onclick: async () => { if (!confirmDel(s.email + ' entfernen?')) return; await api('news_sub_del', { id: s.id }); Z.mail('subs'); } }, '✕')))) : h('p', { class: 'empty' }, 'Noch niemand eingetragen.')),
      h('div', { class: 'stackc' }, h('div', { class: 'card' }, h('h2', 'Anmelde-Link'), h('p', { class: 'sub' }, 'Double-Opt-In: Interessenten tragen sich ein und bestätigen per Mail. Link in Bio, Story oder auf die Website setzen.'), h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' }, h('button', { class: 'btn pri sm', onclick: () => copy(link) }, 'Link kopieren'), h('a', { class: 'btn sm', href: link, target: '_blank', rel: 'noopener' }, 'Seite ansehen'))),
        h('div', { class: 'card' }, h('h2', 'Manuell hinzufügen'), h('p', { class: 'sub' }, 'Nur Leute, die dir ausdrücklich zugestimmt haben (z. B. persönlich gefragt).'), field('E-Mail', em), field('Name', nmI), h('button', { class: 'btn', onclick: async () => { try { await api('news_sub_add', { email: em.value, name: nmI.value }); toast('Hinzugefügt'); Z.mail('subs'); } catch (e) { toast(e.message); } } }, 'Hinzufügen')))));
  }

  /* ================= EINSTELLUNGEN (Zentrale) ================= */
  Z.settingsCards = async function (g) {
    let s; try { s = (await api('settings_get')).settings; } catch (e) { return; } const cards = [];
    // Signatur
    const nm = Z.nameField(); const sig = area(s.signature_html || '', 8, 'Leer = Standard-Signatur (UNIQUEBABY Support). Platzhalter {{NAME}} wird automatisch durch den Absender-Namen ersetzt.');
    cards.push(h('div', { class: 'card' }, h('h2', 'Signatur'), h('p', { class: 'sub' }, 'Die UNIQUEBABY-Support-Signatur hängt automatisch unter jeder Mail. Der Name kommt vom eingeloggten Benutzer bzw. dem Absender-Namen im Compose.'), nm.el,
      h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;margin-bottom:12px' }, h('button', { class: 'btn sm', onclick: () => sigPreview(nm.get()) }, 'Vorschau'), h('button', { class: 'btn sm', onclick: async () => { sig.value = ''; await api('settings_set', { signature_html: '' }); toast('Standard-Signatur aktiv'); } }, 'Auf Standard zurücksetzen')),
      h('details', { class: 'man' }, h('summary', 'Eigenes Signatur-HTML (Profi)'), sig, h('button', { class: 'btn sm', style: 'margin-top:8px', onclick: async () => { await api('settings_set', { signature_html: sig.value }); toast('Signatur gespeichert'); } }, 'Speichern'))));
    // Push
    const topic = s.ntfy_url; cards.push(h('div', { class: 'card' }, h('h2', 'Push aufs iPhone'), h('p', { class: 'sub' }, 'Neue Anfragen, Kunden-Freigaben und Newsletter-Anmeldungen kommen als Push – kostenlos über ntfy.'), h('ol', { class: 'steps' }, h('li', 'iPhone: App „ntfy“ aus dem App Store laden (gratis).'), h('li', 'In der App „+“ → Thema abonnieren → den geheimen Namen unten einfügen.'), h('li', 'Hier „Test-Push“ drücken.')),
      h('div', { class: 'code', style: 'margin:10px 0' }, s.ntfy_topic), h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' }, h('button', { class: 'btn sm', onclick: () => copy(s.ntfy_topic) }, 'Name kopieren'), h('button', { class: 'btn pri sm', onclick: async () => { await api('ntfy_test'); toast('Test-Push gesendet'); } }, 'Test-Push'))));
    // Kalender
    cards.push(h('div', { class: 'card' }, h('h2', 'Kalender-Abo'), h('p', { class: 'sub' }, 'Link fürs iPhone-Kalender-Abo (webcal). Gehört nur dir – wenn er mal rumgeht, neu erzeugen.'), h('div', { class: 'code', style: 'margin:10px 0;word-break:break-all' }, s.ics_url.replace('https://', 'webcal://')),
      h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' }, h('button', { class: 'btn pri sm', onclick: () => copy(s.ics_url.replace('https://', 'webcal://')) }, 'webcal-Link kopieren'), h('button', { class: 'btn sm', onclick: () => copy(s.ics_url) }, 'https-Link kopieren'), h('button', { class: 'btn sm bad', onclick: async () => { if (!confirm('Neuen Link erzeugen? Der alte Abo-Link funktioniert danach nicht mehr.')) return; await api('settings_set', { regen_ics: 1 }); toast('Neuer Link erzeugt'); C.route(); } }, 'Neu erzeugen'))));
    // Antworten-SMTP (support@) – ohne Passwort wird aus dem Panel NICHTS mehr versendet
    const ssu = inp('text', (s.smtp_support && s.smtp_support.user) || 'support@uniquebaby.de'), ssp = inp('password', '', s.smtp_support && s.smtp_support.hasPass ? '•••••••• (gesetzt – leer lassen = behalten)' : 'Passwort von support@uniquebaby.de');
    const sOk = !!(s.smtp_support && s.smtp_support.hasPass);
    cards.push(h('div', { class: 'card' }, h('h2', 'Antworten-Versand (support@uniquebaby.de)'),
      h('p', { class: 'sub' }, 'Alle Antworten und Mails aus dem Panel gehen über das echte Postfach support@uniquebaby.de (smtps.udag.de, SSL 465). Das Passwort gibst nur du hier ein – es wird auf deinem Server gespeichert und nie angezeigt.'),
      sOk ? h('div', { class: 'note', style: 'margin:10px 0' }, '✓ Eingerichtet – Mails gehen über support@uniquebaby.de raus.') : h('div', { class: 'note warn', style: 'margin:10px 0' }, 'Noch nicht eingerichtet – bis das Passwort drin ist, werden Antworten aus dem Panel nicht versendet.'),
      field('SMTP-Benutzer', ssu), field('SMTP-Passwort', ssp),
      h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' }, h('button', { class: 'btn pri sm', onclick: async () => { try { await api('settings_set', { smtp_support_user: ssu.value.trim(), smtp_support_pass: ssp.value }); ssp.value = ''; toast('Gespeichert – jetzt Testmail senden'); C.route(); } catch (e) { toast(e.message); } } }, 'Speichern'),
        h('button', { class: 'btn sm', onclick: async () => { const t = prompt('Test an welche Adresse?'); if (!t) return; try { await api('smtp_test', { to: t, account: 'support', name: nm.get() }); toast('Testmail raus ✓ – schau ins Postfach'); } catch (e) { toast(e.message); } } }, 'Testmail senden'))));
    // Newsletter-SMTP
    const su = inp('text', (s.smtp_news && s.smtp_news.user) || 'news@uniquebaby.de'), sp = inp('password', '', s.smtp_news && s.smtp_news.hasPass ? '•••••••• (gesetzt – leer lassen = behalten)' : 'Passwort von news@uniquebaby.de'), nf = inp('email', s.news_from || 'news@uniquebaby.de');
    cards.push(h('div', { class: 'card' }, h('h2', 'Newsletter-Versand (news@uniquebaby.de)'), h('p', { class: 'sub' }, 'Versand über den united-domains-Mailserver (smtps.udag.de). Das Passwort gibst nur du hier ein – es wird auf deinem Server gespeichert und nie angezeigt.'), field('Absender-Adresse', nf), field('SMTP-Benutzer', su), field('SMTP-Passwort', sp),
      h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' }, h('button', { class: 'btn pri sm', onclick: async () => { try { await api('settings_set', { news_from: nf.value.trim(), smtp_news_user: su.value.trim(), smtp_news_pass: sp.value }); sp.value = ''; toast('Gespeichert'); } catch (e) { toast(e.message); } } }, 'Speichern'),
        h('button', { class: 'btn sm', onclick: async () => { const t = prompt('Test an welche Adresse?'); if (!t) return; try { await api('smtp_test', { to: t, account: 'news', name: nm.get() }); toast('Testmail raus ✓'); } catch (e) { toast(e.message); } } }, 'Testmail senden'))));
    // Release
    const rl = inp('text', s.release_label || '', 'z. B. KEEPITCOMIN’ Release'), rd = inp('date', s.release_date || '');
    cards.push(h('div', { class: 'card' }, h('h2', 'Release-Countdown'), h('p', { class: 'sub' }, 'Erscheint auf „Heute“ und im Kalender.'), field('Name', rl), field('Datum', rd), h('button', { class: 'btn sm', onclick: async () => { await api('settings_set', { release_label: rl.value.trim(), release_date: rd.value }); toast('Gespeichert'); } }, 'Speichern')));
    // Backup
    let last = ''; try { last = localStorage.getItem('ubadm.lastBackup') || ''; } catch (e) { }
    cards.push(h('div', { class: 'card' }, h('h2', 'Backup'), h('p', { class: 'sub' }, 'Alle Daten (Inbox, Projekte, Termine, Geld, Ideen, Abonnenten) landen einmal pro Woche automatisch im privaten Repo ub-admin-data – sobald du das Panel öffnest.'), h('p', { class: 'sub' }, last ? 'Letztes Backup: ' + dmyfull(last) : 'Noch kein Backup.'),
      h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' }, h('button', { class: 'btn pri sm', onclick: async () => { try { await Z.backupNow(true); toast('Backup gespeichert ✓'); C.route(); } catch (e) { toast(e.message); } } }, 'Jetzt sichern'), h('button', { class: 'btn sm', onclick: async () => { const b = (await api('backup')).backup; const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(b, null, 1)], { type: 'application/json' })), download: 'uniquebaby-backup-' + todayS() + '.json' }); document.body.append(a); a.click(); a.remove(); } }, 'Als Datei laden'))));
    g.append(...cards);
  };
  Z.backupNow = async (force) => {
    if (D.demo) { if (force) throw new Error('Demo-Modus – kein Backup.'); return; }
    const b = (await api('backup')).backup; const name = `backups/${todayS()}.json`;
    await X.backupPut(name, JSON.stringify(b, null, 1)); try { localStorage.setItem('ubadm.lastBackup', new Date().toISOString()); } catch (e) { }
  };
  Z.autoBackup = () => { try { const l = localStorage.getItem('ubadm.lastBackup'); if (D.demo || (l && Date.now() - new Date(l) < 7 * 864e5)) return; Z.backupNow(false).catch(() => { }); } catch (e) { } };

  /* ================= Demo-Daten (nur wenn API nicht erreichbar) ================= */
  Z.demo = (a, p) => {
    const Dm = D.zdemo = D.zdemo || { projects: [{ id: 'p1', title: 'Musikvideo Lena', kind: 'auftrag', status: 'laeuft', customer: 'Lena Muster', email: 'lena@example.com', price: '1.200', deadline: dstr(new Date(Date.now() + 5 * 864e5)), tasks: [{ id: 'a', t: 'Rohschnitt', done: true }, { id: 'b', t: 'Color', done: false }], links: [], wishes: [], token: 'demo' }], events: [{ id: 'e1', title: 'Dreh Halle', start: dstr(new Date(Date.now() + 2 * 864e5)) + 'T14:00', place: 'MARES-Halle' }], money: [{ id: 'm1', kind: 'out', date: todayS(), title: 'SD-Karte', amount: '29,90', cat: 'Material' }], ideas: [{ id: 'i1', text: 'Behind-the-Scenes Reel zum Release', created: new Date().toISOString() }], todos: [{ id: 't1', text: 'Beat an Mbezza schicken', due: todayS() }] };
    if (a === 'bundle') return { ok: true, ...Dm, release: { label: '', date: '' }, inbox_new: 2, inbox: [] };
    if (a === 'col_list') return { ok: true, rows: Dm[p.c] || [] };
    if (a === 'col_save') { const arr = Dm[p.c]; const it = p.item; if (it.id) { const i = arr.findIndex(x => x.id === it.id); if (i >= 0) { Object.assign(arr[i], it); return { ok: true, item: arr[i] }; } } const n = { ...it, id: Math.random().toString(36).slice(2, 9), created: new Date().toISOString(), token: 'demo' }; if (p.c === 'projects') Object.assign(n, { tasks: n.tasks || [], links: [], wishes: [] }); arr.unshift(n); return { ok: true, item: n }; }
    if (a === 'col_del') { Dm[p.c] = Dm[p.c].filter(x => x.id !== p.id); return { ok: true }; }
    if (a === 'settings_get') return { ok: true, settings: { ics_key: 'demo', ics_url: 'https://uniquebaby.de/api/cal.php?k=demo', ntfy_topic: 'ub-demo', ntfy_url: 'https://ntfy.sh/ub-demo' } };
    if (a === 'news_list') return { ok: true, subs: [], counts: { active: 0, pending: 0, unsub: 0 }, beta: 0, betaPrograms: {}, campaigns: [], from: 'news@uniquebaby.de', smtp: false };
    if (a === 'downloads') return { ok: true, list: [{ repo: 'ubgrade', total: 42, releases: 3, latest: { tag: 'v0.4', downloads: 20 } }], total: 42 };
    if (a === 'sig_preview') return { ok: true, html: '<p>Demo-Signatur von ' + (p.name || '') + '</p>' };
    return { ok: true };
  };
  return Z;
}
