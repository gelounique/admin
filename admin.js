import { render, renderAlias, PLATFORMS } from './render.js';
import * as L from './lib.js';
import { makeDash } from './dash.js';
import { themeBtn, pullToRefresh } from './theme.js';
import { initFx, tableLabels } from './fx.js';
import { makeReact } from './react.js';
const { GH, OWNER, DATA, ROOT_DOMAIN, PAGES_IPS } = L;

/* ================= Helfer ================= */
const $ = (s, r = document) => r.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const h = (tag, a = {}, ...kids) => {
  const e = document.createElement(tag);
  if (a == null || typeof a !== 'object' || a.nodeType || Array.isArray(a)) { kids.unshift(a); a = {}; }
  for (const [k, v] of Object.entries(a)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (['value', 'checked', 'disabled', 'readOnly', 'selected', 'multiple', 'required'].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(c)); }
  return e;
};
let tt = 0; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800); };
const ago = d => { const s = (Date.now() - new Date(d)) / 1000; return s < 60 ? 'gerade eben' : s < 3600 ? Math.floor(s / 60) + ' Min.' : s < 86400 ? Math.floor(s / 3600) + ' Std.' : Math.floor(s / 86400) + ' Tg.'; };
const copy = async t => { try { await navigator.clipboard.writeText(t); toast('Kopiert'); } catch (e) { toast('Kopieren nicht möglich'); } };

const S = { gh: null, user: null, reg: null, rels: {}, icons: null, tpl: null, frame: null };
const ROLES = { admin: 'Admin', editor: 'Editor', viewer: 'Viewer' };
const PERM = { edit: ['admin', 'editor'], stage: ['admin'], create: ['admin'], users: ['admin'], domain: ['admin'], rebuild: ['admin'] };
const can = a => (PERM[a] || []).includes(S.user && S.user.role);
const vkey = e => 'ubadm.vault.' + e;
const FRAME = ['frame.css', 'frame.js', 'instrumentsans-latin-v.woff2', 'instrumentsans-latin-ext-v.woff2', 'unifrakturmaguntia-latin.woff2', 'uniquebaby.png', 'ub-small.png'];
const ROOTF = ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png'];

