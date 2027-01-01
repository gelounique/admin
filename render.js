/* UNIQUEBABY Smart-Link – gemeinsamer Renderer (Node + Browser). Reine Funktionen, keine Node-APIs. */
export const PLATFORMS = {
  'spotify': 'Spotify', 'apple-music': 'Apple Music', 'youtube': 'YouTube', 'youtube-music': 'YouTube Music',
  'deezer': 'Deezer', 'tidal': 'Tidal', 'amazon-music': 'Amazon Music', 'soundcloud': 'SoundCloud'
};
export const ARROW = '<svg class="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hex2rgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return '255,255,255'; const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(','); };
const fmtDate = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? `${m[3]}.${m[2]}.${m[1]}` : 'XX.XX.XXXX'; };
const artistsText = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' & ' + a.at(-1) : (a[0] || '');
const artistsHtml = a => a.map(esc).join(' <span>&amp;</span> ');

export function render(rel, { stageHtml = '', icons }) {
  const url = `https://${rel.domain}/`;
  const by = artistsText(rel.artists);
  const soon = rel.status !== 'live';
  const ogTitle = `${rel.title} – ${by}`;
  const desc = rel.description || (soon ? `${rel.title} von ${by} – bald überall, wo es Musik gibt.` : `${rel.title} von ${by} – jetzt überall streamen.`);
  const live = rel.platforms.filter(p => p.url);
  const rows = rel.platforms.filter(p => soon || p.url).map(p => {
    const name = p.label || PLATFORMS[p.id] || p.id, ic = icons[p.id];
    if (!ic) throw new Error('Kein Icon für Plattform: ' + p.id);
    const svg = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ic}"/></svg>`;
    if (soon || !p.url) return `<li><span class="sl-btn is-lock" aria-disabled="true">${svg}<span class="n">${esc(name)}</span><span class="tag">Bald</span></span></li>`;
    return `<li><a class="sl-btn" href="${esc(p.url)}" target="_blank" rel="noopener" data-p="${esc(p.id)}"${p.note && p.noteUntil ? ` data-note="${esc(p.note)}" data-note-until="${esc(p.noteUntil)}"` : ''}>${svg}<span class="n">${esc(name)}</span>${ARROW}</a></li>`;
  });
  const visual = rel.cover
    ? `<div class="sl-art"><img src="/a/${esc(rel.cover)}" alt="Cover ${esc(rel.title)}" width="680" height="680"></div><h1 class="sl-title">${esc(rel.title)}</h1>`
    : !rel.titleImage ? `<h1 class="sl-title">${esc(rel.title)}</h1>`
    : `<h1 class="sl-title-img"><img src="/a/${esc(rel.titleImage)}" alt="${esc(rel.title)}" width="${(rel.titleSize||[2400,884])[0]}" height="${(rel.titleSize||[2400,884])[1]}" decoding="async"></h1>`;
  const date = soon ? `<p class="sl-date"><span class="l">Release</span><b>${fmtDate(rel.releaseDate)}</b></p><p class="sl-hint">Die Streaming-Links gehen mit dem Release live.</p>` : '';
  const jsonld = { '@context': 'https://schema.org', '@type': 'MusicRecording', name: rel.title, url, byArtist: rel.artists.map(n => ({ '@type': 'MusicGroup', name: n })), publisher: { '@type': 'Organization', name: 'UNIQUEBABY', url: 'https://uniquebaby.de/' } };
  if (!soon) { jsonld.image = `${url}og.jpg`; if (live.length) jsonld.sameAs = live.map(p => p.url); if (rel.releaseDate) jsonld.datePublished = rel.releaseDate; if (rel.isrc) jsonld.isrcCode = rel.isrc; if (rel.duration) jsonld.duration = rel.duration; }
  const sl = { status: rel.status, bg: { ...rel.background, images: (rel.background.images || []).map(f => '/a/' + f), fallback: rel.background.fallback?.length ? rel.background.fallback.map(f => '/a/' + f) : undefined, sources: (rel.background.sources || []).map(s => ({ ...s, src: '/a/' + s.src })), poster: rel.background.poster ? '/a/' + rel.background.poster : undefined } };
  const first = sl.bg.images?.[0] || sl.bg.fallback?.[0] || (sl.bg.type === 'youtube' ? sl.bg.poster : undefined);
  const stylesheet = (href) => `<link rel="stylesheet" href="${href}">`;
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(ogTitle)} | UNIQUEBABY</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#050506">
<link rel="canonical" href="${url}">
<meta name="robots" content="index,follow">
<meta property="og:type" content="website">
<meta property="og:site_name" content="UNIQUEBABY">
<meta property="og:locale" content="de_DE">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(ogTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${url}og.jpg?v=${rel.v || 1}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogTitle)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(ogTitle)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${url}og.jpg?v=${rel.v || 1}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/a/instrumentsans-latin-v.woff2" as="font" type="font/woff2" crossorigin>
${first ? `<link rel="preload" href="${first}" as="image">` : ''}
${stylesheet('/a/frame.css?v=' + (rel.v || 1))}
${stylesheet('/a/stage.css?v=' + (rel.v || 1))}
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
</head>
<body>
<div class="ld" id="ld" aria-hidden="true"><div class="ld-in"><svg viewBox="0 0 100 100"><circle class="t" cx="50" cy="50" r="46"/><circle class="p" cx="50" cy="50" r="46"/></svg><img src="/a/ub-small.png" alt="" width="46" height="23"></div></div>
<div class="grain" aria-hidden="true"></div>
<header class="sl-h"><a class="sl-logo" href="https://uniquebaby.de/" aria-label="UNIQUEBABY Startseite"><img src="/a/uniquebaby.png" alt="UNIQUEBABY" width="140" height="17"></a><a class="pill" href="https://uniquebaby.de/#aktuell">Mehr Musik ${ARROW.replace('class="go" ', '')}</a></header>
<main class="sl-stage" id="stage" style="--acc:${esc(rel.accent || '#ffffff')};--acc-rgb:${hex2rgb(rel.accent)}">
<div class="sl-bg" id="bg" aria-hidden="true"></div>
<div class="sl-shade" aria-hidden="true"></div>
${stageHtml}
<section class="sl-in" aria-label="${esc(rel.title)}">
<p class="sl-eb"><i class="sl-dot" aria-hidden="true"></i>${esc(rel.eyebrow || (soon ? 'Nächster Release' : 'Jetzt streamen'))}</p>
${visual}
<p class="sl-by">${artistsHtml(rel.artists)}</p>
${date}
<ul class="sl-links">${rows.join('')}</ul>
</section>
</main>
<footer class="sl-f"><div class="sl-f-in"><div class="sl-f-l"><img src="/a/uniquebaby.png" alt="UNIQUEBABY" width="124" height="15"><span>© UNIQUEBABY ${new Date().getFullYear()}</span></div><nav aria-label="Rechtliches"><a href="https://uniquebaby.de/">Startseite</a><a href="https://uniquebaby.de/kontakt">Kontakt</a><a href="https://uniquebaby.de/impressum">Impressum</a><a href="https://uniquebaby.de/datenschutz">Datenschutz</a></nav></div></footer>
<script>window.SL=${JSON.stringify(sl)};</script>
<script src="/a/frame.js?v=${rel.v || 1}" defer></script>
<script src="https://uniquebaby.de/api/t.js" defer></script>
<script src="/a/stage.js?v=${rel.v || 1}" defer></script>
</body>
</html>
`;
}


/* OG-Bild (1200x630): echte Schriften via Headless-Chrome, danach JPEG via Pillow */
export function renderOg(rel) {
  const soon = rel.status !== 'live', by = artistsHtml(rel.artists);
  const bgImg = rel.og?.bgImage || (rel.background.images || [])[0];
  const art = rel.cover ? `<img class="cv" src="a/${esc(rel.cover)}" alt="">` : '';
  const title = rel.cover ? `<h1>${esc(rel.title)}</h1>` : `<img class="tt" src="a/${esc(rel.titleImage)}" alt="">`;
  return `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:"Instrument Sans";font-weight:400 700;src:url(a/instrumentsans-latin-v.woff2) format("woff2")}
