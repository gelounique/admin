/* UB Admin – UB REACT: Shows, Host-Einstellungen, Freigaben, Anmeldung an die Regie weiterreichen */
const ORIGIN = 'https://uniquebaby.de', BASE = ORIGIN + '/testreact/', KEY = 'ubadm.react';
export function makeReact(C) {
  const { h, S, toast, mount, shell, h1, apiCall, can } = C;
  const tok = () => { try { return localStorage.getItem('ubadm.sess') || ''; } catch (e) { return ''; } };
  let key = null; const getKey = () => { if (key) return key; try { const k = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (k && k.m === S.user.email && k.x > Date.now()) return key = k.k; } catch (e) { } return null; };
  const setKey = k => { key = k; try { k ? sessionStorage.setItem(KEY, JSON.stringify({ k, m: S.user.email, x: Date.now() + 11 * 36e5 })) : sessionStorage.removeItem(KEY); } catch (e) { } };
  async function raw(body, head) {
    const f = body instanceof FormData; let r; try { r = await fetch(BASE + 'api.php', { method: 'POST', credentials: 'omit', headers: { 'X-React': '1', ...(f ? {} : { 'Content-Type': 'application/json' }), ...head }, body: f ? body : JSON.stringify(body) }); } catch (e) { throw new Error('UB REACT ist gerade nicht erreichbar.'); }
    const j = await r.json().catch(() => null); if (!r.ok || !j || (j.ok === false && j.error)) { const e = new Error((j && j.error) || 'Fehler ' + r.status); e.status = r.status; e.code = j && j.code; throw e; } return j;
  }
  async function api(a, p = {}) {
    const f = p instanceof FormData, go = k => { if (f) p.set('a', a); return raw(f ? p : { a, ...p }, { 'X-UBR': k }); };
    if (!getKey()) setKey((await raw({ a: 'login', panel: 1 }, { 'X-UB-Token': tok() })).key);
    try { return await go(key); } catch (e) { if (e.status !== 401) throw e; setKey((await raw({ a: 'login', panel: 1 }, { 'X-UB-Token': tok() })).key); return go(key); }
  }
  /* Stream öffnen: Das neue Fenster meldet sich, nur dieses Fenster bekommt die Anmeldung */
  const wins = new Set();
  addEventListener('message', e => { if (e.origin === ORIGIN && e.data && e.data.ubr === 'ready' && S.user && wins.has(e.source)) e.source.postMessage({ ubs: tok() }, ORIGIN); });
  const regie = id => { const w = window.open(BASE + 'regie' + (id ? '?show=' + id : ''), 'ubregie'); if (w) wins.add(w); else toast('Dein Browser hat das Fenster blockiert.'); };
  function handover() {
    const o = window.opener, ok = o && !o.closed; if (ok) o.postMessage({ ubs: tok() }, ORIGIN);
    mount(h('div', { class: 'login' }, h('div', { class: 'card' }, h('h2', ok ? 'Angemeldet' : 'Anmeldung'), h('p', { class: 'sub', style: 'margin:8px 0 18px' }, ok ? 'Dieses Fenster geht gleich zu.' : 'Öffne deinen Stream von hier aus, dann bist du direkt angemeldet.'), h('button', { class: 'btn pri', style: 'width:100%', onclick: () => ok ? window.close() : regie() }, ok ? 'Schließen' : 'Stream öffnen'))));
    if (ok) setTimeout(() => window.close(), 900);
  }

  const sw = (on, label, f) => { const b = h('button', { type: 'button', class: 'ubrSw', role: 'switch', 'aria-checked': String(!!on), 'aria-label': label, onclick: async () => { const v = b.getAttribute('aria-checked') !== 'true'; b.disabled = true; try { await f(v); b.setAttribute('aria-checked', String(v)); } catch (e) { toast(e.message); } b.disabled = false; } }, h('i')); return b; };
  const pic = (s, z) => s.cfg.avatar ? h('img', { class: 'ubrAv', style: `--z:${z}px`, src: BASE + 'c/' + s.cfg.avatar, alt: '' }) : h('span', { class: 'ubrAv', style: `--z:${z}px` }, s.host.slice(0, 1).toUpperCase());
  const chip = s => s.cfg.off ? h('span', { class: 'chip bad' }, h('i'), 'gesperrt') : s.live ? h('span', { class: 'chip ok' }, h('i'), 'live · ' + s.n + ' in der Liste') : h('span', { class: 'chip' }, 'offline');
  const head = (t, s, ...r) => h('div', { class: 'head' }, h('div', {}, h1(t), h('p', { class: 'sub' }, s)), h('div', { class: 'sp' }), ...r);

  async function list() {
    mount(shell('x', h('div', { class: 'card' }, 'Lade …'))); let me;
    try { me = await api('me'); } catch (e) { return mount(shell('x', head('UB REACT', 'Song- und Beat-Reactions live auf TikTok.'), h('div', { class: 'card' }, h('h2', e.code === 'noaccess' ? 'Noch nicht freigeschaltet' : 'Die Aktion ist fehlgeschlagen'), h('p', { class: 'sub' }, e.message)))); }
    const A = can('users'), users = A ? (await apiCall('users_list')).users : [], name = m => (users.find(u => u.email === m) || {}).name || m;
    mount(shell('x', head('UB REACT', A ? 'Wer streamt, wer darf und wie jede Show aussieht.' : 'Deine Show und deine Einstellungen.', h('button', { class: 'btn pri', onclick: () => regie() }, 'Stream öffnen')),
      h('div', { class: 'grid ubr' }, me.shows.map(s => h('div', { class: 'card ubrShow' }, h('div', { class: 'ubrTop' }, pic(s, 56), h('div', {}, h('b', s.host), h('small', s.cfg.handle ? '@' + s.cfg.handle : 'TikTok fehlt noch'))), h('div', { class: 'chips' }, chip(s), A ? h('span', { class: 'chip' }, s.owner ? name(s.owner) : 'keinem zugeordnet') : null),
        h('div', { class: 'row' }, h('a', { class: 'btn sm pri', href: '#/react/' + s.id }, 'Einstellungen'), s.cfg.off ? null : h('button', { class: 'btn sm', onclick: () => regie(s.id) }, 'Stream öffnen'), h('a', { class: 'btn sm', href: BASE + s.slug, target: '_blank', rel: 'noopener' }, 'Ansehen'))))),
      A ? h('div', { class: 'card ubr', style: 'margin-top:16px' }, h('h2', 'Wer darf streamen?'), h('p', { class: 'sub', style: 'margin:-6px 0 10px' }, 'Schalter an: Die Person bekommt eine eigene Show mit eigener Liste. Neue Leute legst du unter ', h('a', { href: '#/users' }, 'Benutzer'), ' an.'), h('ul', { class: 'ubrUsers' }, users.map(u => userRow(u, me.shows)))) : null));
  }
  function userRow(u, shows) {
    const s = shows.find(x => x.owner === u.email), on = !!s && !s.cfg.off, free = shows.filter(x => !x.owner);
    const pick = !s && free.length ? h('select', { 'aria-label': 'Show für ' + u.name }, h('option', { value: 0 }, 'Neue Show'), free.map(f => h('option', { value: f.id, selected: u.name.toLowerCase().includes(f.slug) }, 'Show „' + f.host + '“'))) : null;
    return h('li', {}, h('span', { class: 'nm' }, h('b', u.name), h('small', u.email)), s ? h('a', { class: 'btn sm', href: '#/react/' + s.id }, 'Einstellungen') : pick, sw(on, u.name + ' darf streamen', async v => { await api('access', { email: u.email, name: u.name, on: v, show: pick ? +pick.value : 0 }); toast(v ? u.name + ' darf jetzt streamen' : u.name + ' ist gesperrt'); setTimeout(list, 250); }));
  }

  async function edit(id) {
    mount(shell('x', h('div', { class: 'card' }, 'Lade …'))); const A = can('users'); const [st, ul] = await Promise.all([api('state', { show: +id }), A ? apiCall('users_list') : { users: [] }]);
    const c = structuredClone(st.show.cfg), F = {}, sh = { host: c.host, cfg: c, live: st.live, n: st.live ? st.q.length : 0 };
    const tx = (k, l, a = {}, v = c[k]) => h('label', { class: 'fld' }, h('span', l), F[k] = h('input', { type: 'text', value: String(v ?? ''), ...a }));
    const line = (l, s, on, f) => h('div', { class: 'ubrLine' }, h('span', {}, h('b', l), s ? h('small', s) : null), sw(on, l, async v => f(v)));
    const av = h('div', {}), pa = () => av.replaceChildren(pic(sh, 72)); pa(); const fi = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', onchange: async () => { if (!fi.files[0]) return; const f = new FormData(); f.set('show', id); f.set('file', fi.files[0]); try { c.avatar = (await api('avatar', f)).show.cfg.avatar; pa(); toast('Bild gespeichert'); } catch (e) { toast(e.message); } } });
    const cats = (k, l) => { const b = h('div', { class: 'ubrCats' }), r = () => { b.replaceChildren(...c.cats[k].map((n, i) => h('span', {}, h('input', { type: 'text', value: n, maxlength: 22, 'aria-label': l + ', Kategorie ' + (i + 1), oninput: e => c.cats[k][i] = e.target.value }), h('button', { type: 'button', 'aria-label': (n || 'Kategorie') + ' entfernen', onclick: () => { c.cats[k].splice(i, 1); r(); } }, '×')))); if (c.cats[k].length < 8) b.append(h('button', { type: 'button', class: 'btn sm', onclick: () => { c.cats[k].push(''); r(); const q = b.querySelectorAll('input'); q[q.length - 1].focus(); } }, 'Dazu')); }; r(); return h('div', { class: 'fld' }, h('span', l), b); };
    const slug = h('input', { type: 'text', value: st.show.slug, maxlength: 24, autocapitalize: 'off', spellcheck: 'false' }), own = A ? h('select', {}, h('option', { value: '' }, 'Keinem'), ul.users.map(u => h('option', { value: u.email, selected: u.email === st.show.owner }, u.name + ' · ' + u.email))) : null;
    if (A && st.show.owner && !ul.users.some(u => u.email === st.show.owner)) own.append(h('option', { value: st.show.owner, selected: true }, st.show.owner));
    const save = h('button', { class: 'btn pri', type: 'submit' }, 'Speichern'), past = st.past || [];
    const form = h('form', { class: 'ubr', async onsubmit(e) { e.preventDefault(); save.disabled = true; for (const k in F) c[k] = F[k].value; try { await api('save', { show: +id, cfg: c, slug: slug.value.trim().toLowerCase(), ...(A ? { owner: own.value } : {}) }); toast('Gespeichert'); edit(id); } catch (x) { toast(x.message); save.disabled = false; } } },
      h('div', { class: 'g2' },
        h('div', { class: 'card' }, h('h2', 'Profil'), h('div', { class: 'ubrTop', style: 'margin-bottom:16px' }, av, h('label', { class: 'btn sm ubrFile' }, fi, 'Bild ändern')), h('div', { class: 'two' }, tx('host', 'Name', { maxlength: 32 }), tx('handle', 'TikTok-Profil', { maxlength: 200, placeholder: 'https://www.tiktok.com/@name' }, c.handle ? 'https://www.tiktok.com/@' + c.handle : '')), h('div', { class: 'two' }, tx('next', 'Nächster Stream', { maxlength: 60, placeholder: 'z. B. Freitag, 22 Uhr' }), h('label', { class: 'fld' }, h('span', 'Kurzname im Link'), slug)), tx('bio', 'Kurz über dich', { maxlength: 160 })),
        h('div', { class: 'card' }, h('h2', 'Liste'), line('Spotify-Links', '', c.src.spotify, v => c.src.spotify = +v), line('YouTube-Links', '', c.src.youtube, v => c.src.youtube = +v), line('Dateien', 'MP3, WAV, FLAC, M4A bis 80 MB', c.src.file, v => c.src.file = +v), line('Zuschauer-Reaktionen', 'Stark, Guter Vibe, Geht so', c.crowd, v => c.crowd = +v), h('div', { class: 'two', style: 'margin-top:14px' }, tx('maxq', 'Max. in der Liste (0 = unbegrenzt)', { type: 'number', min: 0, max: 500 }), tx('maxmin', 'Max. Minuten pro Datei (0 = unbegrenzt)', { type: 'number', min: 0, max: 30 }))),
        h('div', { class: 'card' }, h('h2', 'Bewertung'), cats('song', 'Für Songs'), cats('beat', 'Für Beats')),
        h('div', { class: 'card' }, A ? [h('h2', 'Zuordnung'), h('label', { class: 'fld' }, h('span', 'Zugeordnetes Konto'), own)] : null, h('h2', { style: A ? 'margin-top:22px' : '' }, 'Letzte Streams'), st.live ? h('p', { class: 'sub' }, 'Läuft gerade. Danach steht der Stream hier.') : past.length ? h('ul', { class: 'ubrPast' }, past.slice(0, 6).map(p => h('li', {}, h('span', {}, h('b', new Date(p.started * 1000).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })), h('small', p.n + ' eingereicht, ' + p.played + ' gehört')), h('b', p.best == null ? '–' : p.best.toLocaleString('de-DE'))))) : h('p', { class: 'sub' }, 'Noch keine Streams.'))),
      h('div', { class: 'ubrSave' }, h('a', { class: 'btn', href: '#/react' }, 'Zurück'), save));
    mount(shell('x', head(c.host, BASE.replace('https://', '') + st.show.slug, chip(sh), h('button', { class: 'btn', onclick: () => regie(id) }, 'Stream öffnen')), form));
  }
  const view = (id) => id === 'login' ? handover() : id && /^\d+$/.test(id) ? edit(id) : list();
  return { view, api, sw, reset: () => setKey(null) };
}
