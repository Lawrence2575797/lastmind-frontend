/* LastMind lessons: the lesson list for a subject (ordered by its knowledge map) and the lesson itself, with Notes and Practice.
   Notes: the written notes on a white page, the student's own green annotations (pen and typed), and LastMind's margin notes.
   Practice: the questions in a box, the student's own notes page (write anywhere; drag a question onto it), LastMind's own page and a chat.
   Everything a student adds is kept per account in this browser's IndexedDB; none of it is written into the Notes library. */
(function () {
  'use strict';
  var deps = null;              // { supabase, backend, makeEditor }
  var PAPER_W = 880;
  var INK = { green: '#2c664b', navy: '#1e3a8a', muted: '#8a9a91', mine: '#2c664b', ink: '#1d2a24', red: '#b4462b',
    greenSoft: '#e3efe8', navySoft: '#dfe6f3', mutedSoft: '#eef2ef', redSoft: '#f6e3dd', white: '#ffffff', none: 'none' };

  // ---------- small helpers
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function kx(tex, display) {
    try { return window.katex.renderToString(tex, { displayMode: !!display, throwOnError: false, output: 'html', trust: false }); }
    catch (e) { return '<code>' + esc(tex) + '</code>'; }
  }
  // the notes are our own text: maths is rendered and the rest is used as written
  function mathHtml(html) {
    return String(html).replace(/\$\$([\s\S]+?)\$\$/g, function (m, t) { return kx(t, true); }).replace(/\$([^$]+?)\$/g, function (m, t) { return kx(t, false); });
  }
  // anything LastMind or the student wrote: escaped, with its maths rendered
  function richText(raw) {
    raw = String(raw || '');
    var out = '', re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, last = 0, m;
    var plain = function (s) { return esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>'); };
    while ((m = re.exec(raw))) { out += plain(raw.slice(last, m.index)) + kx(m[1] != null ? m[1] : m[2], m[1] != null); last = re.lastIndex; }
    return out + plain(raw.slice(last));
  }
  function debounce(fn, ms) { var t; return function () { var a = arguments; clearTimeout(t); t = setTimeout(function () { fn.apply(null, a); }, ms); }; }

  // ---------- the maths renderer: if the page has not got it, it is fetched from this site before anything is drawn
  var katexReady = null;
  function ensureKatex() {
    if (window.katex) return Promise.resolve(true);
    if (katexReady) return katexReady;
    katexReady = new Promise(function (resolve) {
      var base = '/assets/vendor/katex-0.16.11/';
      if (!document.querySelector('link[href*="katex.min.css"]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'katex.min.css'; document.head.appendChild(l); }
      var sc = document.createElement('script'); sc.src = base + 'katex.min.js';
      sc.onload = function () { resolve(!!window.katex); }; sc.onerror = function () { resolve(false); };
      document.head.appendChild(sc);
      setTimeout(function () { resolve(!!window.katex); }, 10000);
    });
    return katexReady;
  }

  // ---------- storage: IndexedDB, with memory as a fallback
  var kv = (function () {
    var dbp = null, mem = {};
    function db() {
      if (dbp) return dbp;
      dbp = new Promise(function (resolve) {
        try {
          var rq = indexedDB.open('lm-lessons', 1);
          rq.onupgradeneeded = function () { rq.result.createObjectStore('kv'); };
          rq.onsuccess = function () { resolve(rq.result); };
          rq.onerror = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
      return dbp;
    }
    return {
      get: function (k) {
        return db().then(function (d) {
          if (!d) return k in mem ? mem[k] : null;
          return new Promise(function (resolve) {
            try { var rq = d.transaction('kv').objectStore('kv').get(k); rq.onsuccess = function () { resolve(rq.result == null ? null : rq.result); }; rq.onerror = function () { resolve(null); }; }
            catch (e) { resolve(null); }
          });
        });
      },
      set: function (k, v) {
        mem[k] = v;
        return db().then(function (d) {
          if (!d) return;
          return new Promise(function (resolve) {
            try { var tx = d.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = tx.onerror = tx.onabort = function () { resolve(); }; }
            catch (e) { resolve(); }
          });
        });
      },
    };
  })();

  async function session() {
    try { var r = await deps.supabase.auth.getSession(); return r.data && r.data.session; } catch (e) { return null; }
  }
  async function uid() { var s = await session(); return s && s.user ? s.user.id : 'guest'; }

  // ---------- the tutor
  async function askTutor(payload) {
    var s = await session();
    if (!s || s.user.is_anonymous) return { problem: 'signin' };
    payload.memory = await kv.get(s.user.id + ':memory');
    var d = new Date(), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    payload.today = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
    if (navigator.onLine === false) return { problem: 'offline' };
    var resp, ctl = window.AbortController ? new AbortController() : null, timer = ctl && setTimeout(function () { ctl.abort(); }, 75000);
    try {
      resp = await fetch(deps.backend + '/tutor/lesson', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined });
    } catch (e) { return { problem: e && e.name === 'AbortError' ? 'timeout' : navigator.onLine === false ? 'offline' : 'network' }; }
    finally { clearTimeout(timer); }
    var body = await resp.json().catch(function () { return {}; });
    if (!resp.ok) return { problem: resp.status === 402 ? 'locks' : resp.status === 429 ? 'slow' : resp.status === 401 ? 'signin' : 'failed' };
    if (body.memory) kv.set(s.user.id + ':memory', body.memory);
    return body;
  }
  var PROBLEM = {
    signin: 'Log in to talk to LastMind.',
    locks: 'You have used all your LM tokens for this month.',
    slow: 'One moment, then <button type="button" data-retry>try again</button>.',
    network: 'LastMind couldn’t be reached. Check your internet connection, then <button type="button" data-retry>try again</button>.',
    offline: 'You’re offline. Reconnect to the internet, then <button type="button" data-retry>try again</button>.',
    timeout: 'LastMind is taking too long to answer. <button type="button" data-retry>Try again</button>',
    failed: 'That didn’t go through. <button type="button" data-retry>Try again</button>',
  };

  // ---------- diagrams
  var COLOR = function (c) { return INK[c] || c || INK.green; };
  function plotSvg(spec) {
    var W = spec.w || 520, H = spec.h || 380, P = { l: 34, r: 18, t: 16, b: 28 };
    var x0 = spec.x[0], x1 = spec.x[1], y0 = spec.y[0], y1 = spec.y[1];
    var sx = function (x) { return P.l + (x - x0) / (x1 - x0) * (W - P.l - P.r); };
    var sy = function (y) { return P.t + (y1 - y) / (y1 - y0) * (H - P.t - P.b); };
    var out = [], uidm = 'm' + Math.random().toString(36).slice(2, 8);
    out.push('<svg class="lx-plot" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img">');
    out.push('<defs><marker id="' + uidm + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>');
    var stepX = spec.stepX || ((x1 - x0) > 12 ? 2 : 1), stepY = spec.stepY || ((y1 - y0) > 12 ? 2 : 1), i;
    var gridX = spec.gridX || ((x1 - x0) > 24 ? stepX : 1), gridY = spec.gridY || ((y1 - y0) > 24 ? stepY : 1);
    var num = function (v) { var r = Math.round(v * 1000) / 1000; return r < 0 ? '−' + (-r) : String(r); };
    for (i = Math.ceil(x0 / gridX) * gridX; i <= x1 + 1e-9; i += gridX) out.push('<line x1="' + sx(i) + '" y1="' + sy(y0) + '" x2="' + sx(i) + '" y2="' + sy(y1) + '" stroke="#e6eee9" stroke-width="1"/>');
    for (i = Math.ceil(y0 / gridY) * gridY; i <= y1 + 1e-9; i += gridY) out.push('<line x1="' + sx(x0) + '" y1="' + sy(i) + '" x2="' + sx(x1) + '" y2="' + sy(i) + '" stroke="#e6eee9" stroke-width="1"/>');
    var ax = sy(Math.min(Math.max(0, y0), y1)), ay = sx(Math.min(Math.max(0, x0), x1));
    out.push('<line x1="' + sx(x0) + '" y1="' + ax + '" x2="' + (sx(x1) + 6) + '" y2="' + ax + '" stroke="#33443b" stroke-width="1.4" marker-end="url(#' + uidm + ')"/>');
    out.push('<line x1="' + ay + '" y1="' + sy(y0) + '" x2="' + ay + '" y2="' + (sy(y1) - 6) + '" stroke="#33443b" stroke-width="1.4" marker-end="url(#' + uidm + ')"/>');
    out.push('<text x="' + (sx(x1) + 2) + '" y="' + (ax - 8) + '" class="lx-ax" text-anchor="end">' + esc(spec.xLabel || 'x') + '</text><text x="' + (ay + 8) + '" y="' + (sy(y1) + 6) + '" class="lx-ax">' + esc(spec.yLabel || 'y') + '</text>');
    if (!spec.noTicks) for (i = Math.ceil(x0 / stepX) * stepX; i <= x1 - 0.01; i += stepX) if (i !== 0) out.push('<text x="' + sx(i) + '" y="' + (ax + 16) + '" class="lx-tick" text-anchor="middle">' + num(i) + '</text>');
    if (!spec.noTicks) for (i = Math.ceil(y0 / stepY) * stepY; i <= y1 - 0.01; i += stepY) if (i !== 0) out.push('<text x="' + (ay - 6) + '" y="' + (sy(i) + 4) + '" class="lx-tick" text-anchor="end">' + num(i) + '</text>');
    if (!spec.noTicks) out.push('<text x="' + (ay - 6) + '" y="' + (ax + 16) + '" class="lx-tick" text-anchor="end">0</text>');
    var place = function (px, py, pos, dx, dy) {
      var o = { c: [0, 5, 'middle'], n: [0, -10, 'middle'], s: [0, 20, 'middle'], e: [10, 5, 'start'], w: [-10, 5, 'end'], ne: [8, -8, 'start'], nw: [-8, -8, 'end'], se: [8, 18, 'start'], sw: [-8, 18, 'end'] }[pos] || [8, -8, 'start'];
      return { x: px + o[0] + (dx || 0), y: py + o[1] + (dy || 0), anchor: o[2] };
    };
    var text = function (px, py, str, color, pos, dx, dy) { var p = place(px, py, pos, dx, dy); return '<text x="' + p.x + '" y="' + p.y + '" text-anchor="' + p.anchor + '" class="lx-lab" fill="' + COLOR(color) + '">' + esc(str) + '</text>'; };
    (spec.rects || []).forEach(function (r) {
      out.push('<rect x="' + sx(r.x0) + '" y="' + sy(r.y1) + '" width="' + (sx(r.x1) - sx(r.x0)) + '" height="' + (sy(r.y0) - sy(r.y1)) + '" fill="' + COLOR(r.fill || 'greenSoft') + '" stroke="' + COLOR(r.color || 'green') + '" stroke-width="1.6"/>');
      if (r.label) out.push(text((sx(r.x0) + sx(r.x1)) / 2, sy(r.y1), r.label, r.color || 'green', 'n'));
    });
    (spec.polylines || []).forEach(function (p) {
      out.push('<polyline points="' + p.pts.map(function (q) { return sx(q[0]).toFixed(1) + ',' + sy(q[1]).toFixed(1); }).join(' ') + '" fill="none" stroke="' + COLOR(p.color) + '" stroke-width="2.4" stroke-linejoin="round"' + (p.dash ? ' stroke-dasharray="6 6"' : '') + '/>');
      if (p.dots) p.pts.forEach(function (q) { out.push('<circle cx="' + sx(q[0]) + '" cy="' + sy(q[1]) + '" r="3.6" fill="' + COLOR(p.color) + '"/>'); });
    });
    (spec.curves || []).forEach(function (c) {
      var d = '', pen = false, n = 240;
      for (var k = 0; k <= n; k++) {
        var x = x0 + (x1 - x0) * k / n, y = c.fn(x);
        if (y < y0 - 0.5 || y > y1 + 0.5 || !isFinite(y)) { pen = false; continue; }
        d += (pen ? 'L' : 'M') + sx(x).toFixed(1) + ',' + sy(y).toFixed(1); pen = true;
      }
      out.push('<path d="' + d + '" fill="none" stroke="' + COLOR(c.color) + '" stroke-width="2.6" stroke-linecap="round"' + (c.dash ? ' stroke-dasharray="6 6"' : '') + '/>');
      if (c.label) out.push(text(sx(c.labelAt), sy(c.fn(c.labelAt)), c.label, c.color, c.labelSide === 'right' ? 'e' : 'w'));
    });
    (spec.tangents || []).forEach(function (t) {
      var f = spec.curves[0].fn, h = 1e-4, m = (f(t.x + h) - f(t.x - h)) / (2 * h), y = f(t.x);
      var half = t.len / 2 / Math.sqrt(1 + m * m);
      out.push('<line x1="' + sx(t.x - half) + '" y1="' + sy(y - m * half) + '" x2="' + sx(t.x + half) + '" y2="' + sy(y + m * half) + '" stroke="' + COLOR(t.color) + '" stroke-width="2.2" stroke-linecap="round"/>');
      out.push('<circle cx="' + sx(t.x) + '" cy="' + sy(y) + '" r="4" fill="' + COLOR(t.color) + '" stroke="#fff" stroke-width="1.5"/>');
      if (t.label) out.push(text(sx(t.x), sy(y), t.label, t.color, t.pos, t.dx, t.dy));
    });
    (spec.lines || []).forEach(function (l) {
      out.push('<line x1="' + sx(l.from[0]) + '" y1="' + sy(l.from[1]) + '" x2="' + sx(l.to[0]) + '" y2="' + sy(l.to[1]) + '" stroke="' + COLOR(l.color) + '" stroke-width="' + (l.width || 1.6) + '"' + (l.dash ? ' stroke-dasharray="5 5"' : '') + (l.arrow ? ' marker-end="url(#' + uidm + ')"' : '') + ' stroke-linecap="round"/>');
    });
    (spec.dots || []).forEach(function (d) {
      out.push('<circle cx="' + sx(d.at[0]) + '" cy="' + sy(d.at[1]) + '" r="5" fill="' + COLOR(d.color) + '" stroke="#fff" stroke-width="1.6"/>');
      if (d.label) out.push(text(sx(d.at[0]), sy(d.at[1]), d.label, d.color, d.pos));
    });
    (spec.labels || []).forEach(function (l) { out.push(text(sx(l.at[0]), sy(l.at[1]), l.text, l.color, l.pos, l.dx, l.dy)); });
    out.push('</svg>');
    return out.join('');
  }

  // a drawn diagram: { w, h, view: [x0, x1, y0, y1], grid?, axes?, items: [...] } in its own coordinates, y upwards
  function geoMap(spec) {
    var W = spec.w || 520, H = spec.h || 360, P = spec.axes ? { l: 34, r: 18, t: 16, b: 28 } : { l: 18, r: 18, t: 18, b: 18 }, v = spec.view;
    return { W: W, H: H, sx: function (x) { return P.l + (x - v[0]) / (v[1] - v[0]) * (W - P.l - P.r); }, sy: function (y) { return P.t + (v[3] - y) / (v[3] - v[2]) * (H - P.t - P.b); } };
  }
  function geoSvg(spec) {
    var m = geoMap(spec), sx = m.sx, sy = m.sy, v = spec.view, out = [], id = 'g' + Math.random().toString(36).slice(2, 8), i;
    var pt = function (p) { return sx(p[0]).toFixed(1) + ',' + sy(p[1]).toFixed(1); };
    var place = function (px, py, pos, dx, dy) {
      var o = { n: [0, -10, 'middle'], s: [0, 20, 'middle'], e: [10, 5, 'start'], w: [-10, 5, 'end'], ne: [8, -8, 'start'], nw: [-8, -8, 'end'], se: [8, 18, 'start'], sw: [-8, 18, 'end'], c: [0, 5, 'middle'] }[pos || 'ne'];
      return { x: px + o[0] + (dx || 0), y: py + o[1] + (dy || 0), anchor: o[2] };
    };
    var label = function (px, py, str, color, pos, dx, dy, cls) { var p = place(px, py, pos, dx, dy); return '<text x="' + p.x.toFixed(1) + '" y="' + p.y.toFixed(1) + '" text-anchor="' + p.anchor + '" class="' + (cls || 'lx-lab') + '" fill="' + COLOR(color || 'ink') + '">' + esc(str) + '</text>'; };
    out.push('<svg class="lx-plot" viewBox="0 0 ' + m.W + ' ' + m.H + '" width="' + m.W + '" height="' + m.H + '" role="img"><defs><marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>');
    if (spec.grid) {
      for (i = Math.ceil(v[0]); i <= v[1]; i++) out.push('<line x1="' + sx(i) + '" y1="' + sy(v[2]) + '" x2="' + sx(i) + '" y2="' + sy(v[3]) + '" stroke="#e6eee9"/>');
      for (i = Math.ceil(v[2]); i <= v[3]; i++) out.push('<line x1="' + sx(v[0]) + '" y1="' + sy(i) + '" x2="' + sx(v[1]) + '" y2="' + sy(i) + '" stroke="#e6eee9"/>');
    }
    if (spec.axes) {
      var ax = sy(Math.min(Math.max(0, v[2]), v[3])), ay = sx(Math.min(Math.max(0, v[0]), v[1]));
      out.push('<line x1="' + sx(v[0]) + '" y1="' + ax + '" x2="' + (sx(v[1]) + 6) + '" y2="' + ax + '" stroke="#33443b" stroke-width="1.4" marker-end="url(#' + id + ')"/><line x1="' + ay + '" y1="' + sy(v[2]) + '" x2="' + ay + '" y2="' + (sy(v[3]) - 6) + '" stroke="#33443b" stroke-width="1.4" marker-end="url(#' + id + ')"/>');
      out.push('<text x="' + (sx(v[1]) + 2) + '" y="' + (ax - 8) + '" class="lx-ax" text-anchor="end">x</text><text x="' + (ay + 8) + '" y="' + (sy(v[3]) + 6) + '" class="lx-ax">y</text>');
      if (spec.ticks !== false) {
        for (i = Math.ceil(v[0]); i <= v[1] - 0.01; i++) if (i) out.push('<text x="' + sx(i) + '" y="' + (ax + 16) + '" class="lx-tick" text-anchor="middle">' + (i < 0 ? '−' + (-i) : i) + '</text>');
        for (i = Math.ceil(v[2]); i <= v[3] - 0.01; i++) if (i) out.push('<text x="' + (ay - 6) + '" y="' + (sy(i) + 4) + '" class="lx-tick" text-anchor="end">' + (i < 0 ? '−' + (-i) : i) + '</text>');
      }
    }
    var stroke = function (it, w) { return ' stroke="' + COLOR(it.color || 'ink') + '" stroke-width="' + (it.w || w || 2) + '"' + (it.dash ? ' stroke-dasharray="6 5"' : '') + ' stroke-linecap="round" stroke-linejoin="round"'; };
    (spec.items || []).forEach(function (it) {
      var a, b, c, r, mid;
      switch (it.t) {
        case 'seg': case 'vec':
          a = it.a; b = it.b;
          out.push('<line x1="' + sx(a[0]) + '" y1="' + sy(a[1]) + '" x2="' + sx(b[0]) + '" y2="' + sy(b[1]) + '"' + stroke(it, it.t === 'vec' ? 2.6 : 2) + ((it.arrow || it.t === 'vec') ? ' marker-end="url(#' + id + ')"' : '') + (it.arrow === 'both' ? ' marker-start="url(#' + id + ')"' : '') + '/>');
          if (it.label) out.push(label((sx(a[0]) + sx(b[0])) / 2, (sy(a[1]) + sy(b[1])) / 2, it.label, it.labelColor || it.color, it.pos || 'n', it.dx, it.dy));
          break;
        case 'poly':
          out.push('<' + (it.open ? 'polyline' : 'polygon') + ' points="' + it.pts.map(pt).join(' ') + '" fill="' + COLOR(it.fill || 'none') + '"' + stroke(it) + '/>');
          break;
        case 'circle':
          c = it.c; r = Math.abs(sx(c[0] + it.r) - sx(c[0]));
          out.push('<circle cx="' + sx(c[0]) + '" cy="' + sy(c[1]) + '" r="' + r.toFixed(1) + '" fill="' + COLOR(it.fill || 'none') + '"' + stroke(it) + '/>');
          if (it.label) out.push(label(sx(c[0]), sy(c[1]) - r, it.label, it.labelColor || it.color, it.pos || 'ne', it.dx, it.dy));
          break;
        case 'arc':
          c = it.c; r = Math.abs(sx(c[0] + it.r) - sx(c[0]));
          a = it.from * Math.PI / 180; b = it.to * Math.PI / 180;
          out.push('<path d="M' + (sx(c[0]) + r * Math.cos(a)).toFixed(1) + ',' + (sy(c[1]) - r * Math.sin(a)).toFixed(1) + ' A' + r.toFixed(1) + ',' + r.toFixed(1) + ' 0 ' + (((it.to - it.from + 360) % 360) > 180 ? 1 : 0) + ' 0 ' + (sx(c[0]) + r * Math.cos(b)).toFixed(1) + ',' + (sy(c[1]) - r * Math.sin(b)).toFixed(1) + '" fill="none"' + stroke(it, 2.6) + '/>');
          break;
        case 'angle': {
          var vx = sx(it.at[0]), vy = sy(it.at[1]), rr = it.r || 22;
          var t1 = Math.atan2(sy(it.a[1]) - vy, sx(it.a[0]) - vx), t2 = Math.atan2(sy(it.b[1]) - vy, sx(it.b[0]) - vx);
          var d = t2 - t1; while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI;
          if (it.reflex) d = d > 0 ? d - 2 * Math.PI : d + 2 * Math.PI;
          var col = COLOR(it.color || 'navy');
          if (it.right) {
            var u1 = [Math.cos(t1) * 13, Math.sin(t1) * 13], u2 = [Math.cos(t2) * 13, Math.sin(t2) * 13];
            out.push('<path d="M' + (vx + u1[0]) + ',' + (vy + u1[1]) + ' L' + (vx + u1[0] + u2[0]) + ',' + (vy + u1[1] + u2[1]) + ' L' + (vx + u2[0]) + ',' + (vy + u2[1]) + '" fill="none" stroke="' + col + '" stroke-width="1.6"/>');
          } else {
            out.push('<path d="M' + (vx + rr * Math.cos(t1)).toFixed(1) + ',' + (vy + rr * Math.sin(t1)).toFixed(1) + ' A' + rr + ',' + rr + ' 0 ' + (Math.abs(d) > Math.PI ? 1 : 0) + ' ' + (d > 0 ? 1 : 0) + ' ' + (vx + rr * Math.cos(t1 + d)).toFixed(1) + ',' + (vy + rr * Math.sin(t1 + d)).toFixed(1) + '" fill="' + (it.fill ? COLOR(it.fill) : 'none') + '" stroke="' + col + '" stroke-width="1.8"/>');
          }
          if (it.label) { var tm = t1 + d / 2, lr = rr + (it.labelR || 14); out.push('<text x="' + (vx + lr * Math.cos(tm)).toFixed(1) + '" y="' + (vy + lr * Math.sin(tm) + 5).toFixed(1) + '" text-anchor="middle" class="lx-lab" fill="' + col + '">' + esc(it.label) + '</text>'); }
          break;
        }
        case 'dot':
          out.push('<circle cx="' + sx(it.at[0]) + '" cy="' + sy(it.at[1]) + '" r="' + (it.r || 4.5) + '" fill="' + COLOR(it.color || 'ink') + '" stroke="#fff" stroke-width="1.4"/>');
          if (it.label) out.push(label(sx(it.at[0]), sy(it.at[1]), it.label, it.labelColor || it.color || 'ink', it.pos, it.dx, it.dy));
          break;
        case 'text':
          out.push(label(sx(it.at[0]), sy(it.at[1]), it.text, it.color || 'ink', it.pos || 'c', it.dx, it.dy, it.big ? 'lx-mid' : it.small ? 'lx-tick' : 'lx-lab'));
          break;
        case 'rect':
          out.push('<rect x="' + sx(Math.min(it.x0, it.x1)) + '" y="' + sy(Math.max(it.y0, it.y1)) + '" width="' + Math.abs(sx(it.x1) - sx(it.x0)) + '" height="' + Math.abs(sy(it.y0) - sy(it.y1)) + '" rx="' + (it.round || 0) + '" fill="' + COLOR(it.fill || 'none') + '"' + stroke(it, 1.8) + '/>');
          if (it.label) out.push(label((sx(it.x0) + sx(it.x1)) / 2, (sy(it.y0) + sy(it.y1)) / 2, it.label, it.labelColor || it.color, 'c'));
          break;
        case 'tick': case 'par': {
          a = [sx(it.a[0]), sy(it.a[1])]; b = [sx(it.b[0]), sy(it.b[1])]; mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          var L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, n = it.n || 1, k;
          for (k = 0; k < n; k++) {
            var off = (k - (n - 1) / 2) * 6, cx2 = mid[0] + ux * off, cy2 = mid[1] + uy * off;
            if (it.t === 'tick') out.push('<line x1="' + (cx2 - uy * 7) + '" y1="' + (cy2 + ux * 7) + '" x2="' + (cx2 + uy * 7) + '" y2="' + (cy2 - ux * 7) + '" stroke="' + COLOR(it.color || 'ink') + '" stroke-width="1.8"/>');
            else out.push('<path d="M' + (cx2 - ux * 6 - uy * 6) + ',' + (cy2 - uy * 6 + ux * 6) + ' L' + cx2 + ',' + cy2 + ' L' + (cx2 - ux * 6 + uy * 6) + ',' + (cy2 - uy * 6 - ux * 6) + '" fill="none" stroke="' + COLOR(it.color || 'ink') + '" stroke-width="1.8"/>');
          }
          break;
        }
      }
    });
    out.push('</svg>');
    return out.join('');
  }
  function machineSvg(m) {
    return '<svg class="lx-plot" viewBox="0 0 560 150" width="560" height="150" role="img"><defs><marker id="lxmach" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#33443b"/></marker></defs>'
      + '<text x="60" y="34" text-anchor="middle" class="lx-cap">input</text><circle cx="60" cy="80" r="30" fill="#eef5f1" stroke="' + INK.green + '" stroke-width="2"/><text x="60" y="88" text-anchor="middle" class="lx-big">' + esc(m.input) + '</text>'
      + '<line x1="96" y1="80" x2="170" y2="80" stroke="#33443b" stroke-width="1.6" marker-end="url(#lxmach)"/>'
      + '<rect x="176" y="46" width="208" height="68" rx="12" fill="' + INK.green + '"/><text x="280" y="38" text-anchor="middle" class="lx-cap">function</text><text x="280" y="86" text-anchor="middle" class="lx-rule">' + esc(m.rule) + '</text>'
      + '<line x1="390" y1="80" x2="464" y2="80" stroke="#33443b" stroke-width="1.6" marker-end="url(#lxmach)"/>'
      + '<text x="500" y="34" text-anchor="middle" class="lx-cap">output</text><circle cx="500" cy="80" r="30" fill="#eef5f1" stroke="' + INK.green + '" stroke-width="2"/><text x="500" y="88" text-anchor="middle" class="lx-big">' + esc(m.output) + '</text></svg>';
  }
  function squareSvg(q) {
    var X = 170, H = 66, ox = 120, oy = 30;
    return '<svg class="lx-plot" viewBox="0 0 520 330" width="520" height="330" role="img">'
      + '<rect x="' + ox + '" y="' + oy + '" width="' + X + '" height="' + X + '" fill="#e3efe8" stroke="' + INK.green + '" stroke-width="2"/>'
      + '<text x="' + (ox + X / 2) + '" y="' + (oy + X / 2 + 8) + '" text-anchor="middle" class="lx-big">x²</text>'
      + '<rect x="' + (ox + X) + '" y="' + oy + '" width="' + H + '" height="' + X + '" fill="#dfe6f3" stroke="' + INK.navy + '" stroke-width="2"/>'
      + '<text x="' + (ox + X + H / 2) + '" y="' + (oy + X / 2 + 7) + '" text-anchor="middle" class="lx-mid" fill="' + INK.navy + '">' + q.half + 'x</text>'
      + '<rect x="' + ox + '" y="' + (oy + X) + '" width="' + X + '" height="' + H + '" fill="#dfe6f3" stroke="' + INK.navy + '" stroke-width="2"/>'
      + '<text x="' + (ox + X / 2) + '" y="' + (oy + X + H / 2 + 7) + '" text-anchor="middle" class="lx-mid" fill="' + INK.navy + '">' + q.half + 'x</text>'
      + '<rect x="' + (ox + X) + '" y="' + (oy + X) + '" width="' + H + '" height="' + H + '" fill="none" stroke="' + INK.muted + '" stroke-width="2" stroke-dasharray="6 5"/>'
      + '<text x="' + (ox + X + H / 2) + '" y="' + (oy + X + H / 2 + 7) + '" text-anchor="middle" class="lx-mid" fill="' + INK.muted + '">' + (q.half * q.half) + '</text>'
      + '<text x="' + (ox - 12) + '" y="' + (oy + X / 2 + 5) + '" text-anchor="end" class="lx-lab">x</text><text x="' + (ox - 12) + '" y="' + (oy + X + H / 2 + 5) + '" text-anchor="end" class="lx-lab">' + q.half + '</text>'
      + '<text x="' + (ox + X / 2) + '" y="' + (oy - 10) + '" text-anchor="middle" class="lx-lab">x</text><text x="' + (ox + X + H / 2) + '" y="' + (oy - 10) + '" text-anchor="middle" class="lx-lab">' + q.half + '</text>'
      + '<text x="' + (ox + X + H + 14) + '" y="' + (oy + X + H / 2 - 4) + '" class="lx-lab" fill="' + INK.muted + '">missing corner:</text><text x="' + (ox + X + H + 14) + '" y="' + (oy + X + H / 2 + 14) + '" class="lx-lab" fill="' + INK.muted + '">' + q.half + ' × ' + q.half + ' = ' + (q.half * q.half) + '</text>'
      + '</svg>';
  }
  function figureHtml(b) {
    // a graph with its explanations beside it, each joined by an arrow to what it explains (placed by layoutCallouts)
    if (b.callouts && (b.plot || b.geo)) {
      return '<figure class="lx-callfig" aria-label="' + esc(b.alt || '') + '"><div class="lx-cf-graph">' + (b.geo ? geoSvg(b.geo) : plotSvg(b.plot)) + '</div><div class="lx-cf-notes">'
        + b.callouts.map(function (c, i) { return '<div class="lx-callout" data-i="' + i + '"><span class="lx-cf-n" aria-hidden="true">' + (i + 1) + '</span>' + linesHtml(c.lines) + '</div>'; }).join('')
        + '</div><svg class="lx-cf-ink" aria-hidden="true"></svg></figure>';
    }
    var inner = b.plot ? plotSvg(b.plot) : b.plots ? '<div class="lx-figrow">' + b.plots.map(plotSvg).join('') + '</div>' : b.geo ? geoSvg(b.geo) : b.geos ? '<div class="lx-figrow">' + b.geos.map(geoSvg).join('') + '</div>' : b.machine ? machineSvg(b.machine) : b.square ? squareSvg(b.square) : '';
    return '<figure class="lx-fig" aria-label="' + esc(b.alt || '') + '">' + inner + '</figure>';
  }
  // lines: one point per line; a leading > per level makes a sub-point, drawn hanging off the line above with an arrow; a $$...$$ line is working
  function linesHtml(lines, ordered) {
    var root = [], stack = [{ depth: -1, kids: root }];
    lines.forEach(function (raw) {
      var d = (/^>*/.exec(raw) || [''])[0].length, text = raw.slice(d).trim();
      while (stack[stack.length - 1].depth >= d) stack.pop();
      var node = { text: text, kids: [] };
      stack[stack.length - 1].kids.push(node);
      stack.push({ depth: d, kids: node.kids });
    });
    var draw = function (list, sub) {
      var tag = !sub && ordered ? 'ol' : 'ul';
      return '<' + tag + ' class="lx-tree' + (sub ? ' lx-sub' : '') + '">' + list.map(function (n) {
        var work = /^\$\$[\s\S]*\$\$$/.test(n.text);
        return '<li' + (work ? ' class="lx-work-line"' : '') + '><div class="lx-line">' + mathHtml(n.text) + '</div>' + (n.kids.length ? draw(n.kids, true) : '') + '</li>';
      }).join('') + '</' + tag + '>';
    };
    return draw(root, false);
  }
  function layoutCallouts(root, lesson, flow) {
    root.querySelectorAll('.lx-callfig').forEach(function (fig) {
      var holder = fig.closest('[data-block]'), b = holder && lesson.blocks.find(function (x) { return x.id === holder.dataset.block; });
      var ink = fig.querySelector('.lx-cf-ink'), notes = Array.from(fig.querySelectorAll('.lx-callout'));
      if (!b || flow) { ink.innerHTML = ''; fig.style.minHeight = ''; notes.forEach(function (n) { n.style.top = ''; }); return; }
      var graph = fig.querySelector('.lx-cf-graph'), gx = graph.offsetLeft, gy = graph.offsetTop, col = fig.querySelector('.lx-cf-notes').offsetLeft, at;
      if (b.geo) { var gm = geoMap(b.geo), kg = graph.offsetWidth / gm.W; at = function (pt) { return [gx + gm.sx(pt[0]) * kg, gy + gm.sy(pt[1]) * kg]; }; }
      else {
        var sp = b.plot, W = sp.w || 520, H = sp.h || 380, P = { l: 34, r: 18, t: 16, b: 28 }, k = graph.offsetWidth / W;
        at = function (pt) { return [gx + (P.l + (pt[0] - sp.x[0]) / (sp.x[1] - sp.x[0]) * (W - P.l - P.r)) * k, gy + (P.t + (sp.y[1] - pt[1]) / (sp.y[1] - sp.y[0]) * (H - P.t - P.b)) * k]; };
      }
      var y = 0, paths = [];
      notes.map(function (n) { return { n: n, p: at(b.callouts[Number(n.dataset.i)].at) }; }).sort(function (a, c) { return a.p[1] - c.p[1]; }).forEach(function (o) {
        var top = Math.max(y, o.p[1] - 16); o.n.style.top = top + 'px'; y = top + o.n.offsetHeight + 14;
        var sx = col - 8, sy = top + 14, ex = o.p[0] + 9, ey = o.p[1];
        paths.push('<path d="M' + sx + ',' + sy + ' C' + (sx - 46) + ',' + sy + ' ' + (ex + 46) + ',' + ey + ' ' + ex + ',' + ey + '" fill="none" stroke="#8fa69a" stroke-width="1.7" marker-end="url(#lxcf)"/>');
      });
      fig.style.minHeight = Math.max(graph.offsetHeight, y) + 'px';
      ink.innerHTML = '<defs><marker id="lxcf" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#8fa69a"/></marker></defs>' + paths.join('');
    });
  }
  function blockHtml(b) {
    var a = ' data-block="' + esc(b.id) + '"';
    if (b.type === 'h') return '<h2 class="lx-h"' + a + '>' + esc(b.text) + '</h2>';
    if (b.type === 'p') return b.lines ? '<div class="lx-p"' + a + '>' + linesHtml(b.lines) + '</div>' : '<p class="lx-p"' + a + '>' + mathHtml(b.html) + '</p>';
    if (b.type === 'eq') return '<div class="lx-eqb"' + a + '>' + kx(b.tex, true) + '</div>';
    if (b.type === 'fig') return '<div class="lx-figb"' + a + '>' + figureHtml(b) + '</div>';
    if (b.type === 'box') return '<div class="lx-box lx-box-' + esc(b.kind) + '"' + a + '><div class="lx-box-t">' + esc(b.title) + '</div><div class="lx-box-b">' + (b.lines ? linesHtml(b.lines, b.ordered) : mathHtml(b.html)) + '</div></div>';
    return '';
  }

  // ---------- chat (used beside the notes and in practice)
  function makeChat(host, opts) {
    var root = el('<div class="lx-chat"><div class="lx-chat-log" role="log" aria-live="polite"></div><form class="lx-chat-in"><div class="chat-box"><div class="lx-chat-ed"></div><button type="submit" class="chat-send" aria-label="Send" title="Send (Enter)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></div></form></div>');
    host.appendChild(root);
    var log = root.querySelector('.lx-chat-log');
    var editor = deps.makeEditor('Message LastMind…', { hideShortcutHint: true });
    root.querySelector('.lx-chat-ed').appendChild(editor.container);
    editor.setWritingMode(true);
    var busy = false, problem = '', messages = [];
    function bubble(m) { return '<div class="lx-msg ' + (m.who === 'lm' ? 'lx-lm' : 'lx-me') + '">' + (m.who === 'lm' ? '<b class="lx-who">LastMind</b>' : '') + '<div>' + (m.who !== 'lm' && deps.mathInline ? deps.mathInline(m.text) : richText(m.text)) + '</div>' + (m.who === 'lm' && m.tokens > 0 ? '<small class="chat-tokens">' + Number(m.tokens).toLocaleString('en-GB') + ' LM token' + (m.tokens === 1 ? '' : 's') + '</small>' : '') + '</div>'; }
    function paint() {
      log.innerHTML = messages.map(bubble).join('') + (busy ? '<div class="lx-msg lx-lm lx-wait"><b class="lx-who">LastMind</b><span class="lx-typing"><i></i><i></i><i></i></span></div>' : '') + (problem ? '<p class="lx-problem">' + problem + '</p>' : '');
      log.scrollTop = log.scrollHeight;
    }
    log.addEventListener('click', function (e) { if (e.target.closest('[data-retry]') && !busy && opts.onRetry) opts.onRetry(); });
    function send() {
      var text = String(editor.getValue() || '').trim();
      if (!text || busy) return;
      editor.setHtml('');
      opts.onSend(text.slice(0, 2000));
    }
    root.querySelector('.lx-chat-in').addEventListener('submit', function (e) { e.preventDefault(); send(); });
    root.querySelector('.lx-chat-ed').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.defaultPrevented) { e.preventDefault(); send(); } });
    return {
      set: function (list) { messages = list; problem = ''; paint(); },
      busy: function (on) { busy = on; if (on) problem = ''; paint(); },
      problem: function (key) { problem = PROBLEM[key] || PROBLEM.failed; paint(); },
      prefill: function (html) { editor.setHtml(html); editor.focus(); },
    };
  }

  // ---------- the lesson list
  async function renderSubject(host, o) {
    var course = (window.LM_COURSES || {})[o.subject];
    var me = await uid(), memory = await kv.get(me + ':memory');
    // from LastMind's records: a lesson is covered once it says so, and flagged while an issue in it is still open
    var covered = new Set((memory && memory.covered) || []), issues = ((memory && memory.issues) || []).filter(function (x) { return x.status === 'open'; });
    var stateOf = function (id) {
      var count = issues.filter(function (x) { return x.node === id; }).length;
      if (count) return { cls: 'issues', title: count + ' thing' + (count === 1 ? '' : 's') + ' to fix' };
      if (covered.has(id)) return { cls: 'secure', title: 'Covered' };
      return null;
    };
    var row = function (n, i) {
      var st = stateOf(n.id);
      return '<li><button type="button" class="lx-row' + (n.ready ? '' : ' lx-row-off') + '" data-lesson="' + esc(n.id) + '"' + (n.ready ? '' : ' disabled') + '>'
        + '<span class="lx-row-n">' + (i + 1) + '</span><span class="lx-row-t">' + esc(n.title) + '</span><span class="lx-row-s">' + esc(n.spec.join(' · ')) + '</span>'
        + (st ? '<span class="lx-row-k lx-k-' + st.cls + '" title="' + esc(st.title) + '" aria-label="' + esc(st.title) + '"></span>' : '<span class="lx-row-k"></span>') + '</button></li>';
    };
    host.innerHTML = '<section class="lx-subject"><div class="lib-head"><h1 class="lib-title">' + esc(o.title) + '</h1><button type="button" class="create-back" data-back>← Subjects</button></div>'
      + (window.LMPapers ? window.LMPapers.rowsHtml(o.subject) : '')
      + course.topics.map(function (t) { return '<div class="lx-topic"><h2 class="lx-topic-t">' + esc(t.title) + '</h2><ol class="lx-rows">' + t.lessons.map(row).join('') + '</ol></div>'; }).join('') + '</section>';
    host.querySelector('[data-back]').addEventListener('click', o.onBack);
    // the account's copy of the memory, so progress shows on every device
    if (!o.refreshed) session().then(function (ses) {
      if (!ses || ses.user.is_anonymous) return;
      fetch(deps.backend + '/tutor/memory', { headers: { Authorization: 'Bearer ' + ses.access_token } }).then(function (r) { return r.ok ? r.json() : null; }).then(function (b) {
        if (!b || !b.memory || !host.isConnected || !host.querySelector('.lx-subject')) return;
        var mine = b.memory, had = memory || {};
        if (!mine.notes && !(mine.issues || []).length && !(mine.covered || []).length && !(mine.calendar || []).length) return;
        if (JSON.stringify(mine) === JSON.stringify(had)) return;
        kv.set(me + ':memory', mine).then(function () { renderSubject(host, Object.assign({}, o, { refreshed: true })); });
      }).catch(function () { /* the copy here stands */ });
    });
    host.querySelector('.lx-subject').addEventListener('click', function (e) {
      var pb = e.target.closest('[data-paper]');
      if (pb) { window.LMPapers.open(host, pb.dataset.paper, { subjectTitle: o.title, onBack: function () { renderSubject(host, o); } }); return; }
      var b = e.target.closest('[data-lesson]'); if (!b || b.disabled) return;
      openLesson(host, b.dataset.lesson, { subject: o.subject, subjectTitle: o.title, onBack: function () { renderSubject(host, o); } });
    });
  }

  // ---------- the lesson
  function loadLesson(subject, id) {
    if ((window.LM_LESSONS || {})[id]) return Promise.resolve(window.LM_LESSONS[id]);
    var course = (window.LM_COURSES || {})[subject], entry = null;
    if (course) course.topics.forEach(function (t) { t.lessons.forEach(function (l) { if (l.id === id) entry = l; }); });
    return new Promise(function (resolve) {
      var sc = document.createElement('script');
      sc.src = '/assets/lessons/' + subject + '/' + id + '.js?v=' + ((entry && entry.v) || '');
      sc.onload = function () { resolve((window.LM_LESSONS || {})[id] || null); };
      sc.onerror = function () { sc.remove(); resolve(null); };
      document.head.appendChild(sc);
    });
  }
  async function openLesson(host, lessonId, o) {
    host.innerHTML = '<div class="lx-loading"><span class="lm-loading" role="status" aria-label="Loading"><i></i><i></i><i></i></span></div>';
    var got = await Promise.all([loadLesson(o.subject || 'maths', lessonId), ensureKatex()]), lesson = got[0], me = await uid();
    if (!lesson) {
      host.innerHTML = '<div class="lx-loading"><p class="lx-problem">This lesson couldn’t load. Check your internet connection, then <button type="button" data-retry>try again</button>.</p></div>';
      host.querySelector('[data-retry]').addEventListener('click', function () { openLesson(host, lessonId, o); });
      return;
    }
    var key = function (k) { return me + ':' + lessonId + ':' + k; };
    host.innerHTML = '<section class="lx"><header class="lx-head"><button type="button" class="create-back" data-back>← ' + esc(o.subjectTitle || 'Maths') + '</button><h1 class="lx-title">' + esc(lesson.title) + '</h1>'
      + '<div class="lx-switch" role="tablist"><button type="button" role="tab" data-view="notes">Notes</button><button type="button" role="tab" data-view="practice">Practice</button></div></header><div class="lx-body"></div></section>';
    var body = host.querySelector('.lx-body');
    host.querySelector('[data-back]').addEventListener('click', o.onBack);
    var view = (await kv.get(key('view'))) || 'notes';
    var show = function (v) {
      view = v; kv.set(key('view'), v);
      host.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.view === v)); });
      body.innerHTML = '';
      if (v === 'notes') notesView(body, lesson, key); else practiceView(body, lesson, key);
    };
    host.querySelector('.lx-switch').addEventListener('click', function (e) { var b = e.target.closest('[data-view]'); if (b && b.dataset.view !== view) show(b.dataset.view); });
    show(view);
  }

  // ---------- Notes
  async function notesView(host, lesson, key) {
    host.innerHTML = '<div class="lx-notes"><div class="lx-paperwrap"><div class="lx-tools" role="toolbar" aria-label="Annotate">'
      + tool('read', 'Read', '<path d="M4 4l7 17 2.5-7.5L21 11z"/>') + tool('pen', 'Pen', '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>') + tool('text', 'Text', '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>') + tool('erase', 'Eraser', '<path d="M7 20h12M5 15l7-7 6 6-5 5H9z"/>') + tool('undo', 'Undo', '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>')
      + '</div><div class="lx-scale"><article class="lx-paper"><div class="lx-content">' + lesson.blocks.map(blockHtml).join('') + '</div><div class="lx-margin"></div><svg class="lx-ai-ink"></svg><svg class="lx-ink"></svg><div class="lx-texts"></div></article></div></div><aside class="lx-side"></aside></div>';
    function tool(id, name, path) { return '<button type="button" class="lx-tool" data-tool="' + id + '" title="' + name + '" aria-label="' + name + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg></button>'; }
    var wrap = host.querySelector('.lx-paperwrap'), scaleBox = host.querySelector('.lx-scale'), paper = host.querySelector('.lx-paper');
    var content = paper.querySelector('.lx-content'), margin = paper.querySelector('.lx-margin'), aiInk = paper.querySelector('.lx-ai-ink'), ink = paper.querySelector('.lx-ink'), texts = paper.querySelector('.lx-texts');
    var annot = (await kv.get(key('annot'))) || { strokes: [], texts: [], ai: [] };
    annot.strokes = annot.strokes || []; annot.texts = annot.texts || []; annot.ai = annot.ai || [];
    var undo = [], save = debounce(function () { kv.set(key('annot'), annot); }, 300);
    var snap = function () { undo.push(JSON.stringify(annot)); if (undo.length > 60) undo.shift(); };

    // the page keeps one layout at every width, scaled to fit, so annotations always stay where they were put
    // on a phone the page is too narrow to scale: the notes reflow, LastMind's notes sit under what they are about, and the pen is put away
    var s = 1, flow = null;
    function fit() {
      var f = wrap.clientWidth < 620;
      if (f !== flow) { flow = f; paper.classList.toggle('lx-flow', f); host.querySelector('.lx-tools').hidden = f; if (f) setTool('read'); renderAi(); }
      layoutCallouts(content, lesson, flow);
      if (flow) { s = 1; paper.style.transform = 'none'; scaleBox.style.width = '100%'; scaleBox.style.height = 'auto'; return; }
      s = Math.min(1, (wrap.clientWidth - 2) / PAPER_W);
      paper.style.transform = 'scale(' + s + ')';
      scaleBox.style.width = PAPER_W * s + 'px';
      scaleBox.style.height = paper.offsetHeight * s + 'px';
      layoutAi();
    }
    var at = function (e) { var r = paper.getBoundingClientRect(); return [(e.clientX - r.left) / s, (e.clientY - r.top) / s]; };

    // the student's ink
    function pathD(pts) {
      if (pts.length < 2) return 'M' + pts[0][0] + ',' + pts[0][1] + 'l0.1,0';
      var d = 'M' + pts[0][0] + ',' + pts[0][1];
      for (var i = 1; i < pts.length - 1; i++) { var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += 'Q' + pts[i][0] + ',' + pts[i][1] + ' ' + mx.toFixed(1) + ',' + my.toFixed(1); }
      var l = pts[pts.length - 1]; return d + 'L' + l[0] + ',' + l[1];
    }
    function drawInk() {
      ink.setAttribute('viewBox', '0 0 ' + PAPER_W + ' ' + paper.offsetHeight);
      ink.innerHTML = annot.strokes.map(function (st, i) { return '<path data-i="' + i + '" d="' + pathD(st.pts) + '" fill="none" stroke="' + INK.mine + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'; }).join('');
      texts.innerHTML = '';
      annot.texts.forEach(function (t, i) {
        var box = el('<div class="lx-note-mine" contenteditable="true" spellcheck="true" data-i="' + i + '"></div>');
        box.style.left = t.x + 'px'; box.style.top = t.y + 'px'; box.textContent = t.text;
        box.addEventListener('input', function () { annot.texts[i].text = box.textContent; save(); });
        box.addEventListener('blur', function () { if (!box.textContent.trim()) { snap(); annot.texts.splice(i, 1); save(); drawInk(); } });
        texts.appendChild(box);
      });
    }
    var toolNow = 'read', live = null;
    function setTool(t) {
      if (t === 'undo') { if (undo.length) { annot = JSON.parse(undo.pop()); save(); drawInk(); renderAi(); } return; }
      toolNow = t; paper.dataset.tool = t;
      host.querySelectorAll('.lx-tool').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tool === t)); });
    }
    host.querySelector('.lx-tools').addEventListener('click', function (e) { var b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });
    ink.addEventListener('pointerdown', function (e) {
      if (toolNow === 'pen') { e.preventDefault(); ink.setPointerCapture(e.pointerId); live = { pts: [at(e).map(function (v) { return Math.round(v * 10) / 10; })] }; snap(); annot.strokes.push(live); drawInk(); return; }
      if (toolNow === 'text') {
        e.preventDefault(); var p = at(e); snap(); annot.texts.push({ x: Math.round(p[0]), y: Math.round(p[1] - 14), text: '' }); drawInk();
        var last = texts.lastElementChild; setTool('read'); setTimeout(function () { last.focus(); }, 0); return;
      }
      if (toolNow === 'erase') {
        // the stroke passing nearest the pointer, if it passes close enough
        var p0 = at(e), best = -1, bestD = 14 / s;
        annot.strokes.forEach(function (st, i) { st.pts.forEach(function (pt) { var dd = Math.hypot(pt[0] - p0[0], pt[1] - p0[1]); if (dd < bestD) { bestD = dd; best = i; } }); });
        if (best >= 0) { snap(); annot.strokes.splice(best, 1); save(); drawInk(); }
      }
    });
    ink.addEventListener('pointermove', function (e) {
      if (!live) return;
      var p = at(e), q = live.pts[live.pts.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5) return;
      live.pts.push([Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]);
      var path = ink.lastElementChild; if (path) path.setAttribute('d', pathD(live.pts));
    });
    var endStroke = function () { if (live) { live = null; save(); } };
    ink.addEventListener('pointerup', endStroke); ink.addEventListener('pointercancel', endStroke);
    texts.addEventListener('pointerdown', function (e) {
      var box = e.target.closest('.lx-note-mine'); if (!box || toolNow !== 'erase') return;
      e.preventDefault(); snap(); annot.texts.splice(Number(box.dataset.i), 1); save(); drawInk();
    });

    // LastMind's margin notes
    function clearMarks() { content.querySelectorAll('mark.lx-ai-mark').forEach(function (m) { m.replaceWith.apply(m, Array.from(m.childNodes)); }); content.normalize(); }
    function markPhrase(block, phrase) {
      if (!phrase) return null;
      var want = phrase.trim().toLowerCase(); if (want.length < 2) return null;
      var walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.parentElement.closest('.katex, svg') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
      var n;
      while ((n = walker.nextNode())) {
        var i = n.textContent.toLowerCase().indexOf(want);
        if (i < 0) continue;
        var r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + want.length);
        var m = document.createElement('mark'); m.className = 'lx-ai-mark'; r.surroundContents(m); return m;
      }
      return null;
    }
    function renderAi() {
      clearMarks(); margin.innerHTML = ''; content.querySelectorAll('.lx-ai-note').forEach(function (n) { n.remove(); });
      annot.ai.forEach(function (a, i) {
        var block = content.querySelector('[data-block="' + CSS.escape(a.block) + '"]'); if (!block) return;
        var mark = markPhrase(block, a.highlight);
        var card = el('<div class="lx-ai-note' + (a.fresh ? ' lx-fresh' : '') + '"><button type="button" class="lx-ai-x" aria-label="Remove" data-i="' + i + '">×</button><div>' + richText(a.text) + '</div></div>');
        card._block = block; card._mark = mark;
        if (flow) block.after(card); else margin.appendChild(card);
        delete a.fresh;
      });
      layoutAi();
    }
    function layoutAi() {
      if (flow) { aiInk.innerHTML = ''; return; }
      var pr = paper.getBoundingClientRect(), y = 0, arrows = [];
      // placed down the page in the order of what they point at
      Array.from(margin.children).map(function (card) { return { card: card, tr: (card._mark || card._block).getBoundingClientRect() }; })
        .sort(function (p, q) { return p.tr.top - q.tr.top; }).forEach(function (pair) {
        var card = pair.card, tr = pair.tr;
        var top = Math.max(y, (tr.top - pr.top) / s - 6);
        card.style.top = top + 'px'; y = top + card.offsetHeight + 12;
        var tx = card._mark ? (tr.right - pr.left) / s + 3 : 632, ty = card._mark ? (tr.top + tr.height / 2 - pr.top) / s : (tr.top - pr.top) / s + 12;
        var cx = 652, cy = top + 18;
        arrows.push('<path d="M' + cx + ',' + cy + ' C' + (cx - 26) + ',' + cy + ' ' + (tx + 30) + ',' + ty + ' ' + tx + ',' + ty + '" fill="none" stroke="' + INK.navy + '" stroke-width="1.8" marker-end="url(#lxai)"/>');
      });
      aiInk.setAttribute('viewBox', '0 0 ' + PAPER_W + ' ' + paper.offsetHeight);
      aiInk.innerHTML = '<defs><marker id="lxai" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9" fill="none" stroke="' + INK.navy + '" stroke-width="1.8"/></marker></defs>' + arrows.join('');
      ink.setAttribute('viewBox', '0 0 ' + PAPER_W + ' ' + paper.offsetHeight);
      scaleBox.style.height = paper.offsetHeight * s + 'px';
    }
    margin.addEventListener('click', function (e) { var x = e.target.closest('.lx-ai-x'); if (!x) return; snap(); annot.ai.splice(Number(x.dataset.i), 1); save(); renderAi(); });

    // asking about a passage: select it and press Ask
    var ask = el('<button type="button" class="lx-ask" hidden>Ask LastMind</button>'); wrap.appendChild(ask);
    var picked = '';
    content.addEventListener('mouseup', function () {
      setTimeout(function () {
        var sel = window.getSelection(), t = sel ? String(sel).trim() : '';
        if (toolNow !== 'read' || t.length < 3 || !content.contains(sel.anchorNode)) { ask.hidden = true; return; }
        picked = t.slice(0, 400); var r = sel.getRangeAt(0).getBoundingClientRect(), wr = wrap.getBoundingClientRect();
        ask.style.left = (r.left - wr.left + r.width / 2) + 'px'; ask.style.top = (r.top - wr.top - 40 + wrap.scrollTop) + 'px'; ask.hidden = false;
      }, 0);
    });
    document.addEventListener('mousedown', function hide(e) { if (!host.isConnected) { document.removeEventListener('mousedown', hide); return; } if (e.target !== ask) ask.hidden = true; });
    ask.addEventListener('click', function () { ask.hidden = true; chat.prefill('“' + esc(picked) + '” '); });

    // the chat beside the notes
    var log = (await kv.get(key('notes-chat'))) || [];
    var chat = makeChat(host.querySelector('.lx-side'), { onSend: function (text) { log.push({ who: 'me', text: text }); go(); }, onRetry: function () { go(); } });
    chat.set(log);
    async function go() {
      chat.set(log); chat.busy(true); kv.set(key('notes-chat'), log);
      var r = await askTutor({ lessonId: lesson.id, view: 'notes', messages: log.slice(-14).map(function (m) { return { role: m.who === 'lm' ? 'assistant' : 'user', content: m.text }; }) });
      chat.busy(false);
      if (r.problem) { chat.problem(r.problem); return; }
      if (r.reply) log.push({ who: 'lm', text: r.reply, tokens: r.tokens });
      if (log.length > 80) log.splice(0, log.length - 80);
      kv.set(key('notes-chat'), log); chat.set(log);
      var added = (r.notes || []).filter(function (n) { return n && n.block && n.text && lesson.blocks.some(function (b) { return b.id === n.block; }); });
      if (added.length) {
        snap(); added.forEach(function (n) { annot.ai.push({ block: n.block, highlight: String(n.highlight || '').slice(0, 120), text: String(n.text).slice(0, 600), fresh: true }); });
        if (annot.ai.length > 40) annot.ai.splice(0, annot.ai.length - 40);
        save(); renderAi();
        var first = content.querySelector('[data-block="' + CSS.escape(added[0].block) + '"]'); if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    // when the paper and the chat cannot both fit at a readable size, the paper keeps the width and the chat opens from a button
    var notesEl = host.querySelector('.lx-notes');
    var fab = el('<button type="button" class="lx-fab" aria-label="Talk to LastMind" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg></button>');
    notesEl.appendChild(fab);
    fab.addEventListener('click', function () { var open = !notesEl.classList.contains('lx-chat-open'); notesEl.classList.toggle('lx-chat-open', open); fab.setAttribute('aria-expanded', String(open)); });
    var narrowNow = null;
    function arrange() {
      var narrow = notesEl.clientWidth < PAPER_W * 0.75 + 400;
      if (narrow !== narrowNow) { narrowNow = narrow; notesEl.classList.toggle('lx-narrow', narrow); if (!narrow) notesEl.classList.remove('lx-chat-open'); }
    }
    setTool('read'); drawInk(); renderAi(); arrange();
    var ro = new ResizeObserver(function () { if (!wrap.isConnected) { ro.disconnect(); return; } arrange(); fit(); }); ro.observe(wrap); ro.observe(notesEl);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (host.isConnected) fit(); });
    fit();
  }

  // ---------- Practice
  // the working page as text for LastMind: one line per line, powers as ^(...), fractions as (a)/(b), roots as √(...)
  function workText(node) {
    var ser = function (n) {
      var out = '';
      n.childNodes.forEach(function (c) {
        if (c.nodeType === 3) { out += c.textContent.replace(/​/g, ''); return; }
        if (c.nodeType !== 1) return;
        var cl = c.classList;
        if (c.tagName === 'BR') { out += '\n'; return; }
        if (cl.contains('frac')) { out += '(' + ser(c.querySelector('.frac-num') || c) + ')/(' + ser(c.querySelector('.frac-den') || c) + ')'; return; }
        if (c.tagName === 'SUP') { out += '^(' + ser(c) + ')'; return; }
        if (c.tagName === 'SUB') { out += '_(' + ser(c) + ')'; return; }
        if (cl.contains('root')) { out += '√(' + ser(c.querySelector('.root-radicand') || c) + ')'; return; }
        var block = /^(DIV|P|LI)$/.test(c.tagName);
        if (block && out && !/\n$/.test(out)) out += '\n';
        out += ser(c);
        if (block && !/\n$/.test(out)) out += '\n';
      });
      return out;
    };
    return ser(node).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  // Practice: the questions in a box at the top, the student's own notes page under it (a blank sheet: click anywhere to write there, drag a question
  // onto it to work through it), and on the right LastMind's page with the chat under it. The notes page is one per lesson, not one per question:
  // it is for notes as well as working, and it can be exported to the Notes in the sidebar.
  async function practiceView(host, lesson, key) {
    var qs = lesson.questions;
    host.innerHTML = '<div class="lx-practice">'
      + '<div class="lx-pcol">'
      + '<section class="lx-qbox" aria-label="Questions"><div class="lx-qbox-h"><button type="button" class="lx-qnav" data-step="-1" aria-label="Previous question">‹</button><span class="lx-qcount"></span><button type="button" class="lx-qnav" data-step="1" aria-label="Next question">›</button>'
      + '<button type="button" class="lx-qdrag" title="Drag this question onto your notes, or click to add it at the end">⠿ Drag into your notes</button></div><div class="lx-q"></div></section>'
      + '<section class="lx-sheet lx-sheet-me"><div class="lx-sheet-bar"><span class="lx-sheet-h">Your notes</span><span class="lx-saved" aria-live="polite"></span>'
      + '<button type="button" class="lx-export">Export to notes</button><button type="button" class="lx-check">Check my notes <kbd>Ctrl</kbd><kbd>↵</kbd></button></div>'
      + '<div class="lx-canvas-scroll"><div class="lx-canvas" role="region" aria-label="Your notes page: click anywhere to write"><p class="lx-canvas-hint">Click anywhere to write. Drag a question here to work through it.</p></div></div></section>'
      + '</div>'
      + '<div class="lx-pcol lx-pcol-r"><section class="lx-sheet lx-sheet-lm"><div class="lx-sheet-h">LastMind</div><div class="lx-board"></div></section><aside class="lx-side"></aside></div>'
      + '</div>';
    var qEl = host.querySelector('.lx-q'), boardEl = host.querySelector('.lx-board'), canvas = host.querySelector('.lx-canvas'), scroller = host.querySelector('.lx-canvas-scroll');
    var savedEl = host.querySelector('.lx-saved');
    var qi = 0;
    var page = (await kv.get(key('pnotes'))) || { blocks: [] };
    if (!Array.isArray(page.blocks)) page.blocks = [];
    // a box that was left empty is not kept
    var blank = function (html) { return !String(html || '').replace(/<[^>]+>|\u200b|&nbsp;|\s/g, ''); };
    page.blocks = page.blocks.filter(function (b) { return b.type !== 'text' || !blank(b.html); });
    // an older copy kept working per question: it becomes the start of the page, one box per question
    if (!page.blocks.length && !page.migrated) {
      var y0 = 20;
      for (var k = 0; k < qs.length; k++) {
        var oldHtml = await kv.get(key('work:' + qs[k].id));
        if (oldHtml && String(oldHtml).replace(/<[^>]+>|​|&nbsp;|\s/g, '')) {
          page.blocks.push({ id: 'b' + (page.blocks.length + 1), type: 'question', qid: qs[k].id, x: 20, y: y0, w: 520 }); y0 += 110;
          page.blocks.push({ id: 'b' + (page.blocks.length + 1), type: 'text', x: 20, y: y0, w: 560, html: oldHtml }); y0 += 160;
        }
      }
      page.migrated = true;
    }
    var nextId = function () { var n = page.blocks.reduce(function (m, b) { return Math.max(m, Number(String(b.id).slice(1)) || 0); }, 0); return 'b' + (n + 1); };
    var save = debounce(function () { kv.set(key('pnotes'), page); savedEl.textContent = 'Saved'; setTimeout(function () { if (savedEl.isConnected) savedEl.textContent = ''; }, 1200); }, 400);
    var qOf = function (id) { return qs.filter(function (x) { return x.id === id; })[0] || null; };
    var qLabel = function (q) { return 'Question ' + (qs.indexOf(q) + 1); };

    // ----- the question box
    function showQ(i) {
      qi = (i + qs.length) % qs.length; var q = qs[qi];
      kv.set(key('q'), q.id);
      host.querySelector('.lx-qcount').textContent = 'Question ' + (qi + 1) + ' of ' + qs.length;
      qEl.innerHTML = '<div class="lx-q-t">' + mathHtml(q.tex) + '</div><div class="lx-q-m">(' + q.marks + ' mark' + (q.marks === 1 ? '' : 's') + ')</div>';
    }
    host.querySelector('.lx-qbox-h').addEventListener('click', function (e) { var b = e.target.closest('[data-step]'); if (b) showQ(qi + Number(b.dataset.step)); });

    // ----- the notes page
    var editors = {};
    function hintShown() { canvas.querySelector('.lx-canvas-hint').hidden = page.blocks.length > 0; }
    function grow() {
      var bottom = 0;
      canvas.querySelectorAll('.lx-nb').forEach(function (n) { bottom = Math.max(bottom, n.offsetTop + n.offsetHeight); });
      canvas.style.minHeight = Math.max(scroller.clientHeight - 2, bottom + 260) + 'px';
    }
    // on a narrower screen than the one it was written on, a box is shown pulled in from the edge (what is saved stays as it was)
    function place(node, b) {
      var cw = canvas.clientWidth || 600, w = Math.max(160, Math.min(b.w, cw - 44)), x = Math.max(22, Math.min(b.x, cw - w - 12));
      node.style.left = x + 'px'; node.style.top = b.y + 'px'; node.style.width = w + 'px';
    }
    function placeAll() { page.blocks.forEach(function (b) { var n = canvas.querySelector('.lx-nb[data-id="' + CSS.escape(b.id) + '"]'); if (n) place(n, b); }); }
    function widthAt(x, want) { return Math.max(180, Math.min(want, canvas.clientWidth - x - 16)); }
    function blockNode(b) {
      var node = el('<div class="lx-nb lx-nb-' + b.type + '" data-id="' + esc(b.id) + '"><span class="lx-nb-grip" title="Drag to move" aria-label="Drag to move">⠿</span><button type="button" class="lx-nb-del" aria-label="Delete" title="Delete">×</button><div class="lx-nb-body"></div></div>');
      place(node, b);
      var body = node.querySelector('.lx-nb-body');
      if (b.type === 'question') {
        var q = qOf(b.qid);
        body.innerHTML = q ? '<div class="lx-nb-qn">' + esc(qLabel(q)) + ' <span>(' + q.marks + ' mark' + (q.marks === 1 ? '' : 's') + ')</span></div><div class="lx-nb-qt">' + mathHtml(q.tex) + '</div>' : '<div class="lx-nb-qt">This question is no longer in the lesson.</div>';
      } else {
        var ed = deps.makeEditor('', { hideShortcutHint: true });
        body.appendChild(ed.container);
        ed.setHtml(b.html || '');
        ed.onChange(function () { b.html = ed.getHtml(); save(); grow(); });
        editors[b.id] = ed;
        // a box left empty goes when the student clicks away from it
        node.addEventListener('focusout', function () {
          setTimeout(function () {
            if (!node.isConnected || node.contains(document.activeElement)) return;
            if (!workText(ed.container.querySelector('.math-shortcut-editor'))) remove(b.id);
          }, 120);
        });
      }
      canvas.appendChild(node);
      return node;
    }
    function remove(id) {
      page.blocks = page.blocks.filter(function (x) { return x.id !== id; });
      var n = canvas.querySelector('.lx-nb[data-id="' + CSS.escape(id) + '"]'); if (n) n.remove();
      delete editors[id]; save(); hintShown(); grow();
    }
    function addText(x, y) {
      var b = { id: nextId(), type: 'text', x: Math.max(22, Math.round(x)), y: Math.max(8, Math.round(y)), w: 0, html: '' };
      b.w = widthAt(b.x, 560);
      page.blocks.push(b); blockNode(b); hintShown(); grow();
      var e = editors[b.id]; if (e) e.focus();
      save();
    }
    function addQuestion(q, x, y) {
      if (x == null) {   // clicked rather than dragged: it goes under everything on the page
        var bottom = 12; canvas.querySelectorAll('.lx-nb').forEach(function (n) { bottom = Math.max(bottom, n.offsetTop + n.offsetHeight + 24); });
        x = 20; y = bottom;
      }
      var b = { id: nextId(), type: 'question', qid: q.id, x: Math.max(22, Math.round(x)), y: Math.max(8, Math.round(y)), w: 0 };
      b.w = widthAt(b.x, 520);
      page.blocks.push(b); var node = blockNode(b); hintShown(); grow(); save();
      // a box to work in, straight under it
      requestAnimationFrame(function () { addText(b.x, b.y + node.offsetHeight + 12); node.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    }
    page.blocks.forEach(blockNode); hintShown();
    requestAnimationFrame(grow);

    // a click on the blank page starts a box exactly there
    canvas.addEventListener('click', function (e) {
      if (e.target !== canvas && !e.target.classList.contains('lx-canvas-hint')) return;
      var r = canvas.getBoundingClientRect();
      addText(e.clientX - r.left - 4, e.clientY - r.top - 16);
    });
    canvas.addEventListener('click', function (e) { var d = e.target.closest('.lx-nb-del'); if (d) remove(d.closest('.lx-nb').dataset.id); });

    // moving a box by its grip
    canvas.addEventListener('pointerdown', function (e) {
      var grip = e.target.closest('.lx-nb-grip'); if (!grip || e.button !== 0) return;
      e.preventDefault();
      var node = grip.closest('.lx-nb'), b = page.blocks.filter(function (x) { return x.id === node.dataset.id; })[0]; if (!b) return;
      var sx = e.clientX, sy = e.clientY, bx = node.offsetLeft, by = b.y;
      try { grip.setPointerCapture(e.pointerId); } catch (err) { /* a pointer the browser no longer tracks */ } node.classList.add('lx-nb-moving');
      var move = function (ev) {
        b.x = Math.max(22, Math.min(canvas.clientWidth - 60, Math.round(bx + ev.clientX - sx)));
        b.y = Math.max(0, Math.round(by + ev.clientY - sy)); place(node, b);
      };
      var up = function () { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); node.classList.remove('lx-nb-moving'); save(); grow(); };
      grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
    });

    // dragging the question in the box onto the page (a click adds it at the end instead)
    var dragBtn = host.querySelector('.lx-qdrag');
    dragBtn.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      var q = qs[qi], sx = e.clientX, sy = e.clientY, ghost = null;
      try { dragBtn.setPointerCapture(e.pointerId); } catch (err) { /* a pointer the browser no longer tracks */ }
      var move = function (ev) {
        if (!ghost) {
          if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 6) return;
          ghost = el('<div class="lx-qghost"><b>' + esc(qLabel(q)) + '</b><div>' + mathHtml(q.tex) + '</div></div>'); document.body.appendChild(ghost);
        }
        ghost.style.transform = 'translate(' + (ev.clientX + 10) + 'px,' + (ev.clientY + 8) + 'px)';
        var r = scroller.getBoundingClientRect(), over = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
        scroller.classList.toggle('lx-drop', over);
        // near the bottom of the page it scrolls on
        if (over && ev.clientY > r.bottom - 50) scroller.scrollTop += 14; else if (over && ev.clientY < r.top + 40) scroller.scrollTop -= 14;
      };
      var up = function (ev) {
        dragBtn.removeEventListener('pointermove', move); dragBtn.removeEventListener('pointerup', up); dragBtn.removeEventListener('pointercancel', cancel);
        scroller.classList.remove('lx-drop');
        if (!ghost) { addQuestion(q); return; }
        ghost.remove();
        var r = canvas.getBoundingClientRect(), sr = scroller.getBoundingClientRect();
        if (ev.clientX >= sr.left && ev.clientX <= sr.right && ev.clientY >= sr.top && ev.clientY <= sr.bottom) addQuestion(q, ev.clientX - r.left - 10, ev.clientY - r.top - 12);
      };
      var cancel = function () { dragBtn.removeEventListener('pointermove', move); dragBtn.removeEventListener('pointerup', up); dragBtn.removeEventListener('pointercancel', cancel); scroller.classList.remove('lx-drop'); if (ghost) ghost.remove(); };
      dragBtn.addEventListener('pointermove', move); dragBtn.addEventListener('pointerup', up); dragBtn.addEventListener('pointercancel', cancel);
    });

    // the page as text for LastMind, top to bottom and then left to right
    function pageText() {
      return page.blocks.slice().sort(function (a, b) { return Math.abs(a.y - b.y) < 12 ? a.x - b.x : a.y - b.y; }).map(function (b) {
        if (b.type === 'question') { var q = qOf(b.qid); return q ? '[' + qLabel(q) + ' (' + q.id + '): ' + q.tex + ']' : ''; }
        var ed = editors[b.id]; return ed ? workText(ed.container.querySelector('.math-shortcut-editor')) : '';
      }).filter(Boolean).join('\n\n');
    }

    // ----- export: the page goes into the Notes in the sidebar (the same page again if it was exported before)
    var exportBtn = host.querySelector('.lx-export');
    exportBtn.addEventListener('click', async function () {
      if (!deps.exportNotes) return;
      if (!page.blocks.length) { savedEl.textContent = 'Nothing to export yet'; return; }
      exportBtn.disabled = true;
      try {
        var blocks = page.blocks.filter(function (b) { return b.type !== 'text' || !blank(b.html); }).map(function (b) {
          if (b.type === 'question') { var q = qOf(b.qid); return { type: 'question', x: b.x, y: b.y, w: b.w, label: q ? qLabel(q) + ' (' + q.marks + ' mark' + (q.marks === 1 ? '' : 's') + ')' : 'Question', tex: q ? q.tex : '' }; }
          return { type: 'text', x: b.x, y: b.y, w: b.w, html: b.html || '' };
        });
        var res = await deps.exportNotes({ pageId: page.exportedTo || null, title: lesson.title + ': practice notes', blocks: blocks });
        if (res && res.id) { page.exportedTo = res.id; save(); }
        savedEl.textContent = res && res.updated ? 'Updated in your notes' : 'Added to your notes. Drag it into any folder in the sidebar.';
      } catch (err) { console.error('LastMind: the notes could not be exported.', err); savedEl.textContent = 'That didn’t export. Try again.'; }
      exportBtn.disabled = false;
    });

    // ----- LastMind: the chat (one for the whole page) and its own page
    var log = (await kv.get(key('pchat'))) || [];
    var lastCheck = false;
    var chat = makeChat(host.querySelector('.lx-side'), { onSend: function (text) { log.push({ who: 'me', text: text }); go(false); }, onRetry: function () { go(lastCheck); } });
    chat.set(log);
    async function go(check) {
      lastCheck = check;
      var work = pageText();
      if (check && !work) { savedEl.textContent = 'Write something first'; return; }
      var q = qs[qi];
      chat.set(log); chat.busy(true);
      var r = await askTutor({ lessonId: lesson.id, view: 'practice', questionId: q.id, work: work.slice(0, 8000), check: !!check,
        messages: log.slice(-12).map(function (m) { return { role: m.who === 'lm' ? 'assistant' : 'user', content: m.text }; }) });
      chat.busy(false);
      if (r.problem) { chat.problem(r.problem); return; }
      if (r.reply) log.push({ who: 'lm', text: r.reply, tokens: r.tokens });
      if (log.length > 60) log.splice(0, log.length - 60);
      kv.set(key('pchat'), log); chat.set(log);
      if (r.board && Array.isArray(r.board.items) && r.board.items.length) { kv.set(key('pboard'), r.board); drawBoard(r.board, true); }
    }
    var check = function () { go(true); };
    host.querySelector('.lx-check').addEventListener('click', check);
    host.querySelector('.lx-sheet-me').addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.stopPropagation(); check(); } }, true);

    // LastMind's page: what it wrote, stacked, with arrows from a note to what it is about
    function drawBoard(board, animate) {
      boardEl.innerHTML = '';
      if (!board) return;
      var items = board.items.slice(0, 14);
      var wrap = el('<div class="lx-board-in"><svg class="lx-board-ink"></svg></div>');
      items.forEach(function (it, i) {
        var kind = it.kind === 'quote' ? 'quote' : it.kind === 'working' ? 'working' : 'note';
        var node = el('<div class="lx-bi lx-bi-' + kind + (animate ? ' lx-in' : '') + '" data-id="' + esc(it.id) + '"><span>' + richText(String(it.text || '').slice(0, 500)) + '</span></div>');
        if (animate) node.style.animationDelay = (i * 0.35) + 's';
        wrap.appendChild(node);
      });
      boardEl.appendChild(wrap);
      requestAnimationFrame(function () {
        var svg = wrap.querySelector('.lx-board-ink'), wr = wrap.getBoundingClientRect(), paths = [];
        var find = function (id) { return wrap.querySelector('.lx-bi[data-id="' + CSS.escape(String(id)) + '"] > span'); };
        (board.arrows || []).slice(0, 12).forEach(function (a, i) {
          var from = find(a.from), to = find(a.to); if (!from || !to || from === to) return;
          var f = from.getBoundingClientRect(), t = to.getBoundingClientRect();
          // out to the right of both, round, and back in: the label sits on the bend
          var x1 = f.right - wr.left + 6, y1 = f.top - wr.top + f.height / 2;
          var x2 = t.right - wr.left + 8, y2 = t.top - wr.top + t.height / 2;
          var cx = Math.max(x1, x2) + 46 + i * 8, my = (y1 + y2) / 2;
          var d = 'M' + x1 + ',' + y1 + ' C' + cx + ',' + y1 + ' ' + cx + ',' + y2 + ' ' + x2 + ',' + y2;
          paths.push('<path class="' + (animate ? 'lx-draw' : '') + '" style="animation-delay:' + (items.length * 0.35 + i * 0.3) + 's" d="' + d + '" fill="none" stroke="' + INK.navy + '" stroke-width="2" marker-end="url(#lxbd)"/>');
          if (a.label) paths.push('<text x="' + (cx - 4) + '" y="' + (my + 5) + '" class="lx-board-lab' + (animate ? ' lx-in' : '') + '" style="animation-delay:' + (items.length * 0.35 + i * 0.3 + 0.3) + 's" text-anchor="start">' + esc(String(a.label).slice(0, 60)) + '</text>');
        });
        svg.setAttribute('width', wr.width); svg.setAttribute('height', wr.height);
        svg.innerHTML = '<defs><marker id="lxbd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9" fill="none" stroke="' + INK.navy + '" stroke-width="1.8"/></marker></defs>' + paths.join('');
      });
    }
    drawBoard((await kv.get(key('pboard'))) || null, false);

    var firstQ = (await kv.get(key('q'))) || qs[0].id;
    showQ(Math.max(0, qs.findIndex(function (x) { return x.id === firstQ; })));
    var ro = new ResizeObserver(function () { if (!scroller.isConnected) { ro.disconnect(); return; } placeAll(); grow(); }); ro.observe(scroller);
  }

  // ---------- loading the handwriting face once
  function fonts() {
    if (document.getElementById('lx-fonts')) return;
    var l = document.createElement('link'); l.id = 'lx-fonts'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&display=swap';
    document.head.appendChild(l);
  }

  window.LMLessons = {
    init: function (d) { deps = d; fonts(); },
    renderSubject: renderSubject,
    openLesson: openLesson,
    has: function (subject) { return !!(window.LM_COURSES || {})[subject]; },
    store: { get: function (k) { return kv.get(k); }, set: function (k, v) { return kv.set(k, v); } },
    memory: function (userId, value) { return value === undefined ? kv.get(userId + ':memory') : kv.set(userId + ':memory', value); },
    _workText: workText,
    _blockHtml: blockHtml,
    _layoutCallouts: layoutCallouts,
  };
})();
