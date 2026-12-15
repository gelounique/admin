/* UB-Admin – Bibliothek: Krypto (Passwort-Hash, Token-Tresor), GitHub-API, Bildverarbeitung, OG-Bild */
export const OWNER = 'gelounique', DATA = 'ub-admin-data', ROOT_DOMAIN = 'uniquebaby.de';
export const PAGES_IPS = ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'];
const enc = new TextEncoder(), dec = new TextDecoder();
export const b64 = buf => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
export const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const utf8b64 = t => b64(enc.encode(t));
export const rand = n => crypto.getRandomValues(new Uint8Array(n));

/* ---------- Passwort (PBKDF2-SHA256, 310k Runden, Salt pro Nutzer) ---------- */
async function pbkdf2(pw, salt, iter) { const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']); return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, 256); }
export async function hashPw(pw) { const s = rand(16); return `pbkdf2$310000$${b64(s)}$${b64(await pbkdf2(pw, s, 310000))}`; }
export async function verifyPw(pw, stored) { const [, it, s, h] = String(stored).split('$'); if (!h) return false; return b64(await pbkdf2(pw, unb64(s), +it)) === h; }

/* ---------- Token-Tresor (AES-GCM, Schlüssel aus Passwort; nur im Browser dieses Geräts) ---------- */
async function aesKey(pw, salt) { const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 200000 }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
export async function seal(pw, text) { const s = rand(16), iv = rand(12); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(pw, s), enc.encode(text)); return { s: b64(s), i: b64(iv), c: b64(ct) }; }
export async function unseal(pw, v) { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(v.i) }, await aesKey(pw, unb64(v.s)), unb64(v.c)); return dec.decode(pt); }
export const genPw = () => { const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return Array.from(rand(16), x => a[x % a.length]).join(''); };

/* ---------- GitHub-API ---------- */
export class GH {
  constructor(token) { this.t = token; }
  async req(method, path, body, raw) {
    const r = await fetch('https://api.github.com' + path, { method, cache: 'no-store', headers: { Authorization: 'Bearer ' + this.t, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 204) return null;
    const txt = await r.text(); let j = txt; if (!raw || !r.ok) { try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = txt; } }
    if (!r.ok) { const e = new Error((j && j.message) || r.statusText); e.status = r.status; e.data = j; throw e; }
    return j;
  }
  me() { return this.req('GET', '/user'); }
  async text(repo, path) { try { return await this.req('GET', `/repos/${OWNER}/${repo}/contents/${path}?ref=main&t=${Date.now()}`, null, true); } catch (e) { if (e.status === 404) return null; throw e; } }
  async json(repo, path) { const t = await this.text(repo, path); return t == null ? null : JSON.parse(t); }
  async sha(repo, path) { try { return (await this.req('GET', `/repos/${OWNER}/${repo}/contents/${path}?ref=main&t=${Date.now()}`)).sha; } catch (e) { if (e.status === 404) return null; throw e; } }
  async putText(repo, path, text, message) { const sha = await this.sha(repo, path); return this.req('PUT', `/repos/${OWNER}/${repo}/contents/${path}`, { message, content: utf8b64(text), branch: 'main', ...(sha ? { sha } : {}) }); }
  /* mehrere Dateien in EINEM Commit. files: {path,text}|{path,b64}|{path,del:true} */
  async commit(repo, files, message) {
    const base = `/repos/${OWNER}/${repo}`;
    const ref = await this.req('GET', `${base}/git/ref/heads/main`); const parent = ref.object.sha;
    const pc = await this.req('GET', `${base}/git/commits/${parent}`);
    const tree = [];
    for (const f of files) {
      if (f.del) { tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null }); continue; }
      const b = await this.req('POST', `${base}/git/blobs`, f.b64 != null ? { content: f.b64, encoding: 'base64' } : { content: f.text, encoding: 'utf-8' });
      tree.push({ path: f.path, mode: '100644', type: 'blob', sha: b.sha });
    }
    const t = await this.req('POST', `${base}/git/trees`, { base_tree: pc.tree.sha, tree });
    const c = await this.req('POST', `${base}/git/commits`, { message, tree: t.sha, parents: [parent] });
    await this.req('PATCH', `${base}/git/refs/heads/main`, { sha: c.sha });
    return c.sha;
  }
  createRepo(name, description) { return this.req('POST', '/user/repos', { name, description, private: false, auto_init: true, has_issues: false, has_wiki: false, has_projects: false }); }
  async enablePages(repo, domain) {
    try { await this.req('POST', `/repos/${OWNER}/${repo}/pages`, { source: { branch: 'main', path: '/' } }); } catch (e) { if (e.status !== 409) throw e; }
    if (domain) await this.req('PUT', `/repos/${OWNER}/${repo}/pages`, { cname: domain, source: { branch: 'main', path: '/' } });
  }
  pages(repo) { return this.req('GET', `/repos/${OWNER}/${repo}/pages`).catch(e => { if (e.status === 404) return null; throw e; }); }
  enforceHttps(repo, domain) { return this.req('PUT', `/repos/${OWNER}/${repo}/pages`, { cname: domain, https_enforced: true, source: { branch: 'main', path: '/' } }); }
  commits(repo, n = 6) { return this.req('GET', `/repos/${OWNER}/${repo}/commits?per_page=${n}`); }
}