/* ================= Login / Session (eigene Konten, Face ID, Token nur auf dem Server) ================= */
const API = 'https://uniquebaby.de/api/admin.php', LOGIN = 'https://uniquebaby.de/api/login.php', SK = 'ubadm.sess';
let fails = 0;
const sessGet = () => { try { return localStorage.getItem(SK) || ''; } catch (e) { return ''; } };
async function post(url, body, tok) {
  let r; try { r = await fetch(url, { method: 'POST', headers: Object.assign({ 'Content-Type': 'text/plain' }, tok ? { 'X-UB-Token': tok } : {}), body: JSON.stringify(body) }); }
  catch (e) { throw new Error('Keine Verbindung zum Server.'); }
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || j.ok === false) { const e = new Error((j && j.error) || 'Fehler ' + r.status); e.status = r.status; e.code = j && j.code; throw e; }
  return j;
}
const apiCall = (a, p = {}) => post(API, Object.assign({ a }, p), sessGet()).catch(e => { if (e.status === 401 && S.user) { setTimeout(() => logout('Sitzung abgelaufen – bitte neu anmelden.', false), 0); } throw e; });
function setSession(j) {
  try { localStorage.setItem(SK, j.session); Object.keys(localStorage).filter(k => k.startsWith('ubadm.vault.')).forEach(k => localStorage.removeItem(k)); } catch (e) { }
  S.user = { email: j.user.email, name: j.user.name, role: j.user.role }; S.gh = new L.ProxyGH(j.session, apiCall); fails = 0;
  try { if (!/(^|; )ub_self=/.test(document.cookie)) document.cookie = 'ub_self=1; domain=.uniquebaby.de; path=/; max-age=31536000; SameSite=Lax; Secure'; } catch (e) { }
}
async function resume() {
  const t = sessGet(); if (!t) return false;
  try { const j = await post(API, { a: 'me' }, t); if (!j.acct) throw new Error('alt'); setSession({ session: t, user: j.user }); return true; }
  catch (e) { if (e.status === 401 || e.message === 'alt') { try { localStorage.removeItem(SK); } catch (x) { } } return false; }
}
function logout(msg, server = true) {
  const t = sessGet(); if (server && t) post(API, { a: 'logout' }, t).catch(() => { });
  try { localStorage.removeItem(SK); } catch (e) { }
  RX.reset(); S.gh = null; S.user = null; S.reg = null; S.rels = {}; location.hash = ''; boot(msg);
}
async function login(email, pw, tokIn, name) {
  try { setSession(await post(LOGIN, { a: 'login', email, password: pw })); }
  catch (e) {
    if (e.code !== 'setup') throw e;
    // Einmalige Einrichtung: GitHub-Token wandert auf den Server (aus dem alten Tresor dieses Geräts oder einmal eingegeben)
    let token = tokIn, vault = null; try { vault = JSON.parse(localStorage.getItem(vkey(email)) || 'null'); } catch (x) { }
    if (!token && vault) { try { token = await L.unseal(pw, vault); } catch (x) { } }
    if (!token) { const x = new Error('Einmalige Einrichtung: Bitte ein letztes Mal deinen GitHub-Token eingeben. Danach nie wieder – auf keinem Gerät.'); x.code = 'needtoken'; throw x; }
    setSession(await post(LOGIN, { a: 'migrate', token, email, password: pw, name }));
    toast('Eingerichtet ✓ – ab jetzt reichen E-Mail + Passwort (oder Face ID)');
  }
}
const pkOk = () => !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create);
const pkPlatform = async () => { try { return pkOk() && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch (e) { return false; } };
const pkLabel = () => /iPhone|iPad|Mac/.test(navigator.userAgent) ? 'Face ID / Touch ID' : /Windows/.test(navigator.userAgent) ? 'Windows Hello' : 'Passkey';
async function pkLogin() {
  const o = await post(LOGIN, { a: 'pk_begin' }), pk = o.publicKey;
  const c = await navigator.credentials.get({ publicKey: { challenge: L.unb64u(pk.challenge), rpId: pk.rpId, userVerification: 'required', timeout: pk.timeout, allowCredentials: [] } });
  if (!c) throw new Error('Abgebrochen.');
  const r = c.response;
  setSession(await post(LOGIN, { a: 'pk_finish', id: c.id, clientDataJSON: L.b64u(r.clientDataJSON), authenticatorData: L.b64u(r.authenticatorData), signature: L.b64u(r.signature) }));
}
async function pkRegister(name) {
  const o = await apiCall('pk_reg_begin'), pk = o.publicKey;
  const c = await navigator.credentials.create({ publicKey: Object.assign({}, pk, { challenge: L.unb64u(pk.challenge), user: Object.assign({}, pk.user, { id: L.unb64u(pk.user.id) }), excludeCredentials: (pk.excludeCredentials || []).map(x => ({ type: 'public-key', id: L.unb64u(x.id) })) }) });
  if (!c) throw new Error('Abgebrochen.');
  await apiCall('pk_reg_finish', { clientDataJSON: L.b64u(c.response.clientDataJSON), attestationObject: L.b64u(c.response.attestationObject), name: name || '' });
}
const pkErr = e => (e && (e.name === 'NotAllowedError' || e.name === 'AbortError')) ? 'Abgebrochen.' : (e && e.name === 'InvalidStateError') ? 'Auf diesem Gerät ist schon ein Passkey eingerichtet.' : (e.message || String(e));
async function offerFaceId() {
  const k = 'ubadm.pkoffer.' + S.user.email; try { if (localStorage.getItem(k)) return; } catch (e) { }
  if (!(await pkPlatform())) return;
  const m = modal(pkLabel() + ' einrichten?', h('p', { class: 'sub', style: 'margin-top:8px' }, 'Dann meldest du dich auf diesem Gerät nur noch mit ' + pkLabel() + ' an – ohne Passwort. Auf dem iPhone und Mac synchronisiert der iCloud-Schlüsselbund den Zugang automatisch.'), [
    h('button', { class: 'btn', onclick: () => { try { localStorage.setItem(k, 'no'); } catch (e) { } m.close(); } }, 'Nicht mehr fragen'),
    h('button', { class: 'btn', onclick: () => m.close() }, 'Später'),
    h('button', { class: 'btn pri', onclick: async () => { try { await pkRegister(); try { localStorage.setItem(k, 'yes'); } catch (e) { } m.close(); toast(pkLabel() + ' aktiv ✓'); } catch (e) { toast(pkErr(e)); } } }, 'Aktivieren')]);
}

function loginView(msg) {
  const email = h('input', { type: 'email', autocomplete: 'username webauthn', required: true, placeholder: 'name@mail.de' });
  const pw = h('input', { type: 'password', autocomplete: 'current-password', required: true, placeholder: '••••••••' });
  const tok = h('input', { type: 'password', autocomplete: 'off', placeholder: 'ghp_… / github_pat_…' });
  const tokFld = h('label', { class: 'fld', style: 'display:none' }, h('span', 'GitHub-Token (nur ein einziges Mal)'), tok,
    h('div', { class: 'note' }, 'Wandert verschlüsselt auf deinen Server – danach brauchst du ihn auf keinem Gerät mehr. ', h('a', { href: 'https://github.com/settings/tokens/new?scopes=repo&description=UB-Admin', target: '_blank', rel: 'noopener' }, 'Token erstellen →'), ' (Scope „repo“)'));
  const err = h('div', { class: 'err' }, msg || '');
  const btn = h('button', { class: 'btn pri', type: 'submit', style: 'width:100%' }, 'Einloggen');
  const fid = h('button', { class: 'btn', type: 'button', style: 'width:100%;margin-top:10px', hidden: !pkOk(), async onclick() {
    fid.disabled = true; err.textContent = '';
    try { await pkLogin(); route(); } catch (e) { err.textContent = pkErr(e); fid.disabled = false; }
  } }, 'Mit ' + pkLabel() + ' anmelden');
  post(LOGIN, { a: 'status' }).then(j => { if (!j.setup) { let v = false; try { v = Object.keys(localStorage).some(k => k.startsWith('ubadm.vault.')); } catch (e) { } if (!v) tokFld.style.display = ''; fid.hidden = true; } }).catch(() => { });
  const f = h('form', {
    class: 'card', async onsubmit(e) {
      e.preventDefault(); btn.disabled = true; err.textContent = '';
      try { await login(email.value.trim().toLowerCase(), pw.value, tok.value.trim()); pw.value = tok.value = ''; await route(); offerFaceId(); }
      catch (x) { if (x.code === 'needtoken') { tokFld.style.display = ''; tok.focus(); } else { fails++; await sleep(500 + fails * 400); } err.textContent = x.message; btn.disabled = false; }
    }
  },
    h('a', { class: 'brand', href: '/' }, h('img', { src: '/a/ub-small.png', alt: 'UNIQUEBABY' }), h('b', 'admin')),
    h('label', { class: 'fld' }, h('span', 'E-Mail'), email), h('label', { class: 'fld' }, h('span', 'Passwort'), pw), tokFld, err, btn, fid);
  return h('div', { class: 'login' }, f, themeBtn('icon', 'btn'));
}

/* Einstellungen: Konto, Face ID, Geräte, GitHub */
async function accountCards(g2) {
  let me; try { me = await apiCall('me'); } catch (e) { return; }
  const when = d => d ? new Date(typeof d === 'number' ? d * 1000 : d).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '–';
  const plat = await pkPlatform();
  const pks = h('ul', { class: 'mini' }, (me.passkeys || []).length ? me.passkeys.map(p => h('li', {}, h('span', {}, h('b', p.name), h('small', { style: 'display:block;color:var(--mu)' }, 'eingerichtet ' + when(p.created) + (p.used ? ' · zuletzt ' + when(p.used) : ''))),
    h('button', { class: 'btn sm bad', onclick: async () => { if (!confirm('Passkey „' + p.name + '“ entfernen?')) return; try { await apiCall('pk_delete', { id: p.id }); toast('Entfernt'); route(); } catch (e) { toast(e.message); } } }, 'Entfernen'))) : h('li', { class: 'sub' }, 'Noch kein Passkey eingerichtet.'));
  const addPk = h('button', { class: 'btn pri sm', hidden: !pkOk(), async onclick() { addPk.disabled = true; try { await pkRegister(); toast(pkLabel() + ' aktiv ✓'); route(); } catch (e) { toast(pkErr(e)); addPk.disabled = false; } } }, (plat ? pkLabel() : 'Passkey') + ' auf diesem Gerät einrichten');
  const sess = h('ul', { class: 'mini' }, (me.sessions || []).map(x => h('li', {}, h('span', {}, h('b', x.dev || 'Gerät'), x.current ? h('span', { class: 'chip ok', style: 'margin-left:8px' }, h('i'), 'dieses Gerät') : null, h('small', { style: 'display:block;color:var(--mu)' }, 'per ' + (x.how || '–') + ' · aktiv ' + when(x.last))),
    x.current ? null : h('button', { class: 'btn sm', onclick: async () => { try { await apiCall('sess_end', { id: x.id }); toast('Abgemeldet'); route(); } catch (e) { toast(e.message); } } }, 'Abmelden'))));
  const card = h('div', { class: 'card span2' }, h('h2', 'Konto & Anmeldung'),
    h('p', { class: 'sub' }, 'Angemeldet als ', h('b', me.user.name || me.user.email), ' (', me.user.email, ' · ', ROLES[me.user.role] || me.user.role, '). Kein GitHub-Token mehr auf deinen Geräten – der liegt verschlüsselt auf deinem Server.'),
    h('h3', { style: 'margin:16px 0 6px' }, 'Face ID / Passkeys'), pks, h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;margin-top:10px' }, addPk, h('button', { class: 'btn sm', onclick: () => pwModal() }, 'Passwort ändern')),
    h('h3', { style: 'margin:18px 0 6px' }, 'Angemeldete Geräte'), sess,
    h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'btn sm bad', onclick: async () => { if (!confirm('Auf allen anderen Geräten abmelden?')) return; try { const r = await apiCall('logout_all'); toast(r.n + ' Gerät(e) abgemeldet'); route(); } catch (e) { toast(e.message); } } }, 'Überall sonst abmelden')));
  const cards = [card];
  if (me.user.role === 'admin') {
    const t = h('input', { type: 'password', autocomplete: 'off', placeholder: 'neuer Token (ghp_… / github_pat_…)' });
    cards.push(h('div', { class: 'card' }, h('h2', 'GitHub-Verbindung'), me.gh ? h('div', { class: 'note', style: 'margin:10px 0' }, '✓ Token liegt verschlüsselt auf dem Server. Releases, Smart-Links und Backups laufen darüber.') : h('div', { class: 'note warn', style: 'margin:10px 0' }, 'Kein Token auf dem Server – Releases & Backups gehen gerade nicht.'),
      h('label', { class: 'fld' }, h('span', 'Token ersetzen (nur wenn er abläuft)'), t),
      h('button', { class: 'btn sm', onclick: async () => { try { await apiCall('gh_token_set', { token: t.value.trim() }); t.value = ''; toast('Token gespeichert ✓'); route(); } catch (e) { toast(e.message); } } }, 'Speichern')));
  }
  g2.prepend(...cards);
}