*{box-sizing:border-box;margin:0}html,body{width:1200px;height:630px;overflow:hidden;background:#050506;font-family:"Instrument Sans",sans-serif;color:#f4f4f6}
.bg{position:absolute;inset:0;background:url(a/${esc(bgImg || '')}) center/cover;filter:saturate(1.1)}
.sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,5,6,.82),rgba(5,5,6,.5) 45%,rgba(5,5,6,.92)),radial-gradient(70% 70% at 50% 45%,rgba(0,0,0,.35),transparent)}
.c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;padding-bottom:30px;text-align:center}
.eb{font-weight:500;font-size:26px;color:${esc(rel.accent || '#fff')};display:flex;gap:12px;align-items:center}.eb i{width:12px;height:12px;border-radius:50%;background:currentColor;box-shadow:0 0 16px currentColor}
.tt{width:880px;filter:drop-shadow(0 0 40px rgba(${hex2rgb(rel.accent)},.3)) drop-shadow(0 20px 40px rgba(0,0,0,.85))}
.cv{width:300px;height:300px;border-radius:22px;object-fit:cover;box-shadow:0 30px 80px rgba(0,0,0,.7)}
h1{font-size:110px;font-weight:700;letter-spacing:-.055em;line-height:.95}
.by{font-size:46px;font-weight:700;letter-spacing:-.03em}.by span{color:${esc(rel.accent || '#fff')}}
.ft{position:absolute;left:48px;right:48px;bottom:34px;display:flex;justify-content:space-between;align-items:center}
.ft img{height:24px}.ft b{font-size:24px;font-weight:600;padding:12px 22px;border-radius:999px;background:#f4f4f6;color:#050506;letter-spacing:-.01em}
</style><div class="bg"></div><div class="sh"></div><div class="c"><p class="eb"><i></i>${esc(rel.eyebrow || (soon ? 'Nächster Release' : 'Jetzt streamen'))}</p>${art}${title}<p class="by">${by}</p></div>
<div class="ft"><img src="a/uniquebaby.png" alt=""><b>${soon ? 'Bald überall streamen' : 'Jetzt streamen'}</b></div>`;
}


/* Alias-Subdomain: leitet auf die Haupt-Domain weiter, trägt aber dieselben Link-Vorschau-Tags */
export function renderAlias(aliasDomain, rel) {
  const target = `https://${rel.domain}/`, by = artistsText(rel.artists), ogTitle = `${rel.title} – ${by}`;
  const soon = rel.status !== 'live';
  const desc = rel.description || (soon ? `${rel.title} von ${by} – bald überall, wo es Musik gibt.` : `${rel.title} von ${by} – jetzt überall streamen.`);
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(ogTitle)} | UNIQUEBABY</title>
<meta name="description" content="${esc(desc)}"><meta name="theme-color" content="#050506">
<link rel="canonical" href="${target}"><meta name="robots" content="noindex,follow">
<meta http-equiv="refresh" content="0;url=${target}">
<meta property="og:type" content="website"><meta property="og:site_name" content="UNIQUEBABY"><meta property="og:url" content="https://${esc(aliasDomain)}/">
<meta property="og:title" content="${esc(ogTitle)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${target}og.jpg?v=${rel.v || 1}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(ogTitle)}"><meta name="twitter:image" content="${target}og.jpg?v=${rel.v || 1}">
<style>html{background:#050506;color:#f4f4f6;font:500 16px system-ui,sans-serif}body{margin:0;min-height:100vh;display:grid;place-items:center}a{color:#f4f4f6}</style>
<script>location.replace(${JSON.stringify(target)}+location.search+location.hash)</script></head>
<body><p>Weiterleitung zu <a href="${target}">${esc(rel.domain)}</a> …</p></body></html>
`;
}
