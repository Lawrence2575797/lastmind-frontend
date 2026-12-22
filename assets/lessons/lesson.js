/* LastMind lessons: the lesson list for a subject (ordered by its knowledge map) and the lesson itself, with Notes and Practice.
   Notes: the written notes on a white page, the student's own green annotations (pen and typed), and LastMind's margin notes.
   Practice: the questions in a box, the student's own notes page (write anywhere; drag a question onto it), LastMind's own page and a chat.
   Everything a student adds is kept per account in this browser's IndexedDB; none of it is written into the Notes library. */
(function () {
  'use strict';
  var deps = null;              // { supabase, backend, makeEditor }
  var PAPER_W = 880;
  var PRACTICE = false;         // the old Practice notes page: taken out 2026-12-16; the code is kept. The Practice tab now runs the lesson check (assets/lessons/check)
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
    return String(html).replace(/\$\$([\s\S]+?)\$\$/g, function (m, t) { return kx(t, true); }).replace(/\$([^$]+?)\$([,.;:?!)]*)/g, function (m, t, p) {
      // a comma after short maths stays with it, never at the start of the next line
      return p && t.length < 16 ? '<span style="white-space:nowrap">' + kx(t, false) + p + '</span>' : kx(t, false) + p;
    });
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

  // ---------- storage: IndexedDB. While the site is being closed (when a write there may be cut off), or where IndexedDB will not take it, a copy
  // goes into localStorage, which is written at once; it is moved into IndexedDB the next time it is read. Nothing is called saved until it is.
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
    var PENDING = 'lm-lx:', leaving = false;
    window.addEventListener('pagehide', function () { leaving = true; }, true);
    window.addEventListener('pageshow', function () { leaving = false; });
    var copyOut = function (k, v) { try { localStorage.setItem(PENDING + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
    var copyIn = function (k) { try { var t = localStorage.getItem(PENDING + k); return t == null ? null : JSON.parse(t); } catch (e) { return null; } };
    var copyGone = function (k) { try { localStorage.removeItem(PENDING + k); } catch (e) { /* blocked */ } };
    var latest = {};
    var put = function (k, v) {
      return db().then(function (d) {
        if (!d) return false;
        return new Promise(function (resolve) {
          try { var tx = d.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = function () { resolve(true); }; tx.onerror = tx.onabort = function () { resolve(false); }; }
          catch (e) { dbp = null; resolve(false); }
        });
      });
    };
    return {
      get: function (k) {
        var held = copyIn(k);
        if (held != null) { put(k, held).then(function (ok) { if (ok && latest[k] == null) copyGone(k); }); return Promise.resolve(held); }
        return db().then(function (d) {
          if (!d) return k in mem ? mem[k] : null;
          return new Promise(function (resolve) {
            try { var rq = d.transaction('kv').objectStore('kv').get(k); rq.onsuccess = function () { resolve(rq.result == null ? null : rq.result); }; rq.onerror = function () { resolve(null); }; }
            catch (e) { dbp = null; resolve(null); }
          });
        });
      },
      // resolves true once it is really kept on this device, and false when it could not be
      set: function (k, v) {
        mem[k] = v;
        var n = latest[k] = (latest[k] || 0) + 1;
        var held = leaving || document.visibilityState === 'hidden' ? copyOut(k, v) : false;
        // a page showing progress can redraw when LastMind's records change
        if (/:memory$/.test(k)) window.dispatchEvent(new Event('lm-progress'));
        return put(k, v).then(function (ok) {
          if (latest[k] !== n) return ok || held;
          if (ok) { copyGone(k); return true; }
          return held || copyOut(k, v);
        });
      },
    };
  })();

  // keeps one thing saved as it changes, and says so: "Saving…", then "Saved", or "Couldn’t save" (it goes on trying). Anything not yet written
  // is written when the page is left or hidden.
  function keeper(k, value, node) {
    var timer = null, busy = false, again = false, root = node;
    var say = function (t, bad) { if (node) { node.textContent = t; node.classList.toggle('lx-bad', !!bad); } };
    function write() {
      clearTimeout(timer); timer = null;
      if (busy) { again = true; return; }
      busy = true; again = false;
      kv.set(k, value()).then(function (ok) {
        busy = false;
        if (again || timer) { if (!timer) write(); return; }
        if (ok) say('Saved'); else { say('Couldn’t save', true); timer = setTimeout(write, 4000); }
      });
    }
    var leave = function () {
      if (timer || busy) { clearTimeout(timer); timer = null; kv.set(k, value()).then(function (ok) { if (ok && !busy && !timer) say('Saved'); }); }
      if (root && !root.isConnected) { window.removeEventListener('pagehide', leave); document.removeEventListener('visibilitychange', hid); }
    };
    var hid = function () { if (document.visibilityState === 'hidden') leave(); };
    window.addEventListener('pagehide', leave); document.addEventListener('visibilitychange', hid);
    say('Saved');
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) { /* not offered here */ }
    return function () { say('Saving…'); clearTimeout(timer); timer = setTimeout(write, 200); };
  }

  // ---------- boxes a student can move and resize: a grip to drag, a cross to delete, and a handle on each corner for the width
  var CORNERS = ['nw', 'ne', 'sw', 'se'].map(function (c) { return '<span class="lx-rs lx-rs-' + c + '" data-corner="' + c + '" title="Drag to change the width"></span>'; }).join('');
  // follows a drag from the pointer that pressed on `handle`: onMove gets how far it has gone
  function follow(e, handle, onMove, onEnd) {
    var sx = e.clientX, sy = e.clientY;
    try { handle.setPointerCapture(e.pointerId); } catch (err) { /* a pointer the browser no longer tracks */ }
    var move = function (ev) { onMove(ev.clientX - sx, ev.clientY - sy); };
    var up = function () { handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); onEnd(); };
    handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
  }
  // the new left edge and width when a corner has been dragged by dx
  function resized(corner, x, w, dx, minX, maxX, minW) {
    if (corner.charAt(1) === 'e') return { x: x, w: Math.round(Math.max(minW, Math.min(maxX - x, w + dx))) };
    var nx = Math.max(minX, Math.min(x + w - minW, x + dx));
    return { x: Math.round(nx), w: Math.round(x + w - nx) };
  }
  function pathD(pts) {
    if (pts.length < 2) return 'M' + pts[0][0] + ',' + pts[0][1] + 'l0.1,0';
    var d = 'M' + pts[0][0] + ',' + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) { var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += 'Q' + pts[i][0] + ',' + pts[i][1] + ' ' + mx.toFixed(1) + ',' + my.toFixed(1); }
    var l = pts[pts.length - 1]; return d + 'L' + l[0] + ',' + l[1];
  }
  function arrowD(a, b) {
    var ang = Math.atan2(b[1] - a[1], b[0] - a[0]), h = 13, sp = 0.45;
    return 'M' + a[0] + ',' + a[1] + 'L' + b[0] + ',' + b[1] + 'M' + (b[0] - h * Math.cos(ang - sp)).toFixed(1) + ',' + (b[1] - h * Math.sin(ang - sp)).toFixed(1) + 'L' + b[0] + ',' + b[1] + 'L' + (b[0] - h * Math.cos(ang + sp)).toFixed(1) + ',' + (b[1] - h * Math.sin(ang + sp)).toFixed(1);
  }
  var strokePath = function (st, i) { return '<path data-i="' + i + '" d="' + (st.arrow ? arrowD(st.pts[0], st.pts[st.pts.length - 1]) : pathD(st.pts)) + '" fill="none" stroke="' + INK.mine + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'; };
  // the stroke passing nearest a point, if one passes close enough
  function strokeNear(strokes, p, reach) {
    var best = -1, bestD = reach;
    strokes.forEach(function (st, i) {
      var pts = st.arrow ? [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1].map(function (f) { return [st.pts[0][0] + (st.pts[1][0] - st.pts[0][0]) * f, st.pts[0][1] + (st.pts[1][1] - st.pts[0][1]) * f]; }) : st.pts;
      pts.forEach(function (q) { var dd = Math.hypot(q[0] - p[0], q[1] - p[1]); if (dd < bestD) { bestD = dd; best = i; } });
    });
    return best;
  }
  // the eraser dragged from one point to the next: every stroke it passes over goes (the gap between two pointer events is filled in, so a quick sweep misses nothing)
  function eraseAlong(strokes, from, to, reach, near) {
    near = near || strokeNear;
    var n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / (reach / 2))), gone = 0;
    for (var i = 0; i <= n; i++) {
      var p = [from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n], k;
      while ((k = near(strokes, p, reach)) >= 0) { strokes.splice(k, 1); gone++; }
    }
    return gone;
  }

  // ---------- pictures of pen writing, so that LastMind can read what was written by hand
  var inkD = function (st) { return st.line ? 'M' + st.pts[0] + 'L' + st.pts[1] : st.arrow ? arrowD(st.pts[0], st.pts[st.pts.length - 1]) : pathD(st.pts); };
  function inkSvg(strokes) { return strokes.map(function (st) { return '<path d="' + inkD(st) + '" fill="none" stroke="#1f4fd1" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'; }).join(''); }
  function inkBox(strokes) {
    var b = [Infinity, Infinity, -Infinity, -Infinity];
    strokes.forEach(function (st) { st.pts.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); });
    return b;
  }
  // part of a page as a PNG (base64): `inner` is SVG in the page's own coordinates, and x, y, w, h the part shown
  function picture(inner, x, y, w, h) {
    var k = Math.min(1.5, 1100 / w, 1500 / h), pw = Math.max(1, Math.round(w * k)), ph = Math.max(1, Math.round(h * k));
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + pw + '" height="' + ph + '" viewBox="' + x + ' ' + y + ' ' + w + ' ' + h + '">'
      + '<style>text{font-family:"Times New Roman",Times,serif;font-size:16px;fill:#111}.it{font-style:italic}</style>'
      + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff"/>' + inner + '</svg>';
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = pw; c.height = ph;
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, pw, ph); g.drawImage(img, 0, 0, pw, ph);
          resolve(c.toDataURL('image/png').split(',')[1]);
        } catch (e) { resolve(null); }
      };
      img.onerror = function () { resolve(null); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  function toolButton(id, name, path) { return '<button type="button" class="lx-tool" data-tool="' + id + '" title="' + name + '" aria-label="' + name + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg></button>'; }
  var TOOL = {
    read: ['Read', '<path d="M4 4l7 17 2.5-7.5L21 11z"/>'], type: ['Type', '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'], text: ['Text', '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'], pen: ['Pen', '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>'],
    arrow: ['Arrow', '<path d="M5 19L19 5"/><path d="M10 5h9v9"/>'], erase: ['Eraser', '<path d="M7 20h12M5 15l7-7 6 6-5 5H9z"/>'], undo: ['Undo', '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'],
  };
  var tools = function (ids) { return ids.map(function (t) { return toolButton(t, TOOL[t][0], TOOL[t][1]); }).join(''); };

  async function session() {
    try { var r = await deps.supabase.auth.getSession(); return r.data && r.data.session; } catch (e) { return null; }
  }
  async function uid() { var s = await session(); return s && s.user ? s.user.id : 'guest'; }

  // ---------- the tutor
  async function askTutor(payload) {
    return { problem: 'failed' };   // there is no AI chat on the site any more (2026-12-20): nothing is sent anywhere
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
    if (!spec.bare) for (i = Math.ceil(x0 / gridX) * gridX; i <= x1 + 1e-9; i += gridX) out.push('<line x1="' + sx(i) + '" y1="' + sy(y0) + '" x2="' + sx(i) + '" y2="' + sy(y1) + '" stroke="#e6eee9" stroke-width="1"/>');
    if (!spec.bare) for (i = Math.ceil(y0 / gridY) * gridY; i <= y1 + 1e-9; i += gridY) out.push('<line x1="' + sx(x0) + '" y1="' + sy(i) + '" x2="' + sx(x1) + '" y2="' + sy(i) + '" stroke="#e6eee9" stroke-width="1"/>');
    var ax = sy(Math.min(Math.max(0, y0), y1)), ay = sx(Math.min(Math.max(0, x0), x1));
    if (!spec.bare) {
    out.push('<line x1="' + sx(x0) + '" y1="' + ax + '" x2="' + (sx(x1) + 6) + '" y2="' + ax + '" stroke="#33443b" stroke-width="1.4" marker-end="url(#' + uidm + ')"/>');
    out.push('<line x1="' + ay + '" y1="' + sy(y0) + '" x2="' + ay + '" y2="' + (sy(y1) - 6) + '" stroke="#33443b" stroke-width="1.4" marker-end="url(#' + uidm + ')"/>');
    out.push('<text x="' + (sx(x1) + 2) + '" y="' + (ax - 8) + '" class="lx-ax" text-anchor="end">' + esc(spec.xLabel || 'x') + '</text><text x="' + (ay + 8) + '" y="' + (sy(y1) + 6) + '" class="lx-ax">' + esc(spec.yLabel || 'y') + '</text>');
    if (!spec.noTicks) for (i = Math.ceil(x0 / stepX) * stepX; i <= x1 - 0.01; i += stepX) if (i !== 0) out.push('<text x="' + sx(i) + '" y="' + (ax + 16) + '" class="lx-tick" text-anchor="middle">' + num(i) + '</text>');
    if (!spec.noTicks) for (i = Math.ceil(y0 / stepY) * stepY; i <= y1 - 0.01; i += stepY) if (i !== 0) out.push('<text x="' + (ay - 6) + '" y="' + (sy(i) + 4) + '" class="lx-tick" text-anchor="end">' + num(i) + '</text>');
    if (!spec.noTicks) out.push('<text x="' + (ay - 6) + '" y="' + (ax + 16) + '" class="lx-tick" text-anchor="end">0</text>');
    }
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
      out.push('<polyline points="' + p.pts.map(function (q) { return sx(q[0]).toFixed(1) + ',' + sy(q[1]).toFixed(1); }).join(' ') + '" fill="' + (p.fill ? COLOR(p.fill) : 'none') + '" stroke="' + COLOR(p.color) + '" stroke-width="2.4" stroke-linejoin="round"' + (p.dash ? ' stroke-dasharray="6 6"' : '') + '/>');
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
      if (c.label) out.push(text(sx(c.labelAt), Math.max(sy(y1) + 10, sy(c.fn(c.labelAt))), c.label, c.color, c.labelSide === 'right' ? 'e' : 'w'));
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
  function linesHtml(lines, ordered, html) {
    html = html || mathHtml;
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
        return '<li' + (work ? ' class="lx-work-line"' : '') + '><div class="lx-line">' + html(n.text) + '</div>' + (n.kids.length ? draw(n.kids, true) : '') + '</li>';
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

  // what LastMind says in the chat: plain lines as they are, and "- ", ">" and ">>" lines laid out as the notes are
  function sayHtml(text) {
    var out = [], plain = [], tree = [];
    var flush = function () {
      if (plain.length) { out.push('<div>' + richText(plain.join('\n').trim()) + '</div>'); plain = []; }
      if (tree.length) { out.push(linesHtml(tree, false, richText)); tree = []; }
    };
    String(text || '').split('\n').forEach(function (l) {
      var m = /^\s*(?:[-•]\s+|(>+)\s*)(.*\S)\s*$/.exec(l);
      if (m) { if (plain.length) flush(); tree.push((m[1] || '') + m[2].replace(/^>+/, '')); }
      else if (l.trim() || !tree.length) { if (tree.length) flush(); plain.push(l); }
    });
    flush();
    return out.join('');
  }
  // a lesson diagram, or one LastMind drew, shown in the chat
  function pictureHtml(m, lesson) {
    var b = m.figure && lesson && lesson.blocks.filter(function (x) { return x.id === m.figure && x.type === 'fig'; })[0];
    if (b) return '<div class="lx-flow lx-said-fig">' + figureHtml(b) + '</div>';
    if (m.diagram && Array.isArray(m.diagram.items)) return '<div class="lx-said-fig"><figure class="lx-fig">' + geoSvg(m.diagram) + '</figure></div>';
    return '';
  }

  // ---------- chat (used in practice)
  function makeChat(host, opts) {
    var root = el('<div class="lx-chat"><div class="lx-chat-log" role="log" aria-live="polite"></div><form class="lx-chat-in"><div class="chat-box"><div class="lx-chat-ed"></div><button type="submit" class="chat-send" aria-label="Send" title="Send (Enter)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></div></form></div>');
    host.appendChild(root);
    var log = root.querySelector('.lx-chat-log');
    var editor = deps.makeEditor('Message LastMind…', { hideShortcutHint: true });
    root.querySelector('.lx-chat-ed').appendChild(editor.container);
    editor.setWritingMode(true);
    var busy = false, problem = '', messages = [];
    function bubble(m) { return '<div class="lx-msg ' + (m.who === 'lm' ? 'lx-lm' : 'lx-me') + '">' + (m.who === 'lm' ? '<b class="lx-who">LastMind</b>' : '') + '<div>' + (m.who !== 'lm' ? (deps.mathInline ? deps.mathInline(m.text) : richText(m.text)) : sayHtml(m.text) + pictureHtml(m, opts.lesson)) + '</div>' + (m.who === 'lm' && m.tokens > 0 ? '<small class="chat-tokens">' + Number(m.tokens).toLocaleString('en-GB') + ' LM token' + (m.tokens === 1 ? '' : 's') + '</small>' : '') + '</div>'; }
    function paint() {
      log.innerHTML = messages.map(bubble).join('') + (busy ? '<div class="lx-msg lx-lm lx-wait"><b class="lx-who">LastMind</b><span class="lx-typing"><i></i><i></i><i></i></span></div>' : '') + (problem ? '<p class="lx-problem">' + problem + '</p>' : '');
      log.scrollTop = log.scrollHeight;
      // a long reply is shown from its start
      var lastMsg = log.lastElementChild;
      if (!busy && !problem && lastMsg && lastMsg.classList.contains('lx-lm') && lastMsg.offsetHeight > log.clientHeight) log.scrollTop += lastMsg.getBoundingClientRect().top - log.getBoundingClientRect().top;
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

  // one reply, kept in the conversation with any picture that came with it
  function said(log, r) {
    // personal details in what they sent are taken out of what is kept
    var mine = typeof r.message === 'string' && log[log.length - 1];
    if (mine && mine.who === 'me') mine.text = r.message;
    if (r.reply || r.figure || r.diagram) log.push({ who: 'lm', text: r.reply || '', tokens: r.tokens, figure: r.figure || undefined, diagram: r.diagram || undefined });
    if (log.length > 500) log.splice(0, log.length - 500);
  }

  // ---------- the lesson list
  // from LastMind's records: a lesson is covered once it says so, and flagged while an issue in it is still open.
  // due: the first lesson in course order not yet covered or already known, the same one the tutor names
  function progressOf(course, memory) {
    var m = memory || {}, covered = new Set(m.covered || []), known = new Set(m.known || []), issues = (m.issues || []).filter(function (x) { return x.status === 'open'; }), due = null;
    course.topics.forEach(function (t) { t.lessons.forEach(function (l) { if (!due && l.ready && !covered.has(l.id) && !known.has(l.id)) due = l.id; }); });
    return {
      due: due, rated: m.understanding || {},
      state: function (id) {
        var count = issues.filter(function (x) { return x.node === id; }).length;
        if (count) return { cls: 'issues', title: count + ' thing' + (count === 1 ? '' : 's') + ' to fix' };
        if (covered.has(id)) return { cls: 'secure', title: 'Covered' };
        if (known.has(id)) return { cls: 'known', title: 'You said you already know this' };
        return null;
      },
    };
  }
  // the account's copy of the records, kept on this device when it is newer; true if anything changed
  async function pullMemory() {
    var ses = await session();
    if (!ses || ses.user.is_anonymous) return false;
    try {
      var resp = await fetch(deps.backend + '/tutor/memory', { headers: { Authorization: 'Bearer ' + ses.access_token } });
      var b = resp.ok ? await resp.json() : null, mine = b && b.memory;
      if (!mine) return false;
      if (!mine.notes && !(mine.issues || []).length && !(mine.covered || []).length && !(mine.known || []).length && !(mine.calendar || []).length && !Object.keys(mine.understanding || {}).length) return false;
      if (JSON.stringify(mine) === JSON.stringify((await kv.get(ses.user.id + ':memory')) || {})) return false;
      await kv.set(ses.user.id + ':memory', mine);
      return true;
    } catch (e) { return false; /* the copy here stands */ }
  }
  // how far along the road the student is (the map on the home page, assets/map/map.js). A lesson is done when every idea in its practice has been shown
  // (kept with the mastery of ideas as 'lesson.<id>'), or when LastMind's older records say it was covered or already known.
  // at: the first lesson not done, or one past the furthest lesson done in practice. fresh: ask the account too (another device may be further on).
  var doneKey = function (id) { return 'lesson.' + id; };
  async function road(subject, fresh) {
    var course = (window.LM_COURSES || {})[subject], me = await uid();
    if (fresh) await Promise.race([Promise.all([pullMemory(), mastery.load(me)]), new Promise(function (go) { setTimeout(go, 6000); })]);
    var m = (await kv.get(me + ':memory')) || {}, have = (await kv.get(mastery.key(me))) || {}, list = lessonsOf(subject), ids = list.map(function (l) { return l.id; }), was = {};
    (m.covered || []).concat(m.known || []).forEach(function (id) { was[id] = true; });
    var C = window.LMSure.course(list, ideasOf(subject), have, was, Date.now()), at = C.at;
    // a lesson further on that already has the student's own work in it stays open, so nothing they wrote is locked away
    var work = {};
    await Promise.all(ids.slice(at + 1).filter(function (id) { return !C.open[id]; }).map(async function (id) {
      var a = await kv.get(me + ':' + id + ':annot'), c = await kv.get(me + ':' + id + ':check'), ev = c && c.ev || c;
      if (a && ((a.strokes || []).length || (a.texts || []).length) || Array.isArray(ev) && ev.length > 1) work[id] = true;
    }));
    return { done: C.done, known: C.known, due: C.due, next: C.next, open: C.open, tested: C.tested, weak: window.LMSure.weak(have, Date.now()).length, at: at, work: work, started: at < ids.length && !!((await kv.get(me + ':' + ids[at] + ':view')) || (await kv.get(me + ':' + ids[at] + ':check')) || (await kv.get(me + ':' + ids[at] + ':flow'))), any: !!(Object.keys(have).length || Object.keys(m).length) };
  }
  // the lesson to open first. On a device with no records yet the account's are waited for, but not for long.
  async function dueLesson(subject) {
    var course = (window.LM_COURSES || {})[subject], me = await uid(), pulled = pullMemory();
    if (!(await kv.get(me + ':memory'))) await Promise.race([pulled, new Promise(function (go) { setTimeout(go, 3000); })]);
    return progressOf(course, await kv.get(me + ':memory')).due || course.topics[0].lessons[0].id;
  }
  async function renderSubject(host, o) {
    var course = (window.LM_COURSES || {})[o.subject];
    var me = await uid(), memory = await kv.get(me + ':memory');
    var progress = progressOf(course, memory), rated = progress.rated, stateOf = progress.state, due = progress.due;
    // a course in learning order is numbered straight through its units
    var place = 0;
    var row = function (n, i) {
      place += 1;
      var st = stateOf(n.id);
      return '<li><button type="button" class="lx-row' + (n.ready ? '' : ' lx-row-off') + (n.id === due ? ' lx-row-due' : '') + '" data-lesson="' + esc(n.id) + '"' + (n.ready ? '' : ' disabled') + '>'
        + '<span class="lx-row-n">' + (course.ordered ? place : i + 1) + '</span><span class="lx-row-t">' + esc(n.title) + (typeof rated[n.id] === 'number' ? ' <em class="lx-row-p" title="LastMind’s rating of your understanding">' + rated[n.id] + '%</em>' : '') + (n.id === due ? '<span class="lx-row-next" title="Due next">Due next</span>' : '') + '</span>'
        + (st ? '<span class="lx-row-k lx-k-' + st.cls + '" title="' + esc(st.title) + '" aria-label="' + esc(st.title) + '"></span>' : '<span class="lx-row-k"></span>') + '</button></li>';
    };
    host.innerHTML = '<section class="lx-subject"><div class="lib-head"><h1 class="lib-title">' + esc(o.title) + '</h1><button type="button" class="create-back" data-back>← Subjects</button></div>'
      + (window.LMPapers ? window.LMPapers.rowsHtml(o.subject) : '')
      + course.topics.map(function (t) { return '<div class="lx-topic"><h2 class="lx-topic-t">' + esc(t.title) + '</h2><ol class="lx-rows">' + t.lessons.map(row).join('') + '</ol></div>'; }).join('') + '</section>';
    host.querySelector('[data-back]').addEventListener('click', o.onBack);
    // the account's copy of the memory, so progress shows on every device
    if (!o.refreshed) pullMemory().then(function (changed) { if (changed && host.isConnected && host.querySelector('.lx-subject')) renderSubject(host, Object.assign({}, o, { refreshed: true })); });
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
  // ---------- the lesson check: one question per idea, ideas already shown in another lesson are skipped (assets/lessons/check)
  var CHECK_V = '25';
  function script(src) {
    return new Promise(function (resolve) {
      var sc = document.createElement('script'); sc.src = src;
      sc.onload = function () { resolve(true); }; sc.onerror = function () { sc.remove(); resolve(false); };
      document.head.appendChild(sc);
    });
  }
  var hasCheck = function (subject, id) { var i = (window.LM_CHECK_INDEX || {})[subject]; return !!(i && i[id]); };
  // the code that asks and marks, without any one lesson’s questions
  async function checkReady() {
    window.LM_CHECKS = window.LM_CHECKS || {};
    if (!window.LMCheck) { if (!window.Engine && !(await script('/assets/lessons/check/engine.js?v=' + CHECK_V))) return null; if (!(await script('/assets/lessons/check/core.js?v=' + CHECK_V)) || !(await script('/assets/lessons/check/lines.js?v=' + CHECK_V)) || !(await script('/assets/lessons/check/check.js?v=' + CHECK_V))) return false; }
    if (!window.LMGrid) await script('/assets/lessons/check/grid.js?v=' + CHECK_V);
    if (!window.LMSteps) await script('/assets/lessons/check/steps.js?v=' + CHECK_V);
    return true;
  }
  async function loadCheck(subject, id) {
    if (!(await checkReady())) return null;
    if (!window.LM_CHECKS[id] && !(await script('/assets/lessons/' + subject + '/checks/' + id + '.js?v=' + window.LM_CHECK_INDEX[subject][id]))) return null;
    var D = window.LM_CHECKS[id] || null;
    // the set-ups for its line-by-line questions (assets/lessons/<subject>/frames.js, built from frames/<lesson>.js by the frames script), keyed by question
    if (D && FRAMED[subject]) {
      if (!window.LM_FRAME_Q) await script('/assets/lessons/' + subject + '/frames.js?v=' + FRAMED[subject]);
      var F = window.LM_FRAME_Q || {}; Object.keys(D.Q).forEach(function (q) { if (F[q]) D.Q[q].f = F[q]; });
    }
    return D;
  }
  var FRAMED = { maths: '9' };                                     // the version of each subject's frames.js
  var loadFlow = function (subject) { return window.LMFlow ? Promise.resolve(true) : script('/assets/lessons/' + subject + '/flow.js?v=' + CHECK_V); };
  // mastery of ideas and when lessons are due again, in this browser and with the account. What each entry holds is in check/sure.js.
  var ideasOf = function (subject) { return (window.LM_CHECK_IDEAS || {})[subject] || {}; };
  var lessonsOf = function (subject) { var a = []; window.LM_COURSES[subject].topics.forEach(function (t) { t.lessons.forEach(function (l) { a.push(l); }); }); return a; };
  var wait = Promise.resolve(), sendT = null;
  // changes are written one after another onto whatever is there now, so two pages open at once never lose each other’s; the account gets them a moment later
  function keepMastery(me, changes, atOnce) {
    wait = wait.then(async function () {
      var m = (await kv.get(mastery.key(me))) || {}; Object.keys(changes).forEach(function (c) { m[c] = changes[c]; }); await kv.set(mastery.key(me), m);
      clearTimeout(sendT); if (atOnce) mastery.save(me, m); else sendT = setTimeout(async function () { mastery.save(me, (await kv.get(mastery.key(me))) || m); }, 4000);
    }).catch(function () { /* storage blocked: this visit only */ });
    return wait;
  }
  var mastery = {
    key: function (me) { return me + ':mastery'; },
    merge: function (a, b) { var o = {}; [a || {}, b || {}].forEach(function (m) { Object.keys(m).forEach(function (c) { var x = m[c]; if (x && typeof x === 'object' && (!o[c] || (x.at || 0) > (o[c].at || 0))) o[c] = x; }); }); return o; },
    async load(me) {
      var mine = (await kv.get(mastery.key(me))) || {}, s = await session();
      if (!s || s.user.is_anonymous || navigator.onLine === false) return mine;
      try {
        var r = await fetch(deps.backend + '/tutor/mastery', { headers: { Authorization: 'Bearer ' + s.access_token } });
        if (r.ok) { var b = await r.json(); mine = mastery.merge(mine, b && b.mastery); kv.set(mastery.key(me), mine); }
      } catch (e) { /* offline: this browser's copy */ }
      return mine;
    },
    async save(me, m) {
      kv.set(mastery.key(me), m);
      var s = await session(); if (!s || s.user.is_anonymous) return;
      try { await fetch(deps.backend + '/tutor/mastery', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify({ mastery: m }) }); } catch (e) { /* kept here, sent next time */ }
    },
  };
  // the lessons this one follows on from, for a course in learning order
  function afterHtml(subject, id) {
    var course = (window.LM_COURSES || {})[subject], titles = {}, needs = [];
    if (!course || !course.ordered) return '';
    course.topics.forEach(function (t) { t.lessons.forEach(function (l) { titles[l.id] = l.title; if (l.id === id) needs = l.needs || []; }); });
    if (!needs.length) return '';
    return '<p class="lx-after"><span>Comes after</span>' + needs.map(function (n) { return '<button type="button" data-after="' + esc(n) + '">' + esc(titles[n]) + '</button>'; }).join('') + '</p>';
  }
  async function openLesson(host, lessonId, o) {
    if (o.onOpen) o.onOpen(lessonId);
    var full = o.full; if (full) o = Object.assign({}, o, { full: false });   // the whole lesson, though a review of it is due
    host.innerHTML = '<div class="lx-loading lx-opening"><span class="lm-loading" role="status" aria-label="Loading"><i></i><i></i><i></i></span></div>';
    var got = await Promise.all([loadLesson(o.subject || 'maths', lessonId), ensureKatex()]), lesson = got[0], me = await uid();
    if (!lesson) {
      host.innerHTML = '<div class="lx-loading lx-opening"><p class="lx-problem">This lesson couldn’t load. Check your internet connection, then <button type="button" data-retry>try again</button>.</p></div>';
      host.querySelector('[data-retry]').addEventListener('click', function () { openLesson(host, lessonId, o); });
      return;
    }
    var key = function (k) { return me + ':' + lessonId + ':' + k; };
    if (hasCheck(o.subject || 'maths', lessonId)) {
      if (!full && (await road(o.subject || 'maths', false)).due[lessonId] && await reviewView(host, lesson, o.subject || 'maths', o, me)) return;
      return flowView(host, lesson, key, o.subject || 'maths', o, me);
    }
    host.innerHTML = '<section class="lx"><header class="lx-head"><button type="button" class="create-back" data-back>← ' + esc(o.backLabel || o.subjectTitle || 'Maths') + '</button><h1 class="lx-title">' + esc(lesson.title) + '</h1>' + afterHtml(o.subject || 'maths', lessonId)
      + (PRACTICE ? '<div class="lx-switch" role="tablist"><button type="button" role="tab" data-view="notes">Notes</button><button type="button" role="tab" data-view="practice">Practice</button></div>' : '') + '</header><div class="lx-body"></div></section>';
    if (window.LMXmas) window.LMXmas.lesson(host);
    var body = host.querySelector('.lx-body');
    host.querySelector('[data-back]').addEventListener('click', o.onBack);
    host.querySelectorAll('[data-after]').forEach(function (b) { b.addEventListener('click', function () { openLesson(host, b.dataset.after, o); }); });
    var view = (await kv.get(key('view'))) || 'notes';
    if (view !== 'notes' && view !== 'practice') view = 'notes';   // a tab that is no longer there
    if (view === 'practice' && !PRACTICE) view = 'notes';
    var show = function (v) {
      view = v; kv.set(key('view'), v);
      host.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.view === v)); });
      body.innerHTML = '';
      if (v === 'notes') notesView(body, lesson, key); else practiceView(body, lesson, key);
    };
    var sw = host.querySelector('.lx-switch'); if (sw) sw.addEventListener('click', function (e) { var b = e.target.closest('[data-view]'); if (b && b.dataset.view !== view) show(b.dataset.view); });
    show(view);
  }

  // ---------- a lesson with questions: a few notes, then the questions on them, then the next part (the plan is in <subject>/flow.js)
  async function flowView(host, lesson, key, subject, o, me) {
    var got = await Promise.all([loadCheck(subject, lesson.id), loadFlow(subject), mastery.load(me), kv.get(key('flow')), kv.get(key('annot'))]), F = got[0] && got[1] && window.LMFlow(lesson, got[0]), have = got[2];
    if (!F) {
      host.innerHTML = '<div class="lx-loading lx-opening"><p class="lx-problem">This lesson couldn’t load. Check your internet connection, then <button type="button" data-retry>try again</button>.</p></div>';
      host.querySelector('[data-retry]').addEventListener('click', function () { openLesson(host, lesson.id, o); }); return;
    }
    var Sure = window.LMSure, D = F.data, parts = F.parts, n = parts.length, old = got[4];
    D.titles = Object.assign({}, D.titles, { test: 'your starting test' });
    // the ideas not asked are fixed when a run starts and kept with its answers, so the answers always replay the same way.
    // own: also leave out the ideas already shown in this lesson, to practise only what is left
    var knownFrom = function (m, own) { var k = {}; Object.keys(m).forEach(function (c) { if (Sure.isIdea(c) && (m[c].s === 'yes' || m[c].s === 'fixed') && (m[c].from === lesson.id ? own : Sure.now(m[c]) >= Sure.KNOWN)) k[c] = m[c].from === lesson.id ? 'here' : m[c].from; }); return k; };
    // a run belongs to the order of its questions: if the order has changed since, it starts again
    var sign = D.plan.map(function (p) { return typeof p === 'string' ? D.C[p].main : p.work; }).join(), run = got[3] && got[3].sign === sign ? got[3] : { ev: [{ e: 'start' }], known: knownFrom(have), part: 0, sign: sign, v: 2 };
    if (run.ev.length < 2) { run.known = knownFrom(have); run.v = 2; run.part = run.part || 0; }      // not started: what has been shown since counts
    D.second = run.v === 2;                                                        // a run begun before the rule changed replays by the old one
    var save = function () { kv.set(key('flow'), run); }, state = function () { try { return window.LMCheckCore.make(D, run.known).replay(run.ev); } catch (e) { run.ev = [{ e: 'start' }]; return window.LMCheckCore.make(D, run.known).replay(run.ev); } };
    var ideas = []; D.plan.forEach(function (p) { ideas = ideas.concat(typeof p === 'string' ? [p] : p.parts); });
    var store = async function (res) {
      var now = Date.now(), ch = {};
      Object.keys(res).forEach(function (c) { if (!have[c]) ch[c] = have[c] = Sure.lesson(null, res[c] === 'yes' ? 'first' : res[c] === 'fixed' ? 'taught' : 'no', false, lesson.id, now); });
      if (!have[doneKey(lesson.id)] && ideas.every(function (c) { return have[c] && have[c].s !== 'no'; })) ch[doneKey(lesson.id)] = have[doneKey(lesson.id)] = Sure.finished(lesson.id, now);
      return keepMastery(me, ch, true);
    };
    // each idea is kept as soon as it has been answered, with how sure LastMind now is of it
    var onIdeas = function (d) { var now = Date.now(), ch = {}; Object.keys(d).forEach(function (c) { ch[c] = have[c] = Sure.lesson(have[c], d[c].how, d[c].pick, lesson.id, now); }); keepMastery(me, ch); };
    var sure = function (c) { return Sure.now(have[c]); };
    // parts whose every question has already been shown elsewhere are left out; their dots still open them
    var spare = parts.map(function (p) { return p.to >= p.from && D.plan.slice(p.from, p.to + 1).every(function (x) { return typeof x === 'string' && run.known[x] && run.known[x] !== lesson.id; }); });
    var past = function (i) { var k = i; while (k < n && spare[k]) k++; return k; };
    // how far the questions have got: a part opens once every question before it is done
    function reach() { var s = state(), at = s.phase === 'done' ? D.plan.length : s.at, i = 0; while (i < n && at > parts[i].to) i++; return i; }
    host.innerHTML = '<section class="lx lx-lesson"><header class="lx-bar"><button type="button" class="create-back" data-back>← Map</button><div class="lx-way"><h1>' + esc(lesson.title) + '</h1><div class="lx-dots" role="group" aria-label="Parts of this lesson">'
      + parts.map(function (p, i) { return '<button type="button" data-part="' + i + '" title="' + esc(p.title) + '" aria-label="Part ' + (i + 1) + ': ' + esc(p.title) + '"><i></i></button>'; }).join('') + '</div></div><span class="lx-where"></span></header><div class="lx-stage"></div></section>';
    if (window.LMXmas) window.LMXmas.lesson(host);
    var stage = host.querySelector('.lx-stage'), bar = host.querySelector('.lx-bar');
    var back = function () { o.onBack(); };
    host.querySelector('[data-back]').addEventListener('click', back);
    bar.addEventListener('click', function (e) { var b = e.target.closest('[data-part]'); if (b) go(Number(b.dataset.part)); });
    function marks() {
      var r = reach(), all = state().phase === 'done' && run.part === n;
      bar.querySelectorAll('[data-part]').forEach(function (b, i) { b.disabled = i > r; b.classList.toggle('is-known', spare[i]); b.classList.toggle('is-done', all || i < run.part || (i < r && parts[i].to >= parts[i].from)); if (i === run.part) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      bar.querySelector('.lx-where').textContent = run.part < n ? 'Part ' + (run.part + 1) + ' of ' + n : 'Finished';
    }
    function go(i) {
      run.part = i; save(); marks(); stage.innerHTML = '';
      var p = parts[i], page = el('<div class="lx-part"></div>'); stage.appendChild(page);
      if (p) {
        if (i === first) {
          page.insertAdjacentHTML('beforeend', afterHtml(subject, lesson.id));
          page.querySelectorAll('[data-after]').forEach(function (b) { b.addEventListener('click', function () { openLesson(host, b.dataset.after, o); }); });
          var gone = parts.filter(function (p, k) { return spare[k]; }).length;
          if (gone) page.insertAdjacentHTML('beforeend', '<p class="lx-after"><span>' + (gone === 1 ? 'One part is' : gone + ' parts are') + ' left out because you’ve already shown ' + (gone === 1 ? 'it' : 'them') + '. The striped segments above open ' + (gone === 1 ? 'it' : 'them') + '.</span></p>');
          if (old && ((old.strokes || []).length || (old.texts || []).length || (old.ai || []).length)) { var w = el('<p class="lx-after"><button type="button">Open the page you wrote on before</button></p>'); page.appendChild(w); w.querySelector('button').addEventListener('click', earlier); }
        }
        var read = el('<div class="lx-read"></div>'); page.appendChild(read);
        notesView(read, Object.assign({}, lesson, { blocks: p.blocks }), function (k) { return key(k + ':' + p.id); }, true);
      }
      var ask = el('<div class="lx-ask"></div>'); page.appendChild(ask);
      window.LMCheck.mount(ask, { data: D, known: run.known, events: run.ev, onResult: store, onIdeas: onIdeas, sure: sure, after: function () { var x = have[doneKey(lesson.id)]; return x ? 'It comes back for a short review in ' + inDays(Sure.days(x, Date.now())) + '.' : ''; }, onMap: back, makeEditor: deps && deps.makeEditor,
        save: function (ev, known) { run.ev = ev; run.known = known; save(); marks(); },
        again: async function (own) { D.second = true; run.v = 2; return knownFrom(have, own); },
        part: { from: p ? p.from : 0, to: p ? p.to : -1, last: past(i + 1) >= n, finish: !p, next: function () { go(past(i + 1)); },
          again: function (at) { var k = 0; if (at >= 0) while (k < n - 1 && parts[k].to < at) k++; sparing(); go(at >= 0 ? k : first); } } });
      host.scrollIntoView({ block: 'start' });
    }
    // what was written on the notes when they were one long page stays where it was put
    function earlier() {
      stage.innerHTML = ''; var b = el('<p class="lx-after"><button type="button">Back to the lesson</button></p>'), page = el('<div class="lx-body"></div>'); stage.appendChild(b); stage.appendChild(page);
      b.querySelector('button').addEventListener('click', async function () { old = await kv.get(key('annot')); go(run.part); }); notesView(page, lesson, key);
    }
    run.ev.length || run.ev.push({ e: 'start' });
    var first = 0;
    function sparing() {
      spare = parts.map(function (p) { return p.to >= p.from && D.plan.slice(p.from, p.to + 1).every(function (x) { return typeof x === 'string' && run.known[x] && run.known[x] !== lesson.id; }); });
      if (parts.every(function (p, i) { return spare[i] || p.to < p.from; })) spare = spare.map(function () { return false; });       // nothing would be left: show it all
      first = Math.min(past(0), n - 1);
    }
    sparing();
    go(run.part >= n && state().phase === 'done' ? n : run.ev.length < 2 && !run.part ? first : Math.min(run.part || 0, reach(), n - 1));
  }
  var inDays = function (d) { return d === 1 ? '1 day' : d + ' days'; };
  // which question an idea asks in a review: its review questions first (the lesson never asked them), then the lesson's own, so a review is not the lesson again.
  // n: how many times the idea has been seen. Returns [the one to ask, a different one for after a slip], or null when the idea has no questions.
  function askOrder(a, n) {
    var p = [].concat(a.rev || [], a.spare || [], a.main || []).filter(function (q, i, all) { return q && all.indexOf(q) === i; });
    if (!p.length) return null;
    var i = Math.max(0, n - 1) % p.length;
    return [p[i], p[(i + 1) % p.length]];
  }
  // some questions on their own: a review, or one idea from the weak points page. ids: idea ids, or an entry of the plan worked line by line. x.notes: the notes are beside them
  function questions(host, D, ids, x) {
    var C = Object.assign({}, D.C), have = x.have, Sure = window.LMSure;
    ids = ids.filter(function (c) { return typeof c !== 'string' || C[c] && (C[c].main || C[c].spare); });
    // not the question asked last time, when there are two
    if (!x.fixed) ids.forEach(function (c) { var a = C[c], p = a && askOrder(a, have[c] && have[c].n || 0); if (p) C[c] = Object.assign({}, a, { main: p[0], spare: p[1] }); });
    var data = Object.assign({}, D, { plan: ids, C: C, second: true }), ev = [{ e: 'start' }], ok = true;
    window.LMCheck.mount(host, { data: data, known: {}, events: ev, save: function () {}, onMap: x.done, makeEditor: deps && deps.makeEditor, sure: function (c) { return Sure.now(have[c]); },
      onIdeas: function (d) { if (x.track === false) { Object.keys(d).forEach(function (c) { if (d[c].how === 'no' || d[c].how === 'taught') ok = false; }); return; } var now = Date.now(), ch = {}; Object.keys(d).forEach(function (c) { if (d[c].how === 'no' || d[c].how === 'taught') ok = false; ch[c] = have[c] = x.notes ? Sure.lesson(have[c], d[c].how, d[c].pick, have[c] && have[c].from || x.lesson, now) : Sure.recall(have[c], d[c].how, x.lesson, now); }); keepMastery(x.me, ch); },
      onResult: function () { if (x.end) x.end(ok); return Promise.resolve(); }, again: async function () { return {}; },
      part: { from: 0, to: ids.length - 1, last: true, noUndo: true, label: x.label, note: x.note, next: x.done, again: function () {} } });
    return ids.length;
  }
  // A lesson that is due again. Confidence in it at 60% or under: the notes for the ideas that have slipped, each with its questions. Above that: no notes, and only the
  // questions the lesson leads up to (<subject>/key.js), with anything in it that has slipped; getting those right refreshes the ideas underneath them.
  async function reviewView(host, lesson, subject, o, me) {
    var got = await Promise.all([loadCheck(subject, lesson.id), loadFlow(subject), kv.get(mastery.key(me)), (window.LM_KEY || {})[subject] || script('/assets/lessons/' + subject + '/key.js?v=' + CHECK_V)]), F = got[0] && got[1] && window.LMFlow(lesson, got[0]);
    if (!F) return false;
    var have = got[2] || {}, Sure = window.LMSure, k = doneKey(lesson.id), C = F.data.C, plan = F.data.plan, next = null, allOk = true, all = ideasOf(subject)[lesson.id] || [];
    var slipped = function (c) { return (Sure.now(have[c]) || 0) <= Sure.WEAK; }, level = function () { return Sure.level(have, all); };
    var withNotes = level() <= Sure.WEAK, steps = [];
    var weakIn = function (p) { return typeof p === 'string' ? slipped(p) : p.parts.some(slipped); };
    if (withNotes) F.parts.forEach(function (p) { var ids = p.to >= p.from ? plan.slice(p.from, p.to + 1).filter(weakIn) : []; if (ids.length) steps.push({ p: p, ids: ids }); });
    else {
      var key = ((window.LM_KEY || {})[subject] || {})[lesson.id] || [], ids = plan.filter(function (p) { return key.indexOf(typeof p === 'string' ? p : 'work') >= 0; });
      if (!ids.length) ids = plan.slice(-3);
      plan.filter(function (p) { return ids.indexOf(p) < 0 && weakIn(p); }).slice(0, Math.max(0, 5 - ids.length)).forEach(function (p) { ids.push(p); });
      ids.sort(function (a, b) { return plan.indexOf(a) - plan.indexOf(b); }); steps.push({ ids: ids });
    }
    if (!steps.length) return false;
    host.innerHTML = '<section class="lx lx-lesson"><header class="lx-bar"><button type="button" class="create-back" data-back>← Map</button><div class="lx-way"><h1>Review: ' + esc(lesson.title) + '</h1></div><span class="lx-where"><button type="button" data-skip>Skip for now</button><button type="button" data-full>Open the lesson</button></span></header><div class="lx-stage"></div></section>';
    if (window.LMXmas) window.LMXmas.lesson(host);
    host.querySelector('[data-back]').addEventListener('click', function () { o.onBack(); });
    host.querySelector('[data-full]').addEventListener('click', function () { openLesson(host, lesson.id, Object.assign({}, o, { full: true })); });
    host.querySelector('[data-skip]').addEventListener('click', function () { var ch = Sure.skipped(have, lesson.id, Date.now()); keepMastery(me, ch, true).then(function () { o.onBack(); }); });
    var stage = host.querySelector('.lx-stage');
    function step(i) {
      var s = steps[i], last = i === steps.length - 1, page = el('<div class="lx-part"></div>'); stage.innerHTML = ''; stage.appendChild(page);
      if (steps.length > 1) host.querySelector('.lx-way h1').textContent = 'Review: ' + lesson.title + ', ' + (i + 1) + ' of ' + steps.length;
      if (s.p) { var read = el('<div class="lx-read"></div>'); page.appendChild(read); notesView(read, Object.assign({}, lesson, { blocks: s.p.blocks }), function (n) { return me + ':' + lesson.id + ':' + n + ':' + s.p.id; }, true); }
      var ask = el('<div class="lx-ask' + (s.p ? '' : ' lx-alone') + '"></div>'); page.appendChild(ask);
      questions(ask, F.data, s.ids, { have: have, me: me, lesson: lesson.id, notes: withNotes, label: last ? 'Finish review' : 'Continue', done: function () { if (last) o.onBack(); else step(i + 1); },
        end: function (ok) {
          if (!ok) allOk = false; if (!last || next) return;
          host.querySelector('[data-skip]').hidden = true;
          var now = Date.now(), ch = {}; next = ch[k] = have[k] = Sure.reviewed(have[k], allOk && !withNotes, lesson.id, now);
          if (allOk && !withNotes) all.forEach(function (c) { if (have[c] && have[c].s !== 'no' && have[c].at < now - 36e5) ch[c] = have[c] = Sure.refreshed(have[c], now); });
          keepMastery(me, ch, true);
        },
        note: function () { if (!next) return ''; var d = inDays(Sure.days(next, Date.now())); return withNotes ? 'Next review in ' + d + (level() > Sure.WEAK ? ', with just the questions.' : '.') : (allOk ? 'Still with you. ' : 'Some of this had slipped, so it comes back sooner. ') + 'Next review in ' + d + '.'; } });
      host.scrollIntoView({ block: 'start' });
    }
    step(0);
    return true;
  }
  // the questions of one idea, for the weak points page: what is asked next, and a place to ask it
  async function ideaSet(subject, lessonId) {
    var got = await Promise.all([loadLesson(subject, lessonId), loadCheck(subject, lessonId), loadFlow(subject)]), F = got[0] && got[1] && got[2] && window.LMFlow(got[0], got[1]);
    return F ? { lesson: got[0], data: F.data } : null;
  }

  // ---------- Notes
  // wide: a part of a lesson, laid out across the whole page
  async function notesView(host, lesson, key, wide) {
    host.innerHTML = '<div class="lx-notes"><div class="lx-paperwrap"><div class="lx-tools" role="toolbar" aria-label="Annotate">'
      + tools(['read', 'pen', 'text', 'erase']) + '<span class="lx-state" role="status"></span>'
      + '</div><div class="lx-scale"><article class="lx-paper' + (wide ? ' lx-wide' : '') + '"><div class="lx-content">' + lesson.blocks.map(blockHtml).join('') + '</div><div class="lx-margin"></div><svg class="lx-ai-ink"></svg><svg class="lx-ink"></svg><div class="lx-texts"></div></article></div></div></div>';
    var wrap = host.querySelector('.lx-paperwrap'), scaleBox = host.querySelector('.lx-scale'), paper = host.querySelector('.lx-paper');
    var content = paper.querySelector('.lx-content'), margin = paper.querySelector('.lx-margin'), aiInk = paper.querySelector('.lx-ai-ink'), ink = paper.querySelector('.lx-ink'), texts = paper.querySelector('.lx-texts');
    var annot = (await kv.get(key('annot'))) || { strokes: [], texts: [], ai: [] };
    annot.texts = (annot.texts || []).filter(function (t) { return t && String(t.text || '').trim(); });
    annot.strokes = annot.strokes || []; annot.ai = annot.ai || [];
    var undo = [], col = 560, kept = keeper(key('annot'), function () { return annot; }, host.querySelector('.lx-state'));
    var marked = function () { return annot.strokes.length || annot.texts.length || annot.ai.length; };
    var save = function () { if (marked()) { annot.col = col; if (wide) { annot.pw = pageW; annot.gx = gx; } } else { delete annot.col; delete annot.pw; delete annot.gx; } kept(); };
    var snap = function () { undo.push(JSON.stringify(annot)); if (undo.length > 60) undo.shift(); };

    // the page fills the screen: a wider one gives larger words (up to MAX_S), then longer lines, then blank page on the right to write on.
    // Once something is written on the page its line length is kept (annot.col; 560 for pages written on before this), so it always stays where
    // it was put, and the page is never narrower than what is on it.
    // on a phone the page is too narrow to scale: the notes reflow, LastMind's notes sit under what they are about, and the pen is put away
    var s = 1, flow = null, pageW = PAPER_W, MAX_S = 1.3, gx = 64;
    function inkRight() { return annot.strokes.reduce(function (m, k) { return k.pts.reduce(function (n, p) { return Math.max(n, p[0]); }, m); }, annot.texts.reduce(function (m, t) { return Math.max(m, t.x + (t.w || 0)); }, 0)); }
    function units() { return content.querySelectorAll(':scope > .lx-p > .lx-tree > li, :scope > .lx-box, :scope > .lx-figb, :scope > .lx-eqb').length; }
    function fit() {
      var f = wrap.clientWidth < 620 || !!(wide && marked() && annot.pw && wrap.clientWidth / annot.pw < .7);
      if (f !== flow) { flow = f; paper.classList.toggle('lx-flow', f); host.querySelector('.lx-tools').hidden = f; if (f) setTool('read'); renderAi(); }
      if (flow) { content.style.width = content.style.paddingLeft = content.style.paddingRight = ''; content.classList.remove('lx-two');
        content.querySelectorAll('.lx-line .katex').forEach(function (k) { k.style.fontSize = ''; var over = k.getBoundingClientRect().right - k.closest('.lx-line').getBoundingClientRect().right, w = k.offsetWidth; if (over > 1 && w > over) k.style.fontSize = Math.floor(121 * (w - over) / w) / 100 - .01 + 'em'; });
        layoutCallouts(content, lesson, flow); s = 1; paper.style.width = ''; paper.style.transform = 'none'; scaleBox.style.width = '100%'; scaleBox.style.height = 'auto'; return; }
      var room = wrap.clientWidth;
      if (wide) {                                                  // the page is as wide as the screen; once written on it keeps its width, so the writing stays in place
        s = marked() && annot.pw ? room / annot.pw : Math.min(1.3, Math.max(1.1, room / 1300), room / 860); pageW = room / s; col = Math.floor(pageW);
        gx = marked() && annot.gx ? annot.gx : Math.round(parseFloat(getComputedStyle(host).getPropertyValue('padding-left')) / s) || 24; content.style.paddingLeft = content.style.paddingRight = gx + 'px';
        content.style.width = col + 'px'; var one = units() < 2, lines = content.querySelectorAll('.lx-tree li').length; content.classList.toggle('lx-two', col >= 860 && (!one || lines > 3) && !content.querySelector(':scope > .lx-box:only-child')); content.classList.toggle('lx-split', one); layoutCallouts(content, lesson, flow);
        paper.style.width = pageW + 'px'; paper.style.transform = 'scale(' + s + ')'; scaleBox.style.width = room + 'px'; scaleBox.style.height = paper.offsetHeight * s + 'px'; layoutAi(); return;
      }
      if (marked()) col = annot.col || 560;
      s = Math.min(MAX_S, room / Math.max(PAPER_W, Math.ceil(inkRight()) + 8, marked() ? col + 100 : 0)); pageW = room / s;
      if (!marked()) col = Math.round(Math.max(560, Math.min(900, pageW - 120)));
      content.style.width = col + 'px'; layoutCallouts(content, lesson, flow);
      paper.style.width = pageW + 'px'; paper.style.minHeight = Math.max(0, (window.innerHeight - 300) / s) + 'px';
      paper.style.transform = 'scale(' + s + ')';
      scaleBox.style.width = room + 'px';
      scaleBox.style.height = paper.offsetHeight * s + 'px';
      layoutAi();
    }
    var at = function (e) { var r = paper.getBoundingClientRect(); return [(e.clientX - r.left) / s, (e.clientY - r.top) / s]; };

    // the student's ink and their boxes of writing
    function placeText(box, t) { box.style.left = t.x + 'px'; box.style.top = t.y + 'px'; box.style.width = t.w + 'px'; }
    function drawInk() {
      ink.setAttribute('viewBox', '0 0 ' + pageW + ' ' + paper.offsetHeight);
      ink.innerHTML = annot.strokes.map(strokePath).join('');
      texts.innerHTML = '';
      annot.texts.forEach(function (t) {
        t.w = t.w || Math.max(120, Math.min(260, pageW - t.x - 16));
        var box = el('<div class="lx-mine"><span class="lx-nb-grip" title="Drag to move" aria-label="Drag to move">⠿</span><button type="button" class="lx-nb-del" aria-label="Delete" title="Delete">×</button><div class="lx-note-mine" contenteditable="true" spellcheck="true"></div>' + CORNERS + '</div>');
        var txt = box.querySelector('.lx-note-mine'); box._t = t; placeText(box, t); txt.textContent = t.text;
        txt.addEventListener('input', function () { t.text = txt.innerText.replace(/\n$/, ''); save(); });
        // only words are kept, so a paste brings nothing else in
        txt.addEventListener('paste', function (e) { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });
        box.addEventListener('focusout', function () {
          setTimeout(function () { if (box.isConnected && !box.contains(document.activeElement) && !txt.innerText.trim()) dropText(t, true); }, 150);
        });
        texts.appendChild(box);
      });
    }
    function dropText(t, quiet) { if (!quiet) snap(); annot.texts = annot.texts.filter(function (x) { return x !== t; }); save(); drawInk(); }
    var toolNow = 'read', live = null;
    function setTool(t) {
      if (t === 'undo') { if (undo.length) { annot = JSON.parse(undo.pop()); save(); drawInk(); renderAi(); } return; }
      toolNow = t; paper.dataset.tool = t;
      host.querySelectorAll('.lx-tool').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tool === t)); });
    }
    host.querySelector('.lx-tools').addEventListener('click', function (e) { var b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });
    ink.addEventListener('pointerdown', function (e) {
      if (toolNow === 'pen') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); try { ink.setPointerCapture(e.pointerId); } catch (err) { /* a pointer the browser no longer tracks */ } live = { pts: [at(e).map(function (v) { return Math.round(v * 10) / 10; })] }; snap(); annot.strokes.push(live); drawInk(); return; }
      if (toolNow === 'text') {
        e.preventDefault(); var p = at(e); snap(); annot.texts.push({ x: Math.max(18, Math.min(pageW - 150, Math.round(p[0]))), y: Math.round(p[1] - 14), text: '' }); drawInk();
        var last = texts.lastElementChild.querySelector('.lx-note-mine'); setTool('read'); setTimeout(function () { last.focus(); }, 0); return;
      }
      if (toolNow === 'erase') {
        // a click takes away what is under it; a drag takes away every line it passes over
        e.preventDefault();
        var p0 = at(e); snap();
        if (eraseAlong(annot.strokes, p0, p0, 14 / s)) { save(); drawInk(); }
        else {
          var hit = Array.from(texts.children).filter(function (b) { return p0[0] >= b._t.x && p0[0] <= b._t.x + b._t.w && p0[1] >= b._t.y && p0[1] <= b._t.y + b.offsetHeight; })[0];
          if (hit) { undo.pop(); dropText(hit._t); return; }
        }
        try { ink.setPointerCapture(e.pointerId); } catch (err) { /* a pointer the browser no longer tracks */ }
        rubbing = { last: p0 };
      }
    });
    var rubbing = null;
    ink.addEventListener('pointermove', function (e) {
      if (rubbing) { var p1 = at(e); if (eraseAlong(annot.strokes, rubbing.last, p1, 14 / s)) drawInk(); rubbing.last = p1; return; }
      if (!live) return;
      pointsOf(e).forEach(function (c) {
        var p = at(c), q = live.pts[live.pts.length - 1];
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 1.5) live.pts.push([Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]);
      });
      var path = ink.lastElementChild; if (path) path.setAttribute('d', pathD(live.pts));
    });
    var endStroke = function () {
      // an eraser stroke that took nothing away leaves nothing to undo
      if (rubbing) { if (JSON.parse(undo[undo.length - 1] || '{}').strokes.length === annot.strokes.length) undo.pop(); else save(); rubbing = null; }
      if (live) { live = null; save(); }
    };
    ink.addEventListener('pointerup', endStroke); ink.addEventListener('pointercancel', endStroke);
    twoFingerScroll(ink, function () { if (live) { annot.strokes.pop(); undo.pop(); live = null; drawInk(); } endStroke(); });
    texts.addEventListener('click', function (e) { var d = e.target.closest('.lx-nb-del'); if (d) dropText(d.closest('.lx-mine')._t); });
    texts.addEventListener('pointerdown', function (e) {
      var box = e.target.closest('.lx-mine'); if (!box || e.button !== 0) return;
      var t = box._t, x = t.x, y = t.y, w = t.w, grip = e.target.closest('.lx-nb-grip'), rs = e.target.closest('.lx-rs');
      if (!grip && !rs) return;
      e.preventDefault(); snap();
      follow(e, grip || rs, function (dx, dy) {
        if (grip) { t.x = Math.round(Math.max(18, Math.min(pageW - 60, x + dx / s))); t.y = Math.round(Math.max(0, Math.min(paper.offsetHeight - 30, y + dy / s))); }
        else { var r = resized(rs.dataset.corner, x, w, dx / s, 18, pageW - 8, 60); t.x = r.x; t.w = r.w; }
        placeText(box, t);
      }, save);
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
      aiInk.setAttribute('viewBox', '0 0 ' + pageW + ' ' + paper.offsetHeight);
      aiInk.innerHTML = '<defs><marker id="lxai" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9" fill="none" stroke="' + INK.navy + '" stroke-width="1.8"/></marker></defs>' + arrows.join('');
      ink.setAttribute('viewBox', '0 0 ' + pageW + ' ' + paper.offsetHeight);
      scaleBox.style.height = paper.offsetHeight * s + 'px';
    }
    margin.addEventListener('click', function (e) { var x = e.target.closest('.lx-ai-x'); if (!x) return; snap(); annot.ai.splice(Number(x.dataset.i), 1); save(); renderAi(); });

    setTool('read'); drawInk(); renderAi();
    var ro = new ResizeObserver(function () { if (!wrap.isConnected) { ro.disconnect(); return; } fit(); }); ro.observe(wrap);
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
        if (cl.contains('under-op')) { var ub = ser(c.querySelector('.under-base') || c), ul = ser(c.querySelector('.int-lower') || document.createElement('i')); out += ul ? ub + ' (with ' + ul + ' below)' : ub; return; }
        if (cl.contains('math-dot')) { out += ser(c) + (cl.contains('math-ddot') ? '̈' : '̇'); return; }
        if (cl.contains('int-limits')) {
          var lu = ser(c.querySelector('.int-upper') || document.createElement('i')), ll = ser(c.querySelector('.int-lower') || document.createElement('i'));
          if (cl.contains('sum-op')) { var sy = c.querySelector('.math-symbol'); out += (sy ? sy.textContent : 'Σ') + (ll ? '_(' + ll + ')' : '') + (lu ? '^(' + lu + ')' : ''); }
          else if (lu || ll) out += '[' + ll + ', ' + lu + ']';
          return;
        }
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
      + '<section class="lx-sheet lx-sheet-me"><div class="lx-sheet-bar"><span class="lx-sheet-h">Your notes</span><div class="lx-tools" role="toolbar" aria-label="Write and draw">' + tools(['type', 'pen', 'erase']) + '</div><span class="lx-saved" aria-live="polite"></span><span class="lx-state" role="status"></span>'
      + '<span class="lx-clear-wrap"></span><button type="button" class="lx-export">Export to notes</button><button type="button" class="lx-check">Check my notes <kbd>Ctrl</kbd><kbd>↵</kbd></button></div>'
      + '<div class="lx-canvas-scroll"><div class="lx-canvas" role="region" aria-label="Your notes page: click anywhere to write"><p class="lx-canvas-hint">Click anywhere to write. Drag a question here to work through it.</p><svg class="lx-cink"></svg></div></div></section>'
      + '</div>'
      + '<div class="lx-pcol lx-pcol-r"><section class="lx-sheet lx-sheet-lm"><div class="lx-sheet-h">LastMind</div><div class="lx-board"></div></section><aside class="lx-side"></aside></div>'
      + '</div>';
    var qEl = host.querySelector('.lx-q'), boardEl = host.querySelector('.lx-board'), canvas = host.querySelector('.lx-canvas'), scroller = host.querySelector('.lx-canvas-scroll');
    var savedEl = host.querySelector('.lx-saved');
    var qi = 0;
    var page = (await kv.get(key('pnotes'))) || { blocks: [] };
    if (!Array.isArray(page.blocks)) page.blocks = [];
    if (!Array.isArray(page.strokes)) page.strokes = [];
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
    var save = keeper(key('pnotes'), function () { return page; }, host.querySelector('.lx-state'));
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
    function hintShown() { canvas.querySelector('.lx-canvas-hint').hidden = page.blocks.length > 0 || page.strokes.length > 0; }
    function grow() {
      var bottom = 0;
      canvas.querySelectorAll('.lx-nb').forEach(function (n) { bottom = Math.max(bottom, n.offsetTop + n.offsetHeight); });
      page.strokes.forEach(function (st) { st.pts.forEach(function (p) { bottom = Math.max(bottom, p[1]); }); });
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
      var node = el('<div class="lx-nb lx-nb-' + b.type + '" data-id="' + esc(b.id) + '"><span class="lx-nb-grip" title="Drag to move" aria-label="Drag to move">⠿</span><button type="button" class="lx-nb-del" aria-label="Delete" title="Delete">×</button><div class="lx-nb-body"></div>' + CORNERS + '</div>');
      place(node, b);
      var body = node.querySelector('.lx-nb-body');
      if (b.type === 'question') {
        var q = qOf(b.qid);
        body.innerHTML = q ? '<div class="lx-nb-qn">' + esc(qLabel(q)) + ' <span>(' + q.marks + ' mark' + (q.marks === 1 ? '' : 's') + ')</span></div><div class="lx-nb-qt">' + mathHtml(q.tex) + '</div>' : '<div class="lx-nb-qt">This question is no longer in the lesson.</div>';
      } else {
        var ed = deps.makeEditor(' ', { hideShortcutHint: true });
        body.appendChild(ed.container);
        ed.setHtml(b.html || '');
        ed.onChange(function () { b.html = ed.getHtml(); save(); grow(); });
        editors[b.id] = ed;
        // a box left empty goes when the student clicks away from it
        node.addEventListener('focusout', function () {
          setTimeout(function () {
            if (!node.isConnected || node.contains(document.activeElement)) return;
            if (!workText(ed.container.querySelector('.math-shortcut-editor'))) remove(b.id, true);
          }, 120);
        });
      }
      canvas.appendChild(node);
      return node;
    }
    function remove(id, quiet) {
      if (!quiet) snap();
      page.blocks = page.blocks.filter(function (x) { return x.id !== id; });
      var n = canvas.querySelector('.lx-nb[data-id="' + CSS.escape(id) + '"]'); if (n) n.remove();
      delete editors[id]; save(); hintShown(); grow();
    }
    function addText(x, y, quiet) {
      var b = { id: nextId(), type: 'text', x: Math.max(22, Math.round(x)), y: Math.max(8, Math.round(y)), w: 0, html: '' };
      b.w = widthAt(b.x, 560);
      if (!quiet) snap();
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
      snap();
      page.blocks.push(b); var node = blockNode(b); hintShown(); grow(); save();
      // a box to work in, straight under it
      requestAnimationFrame(function () { addText(b.x, b.y + node.offsetHeight + 12, true); node.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    }
    // ----- drawing on the page, over and around what is written
    var ink = canvas.querySelector('.lx-cink'), undo = [], toolNow = 'type', live = null;
    function snap() { undo.push(JSON.stringify({ blocks: page.blocks, strokes: page.strokes })); if (undo.length > 60) undo.shift(); }
    function drawInk() { ink.innerHTML = page.strokes.map(strokePath).join(''); hintShown(); }
    function setTool(t) {
      if (t === 'undo') {
        if (!undo.length) return;
        // what has been typed since is kept: undo puts back boxes, where they were and drawings
        var u = JSON.parse(undo.pop()), now = {}; page.blocks.forEach(function (b) { now[b.id] = b.html; });
        u.blocks.forEach(function (b) { if (b.id in now) b.html = now[b.id]; });
        page.blocks = u.blocks; page.strokes = u.strokes;
        canvas.querySelectorAll('.lx-nb').forEach(function (n) { n.remove(); }); editors = {};
        page.blocks.forEach(blockNode); drawInk(); grow(); save(); return;
      }
      toolNow = t; canvas.dataset.tool = t;
      host.querySelectorAll('.lx-tool').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tool === t)); });
    }
    host.querySelector('.lx-tools').addEventListener('click', function (e) { var b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });
    var at = function (e) { var r = canvas.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10]; };
    ink.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      if (document.activeElement && canvas.contains(document.activeElement)) document.activeElement.blur();
      var p = at(e);
      if (toolNow === 'erase') {
        // a click takes away what is under it; a drag takes away every line it passes over (a box goes only when it is clicked)
        snap();
        if (eraseAlong(page.strokes, p, p, 14)) { drawInk(); save(); }
        else {
          var hit = Array.from(canvas.querySelectorAll('.lx-nb')).filter(function (n) { return p[0] >= n.offsetLeft && p[0] <= n.offsetLeft + n.offsetWidth && p[1] >= n.offsetTop && p[1] <= n.offsetTop + n.offsetHeight; }).pop();
          if (hit) { undo.pop(); remove(hit.dataset.id); return; }
        }
        try { ink.setPointerCapture(e.pointerId); } catch (err) { /* a pointer the browser no longer tracks */ }
        rubbing = { last: p, had: JSON.parse(undo[undo.length - 1]).strokes.length };
        return;
      }
      snap(); live = { pts: [p] }; if (toolNow === 'arrow') { live.arrow = true; live.pts.push(p.slice()); }
      try { ink.setPointerCapture(e.pointerId); } catch (err) { /* a pointer the browser no longer tracks */ }
      page.strokes.push(live); drawInk();
    });
    var rubbing = null;
    ink.addEventListener('pointermove', function (e) {
      if (rubbing) { var p1 = at(e); if (eraseAlong(page.strokes, rubbing.last, p1, 14)) drawInk(); rubbing.last = p1; return; }
      if (!live) return;
      var p = at(e), q = live.pts[live.pts.length - 1];
      if (live.arrow) live.pts[1] = p; else { if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5) return; live.pts.push(p); }
      var path = ink.lastElementChild; if (path) path.setAttribute('d', live.arrow ? arrowD(live.pts[0], live.pts[1]) : pathD(live.pts));
    });
    var endStroke = function () {
      // an eraser stroke that took nothing away leaves nothing to undo
      if (rubbing) { if (page.strokes.length === rubbing.had) undo.pop(); else { save(); grow(); } rubbing = null; return; }
      if (!live) return;
      if (live.arrow && Math.hypot(live.pts[1][0] - live.pts[0][0], live.pts[1][1] - live.pts[0][1]) < 6) { page.strokes.pop(); undo.pop(); drawInk(); }
      live = null; save(); grow();
    };
    ink.addEventListener('pointerup', endStroke); ink.addEventListener('pointercancel', endStroke);
    twoFingerScroll(ink, function () { if (live) { page.strokes.pop(); undo.pop(); live = null; drawInk(); } endStroke(); });

    page.blocks.forEach(blockNode); drawInk(); setTool('type');
    requestAnimationFrame(grow);

    // a click on the blank page starts a box exactly there
    canvas.addEventListener('click', function (e) {
      if (e.target !== canvas && !e.target.classList.contains('lx-canvas-hint')) return;
      var r = canvas.getBoundingClientRect();
      addText(e.clientX - r.left - 4, e.clientY - r.top - 16);
    });
    canvas.addEventListener('click', function (e) { var d = e.target.closest('.lx-nb-del'); if (d) remove(d.closest('.lx-nb').dataset.id); });

    // moving a box by its grip, and changing its width by a corner
    // a question placed on the page also moves when it is dragged by any part of it
    canvas.addEventListener('pointerdown', function (e) {
      var grip = e.target.closest('.lx-nb-grip'), rs = e.target.closest('.lx-rs');
      if (!grip && !rs && !e.target.closest('.lx-nb-del')) grip = e.target.closest('.lx-nb-question');
      if ((!grip && !rs) || e.button !== 0) return;
      e.preventDefault();
      var node = e.target.closest('.lx-nb'), b = page.blocks.filter(function (x) { return x.id === node.dataset.id; })[0]; if (!b) return;
      var bx = node.offsetLeft, by = b.y, bw = node.offsetWidth, was = [b.x, b.y, b.w]; snap();
      if (grip) node.classList.add('lx-nb-moving');
      follow(e, grip || rs, function (dx, dy) {
        if (grip) { b.x = Math.max(22, Math.min(canvas.clientWidth - 60, Math.round(bx + dx))); b.y = Math.max(0, Math.round(by + dy)); }
        else { var r = resized(rs.dataset.corner, bx, bw, dx, 22, canvas.clientWidth - 12, 160); b.x = r.x; b.w = r.w; }
        place(node, b);
      }, function () { node.classList.remove('lx-nb-moving'); if (b.x === was[0] && b.y === was[1] && b.w === was[2]) { undo.pop(); return; } save(); grow(); });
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
    function ordered() { return page.blocks.slice().sort(function (a, b) { return Math.abs(a.y - b.y) < 12 ? a.x - b.x : a.y - b.y; }); }
    var boxText = function (b) { var ed = editors[b.id]; return ed ? workText(ed.container.querySelector('.math-shortcut-editor')) : ''; };
    // what is written under each question ("notes" is what comes before any question)
    function answers() {
      var out = {}, at = 'notes';
      ordered().forEach(function (b) { if (b.type === 'question') { if (qOf(b.qid)) at = b.qid; } else { var t = boxText(b); if (t) out[at] = out[at] ? out[at] + '\n\n' + t : t; } });
      return out;
    }
    // an answer LastMind has already found right is not marked again until it is changed
    function pageText(check) {
      var at = 'notes', now = answers(), done = function (id) { return !!now[id] && settled[id] === now[id]; }, parts = [];
      ordered().forEach(function (b) {
        if (b.type === 'question') {
          var q = qOf(b.qid); if (!q) return; at = q.id;
          parts.push('[' + qLabel(q) + ' (' + q.id + ')' + (done(q.id) ? ', already checked: full marks, not changed since' + (check ? '. Settled, so not shown' : '') : '') + (check && done(q.id) ? '' : ': ' + q.tex) + ']');
        } else { var t = boxText(b); if (t && !(check && done(at))) parts.push(t); }
      });
      return parts.join('\n\n');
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

    // ----- clear working: empties this page (typing, questions and drawings). A page already exported stays as it is in the sidebar's Notes,
    // and the next export makes a new page there rather than overwriting it. Undo brings the page back.
    var clearWrap = host.querySelector('.lx-clear-wrap');
    function clearButton() {
      clearWrap.innerHTML = '<button type="button" class="lx-export lx-clear">Clear working</button>';
      clearWrap.querySelector('button').addEventListener('click', function () {
        if (!page.blocks.length && !page.strokes.length) { savedEl.textContent = 'Nothing to clear'; return; }
        clearWrap.innerHTML = '<span class="lx-clear-q">Clear this page?</span><button type="button" class="lx-export lx-clear-go" data-go>Clear</button><button type="button" class="lx-export" data-no>Cancel</button>';
        clearWrap.querySelector('[data-no]').addEventListener('click', clearButton);
        clearWrap.querySelector('[data-go]').addEventListener('click', function () {
          snap();
          page.blocks = []; page.strokes = []; delete page.exportedTo;
          canvas.querySelectorAll('.lx-nb').forEach(function (n) { n.remove(); }); editors = {};
          settled = {}; kv.set(key('psettled'), settled);
          drawInk(); grow(); save(); clearButton();
          savedEl.textContent = 'Cleared. Undo brings it back.';
        });
      });
    }
    clearButton();

    // ----- the pen writing, as pictures for LastMind: one for each question it is written under (and one for notes above any question)
    async function inkPictures() {
      if (!page.strokes.length) return [];
      var qn = Array.from(canvas.querySelectorAll('.lx-nb-question')).map(function (n) {
        var b = page.blocks.filter(function (x) { return x.id === n.dataset.id; })[0];
        return { y: n.offsetTop, q: b && qOf(b.qid) };
      }).filter(function (x) { return x.q; }).sort(function (a, b) { return a.y - b.y; });
      var groups = {}, order = [];
      page.strokes.forEach(function (st) {
        var top = Math.min.apply(null, st.pts.map(function (p) { return p[1]; })), g = null;
        qn.forEach(function (x) { if (x.y <= top + 10) g = x; });
        var k = g ? g.q.id : 'notes';
        if (!groups[k]) { groups[k] = []; order.push(k); }
        groups[k].push(st);
      });
      var out = [];
      for (var i = 0; i < order.length && out.length < 6; i++) {
        var bb = inkBox(groups[order[i]]), x0 = Math.max(0, bb[0] - 24), y0 = Math.max(0, bb[1] - 24), x1 = bb[2] + 24, y1 = bb[3] + 24, near = [];
        // what is typed or placed beside the writing goes in too, in grey, so the writing can be read in place
        canvas.querySelectorAll('.lx-nb').forEach(function (n) {
          var r = { x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight };
          if (r.x < x1 && r.x + r.w > x0 && r.y < y1 + 90 && r.y + r.h > y0 - 90) near.push({ n: n, r: r });
        });
        near.forEach(function (o) { x0 = Math.min(x0, o.r.x - 8); y0 = Math.max(0, Math.min(y0, o.r.y - 8)); x1 = Math.max(x1, o.r.x + o.r.w + 8); y1 = Math.max(y1, o.r.y + o.r.h + 8); });
        y1 = Math.min(y1, y0 + 2400);
        var inner = near.map(function (o) {
          var b = page.blocks.filter(function (x) { return x.id === o.n.dataset.id; })[0]; if (!b) return '';
          if (b.type === 'question') { var q = qOf(b.qid); return '<rect x="' + o.r.x + '" y="' + o.r.y + '" width="' + o.r.w + '" height="' + o.r.h + '" fill="#f3f3f3" stroke="#bbb"/><text x="' + (o.r.x + 10) + '" y="' + (o.r.y + 22) + '" style="fill:#888">' + esc(q ? qLabel(q) + ' (printed)' : 'Question') + '</text>'; }
          return boxText(b).split('\n').map(function (line, j) { return '<text x="' + (o.r.x + 6) + '" y="' + (o.r.y + 24 + j * 24) + '" style="fill:#999;font-size:17px">' + esc(line) + '</text>'; }).join('');
        }).join('') + inkSvg(groups[order[i]]);
        var data = await picture(inner, x0, y0, x1 - x0, y1 - y0);
        if (data) out.push({ q: order[i], data: data });
      }
      return out;
    }

    // ----- LastMind: the chat (one for the whole page) and its own page
    var log = (await kv.get(key('pchat'))) || [];
    var settled = (await kv.get(key('psettled'))) || {};
    var lastCheck = false, told = [];
    var chat = makeChat(host.querySelector('.lx-side'), { onSend: function (text) { log.push({ who: 'me', text: text }); go(false); }, onRetry: function () { go(lastCheck); }, lesson: lesson });
    chat.set(log);
    async function go(check) {
      lastCheck = check;
      var had = answers();
      var drawn = page.strokes.length > 0;
      if (check && !Object.keys(had).length && !drawn) { savedEl.textContent = 'Write something first'; return; }
      if (check && !drawn && Object.keys(had).every(function (id) { return settled[id] === had[id]; })) { savedEl.textContent = 'All checked already'; return; }
      var work = pageText(check);
      if (check) savedEl.textContent = '';
      var asked = check ? 'Check my notes' : ((log[log.length - 1] || {}).text || '');
      var q = qs[qi];
      chat.set(log); chat.busy(true); kv.set(key('pchat'), log);
      var ink = drawn ? await inkPictures() : [];
      var r = await askTutor({ lessonId: lesson.id, view: 'practice', questionId: q.id, work: work.slice(0, 8000), ink: ink, check: !!check, told: told,
        messages: log.slice(-12).map(function (m) { return { role: m.who === 'lm' ? 'assistant' : 'user', content: m.text }; }) });
      chat.busy(false);
      if (r.problem) { chat.problem(r.problem); return; }
      said(log, r);
      kv.set(key('pchat'), log); chat.set(log);
      if (r.board && Array.isArray(r.board.items) && r.board.items.length) {
        r.board.at = Date.now(); r.board.asked = (!check && typeof r.message === 'string' ? r.message : asked).slice(0, 90);
        boards.push(r.board); if (boards.length > 200) boards.shift();
        kv.set(key('pboards'), boards);
        var sec = drawBoard(r.board, true);
        boardSheet.scrollTo({ top: boardSheet.scrollTop + sec.getBoundingClientRect().top - boardSheet.getBoundingClientRect().top - 16, behavior: 'smooth' });
      }
      told = r.pageKinds || [];
      if (check && Array.isArray(r.right)) { r.right.forEach(function (id) { if (had[id]) settled[id] = had[id]; }); kv.set(key('psettled'), settled); }
    }
    var check = function () { go(true); };
    host.querySelector('.lx-check').addEventListener('click', check);
    host.querySelector('.lx-sheet-me').addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.stopPropagation(); check(); } }, true);

    // LastMind's page: everything it has written, oldest first, with arrows from a note to what it is about
    function drawBoard(board, animate) {
      var sec = el('<div class="lx-board-sec"></div>');
      if (board.at) {
        var when = new Date(board.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
        sec.appendChild(el('<div class="lx-board-when">' + esc(when) + (board.asked ? ' <span>' + esc(board.asked) + '</span>' : '') + '</div>'));
      }
      var items = board.items.slice(0, 14), mid = 'lxbd' + Math.random().toString(36).slice(2, 8);
      var wrap = el('<div class="lx-board-in"><svg class="lx-board-ink"></svg></div>');
      items.forEach(function (it, i) {
        var kind = it.kind === 'quote' ? 'quote' : it.kind === 'working' ? 'working' : 'note';
        var node = el('<div class="lx-bi lx-bi-' + kind + (animate ? ' lx-in' : '') + '" data-id="' + esc(it.id) + '"><span>' + richText(String(it.text || '').slice(0, 500)) + '</span></div>');
        if (animate) node.style.animationDelay = (i * 0.35) + 's';
        wrap.appendChild(node);
      });
      sec.appendChild(wrap); boardEl.appendChild(sec);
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
          paths.push('<path class="' + (animate ? 'lx-draw' : '') + '" style="animation-delay:' + (items.length * 0.35 + i * 0.3) + 's" d="' + d + '" fill="none" stroke="' + INK.navy + '" stroke-width="2" marker-end="url(#' + mid + ')"/>');
          if (a.label) paths.push('<text x="' + (cx - 4) + '" y="' + (my + 5) + '" class="lx-board-lab' + (animate ? ' lx-in' : '') + '" style="animation-delay:' + (items.length * 0.35 + i * 0.3 + 0.3) + 's" text-anchor="start">' + esc(String(a.label).slice(0, 60)) + '</text>');
        });
        svg.setAttribute('width', wr.width); svg.setAttribute('height', wr.height);
        svg.innerHTML = '<defs><marker id="' + mid + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9" fill="none" stroke="' + INK.navy + '" stroke-width="1.8"/></marker></defs>' + paths.join('');
      });
      return sec;
    }
    var boardSheet = host.querySelector('.lx-sheet-lm'), boards = await kv.get(key('pboards'));
    if (!Array.isArray(boards)) { var older = await kv.get(key('pboard')); boards = older && Array.isArray(older.items) ? [older] : []; }
    var boardW = 0;
    function drawBoards() { boardW = boardEl.clientWidth; boardEl.innerHTML = ''; boards.forEach(function (b) { drawBoard(b, false); }); }
    drawBoards(); boardSheet.scrollTop = boardSheet.scrollHeight;

    var firstQ = (await kv.get(key('q'))) || qs[0].id;
    showQ(Math.max(0, qs.findIndex(function (x) { return x.id === firstQ; })));
    var ro = new ResizeObserver(function () { if (!scroller.isConnected) { ro.disconnect(); return; } placeAll(); grow(); if (boardEl.clientWidth && Math.abs(boardEl.clientWidth - boardW) > 20) drawBoards(); }); ro.observe(scroller);
  }

  // every point the touchpad gave since the last frame, not only the latest, so quick writing keeps its curves
  // a finger on a drawing surface writes, so scrolling is two fingers: the second finger to land drops the line the first had started, then both fingers move the page.
  // abort() puts away whatever the first finger had begun. A pen or a mouse is never touched by this.
  function twoFingerScroll(el, abort) {
    var fingers = {}, count = 0, last = null;
    var scrollerOf = function (axis) {
      for (var n = el.parentElement; n && n !== document.body; n = n.parentElement) {
        var cs = getComputedStyle(n), o = axis === 'y' ? cs.overflowY : cs.overflowX;
        if (/(auto|scroll)/.test(o) && (axis === 'y' ? n.scrollHeight > n.clientHeight + 1 : n.scrollWidth > n.clientWidth + 1)) return n;
      }
      return axis === 'y' ? (document.scrollingElement || document.documentElement) : null;
    };
    var mid = function () { var ks = Object.keys(fingers), x = 0, y = 0; ks.forEach(function (k) { x += fingers[k][0]; y += fingers[k][1]; }); return [x / ks.length, y / ks.length]; };
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch') return;
      fingers[e.pointerId] = [e.clientX, e.clientY]; count++;
      if (count >= 2) { if (count === 2) abort(); last = mid(); e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    el.addEventListener('pointermove', function (e) {
      if (!fingers[e.pointerId]) return;
      fingers[e.pointerId] = [e.clientX, e.clientY];
      if (count < 2) return;
      e.stopImmediatePropagation();
      var m = mid(), v = scrollerOf('y'), h = scrollerOf('x');
      if (last) { if (v) v.scrollTop -= m[1] - last[1]; if (h) h.scrollLeft -= m[0] - last[0]; }
      last = m;
    }, true);
    var gone = function (e) { if (!fingers[e.pointerId]) return; delete fingers[e.pointerId]; count--; last = null; if (count >= 1) { var ks = Object.keys(fingers); last = mid(); } };
    el.addEventListener('pointerup', gone, true); el.addEventListener('pointercancel', gone, true);
  }
  function pointsOf(e) { var all = e.getCoalescedEvents ? e.getCoalescedEvents() : []; return all.length ? all : [e]; }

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
    road: road, dueLesson: dueLesson,
    ready: checkReady, ideaSet: ideaSet, questions: questions, askOrder: askOrder, ideasOf: ideasOf, lessonsOf: lessonsOf,
    mastery: { get: async function () { return (await kv.get(mastery.key(await uid()))) || {}; }, put: async function (ch) { return keepMastery(await uid(), ch, true); } }, me: uid,
    has: function (subject) { return !!(window.LM_COURSES || {})[subject]; },
    store: { get: function (k) { return kv.get(k); }, set: function (k, v) { return kv.set(k, v); } },
    memory: function (userId, value) { return value === undefined ? kv.get(userId + ':memory') : kv.set(userId + ':memory', value); },
    _workText: workText,
    _picture: picture, _inkSvg: inkSvg, _inkBox: inkBox, _eraseAlong: eraseAlong, _pointsOf: pointsOf, _twoFinger: twoFingerScroll,
    _blockHtml: blockHtml,
    _layoutCallouts: layoutCallouts,
  };
})();
