/* LastMind practice papers. The paper is shown as printed; the student types anywhere on it (each click starts a box with the maths
   keyboard), writes final answers in the answer boxes, and can draw and add arrows. "Finish paper" sends the answer boxes and the
   working to LastMind, which marks them against the mark scheme it keeps on the server and annotates the student's own paper in red. */
(function () {
  'use strict';
  var deps = null;
  var W = 820, MINE = '#2c664b', RED = '#c0392b';
  var LIST = {
    maths: [{ id: 'maths-practice-1', title: 'Practice Paper 1', spec: 'Non-calculator · Higher · 80 marks', src: '/assets/papers/maths/practice-1.js?v=1' }],
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function debounce(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }
  var store = function () { return window.LMLessons.store; };
  var textOf = function (node) { return node ? window.LMLessons._workText(node).trim() : ''; };
  async function session() { try { var r = await deps.supabase.auth.getSession(); return r.data && r.data.session; } catch (e) { return null; } }
  async function uid() { var s = await session(); return s && s.user ? s.user.id : 'guest'; }

  function load(entry) {
    if ((window.LM_PAPERS || {})[entry.id]) return Promise.resolve(window.LM_PAPERS[entry.id]);
    return new Promise(function (resolve) {
      var sc = document.createElement('script'); sc.src = entry.src;
      sc.onload = function () { resolve((window.LM_PAPERS || {})[entry.id] || null); };
      sc.onerror = function () { sc.remove(); resolve(null); };
      document.head.appendChild(sc);
    });
  }
  function entryOf(id) { var f = null; Object.keys(LIST).forEach(function (k) { LIST[k].forEach(function (p) { if (p.id === id) f = p; }); }); return f; }

  // ---------- marking
  async function mark(payload) {
    var s = await session();
    if (!s || s.user.is_anonymous) return { problem: 'signin' };
    payload.memory = await window.LMLessons.memory(s.user.id);
    var d = new Date(), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    payload.today = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
    if (navigator.onLine === false) return { problem: 'offline' };
    var resp, ctl = window.AbortController ? new AbortController() : null, timer = ctl && setTimeout(function () { ctl.abort(); }, 180000);
    try {
      resp = await fetch(deps.backend + '/tutor/paper/mark', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined });
    } catch (e) { return { problem: e && e.name === 'AbortError' ? 'timeout' : navigator.onLine === false ? 'offline' : 'network' }; }
    finally { clearTimeout(timer); }
    var body = await resp.json().catch(function () { return {}; });
    if (!resp.ok) return { problem: resp.status === 402 ? 'locks' : resp.status === 429 ? 'slow' : resp.status === 401 ? 'signin' : 'failed' };
    if (body.memory) window.LMLessons.memory(s.user.id, body.memory);
    return body;
  }
  var PROBLEM = {
    signin: 'Log in to have your paper marked.',
    locks: 'You have used all your LM tokens for this month.',
    slow: 'One moment, then <button type="button" data-retry>try again</button>.',
    network: 'LastMind couldn’t be reached. Check your internet connection, then <button type="button" data-retry>try again</button>.',
    offline: 'You’re offline. Reconnect to the internet, then <button type="button" data-retry>try again</button>.',
    timeout: 'Marking is taking too long. <button type="button" data-retry>Try again</button>',
    failed: 'That didn’t go through. <button type="button" data-retry>Try again</button>',
  };

  // ---------- the paper
  async function open(host, id, o) {
    var entry = entryOf(id);
    host.innerHTML = '<div class="lx-loading"><span class="lm-loading" role="status" aria-label="Loading"><i></i><i></i><i></i></span></div>';
    var paper = entry && await load(entry), me = await uid();
    if (!paper) {
      host.innerHTML = '<div class="lx-loading"><p class="lx-problem">This paper couldn’t load. Check your internet connection, then <button type="button" data-retry>try again</button>.</p></div>';
      host.querySelector('[data-retry]').addEventListener('click', function () { open(host, id, o); });
      return;
    }
    var KEY = me + ':paper:' + id;
    var st = (await store().get(KEY)) || {};
    st.answers = st.answers || {}; st.bars = st.bars || {}; st.boxes = st.boxes || []; st.strokes = st.strokes || []; st.marking = st.marking || null;
    // every change is kept on this device straight away (a moment after the last keystroke, and at once when the page is left)
    var saveT = null;
    var saveNow = function () { clearTimeout(saveT); saveT = null; return store().set(KEY, st); };
    var save = function () { clearTimeout(saveT); saveT = setTimeout(saveNow, 300); };
    var gen = (host._ppGen || 0) + 1; host._ppGen = gen;
    var alive = function () { var d = host.querySelector('.pp-doc'); return host._ppGen === gen && !!d && d.isConnected; };
    var onLeave = function () { if (!alive()) { window.removeEventListener('pagehide', onLeave); document.removeEventListener('visibilitychange', onLeave); } if (saveT) saveNow(); };
    window.addEventListener('pagehide', onLeave); document.addEventListener('visibilitychange', onLeave);
    var undo = [], snap = function () { undo.push(JSON.stringify({ boxes: st.boxes, strokes: st.strokes })); if (undo.length > 60) undo.shift(); };

    var ICON = {
      type: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>', arrow: '<path d="M5 19L19 5"/><path d="M10 5h9v9"/>',
      erase: '<path d="M7 20h12M5 15l7-7 6 6-5 5H9z"/>', undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    };
    var NAME = { type: 'Type', pen: 'Pen', arrow: 'Arrow', erase: 'Eraser', undo: 'Undo' };
    var HELP = { type: 'Click anywhere on the paper to write', pen: 'Draw on the paper', arrow: 'Drag to draw an arrow', erase: 'Click a drawing or a box to remove it', undo: 'Undo the last drawing or box' };
    function tool(t) { return '<button type="button" class="lx-tool pp-tool" data-tool="' + t + '" title="' + HELP[t] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[t] + '</svg><span>' + NAME[t] + '</span></button>'; }
    host.innerHTML = '<section class="lx pp"><header class="lx-head"><button type="button" class="create-back" data-back>← ' + esc(o.subjectTitle || 'Maths') + '</button><h1 class="lx-title">' + esc(paper.title) + '</h1><div class="pp-clear-wrap"><button type="button" class="create-back" data-clear>Clear paper</button></div></header>'
      + '<div class="pp-bar-top"><div class="lx-tools pp-tools" role="toolbar" aria-label="Write on the paper">' + ['type', 'pen', 'arrow', 'erase', 'undo'].map(tool).join('')
      + '</div><button type="button" class="pp-pill" aria-label="Show the tools"></button></div><div class="pp-scroll"><div class="pp-scale"><div class="pp-doc" data-tool="type">'
      + paper.sheets.map(function (h, i) { return h.replace('<section class="sheet', '<section data-s="' + i + '" class="sheet'); }).join('')
      + '</div></div></div><div class="pp-end"></div></section>';
    host.querySelector('[data-back]').addEventListener('click', function () { saveNow(); o.onBack(); });

    // Clear paper: everything goes only when this is pressed and confirmed
    var clearWrap = host.querySelector('.pp-clear-wrap');
    function clearButton() {
      clearWrap.innerHTML = '<button type="button" class="create-back" data-clear>Clear paper</button>';
      clearWrap.querySelector('[data-clear]').addEventListener('click', function () {
        clearWrap.innerHTML = '<span>Clear all your answers?</span><button type="button" class="create-back pp-clear-go" data-go>Clear</button><button type="button" class="create-back" data-no>Cancel</button>';
        clearWrap.querySelector('[data-no]').addEventListener('click', clearButton);
        clearWrap.querySelector('[data-go]').addEventListener('click', function () { clearTimeout(saveT); saveT = null; st = { answers: {}, bars: {}, boxes: [], strokes: [], marking: null, at: 0 }; store().set(KEY, st).then(function () { open(host, id, o); }); });
      });
    }
    clearButton();

    // the tools fold away into one small button once the student scrolls, and open again when it is clicked
    var bar = host.querySelector('.pp-bar-top'), pill = bar.querySelector('.pp-pill'), base = null;
    var pageY = function () { var se = document.scrollingElement || document.documentElement; var y = se.scrollTop; for (var n = host.parentElement; n; n = n.parentElement) y += n.scrollTop || 0; return y; };
    function setOpen(v) { bar.classList.toggle('pp-folded', !v); base = pageY(); }
    pill.addEventListener('click', function () { setOpen(true); });
    var onScroll = function (e) {
      if (!alive()) { document.removeEventListener('scroll', onScroll, true); return; }
      if (e.target !== document && !(e.target.contains && e.target.contains(host))) return;
      var y = pageY();
      if (!bar.classList.contains('pp-folded')) { if (base == null) base = y; else if (Math.abs(y - base) > 60) setOpen(false); }
      // where they are in the paper, so it opens there next time
      var at = 0; sheets.forEach(function (sh, i) { if (sh.getBoundingClientRect().top < window.innerHeight * 0.4) at = i; });
      if (at !== st.at) { st.at = at; save(); }
    };
    document.addEventListener('scroll', onScroll, true);
    var scroll = host.querySelector('.pp-scroll'), scaleBox = host.querySelector('.pp-scale'), doc = host.querySelector('.pp-doc'), end = host.querySelector('.pp-end');
    var sheets = Array.prototype.slice.call(doc.querySelectorAll('.sheet'));
    sheets.forEach(function (sh) {
      sh.insertAdjacentHTML('beforeend', '<div class="pp-boxes"></div><svg class="pp-ink"></svg><svg class="pp-ai-ink"></svg><div class="pp-ai"></div>');
    });

    // one layout at every width, scaled to fit, so everything written stays where it was put
    var s = 1;
    function fit() {
      s = Math.max(0.35, Math.min(1, (scroll.clientWidth - 2) / W));
      doc.style.transform = 'scale(' + s + ')';
      scaleBox.style.width = W * s + 'px';
      scaleBox.style.height = doc.offsetHeight * s + 'px';
    }
    var sheetOf = function (n) { return sheets[Number(n)]; };
    var at = function (sh, e) { var r = sh.getBoundingClientRect(); return [(e.clientX - r.left) / s, (e.clientY - r.top) / s]; };
    // an element's place on its sheet, in the sheet's own units
    var rectIn = function (sh, node) { var a = sh.getBoundingClientRect(), b = node.getBoundingClientRect(); return { x: (b.left - a.left) / s, y: (b.top - a.top) / s, w: b.width / s, h: b.height / s }; };
    var locked = function () { return !!st.marking; };

    // ---- answer boxes
    var editors = {};
    doc.querySelectorAll('.pp-ans').forEach(function (box) {
      var k = box.dataset.part + (box.dataset.sub ? '|' + box.dataset.sub : '');
      var ed = deps.makeEditor(' ', { hideShortcutHint: true });
      box.appendChild(ed.container);
      ed.setHtml(st.answers[k] || '');
      ed.onChange(function () { st.answers[k] = ed.getHtml(); save(); });
      editors[k] = { ed: ed, node: box };
    });
    function drawFigures() { paper.draw(doc, st.bars); }
    drawFigures();
    doc.addEventListener('click', function (e) {
      var bar = e.target.closest('.pp-bar'); if (!bar || toolNow !== 'type' || locked()) return;
      var svg = bar.ownerSVGElement, pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var y = pt.matrixTransform(svg.getScreenCTM().inverse()).y, h = paper.barAt(y), k = bar.dataset.bar;
      if (!h || (st.bars[k] && Math.abs(st.bars[k] - h) < 0.05)) delete st.bars[k]; else st.bars[k] = h;
      save(); drawFigures();
    });

    // ---- the student's own boxes, anywhere on the paper
    var boxEds = {};
    var nextId = function () { var n = 1; st.boxes.forEach(function (b) { var m = /^w(\d+)$/.exec(b.id); if (m) n = Math.max(n, +m[1] + 1); }); return 'w' + n; };
    function place(node, b) { node.style.left = b.x + 'px'; node.style.top = b.y + 'px'; node.style.width = b.w + 'px'; }
    function boxNode(b) {
      var layer = sheetOf(b.s).querySelector('.pp-boxes');
      var node = el('<div class="pp-nb" data-id="' + esc(b.id) + '"><span class="pp-nb-grip" title="Drag to move" aria-label="Drag to move">⠿</span><button type="button" class="pp-nb-del" aria-label="Delete" title="Delete">×</button></div>');
      place(node, b);
      var ed = deps.makeEditor(' ', { hideShortcutHint: true });
      node.appendChild(ed.container); ed.setHtml(b.html || '');
      ed.onChange(function () { b.html = ed.getHtml(); save(); });
      boxEds[b.id] = ed;
      node.addEventListener('focusout', function () {
        setTimeout(function () {
          if (!node.isConnected || node.contains(document.activeElement)) return;
          if (!textOf(node.querySelector('.math-shortcut-editor'))) removeBox(b.id, true);
        }, 120);
      });
      layer.appendChild(node);
      return node;
    }
    function drawBoxes() {
      doc.querySelectorAll('.pp-nb').forEach(function (n) { n.remove(); }); boxEds = {};
      st.boxes.forEach(boxNode);
      setLocked();
    }
    function removeBox(bid, quiet) {
      if (!quiet) snap();
      st.boxes = st.boxes.filter(function (x) { return x.id !== bid; });
      var n = doc.querySelector('.pp-nb[data-id="' + CSS.escape(bid) + '"]'); if (n) n.remove();
      delete boxEds[bid]; save();
    }
    function addBox(si, x, y) {
      x = Math.max(16, Math.min(W - 120, Math.round(x))); y = Math.max(4, Math.round(y));
      var b = { id: nextId(), s: si, x: x, y: y, w: Math.max(110, Math.min(520, W - 40 - x)), html: '' };
      snap(); st.boxes.push(b); boxNode(b); save();
      boxEds[b.id].focus();
    }
    doc.addEventListener('click', function (e) {
      var d = e.target.closest('.pp-nb-del'); if (d) { removeBox(d.closest('.pp-nb').dataset.id); return; }
      if (toolNow !== 'type' || locked()) return;
      var sh = e.target.closest('.sheet');
      if (!sh || e.target.closest('.pp-ans, .pp-nb, .pp-bar, .pp-mark, button, a')) return;
      var sel = window.getSelection && window.getSelection(); if (sel && !sel.isCollapsed && sh.contains(sel.anchorNode)) return;
      var p = at(sh, e); addBox(Number(sh.dataset.s), p[0] - 6, p[1] - 18);
    });
    doc.addEventListener('pointerdown', function (e) {
      var grip = e.target.closest('.pp-nb-grip'); if (!grip || e.button !== 0 || locked()) return;
      e.preventDefault();
      var node = grip.closest('.pp-nb'), b = st.boxes.filter(function (x) { return x.id === node.dataset.id; })[0]; if (!b) return;
      var sx = e.clientX, sy = e.clientY, bx = b.x, by = b.y; snap();
      try { grip.setPointerCapture(e.pointerId); } catch (err) { /* gone */ }
      var move = function (ev) { b.x = Math.max(0, Math.min(W - 60, Math.round(bx + (ev.clientX - sx) / s))); b.y = Math.max(0, Math.round(by + (ev.clientY - sy) / s)); place(node, b); };
      var up = function () { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); save(); };
      grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
    });

    // ---- ink: pen strokes and arrows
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
    var strokeD = function (k) { return k.arrow ? arrowD(k.pts[0], k.pts[k.pts.length - 1]) : pathD(k.pts); };
    function drawInk() {
      sheets.forEach(function (sh, i) {
        var ink = sh.querySelector('.pp-ink');
        ink.setAttribute('viewBox', '0 0 ' + W + ' ' + sh.offsetHeight);
        ink.innerHTML = st.strokes.map(function (k, j) { return k.s === i ? '<path data-j="' + j + '" d="' + strokeD(k) + '" fill="none" stroke="' + MINE + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' : ''; }).join('');
      });
    }
    var toolNow = 'type', live = null;
    function setTool(t) {
      if (t === 'undo') { if (undo.length) { var u = JSON.parse(undo.pop()); st.boxes = u.boxes; st.strokes = u.strokes; save(); drawBoxes(); drawInk(); } return; }
      toolNow = t; doc.dataset.tool = t;
      host.querySelectorAll('.lx-tool').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tool === t)); });
      pill.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[t] + '</svg><span>' + NAME[t] + '</span><b aria-hidden="true">▾</b>';
    }
    host.querySelector('.lx-tools').addEventListener('click', function (e) { var b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });
    sheets.forEach(function (sh, i) {
      var ink = sh.querySelector('.pp-ink');
      ink.addEventListener('pointerdown', function (e) {
        var p = at(sh, e).map(function (v) { return Math.round(v * 10) / 10; });
        if (toolNow === 'pen' || toolNow === 'arrow') {
          e.preventDefault(); ink.setPointerCapture(e.pointerId);
          snap(); live = { s: i, pts: [p] }; if (toolNow === 'arrow') { live.arrow = true; live.pts.push(p.slice()); }
          st.strokes.push(live); drawInk(); return;
        }
        if (toolNow === 'erase') {
          e.preventDefault();
          var best = -1, bestD = 14 / s;
          st.strokes.forEach(function (k, j) {
            if (k.s !== i) return;
            var pts = k.arrow ? [0, .25, .5, .75, 1].map(function (f) { return [k.pts[0][0] + (k.pts[1][0] - k.pts[0][0]) * f, k.pts[0][1] + (k.pts[1][1] - k.pts[0][1]) * f]; }) : k.pts;
            pts.forEach(function (q) { var dd = Math.hypot(q[0] - p[0], q[1] - p[1]); if (dd < bestD) { bestD = dd; best = j; } });
          });
          if (best >= 0) { snap(); st.strokes.splice(best, 1); save(); drawInk(); return; }
          // otherwise a box of their own under the pointer
          var hit = st.boxes.filter(function (b) { if (b.s !== i) return false; var n = doc.querySelector('.pp-nb[data-id="' + CSS.escape(b.id) + '"]'); return n && p[0] >= b.x && p[0] <= b.x + n.offsetWidth && p[1] >= b.y && p[1] <= b.y + n.offsetHeight; })[0];
          if (hit) removeBox(hit.id);
        }
      });
      ink.addEventListener('pointermove', function (e) {
        if (!live || live.s !== i) return;
        var p = at(sh, e), q = live.pts[live.pts.length - 1];
        if (live.arrow) { live.pts[1] = [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]; }
        else { if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5) return; live.pts.push([Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]); }
        var path = ink.lastElementChild; if (path) path.setAttribute('d', strokeD(live));
      });
      var endStroke = function () {
        if (!live) return;
        if (live.arrow && Math.hypot(live.pts[1][0] - live.pts[0][0], live.pts[1][1] - live.pts[0][1]) < 6) { st.strokes.pop(); undo.pop(); drawInk(); }
        live = null; save();
      };
      ink.addEventListener('pointerup', endStroke); ink.addEventListener('pointercancel', endStroke);
    });

    // ---- what is sent for marking
    function questionAt(si, y) {
      var q = 0;
      for (var i = 0; i <= si; i++) {
        sheets[i].querySelectorAll('.q[data-q]').forEach(function (n) { if (i < si || rectIn(sheets[i], n).y <= y + 12) q = Number(n.dataset.q); });
      }
      return q || 1;
    }
    function collect() {
      var answers = {}, cells = [];
      Object.keys(editors).forEach(function (k) {
        var t = textOf(editors[k].node.querySelector('.math-shortcut-editor')), part = k.split('|')[0], sub = k.split('|')[1];
        if (sub) cells.push(sub + ': ' + (t || '(blank)')); else answers[part] = t;
      });
      if (cells.length) answers['9a'] = cells.join('; ');
      if (doc.querySelector('svg[data-part="9b"]')) {
        answers['9b'] = ['0-10', '30-50'].map(function (k) { var r = k.split('-'); return 'bar for ' + r[0] + ' < t ≤ ' + r[1] + ': ' + (st.bars[k] ? 'drawn at frequency density ' + st.bars[k] : 'not drawn'); }).join('; ');
      }
      var work = st.boxes.map(function (b) {
        var n = doc.querySelector('.pp-nb[data-id="' + CSS.escape(b.id) + '"] .math-shortcut-editor');
        return { id: b.id, q: questionAt(b.s, b.y), text: textOf(n) };
      }).filter(function (w) { return w.text; });
      return { answers: answers, work: work };
    }

    // ---- LastMind's marking, on the student's paper
    function clearMarking() { doc.querySelectorAll('.pp-ai').forEach(function (a) { a.innerHTML = ''; }); doc.querySelectorAll('.pp-ai-ink').forEach(function (a) { a.innerHTML = ''; }); var t = doc.querySelector('.pp-total'); if (t) t.textContent = ''; }
    function drawMarking() {
      clearMarking();
      var m = st.marking; if (!m) return;
      // notes on one spot stack: downwards from the top of working, upwards from the bottom of an answer box (into the working space, clear of the lines below)
      var stackAt = {};
      var put = function (sh, x, y, html, right, up) {
        var key = sh.dataset.s + ':' + Math.round(x / 40) + ':' + Math.round(y / 30) + (up ? 'u' : '');
        var node = el('<div class="pp-mark">' + html + '</div>');
        sh.querySelector('.pp-ai').appendChild(node);
        if (right) node.style.right = (W - x) + 'px'; else node.style.left = x + 'px';
        var top;
        if (up) { top = Math.min(y, stackAt[key] == null ? y : stackAt[key]) - node.offsetHeight; stackAt[key] = top - 4; }
        else { top = Math.max(y, stackAt[key] || 0); stackAt[key] = top + node.offsetHeight + 4; }
        node.style.top = Math.max(0, top) + 'px';
      };
      var inkWidth = function (ed) { var rg = document.createRange(); rg.selectNodeContents(ed); return rg.getBoundingClientRect().width / s; };
      (m.notes || []).forEach(function (n) {
        var html = (n.mark === 'tick' ? '<b>✓</b>' : n.mark === 'cross' ? '<b>✗</b>' : '') + esc(n.text);
        var id = n.target.slice(n.target.indexOf(':') + 1);
        if (n.target.indexOf('work:') === 0) {
          var b = st.boxes.filter(function (x) { return x.id === id; })[0], node = b && doc.querySelector('.pp-nb[data-id="' + CSS.escape(id) + '"]');
          if (!node) return;
          var sh = sheetOf(b.s), r = rectIn(sh, node), ed = node.querySelector('.math-shortcut-editor');
          var used = ed ? Math.min(r.w, inkWidth(ed) + 16) : r.w;
          if (r.x + used + 250 < W - 20) put(sh, r.x + used + 14, r.y, html); else put(sh, Math.max(40, r.x + 20), r.y + r.h, html);
          return;
        }
        var target = doc.querySelector('.pp-ans[data-part="' + CSS.escape(id) + '"], svg[data-part="' + CSS.escape(id) + '"]'); if (!target) return;
        var shA = target.closest('.sheet'), ra = rectIn(shA, target);
        if (target.tagName.toLowerCase() === 'svg') put(shA, ra.x + 90, ra.y + 4, html);
        else if (target.classList.contains('pp-ans-cell')) { var tb = rectIn(shA, target.closest('table')); put(shA, tb.x + tb.w + 18, tb.y + 8, html); }
        else if (ra.w > 400) put(shA, ra.x + 10, ra.y + ra.h + 4, html);
        else put(shA, ra.x - 12, ra.y + ra.h, html, true, true);
      });
      // marks for each part beside its bracket, each question's total beside its line, and the paper's total on the cover
      var byPart = {}, byQ = {};
      (m.results || []).forEach(function (r) { byPart[r.part] = r; var q = byQ[r.q] || (byQ[r.q] = { a: 0, m: 0 }); q.a += r.awarded; q.m += r.max; });
      doc.querySelectorAll('.mk[data-part]').forEach(function (mk) { var r = byPart[mk.dataset.part]; if (!r) return; var sh = mk.closest('.sheet'), rr = rectIn(sh, mk); score(sh, rr.x + rr.w + 10, rr.y - 2, r.awarded, ''); });
      doc.querySelectorAll('.total[data-q]').forEach(function (t) { var q = byQ[t.dataset.q]; if (!q) return; var sh = t.closest('.sheet'), rr = rectIn(sh, t); score(sh, rr.x + rr.w + 10, rr.y - 4, q.a + '/' + q.m, ' pp-qscore'); });
      var tot = doc.querySelector('.pp-total'); if (tot) tot.textContent = m.total + ' / ' + m.max;
      function score(sh, x, y, text, cls) { var n = el('<div class="pp-score' + cls + '">' + esc(text) + '</div>'); n.style.left = x + 'px'; n.style.top = y + 'px'; sh.querySelector('.pp-ai').appendChild(n); }
    }
    function setLocked() {
      var lock = locked();
      doc.classList.toggle('pp-marked', lock);
      doc.querySelectorAll('.math-shortcut-editor').forEach(function (n) { n.contentEditable = lock ? 'false' : 'true'; });
    }

    // ---- finishing
    function showEnd(msg) {
      if (st.marking) {
        end.innerHTML = '<div class="pp-summary"><strong>' + esc(st.marking.total) + ' / ' + esc(st.marking.max) + '</strong>' + esc(st.marking.summary || '') + '</div>'
          + '<div class="pp-sure" data-restart><button type="button" data-ask>Start the paper again</button></div>';
        end.querySelector('[data-ask]').addEventListener('click', function () {
          var box = end.querySelector('[data-restart]');
          box.innerHTML = '<span>This clears your answers, working and marking.</span><button type="button" data-go>Clear it</button><button type="button" data-no>Keep it</button>';
          box.querySelector('[data-no]').addEventListener('click', function () { showEnd(); });
          box.querySelector('[data-go]').addEventListener('click', function () { clearTimeout(saveT); saveT = null; st = { answers: {}, bars: {}, boxes: [], strokes: [], marking: null, at: 0 }; store().set(KEY, st).then(function () { open(host, id, o); }); });
        });
        return;
      }
      end.innerHTML = '<button type="button" class="pp-finish">Finish paper</button>' + (msg ? '<p class="pp-msg">' + msg + '</p>' : '');
      var btn = end.querySelector('.pp-finish');
      btn.addEventListener('click', function () {
        end.innerHTML = '<div class="pp-sure"><span>Hand in the paper for marking?</span><button type="button" data-go>Finish paper</button><button type="button" data-no>Not yet</button></div>';
        end.querySelector('[data-no]').addEventListener('click', function () { showEnd(); });
        end.querySelector('[data-go]').addEventListener('click', submit);
      });
    }
    async function submit() {
      end.innerHTML = '<span class="lm-loading" role="status" aria-label="Marking"><i></i><i></i><i></i></span><p class="pp-msg">Marking your paper…</p>';
      var c = collect();
      var r = await mark({ paperId: id, answers: c.answers, work: c.work });
      if (!host.isConnected) return;
      if (r.problem) { showEnd(PROBLEM[r.problem]); var rb = end.querySelector('[data-retry]'); if (rb) rb.addEventListener('click', submit); return; }
      st.marking = { results: r.results || [], notes: r.notes || [], summary: r.summary || '', total: r.total || 0, max: r.max || paper.total };
      store().set(KEY, st);
      setLocked(); drawMarking(); showEnd();
      var cover = doc.querySelector('.cover'); if (cover) cover.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    setTool('type');
    drawBoxes(); fit(); drawInk(); drawMarking(); showEnd();
    requestAnimationFrame(function () { if (st.at > 0 && sheets[st.at]) sheets[st.at].scrollIntoView({ block: 'start' }); base = pageY(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (host.isConnected) { fit(); drawMarking(); } });
    var ro = new ResizeObserver(function () { if (!scroll.isConnected) { ro.disconnect(); return; } fit(); }); ro.observe(scroll);
  }

  // the rows for a subject's papers, in the lesson list's own style
  function rowsHtml(subject) {
    var list = LIST[subject]; if (!list || !list.length) return '';
    return '<div class="lx-topic"><h2 class="lx-topic-t">Practice papers</h2><ol class="lx-rows">' + list.map(function (p, i) {
      return '<li><button type="button" class="lx-row" data-paper="' + esc(p.id) + '"><span class="lx-row-n">' + (i + 1) + '</span><span class="lx-row-t">' + esc(p.title) + '</span><span class="lx-row-s">' + esc(p.spec) + '</span><span class="lx-row-k"></span></button></li>';
    }).join('') + '</ol></div>';
  }

  window.LMPapers = { init: function (d) { deps = d; }, open: open, rowsHtml: rowsHtml };
})();
