/* UNIQUEBABY Smart-Link – Rahmen-Logik: Loader, Cursor, Difference-Hover, Hintergrund-Engine (Slideshow / Video-Loop) */
(function () {
  'use strict';
  var SL = window.SL || {}, RM = matchMedia('(prefers-reduced-motion: reduce)').matches, FINE = matchMedia('(pointer: fine)').matches;
  var stage = document.getElementById('stage'), bg = document.getElementById('bg');

  /* Loader */
  var ld = document.getElementById('ld'), shown = false;
  function reveal() { if (shown) return; shown = true; if (ld) ld.classList.add('off'); stage.classList.add('in'); }
  function ready() { var t0 = performance.now(); setTimeout(reveal, Math.max(0, 1250 - (performance.now() - t0))); }
  var first = SL.bg && ((SL.bg.images && SL.bg.images[0]) || (SL.bg.fallback && SL.bg.fallback[0]) || (SL.bg.type === 'youtube' && SL.bg.poster));
  if (first) { var im = new Image(); im.onload = im.onerror = ready; im.src = first; setTimeout(reveal, 3000); } else { ready(); }

  /* Cursor + Difference-Hover (nur Maus) */
  if (FINE && !RM) {
    var dot = document.createElement('i'), ring = document.createElement('i');
    dot.className = 'cur-dot'; ring.className = 'cur-ring';
    document.body.appendChild(dot); document.body.appendChild(ring);
    var mx = 0, my = 0, rx = 0, ry = 0, on = false;
    addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (!on) { on = true; rx = mx; ry = my; document.documentElement.classList.add('cur-on'); }
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      ring.classList.toggle('cur-big', !!e.target.closest('a,button'));
      document.documentElement.classList.toggle('cur-big', !!e.target.closest('a,button'));
    });
    (function loop() { rx += (mx - rx) * .18; ry += (my - ry) * .18; ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)'; requestAnimationFrame(loop); })();
    document.querySelectorAll('a.sl-btn, .pill').forEach(function (b) {
      var h = document.createElement('i'); h.className = 'hx'; h.setAttribute('aria-hidden', 'true'); b.appendChild(h);
      function pos(e) { var r = b.getBoundingClientRect(); h.style.setProperty('--x', (e.clientX - r.left) + 'px'); h.style.setProperty('--y', (e.clientY - r.top) + 'px'); }
      b.addEventListener('pointerenter', function (e) { pos(e); requestAnimationFrame(function () { h.style.setProperty('--d', Math.max(b.offsetWidth, b.offsetHeight) * 2.8 + 'px'); }); });
      b.addEventListener('pointermove', pos);
      b.addEventListener('pointerleave', function (e) { pos(e); h.style.setProperty('--d', '0px'); });
    });
  }

  /* Parallax + Licht folgt der Maus */
  if (FINE && !RM) {
    stage.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      bg.style.setProperty('--px', (x - .5).toFixed(3)); bg.style.setProperty('--py', (y - .5).toFixed(3));
      stage.style.setProperty('--sx', (x * 100).toFixed(1) + '%'); stage.style.setProperty('--sy', (y * 100).toFixed(1) + '%');
      stage.style.setProperty('--lx', (x - .5).toFixed(3)); stage.style.setProperty('--ly', (y - .5).toFixed(3));
    });
  }

  /* Plattform-Hinweis mit Ablaufzeit, z. B. „Premiere 21 Uhr“ (verschwindet von selbst) */
  document.querySelectorAll('.sl-btn[data-note]').forEach(function (b) {
    var left = Date.parse(b.dataset.noteUntil) - Date.now(); if (!(left > 0)) return;
    var t = document.createElement('span'); t.className = 'tag'; t.textContent = b.dataset.note; b.insertBefore(t, b.querySelector('.go'));
    if (left < 2e9) setTimeout(function () { t.remove(); }, left);
  });

  /* Hintergrund-Engine
     YouTube kann „fallback“ (Bilder) und „from“ (ISO-Zeit) haben: bis dahin läuft die Slideshow,
     danach wird das Video geladen und erst eingeblendet, wenn es wirklich spielt. */
  var cfg = SL.bg || {}, slides = null;
  if (cfg.type === 'youtube' && cfg.id) {
    if (cfg.fallback && cfg.fallback.length) slides = slideshow(cfg.fallback, cfg.interval);
    else {
      var po = document.createElement('div'); po.className = 'sl-yt-poster';
      if (cfg.poster) po.style.setProperty('--poster', "url('" + cfg.poster + "')");
      bg.appendChild(po);
    }
    if (!RM) {
      var from = cfg.from ? Date.parse(cfg.from) : 0;
      if (Date.now() >= from) youtube(0);
      else var iv = setInterval(function () { if (Date.now() >= from) { clearInterval(iv); youtube(0); } }, 5000);
    }
  } else if (cfg.type === 'video' && cfg.sources) {
    var v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    if (cfg.poster) v.poster = cfg.poster;
    cfg.sources.forEach(function (s) { var so = document.createElement('source'); so.src = s.src; if (s.type) so.type = s.type; v.appendChild(so); });
    if (RM) { v.removeAttribute('autoplay'); }
    bg.appendChild(v);
    document.addEventListener('visibilitychange', function () { if (document.hidden) v.pause(); else if (!RM) v.play().catch(function () {}); });
  } else if (cfg.images && cfg.images.length) slideshow(cfg.images, cfg.interval);

  function youtube(tries) {
    var f = document.createElement('iframe'), id = cfg.id, muted = true, playing = false, dead = false, b = null;
    f.className = 'sl-yt'; f.title = 'Hintergrundvideo'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=1&controls=0&loop=1&playlist=' + id + '&playsinline=1&modestbranding=1&rel=0&disablekb=1&iv_load_policy=3&fs=0&cc_load_policy=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    var cmd = function (fn, args) { try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: fn, args: args || [] }), '*'); } catch (e) {} };
    var show = function () {
      if (playing || dead) return; playing = true; f.classList.add('on');
      if (b) b.hidden = false;
      if (slides) setTimeout(slides.stop, 1700);
    };
    f.addEventListener('load', function () {
      try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e) {}
      cmd('playVideo'); setTimeout(function () { cmd('playVideo'); }, 900);
    });
    addEventListener('message', function (e) {
      if (dead || e.source !== f.contentWindow || typeof e.data !== 'string') return;
      try { var d = JSON.parse(e.data); var st = d.info && d.info.playerState; if (d.event === 'onStateChange' && d.info === 1 || st === 1) show(); } catch (er) {}
    });
    bg.appendChild(f);
    if (cfg.sound !== false) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'sl-snd'; b.hidden = !!slides; b.setAttribute('aria-label', 'Ton an/aus');
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path class="on" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg><span>Ton</span>';
      b.addEventListener('click', function (e) {
        e.stopPropagation(); muted = !muted;
        if (muted) cmd('mute'); else { cmd('unMute'); cmd('setVolume', [80]); cmd('playVideo'); }
        b.classList.toggle('is-on', !muted);
      });
      document.body.appendChild(b);
    }
    document.addEventListener('visibilitychange', function () { if (!dead) cmd(document.hidden ? 'pauseVideo' : 'playVideo'); });
    /* Video (noch) nicht abspielbar: Slideshow läuft weiter, später nochmal versuchen */
    if (slides) setTimeout(function () {
      if (playing) return; dead = true; f.remove(); if (b) b.remove();
      if (tries < 5) setTimeout(function () { youtube(tries + 1); }, 60000);
    }, 30000);
  }

  function slideshow(IM, interval) {
    var N = IM.length, DUR = interval || 5000, off = false;
    var flash = document.createElement('i'); flash.className = 'sl-flash'; flash.setAttribute('aria-hidden', 'true'); stage.appendChild(flash);
    var sl = IM.map(function (src) { var d = document.createElement('div'); d.className = 'sl-s'; d.dataset.src = src; bg.appendChild(d); return d; });
    var load = function (i) { var d = sl[i]; if (!d.dataset.ok) { d.style.setProperty('--im', "url('" + d.dataset.src + "')"); d.dataset.ok = 1; } };
    var cur = -1, busy = false, timer = 0, vis = true;
    var go = function (i) {
      if (off) return;
      i = (i + N) % N; if (i === cur || busy) return;
      load(i); load((i + 1) % N);
      var prev = sl[cur], next = sl[i];
      if (prev && !RM) {
        busy = true; prev.classList.remove('on', 'cut'); prev.classList.add('out'); next.classList.add('on', 'cut');
        flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
        setTimeout(function () { prev.classList.remove('out'); busy = false; }, 1120);
      } else { if (prev) prev.classList.remove('on'); next.classList.add('on'); }
      cur = i; schedule();
    };
    var schedule = function () { clearTimeout(timer); if (vis && !off && !RM && N > 1) timer = setTimeout(function () { go(cur + 1); }, DUR); };
    var sx = 0, sy = 0, down = false;
    stage.addEventListener('pointerdown', function (e) { if (e.target.closest('a,button')) return; down = true; sx = e.clientX; sy = e.clientY; });
    stage.addEventListener('pointerup', function (e) {
      if (!down) return; down = false; var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1));
      else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) go(cur + 1);
    });
    document.addEventListener('visibilitychange', function () { vis = !document.hidden; schedule(); });
    go(0);
    return { stop: function () { off = true; clearTimeout(timer); } };
  }
})();