/* ================= Shell + Router ================= */
function shell(active, ...content) { return D.layout(active, ...content); }
const app = $('#app');
function mount(el) { app.replaceChildren(el); scrollTo(0, 0); const sp = document.getElementById('splash'); if (sp) { sp.classList.add('out'); setTimeout(() => sp.remove(), 700); } }
const D = makeDash({ h, S, toast, modal, copy, ago, mount, can, accountCards, route: () => route(), logout: m => logout(m), pwModal: () => pwModal(), backupPut: (path, text) => S.gh.putText(DATA, path, text, 'Backup ' + path) });
const RX = makeReact({ h, S, toast, mount, shell, h1: t => h1(t), apiCall, can });
async function route() {
  if (!S.user) return;
  D.clearTimers();
  const hs = location.hash.replace(/^#\/?/, '').split('/');
  try {
    if (hs[0] === 'edit' && hs[1]) return await editView(hs[1], false);
    if (hs[0] === 'react') return await RX.view(hs[1]);
    if (hs[0] === 'new') return await editView(null, true);
    if (hs[0] === 'users' && can('users')) return await usersView();
    if (hs[0] === 'sites') return await sitesView();
    if (hs[0] === 'activity') return await activityView();
    if (hs[0] === 'releases') return await dashView();
    if (hs[0] === 'inbox') return await D.inbox(hs[1] || null, hs[2] || null);
    if (hs[0] === 'social') return await D.social();
    if (hs[0] === 'mail') return await D.mail(hs[1], hs[2] || null);
    if (hs[0] === 'work') return await D.work(hs[1] || null);
    if (hs[0] === 'cal') return await D.cal();
    if (hs[0] === 'money') return await D.money();
    if (hs[0] === 'ideas') return await D.ideas();
    if (hs[0] === 'stats') return await D.overview();
    if (hs[0] === 'settings') return await D.settings();
    return await D.today();
  } catch (e) { mount(shell('o', h('div', { class: 'card' }, h('h2', 'Fehler'), h('p', { class: 'sub' }, e.message || String(e)), h('div', { class: 'row', style: 'margin-top:14px' }, h('button', { class: 'btn', onclick: () => route() }, 'Nochmal versuchen'))))); console.error(e); }
}
addEventListener('hashchange', route);
async function boot(msg) {
  if (!S.icons) { [S.icons, S.tpl] = await Promise.all([fetch('/platforms.json').then(r => r.json()), fetch('/templates.json').then(r => r.json())]); }
  if (!S.user && !msg && await resume()) return route();
  if (!S.user) mount(loginView(msg)); else route();
}

/* ================= Modal ================= */
function modal(title, body, actions) {
  const m = h('div', { class: 'modal', onclick: e => { if (e.target === m && !m._lock) m.remove(); } }, h('div', { class: 'card' }, h('h2', title), body, h('div', { class: 'row', style: 'margin-top:16px;justify-content:flex-end' }, actions || [])));
  document.body.append(m); m.close = () => m.remove(); return m;
}
function progress(title) {
  const log = h('div', { class: 'log' }); const close = h('button', { class: 'btn', disabled: true, onclick: () => m.remove() }, 'Schließen');
  const m = modal(title, log, [close]); m._lock = true;
  return { add(t) { const l = h('div', {}, '… ' + t); log.append(l); return { ok(x) { l.className = 'ok'; l.textContent = '✓ ' + (x || t); }, bad(x) { l.className = 'bad'; l.textContent = '✗ ' + x; } }; }, end() { m._lock = false; close.disabled = false; }, el: log };
}

/* ================= Registry / Releases ================= */
async function loadReg(force) {
  if (S.reg && !force) return S.reg;
  S.reg = (await S.gh.json(DATA, 'releases.json')) || { v: 1, releases: [] };
  await Promise.all(S.reg.releases.map(async e => { try { S.rels[e.slug] = await S.gh.json(DATA, `releases/${e.slug}/release.json`); } catch (x) { } }));
  return S.reg;
}
async function checkDomain(domain, repo) {
  const ips = await L.dnsA(domain); let pg = null; try { pg = await S.gh.pages(repo); } catch (e) { }
  return { ips, dnsOk: !!ips && PAGES_IPS.every(i => ips.includes(i)), pg, cert: pg && pg.https_certificate && pg.https_certificate.state, enforced: !!(pg && pg.https_enforced) };
}
const chipsFor = c => [
  h('span', { class: 'chip ' + (c.dnsOk ? 'ok' : 'bad') }, h('i'), c.dnsOk ? 'DNS ok' : (c.ips && c.ips.length ? 'DNS falsch' : 'DNS fehlt')),
  h('span', { class: 'chip ' + (c.pg ? 'ok' : 'bad') }, h('i'), c.pg ? 'Pages an' : 'Pages aus'),
  h('span', { class: 'chip ' + (c.enforced ? 'ok' : 'warn') }, h('i'), c.enforced ? 'HTTPS an' : (c.cert === 'approved' ? 'Zertifikat ok' : 'Zertifikat offen'))
];

async function dashView() {
  mount(shell('r', h('div', { class: 'card' }, 'Lade Releases …')));
  const reg = await loadReg(true);
  const cards = reg.releases.map(e => {
    const r = S.rels[e.slug] || { title: e.slug, domain: e.slug, status: 'soon', artists: [] }; const st = h('div', { class: 'chips' });
    checkDomain(r.domain, e.repo).then(c => st.replaceChildren(...chipsFor(c)));
    return h('div', { class: 'card rc' },
      h('div', { class: 'chips' }, h('span', { class: 'chip ' + (r.status === 'live' ? 'live' : '') }, r.status === 'live' ? 'Live' : 'Coming soon'), (e.aliases || []).length ? h('span', { class: 'chip' }, '+' + e.aliases.length + ' Alias') : null),
      h('div', {}, h('h2', r.title), h('a', { class: 'dom', href: 'https://' + r.domain, target: '_blank', rel: 'noopener' }, r.domain + ' ↗'), h('p', { class: 'sub', style: 'margin-top:4px' }, (r.artists || []).join(' & '))),
      st, h('div', { class: 'row', style: 'margin-top:auto' }, h('a', { class: 'btn pri sm', href: '#/edit/' + e.slug }, can('edit') ? 'Bearbeiten' : 'Ansehen'), h('a', { class: 'btn sm', href: 'https://' + r.domain, target: '_blank', rel: 'noopener' }, 'Öffnen ↗')));
  });
  mount(shell('r',
    h('div', { class: 'head' }, h('div', {}, h1('Releases'), h('p', { class: 'sub' }, 'Jeder Release = eigene Subdomain mit eigener Song-Section im festen UNIQUEBABY-Rahmen.')), h('div', { class: 'sp' }),
      can('rebuild') ? h('button', { class: 'btn', onclick: rebuildAll }, 'Rahmen auf alle ausrollen') : null, can('create') ? h('a', { class: 'btn pri', href: '#/new' }, '+ Neuer Release') : null),
    h('div', { class: 'grid' }, cards)));
}
const h1 = t => h('h1', {}, t);

/* ================= Editor ================= */
let E = null;
const defRel = () => ({ slug: '', domain: '', aliases: [], title: '', artists: ['unique'], status: 'soon', eyebrow: '', releaseDate: null, description: '', accent: '#ffffff', cover: null, titleImage: null, background: { type: 'slides', interval: 5000, images: [] }, og: {}, platforms: ['spotify', 'apple-music', 'youtube', 'youtube-music', 'deezer', 'tidal', 'amazon-music'].map(id => ({ id, url: '' })), v: 1 });

async function editView(slug, isNew) {
  mount(shell('r', h('div', { class: 'card' }, 'Lade …')));
  const reg = await loadReg();
  if (isNew) { if (!can('create')) return location.hash = '#/releases'; E = { slug: null, entry: null, rel: defRel(), stage: { html: S.tpl.clean.html, css: S.tpl.clean.css, js: S.tpl.clean.js }, media: new Map(), del: new Set(), isNew: true, dirty: false }; }
  else {
    const entry = reg.releases.find(r => r.slug === slug); if (!entry) throw new Error('Release nicht gefunden.');
    const g = f => S.gh.text(DATA, `releases/${slug}/${f}`);
    const [rj, sh, sc, sj] = await Promise.all([g('release.json'), g('stage.html'), g('stage.css'), g('stage.js')]);
    E = { slug, entry, rel: JSON.parse(rj), stage: { html: sh || '', css: sc || '', js: sj || '' }, media: new Map(), del: new Set(), isNew: false, dirty: false };
  }
  const R = E.rel, ro = !can('edit'), roStage = !can('stage');
  let pvT = 0; const changed = () => { E.dirty = true; clearTimeout(pvT); pvT = setTimeout(refresh, 320); };
  const bindT = (el, get, set) => { el.value = get() ?? ''; el.addEventListener('input', () => { set(el.value); changed(); }); return el; };
  const fld = (label, el, hint) => h('label', { class: 'fld' }, h('span', label), el, hint ? h('div', { class: 'sub', style: 'font-size:12.5px;margin:0' }, hint) : null);

  /* --- Inhalt --- */
  const dateF = bindT(h('input', { type: 'date' }), () => R.releaseDate, v => R.releaseDate = v || null);
  const dateW = fld('Release-Datum (leer = „XX.XX.XXXX“, bleibt geheim)', dateF);
  const seg = h('div', { class: 'seg' }); const drawSeg = () => { seg.replaceChildren(...[['soon', 'Coming soon'], ['live', 'Live']].map(([v, t]) => h('button', { type: 'button', class: R.status === v ? 'on' : '', onclick: () => { R.status = v; dateW.style.display = v === 'soon' ? '' : 'none'; drawSeg(); changed(); } }, t))); }; drawSeg(); dateW.style.display = R.status === 'soon' ? '' : 'none';
  const subIn = E.isNew ? h('input', { type: 'text', placeholder: 'z. B. keepitcomin', maxLength: 28, autocapitalize: 'off' }) : h('input', { type: 'text', value: R.domain, readOnly: true });
  const accTxt = h('input', { type: 'text', value: R.accent, maxLength: 7 }), accCol = h('input', { type: 'color', value: R.accent });
  accCol.oninput = () => { R.accent = accCol.value; accTxt.value = accCol.value; changed(); }; accTxt.oninput = () => { if (/^#[0-9a-f]{6}$/i.test(accTxt.value)) { R.accent = accTxt.value; accCol.value = accTxt.value; changed(); } };
  const secContent = h('section', { class: 'card sec' }, h('h2', 'Inhalt'),
    fld('Titel', bindT(h('input', { type: 'text' }), () => R.title, v => R.title = v)),
    fld('Artist(s) – mit Komma trennen', bindT(h('input', { type: 'text' }), () => R.artists.join(', '), v => R.artists = v.split(',').map(s => s.trim()).filter(Boolean))),
    fld(E.isNew ? 'Subdomain' : 'Domain', h('div', { class: 'row', style: 'flex-wrap:nowrap' }, subIn, E.isNew ? h('span', { class: 'sub', style: 'margin:0;white-space:nowrap' }, '.' + ROOT_DOMAIN) : null)),
    h('div', { class: 'fld' }, h('span', 'Status'), seg), dateW,
    fld('Eyebrow (kleine Zeile über dem Titel, optional)', bindT(h('input', { type: 'text', placeholder: 'Nächster Release / Jetzt streamen' }), () => R.eyebrow, v => R.eyebrow = v)),
    fld('Beschreibung (Link-Vorschau / Google)', bindT(h('textarea', { rows: 3 }), () => R.description, v => R.description = v)),
    fld('Akzentfarbe', h('div', { class: 'row' }, accCol, accTxt)));

  /* --- Bilder --- */
  const setMedia = (name, blob) => { const o = E.media.get(name); if (o) URL.revokeObjectURL(o.url); E.media.set(name, { blob, url: URL.createObjectURL(blob), dirty: true }); E.del.delete(name); };
  const dropper = (label, accept, onFile, current, onClear) => {
    const inp = h('input', { type: 'file', accept, multiple: false }); const box = h('div', { class: 'drop' });
    inp.onchange = async () => { if (!inp.files[0]) return; try { await onFile(inp.files[0]); draw(); changed(); } catch (e) { toast('Bild konnte nicht verarbeitet werden'); console.error(e); } inp.value = ''; };
    const draw = () => { const cur = current(); box.replaceChildren(...[cur ? h('img', { src: assetUrl(cur) }) : null, h('label', { class: 'btn sm', style: 'cursor:pointer' }, cur ? 'Ersetzen' : label, inp), cur ? h('button', { type: 'button', class: 'btn sm bad', onclick: () => { onClear(); draw(); changed(); } }, 'Entfernen') : null].filter(Boolean)); };
    draw(); return box;
  };
  const secVis = h('section', { class: 'card sec' }, h('h2', 'Titel & Cover'),
    fld('Titelbild (transparentes PNG/WebP – wird automatisch zugeschnitten)', dropper('Titelbild wählen', 'image/png,image/webp,image/svg+xml', async f => { const r = await L.procTitle(f); setMedia('title.webp', r.blob); R.titleImage = 'title.webp'; R.titleSize = [r.w, r.h]; }, () => R.titleImage, () => { R.titleImage = null; })),
    fld('Cover (quadratisch, optional – dann steht der Titel als Text)', dropper('Cover wählen', 'image/*', async f => { const r = await L.procCover(f); setMedia('cover.jpg', r.blob); R.cover = 'cover.jpg'; }, () => R.cover, () => { R.cover = null; })));

  /* --- Plattformen --- */
  const plBox = h('div'); const drawPl = () => {
    plBox.replaceChildren(...R.platforms.map((p, i) => h('div', { class: 'pl' }, h('b', String(i + 1)), h('div', { class: 'row plr' }, h('span', { class: 'pln' }, PLATFORMS[p.id] || p.id), bindT(h('input', { type: 'url', placeholder: 'https://…' }), () => p.url, v => p.url = v.trim())),
      h('div', { class: 'row', style: 'gap:4px;flex-wrap:nowrap' }, h('button', { type: 'button', class: 'btn sm', onclick: () => { if (i) { [R.platforms[i - 1], R.platforms[i]] = [R.platforms[i], R.platforms[i - 1]]; drawPl(); changed(); } } }, '↑'), h('button', { type: 'button', class: 'btn sm', onclick: () => { if (i < R.platforms.length - 1) { [R.platforms[i + 1], R.platforms[i]] = [R.platforms[i], R.platforms[i + 1]]; drawPl(); changed(); } } }, '↓'), h('button', { type: 'button', class: 'btn sm bad', onclick: () => { R.platforms.splice(i, 1); drawPl(); changed(); } }, '✕')))));
    const free = Object.keys(PLATFORMS).filter(id => !R.platforms.find(p => p.id === id) && S.icons[id]);
    if (free.length) { const sel = h('select', {}, free.map(id => h('option', { value: id }, PLATFORMS[id]))); plBox.append(h('div', { class: 'row', style: 'margin-top:10px' }, sel, h('button', { type: 'button', class: 'btn sm', onclick: () => { R.platforms.push({ id: sel.value, url: '' }); drawPl(); changed(); } }, '+ Plattform'))); }
  }; drawPl();
  const secPl = h('section', { class: 'card sec' }, h('h2', 'Plattformen'), h('p', { class: 'sub', style: 'margin:-8px 0 14px' }, 'Coming soon: alle Buttons gesperrt. Live: nur Plattformen mit Link werden angezeigt.'), plBox);

  /* --- Hintergrund --- */
  const bg = R.background; const bgBox = h('div'); const bgSeg = h('div', { class: 'seg' });
  const nextName = () => { let n = 1; const all = new Set([...(bg.images || []), ...E.media.keys()]); while (all.has('s' + n + '.jpg')) n++; return 's' + n + '.jpg'; };
  const drawBg = () => {
    bgSeg.replaceChildren(...[['youtube', 'YouTube-Video'], ['slides', 'Foto-Slideshow']].map(([v, t]) => h('button', { type: 'button', class: bg.type === v ? 'on' : '', onclick: () => { bg.type = v; drawBg(); changed(); } }, t)));
    if (bg.type === 'youtube') {
      const ytIn = h('input', { type: 'text', placeholder: 'YouTube-Link oder Video-ID' }); ytIn.value = bg.id || ''; ytIn.oninput = () => { bg.id = L.ytId(ytIn.value); changed(); };
      const snd = h('input', { type: 'checkbox', checked: bg.sound !== false }); snd.onchange = () => { bg.sound = snd.checked; changed(); };
      bgBox.replaceChildren(fld('Musikvideo (läuft stumm als Hintergrund, mit Ton-Button)', ytIn), h('label', { class: 'row', style: 'margin-bottom:14px' }, snd, 'Ton-Button anzeigen'),
        fld('Standbild (wird beim Laden gezeigt & für die Link-Vorschau genutzt)', dropper('Standbild wählen', 'image/*', async f => { const r = await L.procPhoto(f, 1600); setMedia('poster.jpg', r.blob); bg.poster = 'poster.jpg'; }, () => bg.poster, () => { bg.poster = null; })));
    } else {
      const th = h('div', { class: 'th' }); const draw = () => th.replaceChildren(...(bg.images || []).map((f, i) => h('figure', {}, h('img', { src: assetUrl(f) }), h('figcaption', {}, h('span', String(i + 1)), h('span', {}, h('button', { type: 'button', onclick: () => { if (i) { [bg.images[i - 1], bg.images[i]] = [bg.images[i], bg.images[i - 1]]; draw(); changed(); } } }, '‹'), ' ', h('button', { type: 'button', onclick: () => { if (i < bg.images.length - 1) { [bg.images[i + 1], bg.images[i]] = [bg.images[i], bg.images[i + 1]]; draw(); changed(); } } }, '›'), ' ', h('button', { type: 'button', onclick: () => { const n = bg.images.splice(i, 1)[0]; if (E.media.has(n)) { URL.revokeObjectURL(E.media.get(n).url); E.media.delete(n); } else E.del.add(n); draw(); changed(); } }, '✕'))))));
      draw(); const inp = h('input', { type: 'file', accept: 'image/*', multiple: true }); inp.onchange = async () => { for (const f of inp.files) { try { const r = await L.procPhoto(f); const n = nextName(); setMedia(n, r.blob); (bg.images = bg.images || []).push(n); } catch (e) { toast('Bild übersprungen'); } } draw(); changed(); inp.value = ''; };
      const iv = h('input', { type: 'number', min: 2, max: 30, step: 1 }); iv.value = Math.round((bg.interval || 5000) / 1000); iv.oninput = () => { bg.interval = Math.max(2, +iv.value || 5) * 1000; changed(); };
      bgBox.replaceChildren(h('div', { class: 'fld' }, h('span', 'Fotos (Reihenfolge mit ‹ › ändern)'), th), h('div', { class: 'row', style: 'margin-bottom:14px' }, h('label', { class: 'btn sm', style: 'cursor:pointer' }, '+ Fotos', inp)), fld('Sekunden pro Foto', iv));
    }
  }; drawBg();
  const secBg = h('section', { class: 'card sec' }, h('h2', 'Hintergrund'), h('div', { class: 'fld' }, bgSeg), bgBox);

  /* --- Stage (Song-Section) --- */
  const ta = (k, label, cls) => fld(label, bindT(h('textarea', { class: 'code' }), () => E.stage[k], v => E.stage[k] = v));
  const tplSel = h('select', {}, Object.entries(S.tpl).map(([k, t]) => h('option', { value: k }, t.name)));
  const secStage = h('section', { class: 'card sec' }, h('h2', 'Song-Section (Stage)'), h('p', { class: 'sub', style: 'margin:-8px 0 14px' }, 'Das individuelle Design dieses Releases: HTML-Elemente, CSS-Animationen, JS-Effekte. Rahmen (Header, Footer, Buttons) bleibt fix. Neue Looks baut Claude auf Zuruf – hier kannst du sie einfügen und feintunen.'),
    roStage ? h('div', { class: 'note' }, 'Nur Admins dürfen die Stage bearbeiten.') : h('div', { class: 'row', style: 'margin-bottom:14px' }, tplSel, h('button', { type: 'button', class: 'btn sm', onclick: () => { const t = S.tpl[tplSel.value]; if (!confirm('Stage durch Vorlage „' + t.name + '“ ersetzen?')) return; E.stage = { html: t.html, css: t.css, js: t.js }; for (const k of ['html', 'css', 'js']) { ta_els[k].value = E.stage[k]; } changed(); } }, 'Vorlage anwenden')),
    ta('html', 'stage.html'), ta('css', 'stage.css'), ta('js', 'stage.js'));
  const ta_els = {}; secStage.querySelectorAll('textarea').forEach((t, i) => ta_els[['html', 'css', 'js'][i]] = t); if (roStage) secStage.querySelectorAll('textarea').forEach(t => t.disabled = true);

  /* --- Domains & Alias --- */
  const secDom = E.isNew ? h('section', { class: 'card sec' }, h('h2', 'Domain'), h('p', { class: 'sub', style: 'margin-top:-8px' }, 'Beim Veröffentlichen lege ich Repo + GitHub Pages an. Danach zeigt dir dieser Abschnitt die 4 DNS-Einträge, die noch gesetzt werden müssen (sag Claude Bescheid – er trägt sie bei united-domains ein).')) : domainsSection();

  /* --- Vorschau --- */
  const frame = h('iframe', { title: 'Vorschau', sandbox: 'allow-scripts allow-same-origin allow-popups', loading: 'eager' }); const pv = h('div', { class: 'pv' }, frame); let dev = 'm';
  const devSeg = h('div', { class: 'seg' }); const drawDev = () => devSeg.replaceChildren(...[['m', 'Mobil'], ['d', 'Desktop']].map(([v, t]) => h('button', { type: 'button', class: dev === v ? 'on' : '', onclick: () => { dev = v; drawDev(); fit(); } }, t))); drawDev();
  const fit = () => { const w = pv.clientWidth || 380, fw = dev === 'm' ? 390 : 1280, fh = dev === 'm' ? 844 : 800, s = w / fw; frame.style.width = fw + 'px'; frame.style.height = fh + 'px'; frame.style.transform = `scale(${s})`; pv.style.height = fh * s + 'px'; };
  const refresh = () => { frame.srcdoc = previewHtml(); };
  new ResizeObserver(fit).observe(pv);
  const ogBtn = h('button', { type: 'button', class: 'btn sm', onclick: async () => { const b = await ogBlob(); const u = URL.createObjectURL(b); modal('Link-Vorschau (1200×630)', h('img', { src: u, style: 'width:100%;border-radius:14px;margin-top:12px' }), [h('button', { class: 'btn', onclick: e => e.target.closest('.modal').remove() }, 'Schließen')]); } }, 'Link-Vorschau');
  const pubBtn = h('button', { class: 'btn pri', onclick: publish }, E.isNew ? 'Anlegen & veröffentlichen' : 'Veröffentlichen');
  const pvCol = h('aside', { class: 'pvcol' }, h('div', { class: 'row', style: 'margin-bottom:12px' }, devSeg, h('div', { class: 'sp' }), ogBtn), pv, ro ? h('div', { class: 'note', style: 'margin-top:12px' }, 'Nur Ansicht – deine Rolle (Viewer) darf nichts ändern.') : h('div', { class: 'row', style: 'margin-top:14px' }, pubBtn, h('a', { class: 'btn', href: '#/releases' }, 'Zurück')));

  mount(shell('r', h('div', { class: 'head' }, h('div', {}, h1(E.isNew ? 'Neuer Release' : R.title || E.slug), h('p', { class: 'sub' }, E.isNew ? 'Subdomain, Titel, Links & Hintergrund – Live-Vorschau rechts.' : R.domain))), h('div', { class: 'ed' + (ro ? ' ro' : '') }, h('div', {}, secContent, secVis, secPl, secBg, secStage, secDom), pvCol)));
  fit(); refresh();
  addEventListener('beforeunload', e => { if (E && E.dirty) { e.preventDefault(); e.returnValue = ''; } }, { once: false });
  E.subIn = subIn;
}

/* ---- Vorschau-HTML ---- */
function assetUrl(f) { const m = E.media.get(f); if (m) return m.url; if (!E.isNew && E.rel.domain) return `https://${E.rel.domain}/a/${f}`; return '/a/' + f; }
const mapAssets = str => str.replace(/\/a\/([\w.-]+\.(?:jpg|jpeg|png|webp))/g, (m, f) => (['uniquebaby.png', 'ub-small.png'].includes(f) ? m : (E.media.has(f) || !E.isNew ? assetUrl(f) : m)));
function normRel() {
  const r = structuredClone(E.rel); r.title = r.title || 'Titel'; r.artists = r.artists.length ? r.artists : ['unique']; r.domain = r.domain || ((E.subIn && E.subIn.value.trim() || 'vorschau') + '.' + ROOT_DOMAIN);
  const b = r.background; r.og = { bgImage: b.type === 'youtube' ? b.poster : (b.images || [])[0] }; if (b.type === 'youtube') { delete b.images; } else { delete b.id; delete b.poster; delete b.sound; }
  if (b.type === 'slides') b.images = b.images || []; return r;
}
function previewHtml() {
  const rel = normRel(); let html = render(rel, { stageHtml: E.stage.html, icons: S.icons });
  const css = E.stage.css, js = E.stage.js.replace(/<\/script/gi, '<\\/script');
  html = html.replace(/<link rel="stylesheet" href="\/a\/stage\.css[^"]*">/, () => `<style>${css}</style>`).replace(/<script src="\/a\/stage\.js[^"]*" defer><\/script>/, () => `<script>addEventListener('DOMContentLoaded',function(){${js}\n});<\/script>`);
  return mapAssets(html);
}
async function ogBlob() {
  const rel = normRel(), b = rel.background, f = rel.og.bgImage, ld = async u => { try { return await L.loadImg(u); } catch (e) { return null; } };
  return L.makeOg(rel, { bg: f ? await ld(assetUrl(f)) : null, title: rel.titleImage ? await ld(assetUrl(rel.titleImage)) : null, cover: rel.cover ? await ld(assetUrl(rel.cover)) : null, logo: await ld('/a/uniquebaby.png') });
}

/* ---- Domains-Abschnitt ---- */
function domainBox(domain, repo, onRemove) {
  const chips = h('div', { class: 'chips' }), act = h('div', { class: 'row', style: 'margin-top:10px' });
  const sub = domain.replace('.' + ROOT_DOMAIN, '');
  const run = async () => {
    chips.replaceChildren(h('span', { class: 'chip' }, 'prüfe …')); const c = await checkDomain(domain, repo); chips.replaceChildren(...chipsFor(c)); act.replaceChildren();
    act.append(h('button', { class: 'btn sm', onclick: run }, 'Neu prüfen'));
    if (c.dnsOk && c.cert === 'approved' && !c.enforced && can('domain')) act.append(h('button', { class: 'btn sm pri', onclick: async e => { e.target.disabled = true; try { await S.gh.enforceHttps(repo, domain); toast('HTTPS erzwungen'); run(); } catch (x) { toast('Fehler: ' + x.message); e.target.disabled = false; } } }, 'HTTPS erzwingen'));
    if (!c.dnsOk) act.append(h('span', { class: 'sub', style: 'margin:0;font-size:13px' }, 'DNS-Einträge fehlen noch – sag Claude Bescheid.'));
  };
  const tbl = h('table', {}, h('tr', {}, ['Typ', 'Name', 'TTL', 'Wert'].map(x => h('th', x))), PAGES_IPS.map(ip => h('tr', {}, h('td', 'A'), h('td', h('code', sub)), h('td', '600'), h('td', h('code', ip)))));
  const box = h('div', { class: 'card', style: 'background:var(--p2);margin-bottom:12px;padding:16px' }, h('div', { class: 'row' }, h('a', { href: 'https://' + domain, target: '_blank', rel: 'noopener', style: 'font-weight:600' }, domain + ' ↗'), h('div', { class: 'sp' }), onRemove || null), h('div', { style: 'margin-top:10px' }, chips), act,
    h('details', { class: 'dns' }, h('summary', { style: 'cursor:pointer;color:var(--mu)' }, 'DNS-Einträge anzeigen'), tbl, h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn sm', onclick: () => copy(PAGES_IPS.join('\n')) }, 'IPs kopieren'))));
  run(); return box;
}
function domainsSection() {
  const sec = h('section', { class: 'card sec' }, h('h2', 'Domains & Alias'));
  const list = h('div'); const draw = () => { list.replaceChildren(domainBox(E.rel.domain, E.entry.repo), ...(E.entry.aliases || []).map(a => domainBox(a.domain, a.repo, h('span', { class: 'chip' }, 'Alias → Weiterleitung')))); }; draw();
  sec.append(list);
  if (can('domain')) { const sub = h('input', { type: 'text', placeholder: 'weitere Subdomain, z. B. kic', maxLength: 28 }); sec.append(h('div', { class: 'row' }, sub, h('span', { class: 'sub', style: 'margin:0' }, '.' + ROOT_DOMAIN), h('button', { class: 'btn sm', onclick: async () => { const s = sub.value.trim().toLowerCase(); if (!/^[a-z0-9][a-z0-9-]{1,28}$/.test(s)) return toast('Ungültige Subdomain'); await addAlias(s); draw(); sub.value = ''; } }, '+ Alias anlegen')), h('p', { class: 'sub', style: 'font-size:13px' }, 'Ein Alias ist eine zweite Adresse, die auf die Haupt-Domain weiterleitet und dieselbe Link-Vorschau zeigt (GitHub erlaubt pro Repo nur eine Domain).')); }
  return sec;
}

/* ================= Veröffentlichen ================= */
let frameCache = null;
async function frameFiles() {
  if (frameCache) return frameCache; const out = [];
  const get = async (f, path) => { const r = await fetch('/a/' + f, { cache: 'no-store' }); if (!r.ok) throw new Error('Rahmen-Datei fehlt: ' + f); out.push({ path, b64: L.b64(await r.arrayBuffer()) }); };
  for (const f of FRAME) await get(f, 'a/' + f);
  for (const f of ROOTF) await get(f === 'favicon.ico' ? 'fav.ico' : f, f);
  return frameCache = out;
}
const pageFiles = (rel, stage, ogB64) => {
  const html = render(rel, { stageHtml: stage.html, icons: S.icons });
  const nf = html.replace(/<title>[^<]*<\/title>/, '<title>Nicht gefunden | UNIQUEBABY</title>').replace('<meta name="robots" content="index,follow">', '<meta name="robots" content="noindex">');
  return [{ path: 'index.html', text: html }, { path: '404.html', text: nf }, { path: 'CNAME', text: rel.domain + '\n' }, { path: 'robots.txt', text: 'User-agent: *\nAllow: /\n\nSitemap: https://' + rel.domain + '/sitemap.xml\n' }, { path: 'sitemap.xml', text: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>https://' + rel.domain + '/</loc><lastmod>' + new Date().toISOString().slice(0, 10) + '</lastmod></url>\n</urlset>\n' }, { path: 'release.json', text: JSON.stringify(rel, null, 2) + '\n' }, { path: 'a/stage.css', text: stage.css }, { path: 'a/stage.js', text: stage.js }, ...(ogB64 ? [{ path: 'og.jpg', b64: ogB64 }] : [])];
};
const aliasFiles = (a, rel) => [{ path: 'index.html', text: renderAlias(a.domain, rel) }, { path: 'CNAME', text: a.domain + '\n' }, { path: 'robots.txt', text: 'User-agent: *\nDisallow: /\n' }];
const srcFiles = (slug, rel, stage) => [{ path: `releases/${slug}/release.json`, text: JSON.stringify(rel, null, 2) + '\n' }, { path: `releases/${slug}/stage.html`, text: stage.html }, { path: `releases/${slug}/stage.css`, text: stage.css }, { path: `releases/${slug}/stage.js`, text: stage.js }];

async function publish() {
  if (!can('edit')) return;
  const rel = normRel(); const P = progress(E.isNew ? 'Release wird angelegt' : 'Veröffentlichen');
  try {
    if (!rel.title || rel.title === 'Titel' && !E.rel.title) throw new Error('Titel fehlt.');
    if (E.isNew) {
      const sub = (E.subIn.value || '').trim().toLowerCase(); if (!/^[a-z0-9][a-z0-9-]{1,28}$/.test(sub)) throw new Error('Subdomain ungültig (a–z, 0–9, Bindestrich).');
      const reg = await loadReg(true); if (reg.releases.find(r => r.slug === sub)) throw new Error('Diese Subdomain gibt es schon.');
      rel.slug = sub; rel.domain = sub + '.' + ROOT_DOMAIN; E.rel.domain = rel.domain; E.rel.slug = sub;
      const s1 = P.add('Repository „' + sub + '“ anlegen'); await S.gh.createRepo(sub, 'UNIQUEBABY Smart-Link: ' + rel.title); s1.ok(); await sleep(2500);
      const s2 = P.add('GitHub Pages aktivieren'); try { await S.gh.enablePages(sub, rel.domain); } catch (e) { await sleep(3000); await S.gh.enablePages(sub, rel.domain); } s2.ok();
      E.entry = { slug: sub, repo: sub, aliases: [] }; E.slug = sub;
    }
    rel.v = (E.rel.v || 1) + 1; E.rel.v = rel.v; rel.aliases = (E.entry.aliases || []).map(a => a.domain);
    const s3 = P.add('Link-Vorschau-Bild erzeugen'); const og = await ogBlob(); const ogB64 = L.b64(await og.arrayBuffer()); s3.ok();
    const s4 = P.add('Dateien zusammenstellen'); const files = [...await frameFiles(), ...pageFiles(rel, E.stage, ogB64)];
    for (const [n, m] of E.media) if (m.dirty) files.push({ path: 'a/' + n, b64: L.b64(await m.blob.arrayBuffer()) });
    for (const n of E.del) files.push({ path: 'a/' + n, del: true }); s4.ok(files.length + ' Dateien');
    const s5 = P.add('In Repository „' + E.entry.repo + '“ veröffentlichen'); await S.gh.commit(E.entry.repo, files, `${rel.title}: veröffentlicht via UB-Admin (${S.user.email})`); s5.ok();
    for (const a of (E.entry.aliases || [])) { const sa = P.add('Alias ' + a.domain + ' aktualisieren'); await S.gh.commit(a.repo, aliasFiles(a, rel), 'Alias aktualisiert'); sa.ok(); }
    const s6 = P.add('Quelle in Admin-Daten sichern'); const src = srcFiles(E.slug, rel, E.stage);
    if (E.isNew) { const reg = await loadReg(true); reg.releases.push({ slug: E.slug, repo: E.entry.repo, aliases: [] }); src.push({ path: 'releases.json', text: JSON.stringify(reg, null, 2) + '\n' }); }
    await S.gh.commit(DATA, src, `${rel.title}: Quelle (${S.user.email})`); s6.ok();
    for (const m of E.media.values()) m.dirty = false; E.del.clear(); E.rel = rel; S.rels[E.slug] = rel; E.dirty = false;
    const wasNew = E.isNew; E.isNew = false;
    P.add('Fertig').ok('Fertig – GitHub braucht ca. 1 Minute, bis die Änderung live ist.');
    if (wasNew) P.el.append(h('div', { class: 'note' }, h('b', 'Nächster Schritt: '), 'DNS-Einträge für ', h('b', rel.domain), ' setzen (4× A-Record auf die GitHub-IPs). Sag Claude Bescheid – dann ist die Seite in ein paar Minuten erreichbar. Danach hier „HTTPS erzwingen“ klicken.'), h('div', { class: 'row', style: 'margin-top:10px' }, h('a', { class: 'btn pri sm', href: '#/edit/' + E.slug, onclick: () => setTimeout(() => P.el.closest('.modal')?.remove(), 50) }, 'Zum Release →')));
  } catch (e) { console.error(e); P.add('Abbruch').bad(e.message || String(e)); if (e.status === 401 || e.status === 403) P.el.append(h('div', { class: 'note' }, 'Der GitHub-Token hat keine Schreibrechte (Scope „repo“ nötig) oder ist abgelaufen.')); }
  P.end();
}
async function addAlias(sub) {
  const P = progress('Alias anlegen'); const domain = sub + '.' + ROOT_DOMAIN, repo = `${E.entry.repo}-alias-${sub}`;
  try {
    const s1 = P.add('Repository anlegen'); await S.gh.createRepo(repo, 'Alias-Weiterleitung ' + domain); s1.ok(); await sleep(2500);
    const s2 = P.add('Pages aktivieren'); try { await S.gh.enablePages(repo, domain); } catch (e) { await sleep(3000); await S.gh.enablePages(repo, domain); } s2.ok();
    const s3 = P.add('Weiterleitung veröffentlichen'); const a = { domain, repo }; await S.gh.commit(repo, aliasFiles(a, E.rel), 'Alias'); s3.ok();
    const reg = await loadReg(true); const en = reg.releases.find(r => r.slug === E.slug); en.aliases = [...(en.aliases || []), a]; E.entry = en;
    await S.gh.commit(DATA, [{ path: 'releases.json', text: JSON.stringify(reg, null, 2) + '\n' }], 'Alias ' + domain); P.add('Fertig').ok('Fertig – jetzt DNS-Einträge setzen lassen.');
  } catch (e) { P.add('Abbruch').bad(e.message); }
  P.end();
}
async function rebuildAll() {
  if (!confirm('Aktuellen Rahmen (frame.css/js, Fonts) in ALLE Releases neu veröffentlichen?')) return;
  const P = progress('Rahmen ausrollen'); const reg = await loadReg(true);
  for (const e of reg.releases) {
    const st = P.add(e.slug);
    try {
      const g = f => S.gh.text(DATA, `releases/${e.slug}/${f}`); const [rj, sh, sc, sj] = await Promise.all([g('release.json'), g('stage.html'), g('stage.css'), g('stage.js')]);
      const rel = JSON.parse(rj); rel.v = (rel.v || 1) + 1; const stage = { html: sh || '', css: sc || '', js: sj || '' };
      await S.gh.commit(e.repo, [...await frameFiles(), ...pageFiles(rel, stage, null)], 'Rahmen-Update via UB-Admin');
      for (const a of (e.aliases || [])) await S.gh.commit(a.repo, aliasFiles(a, rel), 'Alias aktualisiert');
      await S.gh.commit(DATA, srcFiles(e.slug, rel, stage), 'Rahmen-Update'); S.rels[e.slug] = rel; st.ok(e.slug + ' aktualisiert');
    } catch (x) { st.bad(e.slug + ': ' + x.message); }
  }
  P.end();
}

/* ================= Benutzer (Konten auf dem Server) ================= */
async function usersView() {
  mount(shell('u', h('div', { class: 'card' }, 'Lade …')));
  const { users } = await apiCall('users_list');
  const setPw = u => { const p = h('input', { type: 'text', value: L.genPw() }); const m = modal('Neues Passwort für ' + u.name, h('div', { class: 'fld', style: 'margin-top:14px' }, h('span', 'Neues Passwort (mind. 10 Zeichen) – meldet die Person überall ab'), p), [h('button', { class: 'btn', onclick: () => m.close() }, 'Abbrechen'), h('button', { class: 'btn pri', onclick: async () => { try { await apiCall('user_save', { email: u.email, role: u.role, password: p.value }); m.close(); copy(p.value); toast('Gesetzt & kopiert'); } catch (e) { toast(e.message); } } }, 'Setzen')]); };
  let shows = null; try { shows = (await RX.api('me')).shows; } catch (e) { }
  const rx = u => { const s = shows && shows.find(x => x.owner === u.email); return h('td', {}, shows ? RX.sw(!!s && !s.cfg.off, u.name + ' darf mit UB REACT streamen', async v => { const free = shows.find(x => !x.owner && u.name.toLowerCase().includes(x.slug)); await RX.api('access', { email: u.email, name: u.name, on: v, show: free ? free.id : 0 }); toast(v ? u.name + ' darf jetzt streamen' : u.name + ' ist gesperrt'); }) : '–'); };
  const rows = users.map(u => { const me = u.email === S.user.email;
    const sel = h('select', { disabled: me }, Object.entries(ROLES).map(([k, v]) => h('option', { value: k, selected: u.role === k }, v))); sel.onchange = async () => { try { await apiCall('user_save', { email: u.email, role: sel.value }); toast('Rolle geändert'); } catch (e) { toast(e.message); } };
    return h('tr', {}, h('td', {}, h('b', u.name), me ? h('span', { class: 'chip', style: 'margin-left:8px' }, 'du') : null), h('td', u.email), h('td', sel), h('td', String(u.passkeys || 0)), rx(u), h('td', {}, h('div', { class: 'row', style: 'gap:6px;flex-wrap:nowrap' }, me ? null : h('button', { class: 'btn sm', onclick: () => setPw(u) }, 'Passwort setzen'), me ? null : h('button', { class: 'btn sm bad', onclick: async () => { if (!confirm(u.email + ' löschen?')) return; try { await apiCall('user_delete', { email: u.email }); toast('Gelöscht'); usersView(); } catch (e) { toast(e.message); } } }, 'Löschen')))); });
  const n = h('input', { type: 'text', placeholder: 'Name' }), em = h('input', { type: 'email', placeholder: 'E-Mail' }), rs = h('select', {}, Object.entries(ROLES).map(([k, v]) => h('option', { value: k, selected: k === 'editor' }, v))), pw = h('input', { type: 'text', value: L.genPw() }), hst = h('input', { type: 'checkbox' });
  const add = h('form', { class: 'card', onsubmit: async e => { e.preventDefault(); try { await apiCall('user_save', { email: em.value.trim().toLowerCase(), name: n.value.trim(), role: rs.value, password: pw.value }); if (hst.checked) await RX.api('access', { email: em.value.trim().toLowerCase(), name: n.value.trim(), on: true, show: 0 }); copy(pw.value); toast('Angelegt – Passwort kopiert'); usersView(); } catch (x) { toast(x.message); } } },
    h('h2', { style: 'margin-bottom:14px' }, 'Benutzer hinzufügen'), h('div', { class: 'two' }, h('label', { class: 'fld' }, h('span', 'Name'), n), h('label', { class: 'fld' }, h('span', 'E-Mail'), em)), h('div', { class: 'two' }, h('label', { class: 'fld' }, h('span', 'Rolle'), rs), h('label', { class: 'fld' }, h('span', 'Start-Passwort'), pw)), h('label', { class: 'ubrChk' }, hst, 'Darf mit UB REACT streamen'), h('button', { class: 'btn pri', type: 'submit' }, 'Anlegen'));
  const row = (t, a, e, v) => [h('span', t), h('span', { class: a ? 'y' : 'n' }, a ? '✓' : '–'), h('span', { class: e ? 'y' : 'n' }, e ? '✓' : '–'), h('span', { class: v ? 'y' : 'n' }, v ? '✓' : '–')];
  mount(shell('u', h('div', { class: 'head' }, h('div', {}, h1('Benutzer & Rechte'), h('p', { class: 'sub' }, 'Eigene Konten auf deinem Server – niemand braucht einen GitHub-Token.'))),
    h('div', { class: 'card', style: 'margin-bottom:16px;overflow:auto' }, h('table', { class: 'tbl' }, h('thead', h('tr', {}, ['Name', 'E-Mail', 'Rolle', 'Passkeys', 'UB REACT', ''].map(x => h('th', x)))), h('tbody', rows))), add,
    h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', { style: 'margin-bottom:14px' }, 'Rechte-Matrix'), h('div', { class: 'perm' }, h('span', ''), h('span', 'Admin'), h('span', 'Editor'), h('span', 'Viewer'),
      ...row('Releases ansehen & Vorschau', 1, 1, 1), ...row('Inhalte, Links, Status, Medien ändern', 1, 1, 0), ...row('Veröffentlichen', 1, 1, 0), ...row('Song-Section (Stage-Code) bearbeiten', 1, 0, 0), ...row('Neue Releases, Domains, Alias, HTTPS', 1, 0, 0), ...row('Benutzer verwalten, Rahmen ausrollen', 1, 0, 0))),
    h('div', { class: 'note', style: 'margin-top:16px' }, h('b', 'Sicherheit: '), 'Passwörter liegen nur als Hash auf dem Server, Face ID über Passkeys (WebAuthn). GitHub-Aktionen laufen über den Server – Viewer dürfen dort nur lesen.')));
  tableLabels();
}
function pwModal() {
  const o = h('input', { type: 'password', autocomplete: 'current-password' }), n = h('input', { type: 'password', autocomplete: 'new-password' }), er = h('div', { class: 'err' });
  const m = modal('Passwort ändern', h('div', { style: 'margin-top:14px' }, h('label', { class: 'fld' }, h('span', 'Aktuelles Passwort'), o), h('label', { class: 'fld' }, h('span', 'Neues Passwort (mind. 10 Zeichen)'), n), h('p', { class: 'sub' }, 'Andere Geräte werden danach abgemeldet. Face ID bleibt aktiv.'), er), [h('button', { class: 'btn', onclick: () => m.close() }, 'Abbrechen'), h('button', { class: 'btn pri', onclick: async () => {
    try { const r = await apiCall('pw_change', { old: o.value, new: n.value }); m.close(); toast('Passwort geändert' + (r.ended ? ' · ' + r.ended + ' Gerät(e) abgemeldet' : '')); } catch (e) { er.textContent = e.message; }
  } }, 'Speichern')]);
}

/* ================= Seiten (Monitor) ================= */
const SITES = [['uniquebaby.de', 'Hauptseite – WordPress-Hosting bei united-domains (Änderungen macht Claude per Upload)'], ['gelo.uniquebaby.de', 'Portfolio (GitHub Pages)'], ['ubgrade.uniquebaby.de', 'UBGrade'], ['ubtune.uniquebaby.de', 'UBTune'], ['ubopen.uniquebaby.de', 'UBOpen & Convert'], ['ubmaster.uniquebaby.de', 'UBMaster'], ['flow.uniquebaby.de', 'UBFlow'], ['ubvfx.uniquebaby.de', 'UBVFX'], ['ubdrip.uniquebaby.de', 'UBDrip']];
async function sitesView() {
  mount(shell('s', h('div', { class: 'card' }, 'Prüfe Seiten …'))); const reg = await loadReg();
  const all = [...SITES, ...reg.releases.flatMap(e => { const r = S.rels[e.slug]; return [[r ? r.domain : e.slug, 'Smart-Link: ' + (r ? r.title : e.slug)], ...(e.aliases || []).map(a => [a.domain, 'Alias → ' + (r ? r.domain : '')])]; })];
  const rows = all.map(([d, note]) => { const st = h('span', { class: 'chip' }, 'prüfe …'), ms = h('td'); (async () => { const t0 = performance.now(); try { await fetch('https://' + d + '/favicon.ico?t=' + Date.now(), { mode: 'no-cors', cache: 'no-store' }); st.className = 'chip ok'; st.replaceChildren(h('i'), 'online'); ms.textContent = Math.round(performance.now() - t0) + ' ms'; } catch (e) { st.className = 'chip bad'; st.replaceChildren(h('i'), 'nicht erreichbar'); } })(); return h('tr', {}, h('td', h('a', { href: 'https://' + d, target: '_blank', rel: 'noopener' }, d)), h('td', st), ms, h('td', { class: 'sub', style: 'margin:0' }, note)); });
  mount(shell('s', h('div', { class: 'head' }, h('div', {}, h1('Seiten'), h('p', { class: 'sub' }, 'Status aller UNIQUEBABY-Adressen (HTTPS-Erreichbarkeit aus deinem Browser).'))), h('div', { class: 'card', style: 'overflow:auto' }, h('table', { class: 'tbl' }, h('thead', h('tr', {}, ['Adresse', 'Status', 'Antwort', 'Info'].map(x => h('th', x)))), h('tbody', rows))),
    h('div', { class: 'note', style: 'margin-top:16px' }, h('b', 'Hinweis: '), 'uniquebaby.de selbst läuft auf WordPress-Hosting (nur per SFTP/Datei-Upload), nicht auf GitHub – die Inhalte der Hauptseite lassen sich deshalb nicht von diesem Panel aus ändern. Die Smart-Link-Seiten dagegen komplett.')));
}

/* ================= Aktivität ================= */
async function activityView() {
  mount(shell('a', h('div', { class: 'card' }, 'Lade …'))); const reg = await loadReg(); const items = [];
  await Promise.all(reg.releases.map(async e => { try { (await S.gh.commits(e.repo, 8)).forEach(c => items.push({ r: (S.rels[e.slug] || {}).title || e.slug, m: c.commit.message.split('\n')[0], t: c.commit.author.date, u: c.html_url })); } catch (x) { } }));
  items.sort((a, b) => new Date(b.t) - new Date(a.t));
  mount(shell('a', h('div', { class: 'head' }, h('div', {}, h1('Aktivität'), h('p', { class: 'sub' }, 'Letzte Veröffentlichungen aller Releases.'))), h('div', { class: 'card' }, h('ul', { class: 'tl' }, items.slice(0, 40).map(i => h('li', {}, h('time', 'vor ' + ago(i.t)), h('div', {}, h('b', i.r), ' · ', h('a', { href: i.u, target: '_blank', rel: 'noopener', style: 'color:var(--mu)' }, i.m))))))));
}

initFx(); tableLabels();
boot();
pullToRefresh(async () => { if (S.user) await route(); });
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => { }));