/* GitHub über den eigenen Server: der Token liegt nur noch dort, das Gerät kennt nur seine Sitzung */
export class ProxyGH extends GH {
  constructor(sess, call) { super(sess); this.call = call; }
  async req(method, path, body, raw) {
    const j = await this.call('gh', { m: method, p: path, b: body == null ? null : body, raw: !!raw });
    if (j.s === 204) return null;
    const txt = j.b != null ? j.b : (j.b64 != null ? dec.decode(unb64(j.b64)) : '');
    let o = txt; if (!raw || j.s >= 300) { try { o = txt ? JSON.parse(txt) : null; } catch (e) { o = txt; } }
    if (j.s < 200 || j.s >= 300) { const e = new Error((o && o.message) || ('GitHub ' + j.s)); e.status = j.s; e.data = o; throw e; }
    return o;
  }
}
export const b64u = buf => b64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64u = s => unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));

/* ---------- DNS-Check über DNS-over-HTTPS ---------- */
export async function dnsA(name) { try { const r = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=A`, { cache: 'no-store' }); const j = await r.json(); return (j.Answer || []).filter(a => a.type === 1).map(a => a.data); } catch (e) { return null; } }

/* ---------- Bilder ---------- */
export const toBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));
export async function loadImg(src) { const im = new Image(); im.decoding = 'async'; im.crossOrigin = 'anonymous'; im.src = src instanceof Blob ? URL.createObjectURL(src) : src; await im.decode(); return im; }
function fit(im, maxW, maxH = 99999) { const s = Math.min(1, maxW / im.naturalWidth, maxH / im.naturalHeight); const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; }
export async function procPhoto(file, maxW = 1920) { const c = fit(await loadImg(file), maxW); return { blob: await toBlob(c, 'image/jpeg', .82), w: c.width, h: c.height }; }
export async function procCover(file) { const im = await loadImg(file), s = Math.min(im.naturalWidth, im.naturalHeight); const c = document.createElement('canvas'); c.width = c.height = Math.min(800, s); c.getContext('2d').drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, c.width, c.height); return { blob: await toBlob(c, 'image/jpeg', .9), w: c.width, h: c.height }; }
export async function procTitle(file) {
  const im = await loadImg(file), full = document.createElement('canvas'); full.width = im.naturalWidth; full.height = im.naturalHeight;
  const x = full.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, full.width, full.height).data;
  let l = full.width, t = full.height, r = 0, b = 0; for (let yy = 0; yy < full.height; yy++) for (let xx = 0; xx < full.width; xx++) if (d[(yy * full.width + xx) * 4 + 3] > 12) { if (xx < l) l = xx; if (xx > r) r = xx; if (yy < t) t = yy; if (yy > b) b = yy; }
  if (r <= l) { l = 0; t = 0; r = full.width - 1; b = full.height - 1; }
  const pad = 60, sx = Math.max(0, l - pad), sy = Math.max(0, t - pad), sw = Math.min(full.width, r + pad) - sx, sh = Math.min(full.height, b + pad) - sy, s = Math.min(1, 2000 / sw);
  const c = document.createElement('canvas'); c.width = Math.round(sw * s); c.height = Math.round(sh * s); c.getContext('2d').drawImage(full, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return { blob: await toBlob(c, 'image/webp', .92), w: c.width, h: c.height };
}

/* ---------- OG-Bild 1200x630 im Browser (Gegenstück zu renderOg im Builder) ---------- */
export async function makeOg(rel, imgs) {
  const W = 1200, H = 630, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  await Promise.all([document.fonts.load('700 46px "Instrument Sans"'), document.fonts.load('500 26px "Instrument Sans"'), document.fonts.load('600 24px "Instrument Sans"')]);
  x.fillStyle = '#050506'; x.fillRect(0, 0, W, H);
  const bg = imgs.bg; if (bg) { const s = Math.max(W / bg.naturalWidth, H / bg.naturalHeight), w = bg.naturalWidth * s, h = bg.naturalHeight * s; x.filter = 'saturate(1.1)'; x.drawImage(bg, (W - w) / 2, (H - h) / 2, w, h); x.filter = 'none'; }
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(5,5,6,.82)'); g.addColorStop(.45, 'rgba(5,5,6,.5)'); g.addColorStop(1, 'rgba(5,5,6,.92)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const acc = rel.accent || '#ffffff', soon = rel.status !== 'live', by = rel.artists.length > 1 ? rel.artists.slice(0, -1).join(', ') + ' & ' + rel.artists.at(-1) : (rel.artists[0] || '');
  const eb = rel.eyebrow || (soon ? 'Nächster Release' : 'Jetzt streamen');
  let vh = 0, vis = null; if (rel.cover && imgs.cover) { vh = 300; vis = 'cover'; } else if (imgs.title) { vh = 880 * imgs.title.naturalHeight / imgs.title.naturalWidth; vis = 'title'; } else { vh = 110; vis = 'text'; }
  const total = 26 + 26 + vh + 26 + 46, top = (H - 30 - total) / 2; let y = top;
  x.textBaseline = 'top'; x.textAlign = 'left'; x.font = '500 26px "Instrument Sans"'; const ew = x.measureText(eb).width, ex = (W - (ew + 24)) / 2;
  x.fillStyle = acc; x.shadowColor = acc; x.shadowBlur = 16; x.beginPath(); x.arc(ex + 6, y + 13, 6, 0, 7); x.fill(); x.shadowBlur = 0; x.fillText(eb, ex + 24, y); y += 52;
  if (vis === 'title') { x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 40; x.shadowOffsetY = 20; x.drawImage(imgs.title, (W - 880) / 2, y, 880, vh); x.shadowBlur = 0; x.shadowOffsetY = 0; }
  else if (vis === 'cover') { x.save(); x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 60; x.shadowOffsetY = 30; x.beginPath(); x.roundRect((W - 300) / 2, y, 300, 300, 22); x.clip(); x.drawImage(imgs.cover, (W - 300) / 2, y, 300, 300); x.restore(); }
  else { x.fillStyle = '#f4f4f6'; x.font = '700 110px "Instrument Sans"'; x.textAlign = 'center'; x.fillText(rel.title, W / 2, y); x.textAlign = 'left'; }
  y += vh + 26; x.font = '700 46px "Instrument Sans"'; x.textAlign = 'center'; x.fillStyle = '#f4f4f6'; x.fillText(by, W / 2, y); x.textAlign = 'left';
  if (imgs.logo) x.drawImage(imgs.logo, 48, H - 34 - 24, 24 * imgs.logo.naturalWidth / imgs.logo.naturalHeight, 24);
  const label = soon ? 'Bald überall streamen' : 'Jetzt streamen'; x.font = '600 24px "Instrument Sans"'; const lw = x.measureText(label).width + 44;
  x.fillStyle = '#f4f4f6'; x.beginPath(); x.roundRect(W - 48 - lw, H - 34 - 48, lw, 48, 24); x.fill(); x.fillStyle = '#050506'; x.fillText(label, W - 48 - lw + 22, H - 34 - 48 + 12);
  return toBlob(c, 'image/jpeg', .86);
}
export const ytId = s => { const m = /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(s || '') || /^([\w-]{11})$/.exec((s || '').trim()); return m ? m[1] : ''; };
