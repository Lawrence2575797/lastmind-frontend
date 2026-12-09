/* LastMind derivation box (the Derive view on the home page).
   The student says what they want to derive ("isocost curves"), or drops in the slides of a lesson. LastMind gives only what cannot be derived
   (the purpose, the goal as a question, a concrete setting). The page is the student's own: they type anywhere and write with the pen.
   LastMind talks in a chat beside the page, never on it: "Check my page" reads the page (typed and handwritten) and answers questions,
   ticks key steps, flags what is wrong; the chat box takes their questions. Every reply shows the LM tokens it used.
   Pages live in folders, kept in the home store (store.derive), so they sync with the account through /tutor/home. */
(function () {
  var deps = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rid = function (p) { return p + Math.random().toString(36).slice(2, 10); };
  var bid = function () { return 'b' + Math.random().toString(36).slice(2, 9); };
  var LABEL = { purpose: 'What it is for', goal: 'The goal', setting: 'The setting', task: 'Work out', nudge: 'LastMind', named: 'What you derived', summary: 'What you built' };
  var SKETCH_W = 400, SKETCH_H = 280;
  var ICON = { clip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.4 8.4a1.7 1.7 0 0 1-2.4-2.4l7.7-7.7"/></svg>' };
  var TOOL_ICON = {
    type: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6V4h14v2M12 4v16M9 20h6"/></svg>',
    pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19l-5 1zM14 6l4 4"/></svg>',
    eraser: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 20h12M4.5 15.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 18H7z"/></svg>',
    undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-3"/></svg>',
  };

  // their work as plain text for LastMind: powers as ^(...), fractions as (a)/(b), roots as √(...), as on the lesson pages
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
    return node ? ser(node).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() : '';
  }
  var htmlText = function (html) { var d = document.createElement('div'); d.innerHTML = html || ''; return workText(d); };

  // a sketch: strokes as flat [x, y, x, y, ...] lists in a 400 × 280 box, optional axes
  var strokeD = function (st) { var d = ''; for (var i = 0; i + 1 < st.length; i += 2) d += (i ? 'L' : 'M') + st[i] + ',' + st[i + 1]; return d; };
  var axesSvg = '<path class="dv-axes" d="M40,250H385M40,250V15M380,245l6,5-6,5M35,20l5,-6,5,6"/>';
  function sketchPng(sk) {
    return new Promise(function (ok) {
      var c = document.createElement('canvas'); c.width = SKETCH_W * 2; c.height = SKETCH_H * 2;
      var g = c.getContext('2d'); g.scale(2, 2); g.fillStyle = '#fff'; g.fillRect(0, 0, SKETCH_W, SKETCH_H); g.lineCap = g.lineJoin = 'round';
      if (sk.axes) { g.strokeStyle = '#9a9a9a'; g.lineWidth = 1.6; g.stroke(new Path2D('M40,250H385M40,250V15M380,245l6,5-6,5M35,20l5,-6,5,6')); }
      g.strokeStyle = '#1f4fd1'; g.lineWidth = 2.4; sk.strokes.forEach(function (st) { g.stroke(new Path2D(strokeD(st))); });
      ok(c.toDataURL('image/png').split(',')[1]);
    });
  }

  function render(host, o) {
    o = o || {};
    host.innerHTML = '<section class="dv" aria-label="Derive">'
      + '<div class="dv-main" id="dvMain"></div>'
      + '<aside class="dv-side" aria-label="LastMind and your derivations">'
      + '<details class="dv-pages" id="dvPages"><summary><span>Your derivations</span></summary><button type="button" class="dv-new" data-act="new">+ New derivation</button><div class="dv-tree" id="dvTree"></div>'
      + '<form class="dv-addf" id="dvAddF"><input type="text" maxlength="60" placeholder="New folder" aria-label="New folder name"><button type="submit" aria-label="Add folder">+</button></form></details>'
      + '<div class="dv-chat" id="dvChat"></div></aside>'
      + '<button type="button" class="dv-chatbtn" data-act="openchat" aria-label="Open the chat with LastMind"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg></button></section>';
    if (!document.getElementById('dvHand')) { var fl = document.createElement('link'); fl.id = 'dvHand'; fl.rel = 'stylesheet'; fl.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&display=swap'; document.head.appendChild(fl); }
    var root = host.querySelector('.dv'), tree = root.querySelector('#dvTree'), main = root.querySelector('#dvMain'), chat = root.querySelector('#dvChat');
    var store = null, editors = {}, waiting = false, problem = '', files = [], chatBusy = '', chatProblem = '';
    // always the store's current copy: another device's newer pages can replace it while this page is open
    var dv = function () {
      if (!store) return null;
      if (!store.derive || typeof store.derive !== 'object') store.derive = { folders: [], pages: [], open: '' };
      var d = store.derive; if (!Array.isArray(d.folders)) d.folders = []; if (!Array.isArray(d.pages)) d.pages = [];
      return d;
    };
    var blockOf = function (pid, id) { var pg = pageOf(pid); return pg ? pg.blocks.filter(function (x) { return x.id === id; })[0] || null : null; };
    var save = function () { dv().pages.sort(function (a, b) { return (b.at || 0) - (a.at || 0); }); deps.save(); };
    var pageOf = function (id) { return dv().pages.filter(function (p) { return p.id === id; })[0] || null; };
    var cur = function () { return pageOf(dv().open); };

    deps.load().then(function (s) {
      if (!root.isConnected) return;
      store = s;
      root.querySelector('#dvPages').open = !cur();
      paintTree(); paintPage();
    });

    // ---------------- folders and pages
    function paintTree() {
      var row = function (p) { return '<button type="button" class="dv-pg' + (p.id === dv().open ? ' is-open' : '') + '" data-page="' + esc(p.id) + '"><span>' + esc(p.title || 'New derivation') + '</span>' + (p.done ? '<i aria-label="finished">✓</i>' : '') + '</button>'; };
      var loose = dv().pages.filter(function (p) { return !p.folder; });
      tree.innerHTML = dv().folders.map(function (f) {
        var inside = dv().pages.filter(function (p) { return p.folder === f.id; });
        return '<details class="dv-f" open data-folder="' + esc(f.id) + '"><summary><span class="dv-fname">' + esc(f.name) + '</span><span class="dv-fn">' + inside.length + '</span>'
          + '<button type="button" class="dv-fx" data-del-folder="' + esc(f.id) + '" aria-label="Delete folder ' + esc(f.name) + '" title="Delete folder (its pages stay, outside any folder)">×</button></summary>'
          + (inside.length ? inside.map(row).join('') : '<p class="dv-empty">No pages yet</p>') + '</details>';
      }).join('') + (loose.length ? (dv().folders.length ? '<p class="dv-loose">Not in a folder</p>' : '') + loose.map(row).join('') : '')
        + (!dv().pages.length && !dv().folders.length ? '<p class="dv-empty">Your derivations are kept here, in folders you make.</p>' : '');
    }
    tree.addEventListener('click', function (e) {
      var p = e.target.closest('[data-page]'); if (p) { dv().open = p.dataset.page; problem = ''; chatProblem = ''; files = []; deps.save(); paintTree(); paintPage(); return; }
      var x = e.target.closest('[data-del-folder]');
      if (x) { e.preventDefault(); dv().pages.forEach(function (pg) { if (pg.folder === x.dataset.delFolder) pg.folder = ''; }); dv().folders = dv().folders.filter(function (f) { return f.id !== x.dataset.delFolder; }); deps.save(); paintTree(); paintPage(); }
    });
    root.querySelector('#dvAddF').addEventListener('submit', function (e) {
      e.preventDefault(); var inp = e.target.querySelector('input'), name = inp.value.trim(); if (!name || !dv()) return;
      dv().folders.push({ id: rid('df-'), name: name.slice(0, 60) }); inp.value = ''; deps.save(); paintTree(); paintPage();
    });
    root.querySelector('[data-act="new"]').addEventListener('click', function () { if (!dv()) return; dv().open = ''; problem = ''; files = []; deps.save(); paintTree(); paintPage(); });
    root.querySelector('[data-act="openchat"]').addEventListener('click', function () { root.classList.toggle('is-chat'); });

    // ---------------- the page
    var folderSelect = function (val) {
      return '<label class="dv-folder">Folder <select data-act="folder"><option value="">None</option>' + dv().folders.map(function (f) { return '<option value="' + esc(f.id) + '"' + (f.id === val ? ' selected' : '') + '>' + esc(f.name) + '</option>'; }).join('') + '</select></label>';
    };
    var lines = function (t) {
      return String(t || '').split(/\n+/).filter(function (x) { return x.trim(); }).map(function (x) {
        var sub = /^\s*(→|->)\s*/.test(x);
        return '<p' + (sub ? ' class="dv-sub"' : '') + '>' + (sub ? '<span class="dv-arrow">→</span>' : '') + deps.mathRich(x.replace(/^\s*(→|->)\s*/, '')) + '</p>';
      }).join('');
    };
    function stages(p) {
      // what they have derived so far, by name; the rest stays hidden until they get there
      var got = p.done ? p.plan.length : Math.min(p.step, p.plan.length), left = p.plan.length - got;
      return '<ol class="dv-plan" aria-label="Ideas derived">' + p.plan.slice(0, got).map(function (t) { return '<li class="is-done"><span>' + esc(t) + '</span></li>'; }).join('')
        + (left > 0 ? '<li class="is-later"><span>' + (got ? left + ' more on the way to the goal' : left + ' ideas to find on the way to the goal') + '</span></li>' : '') + '</ol>';
    }
    function noteHtml(n) {
      var icon = n.kind === 'right' ? '✓' : n.kind === 'fix' ? '!' : '→';
      return '<div class="dv-note is-' + esc(n.kind) + '"><span class="dv-note-i" aria-hidden="true">' + icon + '</span><div>' + (n.quote ? '<q>' + esc(n.quote) + '</q>' : '') + lines(n.text) + '</div></div>';
    }
    function paintPage() {
      editors = {};
      if (!dv()) { main.innerHTML = ''; return; }
      var p = cur();
      if (!p) {
        main.innerHTML = '<div class="dv-paper dv-start"><form class="dv-want" id="dvWant"><label for="dvTopic">I want to derive</label>'
          + '<div class="dv-want-row"><input id="dvTopic" type="text" maxlength="160" autocomplete="off" placeholder="isocost curves, the quadratic formula, why ice floats…"><button type="submit" class="dv-go"' + (waiting ? ' disabled' : '') + '>' + (waiting ? (waiting === 'read' ? 'Reading your files…' : 'Setting it up…') : 'Start') + '</button></div>'
          + '<label class="dv-drop" id="dvDrop"><input type="file" multiple accept=".pdf,application/pdf,image/*,.txt,.md,text/plain" hidden><span class="dv-drop-i" aria-hidden="true">' + ICON.clip + '</span>'
          + '<span><b>Add lesson slides or notes</b><br>PDF, pictures or text. LastMind reads them and sets the derivation up from your lesson.</span></label>'
          + fileChips()
          + (dv().folders.length ? folderSelect(o.folder || '') : '') + '</form>'
          + '<p class="dv-how">LastMind sets out the purpose, the goal and a setting. The route is yours.</p><p class="dv-how">Type or write by hand anywhere on the page. LastMind talks in the chat beside it.</p>'
          + (problem ? '<p class="dv-problem" role="alert">' + problem + '</p>' : '') + '</div>';
        var inp = main.querySelector('#dvTopic'); if (!waiting) inp.focus();
        main.querySelector('#dvWant').addEventListener('submit', function (e) { e.preventDefault(); var sel = main.querySelector('[data-act="folder"]'); start(inp.value.trim(), sel ? sel.value : ''); });
        dropZone(main.querySelector('#dvDrop'), function () { paintPage(); });
        paintChat();
        return;
      }
      main.innerHTML = '<div class="dv-paper"><header class="dv-head"><p class="dv-kicker">Deriving</p><h2>' + esc(p.title) + '</h2>'
        + '<div class="dv-head-row">' + stages(p) + '<div class="dv-head-act">' + folderSelect(p.folder) + (deps.exportNotes ? '<button type="button" class="dv-del dv-export" data-act="export">' + (p.notesPage ? 'Update in Notes' : 'Export to Notes') + '</button>' : '') + '<button type="button" class="dv-del" data-act="delete">Delete</button></div></div></header>'
        + '<div class="dv-tools" role="group" aria-label="Write with">' + ['type', 'pen', 'eraser'].map(function (t) { return '<button type="button" class="dv-tool" data-tool="' + t + '" aria-pressed="' + (tool === t) + '">' + TOOL_ICON[t] + '<span>' + { type: 'Type', pen: 'Pen', eraser: 'Eraser' }[t] + '</span></button>'; }).join('')
        + '<button type="button" class="dv-tool" data-tool="undo" title="Undo the last pen stroke">' + TOOL_ICON.undo + '<span>Undo</span></button></div>'
        + '<div class="dv-sheet" id="dvSheet" data-tool="' + tool + '"><div class="dv-blocks" id="dvBlocks"></div><svg class="dv-pen" id="dvPen" aria-hidden="true"></svg></div>'
        + (problem ? '<p class="dv-problem" role="alert">' + problem + '</p>' : '') + '</div>'
        ;
      var box = main.querySelector('#dvBlocks');
      p.blocks.forEach(function (b) { box.appendChild(b.who === 'me' ? workNode(p, b) : lmNode(b)); });
      place(p);
      penLayer(p);
      paintChat();
    }
    // ---------------- the sheet is free: everything sits where it was put. LastMind's new writing goes under everything on the page;
    // the student clicks anywhere to write there, and drags a box by its handle to move it.
    var GAP = 24;
    function place(p) {
      var box = main.querySelector('#dvBlocks'); if (!box) return;
      var W = box.clientWidth, bottom = 0, moved = false;
      p.blocks.forEach(function (b) {
        var n = box.querySelector('[data-id="' + b.id + '"]'); if (!n) return;
        // a block with no place yet goes under everything above it, their pen writing included (placed after the notes have grown their boxes)
        if (typeof b.y !== 'number') { (p.ink || []).forEach(function (st) { for (var i = 1; i < st.length; i += 2) bottom = Math.max(bottom, st[i]); }); b.x = 0; b.y = bottom ? bottom + GAP + 8 : 0; moved = true; }
        n.style.left = b.x + 'px'; n.style.top = b.y + 'px';
        n.style.width = (b.who === 'me' ? Math.max(160, Math.min(b.w || 560, W - b.x)) : Math.max(200, W - b.x)) + 'px';
        bottom = Math.max(bottom, b.y + n.offsetHeight);
      });
      var hint = box.querySelector('.dv-hint');
      var last = p.blocks[p.blocks.length - 1];
      if (!p.done && last && last.who !== 'me') {
        if (!hint) { hint = document.createElement('p'); hint.className = 'dv-hint'; hint.textContent = 'Click anywhere on the page to write. Pick Pen to write by hand.'; box.appendChild(hint); }
        hint.style.top = (bottom + GAP) + 'px';
      } else if (hint) hint.remove();
      box.style.height = (bottom + 420) + 'px';
      if (moved) { var pg = pageOf(p.id); if (pg) deps.save(); }
    }
    // a new box to write in, where they clicked
    function addWork(p, x, y) {
      var box = main.querySelector('#dvBlocks'), W = box.clientWidth;
      var b = { id: bid(), who: 'me', kind: 'work', html: '', notes: [], x: Math.max(0, Math.min(Math.round(x), W - 180)), y: Math.max(0, Math.round(y - 14)), w: Math.min(560, Math.max(180, W - Math.round(x))) };
      var pg = pageOf(p.id); if (!pg) return; pg.blocks.push(b);
      box.appendChild(workNode(pg, b)); place(pg);
      var ed = editors[b.id]; if (ed) ed.focus();
    }
    main.addEventListener('pointerdown', function (e) {
      if (tool !== 'type') return;
      var box = main.querySelector('#dvBlocks'), p = cur();
      if (!box || !p || p.done) return;
      if (e.target !== box && !e.target.classList.contains('dv-hint')) return;
      e.preventDefault();
      var r = box.getBoundingClientRect(); addWork(p, e.clientX - r.left, e.clientY - r.top);
    });
    // moving a box by its handle
    main.addEventListener('pointerdown', function (e) {
      var grip = e.target.closest('.dv-grip'); if (!grip) return;
      var n = grip.closest('.dv-work'), p = cur(); if (!n || !p) return;
      var b = blockOf(p.id, n.dataset.id); if (!b) return;
      e.preventDefault(); grip.setPointerCapture(e.pointerId);
      var sx = e.clientX, sy = e.clientY, bx = b.x, by = b.y;
      var move = function (ev) { b.x = Math.max(0, Math.round(bx + ev.clientX - sx)); b.y = Math.max(0, Math.round(by + ev.clientY - sy)); n.style.left = b.x + 'px'; n.style.top = b.y + 'px'; };
      var up = function () { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); var pg = pageOf(p.id); if (pg) { pg.at = Date.now(); deps.save(); place(pg); } };
      grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up);
    });
    // ---------------- writing with the mouse, a finger or a pen, anywhere on the sheet
    var tool = 'type', penRO = null;
    function penLayer(p) {
      var sheet = main.querySelector('#dvSheet'), svg = main.querySelector('#dvPen'), live = null;
      if (!Array.isArray(p.ink)) p.ink = [];
      var size = function () { svg.setAttribute('width', sheet.scrollWidth); svg.setAttribute('height', sheet.scrollHeight); };
      var paint = function () { var pg = pageOf(p.id) || p; svg.innerHTML = (pg.ink || []).map(function (st) { return '<path class="dv-ink" d="' + strokeD(st) + '"/>'; }).join('') + (live ? '<path class="dv-ink" d="' + strokeD(live) + '"/>' : ''); };
      var at = function (e) { var r = sheet.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10]; };
      var keep = function () { var pg = pageOf(p.id); if (pg) { pg.at = Date.now(); deps.save(); } };
      var erase = function (q) {
        var pg = pageOf(p.id); if (!pg || !pg.ink) return;
        var before = pg.ink.length;
        pg.ink = pg.ink.filter(function (st) { for (var i = 0; i + 1 < st.length; i += 2) if (Math.abs(st[i] - q[0]) < 9 && Math.abs(st[i + 1] - q[1]) < 9) return false; return true; });
        if (pg.ink.length !== before) { keep(); paint(); }
      };
      svg.addEventListener('pointerdown', function (e) {
        if (tool === 'type') return;
        e.preventDefault(); svg.setPointerCapture(e.pointerId);
        if (tool === 'eraser') { live = null; svg.dataset.erasing = '1'; erase(at(e)); return; }
        live = at(e); paint();
      });
      svg.addEventListener('pointermove', function (e) {
        if (svg.dataset.erasing === '1') { erase(at(e)); return; }
        if (!live) return; var q = at(e), lx = live[live.length - 2], ly = live[live.length - 1];
        if (Math.abs(q[0] - lx) + Math.abs(q[1] - ly) < 1.5) return; live.push(q[0], q[1]); paint();
      });
      var end = function () {
        svg.dataset.erasing = '';
        if (!live) return; var pg = pageOf(p.id);
        if (pg && live.length >= 2) { if (live.length === 2) live.push(live[0] + 0.6, live[1] + 0.6); if (!Array.isArray(pg.ink)) pg.ink = []; pg.ink.push(live); keep(); }
        live = null; paint();
      };
      svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
      if (penRO) penRO.disconnect();
      var lastW = sheet.clientWidth; penRO = new ResizeObserver(function () { if (sheet.clientWidth !== lastW) { lastW = sheet.clientWidth; var pg = pageOf(p.id); if (pg) place(pg); } size(); }); penRO.observe(sheet);
      size(); paint();
    }
    main.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tool]'); if (!t) return;
      var p = cur(); if (!p) return;
      if (t.dataset.tool === 'undo') { var pg = pageOf(p.id); if (pg && pg.ink && pg.ink.length) { pg.ink.pop(); pg.at = Date.now(); deps.save(); penLayer(pg); } return; }
      tool = t.dataset.tool;
      main.querySelectorAll('.dv-tool[aria-pressed]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tool === tool)); });
      var sh = main.querySelector('#dvSheet'); if (sh) sh.dataset.tool = tool;
    });
    // the pen writing beside each piece of their work, as a picture for LastMind: strokes go with the work block they are nearest to
    function inkPictures(p) {
      var sheet = main.querySelector('#dvSheet'); if (!sheet || !p.ink || !p.ink.length) return Promise.resolve([]);
      var top = sheet.getBoundingClientRect().top;
      var works = Array.prototype.map.call(sheet.querySelectorAll('.dv-work'), function (n) { var r = n.getBoundingClientRect(); return { id: n.dataset.block, y0: r.top - top, y1: r.bottom - top }; });
      var near = function (y) { var best = null, d = Infinity; works.forEach(function (w) { var dd = y < w.y0 ? w.y0 - y : y > w.y1 ? y - w.y1 : 0; if (dd < d) { d = dd; best = w; } }); return best; };
      var groups = {};
      p.ink.forEach(function (st) { var ys = st.filter(function (_, i) { return i % 2; }), w = near((Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2); if (w) (groups[w.id] = groups[w.id] || []).push(st); });
      var W = sheet.clientWidth;
      return Promise.all(Object.keys(groups).slice(-4).map(function (id) {
        var sts = groups[id], ys = [], node = sheet.querySelector('.dv-work[data-block="' + id + '"]');
        sts.forEach(function (st) { st.forEach(function (v, i) { if (i % 2) ys.push(v); }); });
        var y0 = Math.max(0, Math.min.apply(null, ys) - 20), y1 = Math.max.apply(null, ys) + 20, h = Math.min(1400, y1 - y0);
        var c = document.createElement('canvas'), k = Math.min(1.5, 1600 / Math.max(W, 1)); c.width = Math.round(W * k); c.height = Math.round(h * k);
        var g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, W, h);
        // their typed lines in this stretch of the page, in grey, so the picture shows where the writing sits
        if (node) { var nr = node.getBoundingClientRect(), sr = sheet.getBoundingClientRect(); g.fillStyle = '#9a9a9a'; g.font = '16px Times New Roman'; htmlText((blockOf(p.id, id) || {}).html).split('\n').forEach(function (ln, i) { var y = nr.top - sr.top + 24 + i * 32 - y0; if (y > 0 && y < h) g.fillText(ln.slice(0, 120), 4, y); }); }
        g.translate(0, -y0); g.strokeStyle = '#1f4fd1'; g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round';
        sts.forEach(function (st) { g.stroke(new Path2D(strokeD(st))); });
        return { block: id, data: c.toDataURL('image/png').split(',')[1] };
      }));
    }
    function lmNode(b) {
      var n = document.createElement('div');
      n.className = 'dv-lm is-' + b.kind; n.dataset.id = b.id;
      n.innerHTML = '<span class="dv-lm-l">' + (LABEL[b.kind] || 'LastMind') + '</span>' + lines(b.text);
      return n;
    }
    function workNode(p, b) {
      var n = document.createElement('div');
      n.className = 'dv-work'; n.dataset.block = b.id; n.dataset.id = b.id;
      n.innerHTML = '<span class="dv-grip" title="Drag to move" aria-label="Drag to move">⠿</span><button type="button" class="dv-x" data-act="remove" aria-label="Delete this box" title="Delete this box">×</button>'
        + '<div class="dv-ed"></div><div class="dv-sk-host"></div>'
        + '<div class="dv-notes">' + (b.notes || []).map(noteHtml).join('') + '</div>';
      var ed = deps.makeEditor(' ', { hideShortcutHint: true });
      n.querySelector('.dv-ed').appendChild(ed.container);
      if (ed.setWritingMode) ed.setWritingMode(true);
      ed.setHtml(b.html || '');
      ed.onChange(function () { var pg = pageOf(p.id), bb = blockOf(p.id, b.id); if (!bb) return; bb.html = ed.getHtml(); pg.at = Date.now(); deps.save(); place(pg); });
      // a box left empty goes when they click away from it
      n.addEventListener('focusout', function () {
        setTimeout(function () {
          if (!n.isConnected || n.contains(document.activeElement)) return;
          var pg = pageOf(p.id), bb = blockOf(p.id, b.id);
          if (!pg || !bb || htmlText(bb.html) || (bb.notes && bb.notes.length) || (bb.sketch && bb.sketch.strokes.length)) return;
          pg.blocks = pg.blocks.filter(function (x) { return x.id !== b.id; }); n.remove(); deps.save(); place(pg);
        }, 150);
      });
      editors[b.id] = ed;
      if (b.sketch) sketchNode(n.querySelector('.dv-sk-host'), p, b);
      return n;
    }
    function sketchNode(hostEl, p, b) {
      var sk = b.sketch;
      hostEl.innerHTML = '<div class="dv-sk"><svg viewBox="0 0 ' + SKETCH_W + ' ' + SKETCH_H + '" class="dv-sk-svg" aria-label="Your sketch: draw with the mouse, a finger or a pen"></svg>'
        + '<div class="dv-sk-tools"><button type="button" class="dv-mini" data-sk="axes" aria-pressed="' + !!sk.axes + '">Axes</button><button type="button" class="dv-mini" data-sk="undo">Undo</button><button type="button" class="dv-mini" data-sk="clear">Clear</button><button type="button" class="dv-mini" data-sk="remove">Remove sketch</button></div></div>';
      var svg = hostEl.querySelector('svg'), live = null;
      var paint = function () { svg.innerHTML = (sk.axes ? axesSvg : '') + sk.strokes.map(function (st) { return '<path class="dv-ink" d="' + strokeD(st) + '"/>'; }).join('') + (live ? '<path class="dv-ink" d="' + strokeD(live) + '"/>' : ''); };
      var at = function (e) { var r = svg.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * SKETCH_W * 10) / 10, Math.round((e.clientY - r.top) / r.height * SKETCH_H * 10) / 10]; };
      var keep = function () { var pg = pageOf(p.id), bb = blockOf(p.id, b.id); if (!bb) return; if (bb.sketch !== undefined || sk) bb.sketch = sk; pg.at = Date.now(); deps.save(); };
      svg.addEventListener('pointerdown', function (e) { e.preventDefault(); svg.setPointerCapture(e.pointerId); live = at(e); paint(); });
      svg.addEventListener('pointermove', function (e) { if (!live) return; var q = at(e); var lx = live[live.length - 2], ly = live[live.length - 1]; if (Math.abs(q[0] - lx) + Math.abs(q[1] - ly) < 1.5) return; live.push(q[0], q[1]); paint(); });
      var end = function () { if (!live) return; if (live.length >= 4) { sk.strokes.push(live); keep(); } live = null; paint(); };
      svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
      hostEl.querySelector('.dv-sk-tools').addEventListener('click', function (e) {
        var t = e.target.closest('[data-sk]'); if (!t) return;
        if (t.dataset.sk === 'axes') { sk.axes = !sk.axes; t.setAttribute('aria-pressed', String(sk.axes)); }
        if (t.dataset.sk === 'undo') sk.strokes.pop();
        if (t.dataset.sk === 'clear') sk.strokes = [];
        if (t.dataset.sk === 'remove') { var bb = blockOf(p.id, b.id); if (bb) delete bb.sketch; var pg = pageOf(p.id); if (pg) pg.at = Date.now(); deps.save(); paintPage(); return; }
        keep(); paint();
      });
      paint();
    }
    main.addEventListener('click', function (e) {
      var p = cur(), t = e.target.closest('[data-act]'); if (!t || !p) return;
      if (t.dataset.act === 'export') exportPage(p, t);
      if (t.dataset.act === 'remove') { var w = e.target.closest('.dv-work'); if (w) { p.blocks = p.blocks.filter(function (x) { return x.id !== w.dataset.id; }); p.at = Date.now(); deps.save(); paintPage(); } }
      if (t.dataset.act === 'delete') {
        if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Delete this page?'; t.classList.add('is-sure'); setTimeout(function () { if (t.isConnected) { t.dataset.sure = ''; t.textContent = 'Delete'; t.classList.remove('is-sure'); } }, 3500); return; }
        dv().pages = dv().pages.filter(function (x) { return x.id !== p.id; }); dv().open = ''; deps.save(); paintTree(); paintPage();
      }
    });
    main.addEventListener('change', function (e) {
      if (!e.target.matches('[data-act="folder"]')) return;
      var p = cur(); if (p) { p.folder = e.target.value; deps.save(); paintTree(); } else o.folder = e.target.value;
    });
    main.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && cur()) { e.preventDefault(); check(); } });

    // ---------------- export: the whole page goes to Notes as one page (exporting again updates that same page)
    async function exportPage(p, btn) {
      var row = function (h) { return '<div>' + h + '</div>'; };
      var blockHtml = function (b) {
        if (b.who !== 'me') return (LABEL[b.kind] ? row('<i>' + LABEL[b.kind] + '</i>') : '') + String(b.text || '').split(/\n+/).filter(function (x) { return x.trim(); }).map(function (x) { return row(deps.mathRich(x)); }).join('');
        return (b.html ? row(b.html) : '') + (b.notes || []).map(function (n) { return row('<i>LastMind: ' + esc(String(n.text).replace(/\n+/g, ' ')) + '</i>'); }).join('');
      };
      // laid out in Notes where it sits on this sheet, so the pen writing lands beside the work it belongs to
      var sheet = main.querySelector('#dvSheet'), nodes = sheet ? sheet.querySelectorAll('#dvBlocks > [data-id]') : [], W = sheet ? sheet.clientWidth : 760;
      var out = [{ type: 'text', x: 0, y: 0, w: Math.min(760, W), html: '<div><b>' + esc(p.title) + '</b></div>' }], shift = 40;
      p.blocks.forEach(function (b, i) {
        var h = blockHtml(b); if (!h) return;
        out.push({ type: 'text', x: b.x || 0, y: (typeof b.y === 'number' ? b.y : nodes[i] ? nodes[i].offsetTop : i * 120) + shift, w: Math.min(760, nodes[i] ? nodes[i].offsetWidth : W), html: h });
      });
      penClusters(p).forEach(function (c) { out.push({ type: 'image', x: c.x, y: c.y + shift, w: c.w, url: c.url }); });
      btn.disabled = true; btn.textContent = 'Exporting…';
      try {
        var res = await deps.exportNotes({ title: p.title, pageId: p.notesPage || '', blocks: out });
        var pg = pageOf(p.id); if (pg && res && res.id) { pg.notesPage = res.id; deps.save(); }
        btn.textContent = res && res.updated ? 'Updated in Notes' : 'In your Notes';
      } catch (err) { btn.textContent = 'Could not export'; }
      setTimeout(function () { if (btn.isConnected) { btn.disabled = false; btn.textContent = 'Update in Notes'; } }, 2500);
    }
    // the pen writing as pictures: strokes close together make one picture, drawn in white for the Notes page's green
    function penClusters(p) {
      var ink = (p.ink || []).map(function (st) {
        var xs = st.filter(function (_, i) { return !(i % 2); }), ys = st.filter(function (_, i) { return i % 2; });
        return { st: st, x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) };
      }).sort(function (a, b) { return a.y0 - b.y0; });
      var groups = [];
      ink.forEach(function (s) { var g = groups[groups.length - 1]; if (g && s.y0 <= g.y1 + 48) { g.list.push(s); g.x0 = Math.min(g.x0, s.x0); g.x1 = Math.max(g.x1, s.x1); g.y1 = Math.max(g.y1, s.y1); } else groups.push({ list: [s], x0: s.x0, x1: s.x1, y0: s.y0, y1: s.y1 }); });
      return groups.map(function (g) {
        var pad = 8, x = Math.max(0, g.x0 - pad), y = Math.max(0, g.y0 - pad), w = Math.max(24, g.x1 - x + pad), h = Math.max(24, g.y1 - y + pad), k = 2;
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var gc = c.getContext('2d'); gc.scale(k, k); gc.translate(-x, -y); gc.strokeStyle = '#ffffff'; gc.lineWidth = 2.4; gc.lineCap = gc.lineJoin = 'round';
        g.list.forEach(function (s) { gc.stroke(new Path2D(strokeD(s.st))); });
        return { x: Math.round(x), y: Math.round(y), w: Math.round(w), url: c.toDataURL('image/png') };
      });
    }

    // ---------------- talking to LastMind
    async function call(body) {
      var s = await deps.supabase.auth.getSession(), session = s && s.data && s.data.session;
      if (!session || session.user.is_anonymous) { var err = new Error('signed out'); err.code = 401; throw err; }
      var resp = await fetch(deps.backend + '/tutor/derive', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) });
      var out = await resp.json().catch(function () { return {}; });
      if (!resp.ok) { var e2 = new Error(out.error || 'failed'); e2.code = out.code === 'LOCK_LIMIT_REACHED' ? 402 : resp.status; throw e2; }
      return out;
    }
    var why = function (err) {
      return err.code === 401 ? 'Log in or sign up to use the derivation box.' : err.code === 402 ? 'You have used this month’s LM tokens.' : err.code === 429 ? 'That was a lot at once. Wait a minute, then try again.' : 'LastMind could not answer just now. Try again.';
    };
    var level = function () { return deps.level ? deps.level(store) : (store.level || ''); };
    async function start(topic, folder) {
      if ((!topic && !files.length) || waiting) return;
      var chatLog = [];
      waiting = files.length ? 'read' : 'start'; problem = ''; paintPage();
      try {
        var source = null;
        if (files.length) {
          chatLog.push({ who: 'me', text: topic ? 'I want to derive ' + topic : 'I want to derive what this lesson teaches', files: files.map(function (f) { return f.name; }), at: Date.now() });
          var read = await call({ action: 'source', files: files.map(sendable) });
          source = { names: read.names || files.map(function (f) { return f.name; }), text: read.digest };
          chatLog.push({ who: 'lm', kind: 'source', text: 'Read ' + source.names.join(', ') + (read.topic ? '\n→ ' + read.topic : ''), tokens: read.tokens, at: Date.now() });
          if (!topic) topic = read.topic || 'the lesson';
          files = [];
        } else chatLog.push({ who: 'me', text: 'I want to derive ' + topic, at: Date.now() });
        waiting = 'start'; paintPage();
        var out = await call({ action: 'start', topic: topic, level: level(), source: source ? source.text : '' });
        var setup = [out.purpose ? 'What it is for\n' + out.purpose : '', out.goal ? 'The goal\n' + out.goal : '', out.setting ? 'The setting\n' + out.setting : ''].filter(Boolean).join('\n\n');
        chatLog.push({ who: 'lm', kind: 'setup', text: setup, tokens: out.tokens, at: Date.now() });
        var p = { id: rid('dp-'), folder: folder || '', title: out.title || topic, topic: topic, plan: out.plan, step: 0, done: false, at: Date.now(), blocks: [], goal: out.goal || '', chat: chatLog };
        if (source) p.source = source;
        dv().pages.unshift(p); dv().open = p.id; save();
        waiting = false; root.querySelector('#dvPages').open = false; paintTree(); paintPage();
      } catch (err) { waiting = false; problem = why(err); paintPage(); }
    }
    function below(p) {
      var box = main.querySelector('#dvBlocks'), bottom = 0;
      p.blocks.forEach(function (b) { var n = box && box.querySelector('[data-id="' + b.id + '"]'); if (n && typeof b.y === 'number') bottom = Math.max(bottom, b.y + n.offsetHeight); });
      (p.ink || []).forEach(function (st) { for (var i = 1; i < st.length; i += 2) bottom = Math.max(bottom, st[i]); });
      return bottom;
    }
    // the page as LastMind reads it, with pictures of the pen writing
    async function pageBody(p) {
      return { topic: p.topic, level: level(), plan: p.plan, step: p.step, goal: goalOf(p), source: p.source ? p.source.text : '',
        chat: (p.chat || []).slice(-16).map(function (m) { return { who: m.who, text: chatText(m) }; }),
        blocks: p.blocks.map(function (b) { return b.who === 'me' ? { id: b.id, who: 'me', text: htmlText(b.html) } : { id: b.id, who: 'lm', kind: b.kind, text: b.text }; }),
        pages: pagePictures() };
    }
    // the whole page as the student sees it, top to bottom, in sharp slices: typed text, pen writing and sketches all where they are,
    // so LastMind reads handwriting in context (an exponent beside its letter, a curve beside the words that name it)
    function pagePictures() {
      var sheet = main.querySelector('#dvSheet'), p = cur(); if (!sheet || !p) return [];
      var sr = sheet.getBoundingClientRect(), W = Math.max(320, sheet.clientWidth), H = 0;
      var items = [];
      sheet.querySelectorAll('#dvBlocks > [data-id]').forEach(function (n) {
        var r = n.getBoundingClientRect(), x = r.left - sr.left, y = r.top - sr.top;
        H = Math.max(H, y + r.height);
        var ed = n.querySelector('.math-shortcut-editor');
        if (n.classList.contains('dv-work')) {
          var er = ed ? ed.getBoundingClientRect() : r;
          items.push({ kind: 'text', x: er.left - sr.left, y: er.top - sr.top, w: Math.max(120, er.width), text: workText(ed) });
          n.querySelectorAll('.dv-sk-svg').forEach(function (svg) {
            var b = blockOf(p.id, n.dataset.id); if (!b || !b.sketch) return;
            var q = svg.getBoundingClientRect(); items.push({ kind: 'sketch', x: q.left - sr.left, y: q.top - sr.top, w: q.width, h: q.height, sk: b.sketch });
          });
        } else items.push({ kind: 'lm', x: x, y: y, w: Math.max(120, r.width), text: n.innerText });
      });
      (p.ink || []).forEach(function (st) { for (var i = 1; i < st.length; i += 2) H = Math.max(H, st[i]); });
      H = Math.ceil(H + 24);
      if (H < 40) return [];
      var k = Math.min(1.6, 1500 / W), TILE = 1000, out = [];
      for (var top = 0; top < H; top += TILE - 80) {
        var h = Math.min(TILE, H - top);
        var c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(h * k);
        var g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, W, h); g.translate(0, -top);
        items.forEach(function (it) {
          if (it.y > top + h || (it.y + (it.h || 4000)) < top) return;
          if (it.kind === 'sketch') {
            g.save(); g.translate(it.x, it.y); g.scale(it.w / SKETCH_W, it.h / SKETCH_H); g.lineCap = g.lineJoin = 'round';
            if (it.sk.axes) { g.strokeStyle = '#9a9a9a'; g.lineWidth = 1.6; g.stroke(new Path2D('M40,250H385M40,250V15M380,245l6,5-6,5M35,20l5,-6,5,6')); }
            g.strokeStyle = '#1f4fd1'; g.lineWidth = 2.4; (it.sk.strokes || []).forEach(function (st) { g.stroke(new Path2D(strokeD(st))); });
            g.restore(); return;
          }
          var size = it.kind === 'lm' ? 15 : 18, lh = it.kind === 'lm' ? 22 : 32;
          g.font = (it.kind === 'lm' ? 'italic ' : '') + size + 'px "Times New Roman", Times, serif'; g.fillStyle = it.kind === 'lm' ? '#8a8a8a' : '#111';
          var y = it.y + (it.kind === 'lm' ? 16 : 23);
          String(it.text || '').split(/\n/).forEach(function (para) {
            var words = para.split(' '), ln = '';
            words.forEach(function (wd) { var t = ln ? ln + ' ' + wd : wd; if (g.measureText(t).width > it.w && ln) { g.fillText(ln, it.x, y); y += lh; ln = wd; } else ln = t; });
            g.fillText(ln, it.x, y); y += lh;
          });
        });
        g.strokeStyle = '#1f4fd1'; g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round';
        (p.ink || []).forEach(function (st) { g.stroke(new Path2D(strokeD(st))); });
        out.push(c.toDataURL('image/png').split(',')[1]);
        if (top + TILE >= H) break;
      }
      return out.slice(-6);
    }
    var chatText = function (m) {
      if (m.items && m.items.length) return m.items.map(function (n) { return (n.kind === 'right' ? '✓ ' : n.kind === 'fix' ? '✗ ' : n.kind === 'answer' ? 'Answer: ' : '→ ') + (n.quote ? '"' + n.quote + '" ' : '') + (n.text || ''); }).join('\n');
      return m.text || '';
    };
    var goalOf = function (p) { if (p.goal) return p.goal; var g = p.blocks.filter(function (b) { return b.kind === 'goal'; })[0]; return g ? g.text : ''; };
    var push = function (p, m) { var pg = pageOf(p.id) || p; if (!Array.isArray(pg.chat)) pg.chat = []; m.at = Date.now(); pg.chat.push(m); pg.at = Date.now(); save(); };
    async function check() {
      var p = cur(); if (!p || chatBusy || p.done) return;
      push(p, { who: 'me', kind: 'check', text: 'Check my page' });
      chatBusy = 'Reading your page…'; chatProblem = ''; paintChat();
      try {
        var body = await pageBody(p); body.action = 'check';
        var out = await call(body);
        var pg = pageOf(p.id) || p;
        var items = (out.items || []).map(function (n) { return { kind: n.kind, quote: n.quote || '', text: n.text || '', block: n.block || '' }; });
        if (items.length) push(pg, { who: 'lm', kind: 'check', items: items, text: '', tokens: out.tokens });
        else push(pg, { who: 'lm', kind: 'reply', text: out.nudge || 'Nothing to add yet.', tokens: out.tokens });
        if (typeof out.reached === 'number') pg.step = Math.max(pg.step, Math.min(pg.plan.length, out.reached));
        if (out.named) push(pg, { who: 'lm', kind: 'named', text: out.named });
        if (out.done) { pg.done = true; pg.step = pg.plan.length; if (out.summary) push(pg, { who: 'lm', kind: 'summary', text: out.summary }); }
        chatBusy = ''; save(); paintTree(); paintHead(pg); paintChat(true);
      } catch (err) { chatBusy = ''; chatProblem = why(err); paintChat(); }
    }
    async function ask(text) {
      var p = cur(); if (!p || chatBusy) return;
      text = String(text || '').trim();
      if (!text && !files.length) return;
      var sent = files.slice(); files = [];
      push(p, { who: 'me', text: text, files: sent.length ? sent.map(function (f) { return f.name; }) : undefined });
      chatBusy = sent.length ? 'Reading ' + sent.map(function (f) { return f.name; }).join(', ') + '…' : 'Thinking…'; chatProblem = ''; paintChat(true);
      try {
        var pg = pageOf(p.id) || p;
        if (sent.length) {
          var read = await call({ action: 'source', files: sent.map(sendable) });
          var had = pg.source ? pg.source.text + '\n\n' : '';
          pg.source = { names: ((pg.source && pg.source.names) || []).concat(read.names || []).slice(-10), text: (had + read.digest).slice(-16000) };
          push(pg, { who: 'lm', kind: 'source', text: 'Read ' + (read.names || []).join(', ') + (read.topic ? '\n→ ' + read.topic : ''), tokens: read.tokens });
        }
        if (text) {
          chatBusy = 'Thinking…'; paintChat(true);
          var body = await pageBody(pg); body.action = 'ask'; body.message = text; body.chat = body.chat.slice(0, -1);
          var out = await call(body);
          push(pg, { who: 'lm', kind: 'reply', text: out.reply, tokens: out.tokens });
        }
        chatBusy = ''; paintChat(true);
      } catch (err) { chatBusy = ''; chatProblem = why(err); paintChat(); }
    }

    // ---------------- the chat beside the page
    function paintHead(p) { var h = main.querySelector('.dv-plan'); if (h) h.outerHTML = stages(p); }
    function paintChat(toEnd) {
      if (!dv()) { chat.innerHTML = ''; return; }
      var p = cur();
      if (!p) { chat.innerHTML = '<div class="dv-chat-empty"><p>LastMind talks here, beside your page.</p><p>Say what you want to derive, or add your lesson slides, and it sets out the purpose, the goal and a setting. Then the page is yours.</p></div>'; return; }
      var total = (p.chat || []).reduce(function (n, m) { return n + (Number(m.tokens) || 0); }, 0);
      var draft = chat.querySelector('#dvSay'), keep = draft ? draft.value : '';
      var goal = goalOf(p);
      chat.innerHTML = '<div class="dv-chat-head"><span>LastMind</span>' + (total ? '<small title="LM tokens this page has used">' + total.toLocaleString('en-GB') + ' LM tokens on this page</small>' : '') + '</div>'
        + (goal ? '<div class="dv-goal"><span>The goal</span>' + lines(goal) + '</div>' : '')
        + '<div class="dv-msgs" id="dvMsgs" aria-live="polite">' + (p.chat || []).map(msgHtml).join('')
        + (chatBusy ? '<div class="dv-msg is-lm is-busy"><span class="dv-spin" aria-hidden="true"></span> ' + esc(chatBusy) + '</div>' : '')
        + (chatProblem ? '<p class="dv-problem" role="alert">' + chatProblem + '</p>' : '') + '</div>'
        + (p.done ? '' : '<button type="button" class="dv-checkpage" data-chat="check"' + (chatBusy ? ' disabled' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Check my page</button>')
        + fileChips()
        + '<form class="dv-say" id="dvSayF"><label class="dv-attach" title="Add slides or notes (PDF, pictures, text)" aria-label="Add slides or notes"><input type="file" multiple accept=".pdf,application/pdf,image/*,.txt,.md,text/plain" hidden>' + ICON.clip + '</label>'
        + '<textarea id="dvSay" rows="1" placeholder="Ask LastMind…" aria-label="Ask LastMind"></textarea><button type="submit" aria-label="Send"' + (chatBusy ? ' disabled' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button></form>';
      var ta = chat.querySelector('#dvSay'); ta.value = keep;
      var grow = function () { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; }; grow();
      ta.addEventListener('input', grow);
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey) { e.preventDefault(); var v = ta.value; ta.value = ''; ask(v); } });
      chat.querySelector('#dvSayF').addEventListener('submit', function (e) { e.preventDefault(); var v = ta.value; ta.value = ''; ask(v); });
      dropZone(chat.querySelector('.dv-attach'), function () { paintChat(); });
      var msgs = chat.querySelector('#dvMsgs'); if (toEnd !== false) msgs.scrollTop = msgs.scrollHeight;
    }
    function msgHtml(m) {
      var tok = m.who === 'lm' && Number(m.tokens) > 0 ? '<small class="dv-tok">' + Number(m.tokens).toLocaleString('en-GB') + ' LM token' + (Number(m.tokens) === 1 ? '' : 's') + '</small>' : '';
      if (m.who === 'me') return '<div class="dv-msg is-me">' + (m.kind === 'check' ? '<span class="dv-me-check">✓ Check my page</span>' : lines(m.text)) + (m.files && m.files.length ? '<p class="dv-msg-files">' + m.files.map(esc).join(', ') + '</p>' : '') + '</div>';
      if (m.items) return '<div class="dv-msg is-lm">' + m.items.map(function (n) {
        var q = n.quote ? '<button type="button" class="dv-q" data-quote="' + esc(n.quote) + '" data-block="' + esc(n.block || '') + '" title="Show it on the page">“' + esc(n.quote) + '”</button>' : '';
        if (n.kind === 'right') return '<div class="dv-it is-right"><span class="dv-it-i" aria-label="right">✓</span>' + q + '</div>';
        return '<div class="dv-it is-' + esc(n.kind) + '"><span class="dv-it-i" aria-hidden="true">' + (n.kind === 'fix' ? '!' : n.kind === 'answer' ? '?' : '→') + '</span><div>' + q + lines(n.text) + '</div></div>';
      }).join('') + tok + '</div>';
      if (m.kind === 'setup') return '<div class="dv-msg is-lm is-setup">' + String(m.text || '').split(/\n\n/).map(function (part) { var i = part.indexOf('\n'); return i < 0 ? lines(part) : '<span class="dv-lab">' + esc(part.slice(0, i)) + '</span>' + lines(part.slice(i + 1)); }).join('') + tok + '</div>';
      return '<div class="dv-msg is-lm' + (m.kind ? ' is-' + esc(m.kind) : '') + '">' + (m.kind === 'named' ? '<span class="dv-lab">You derived</span>' : m.kind === 'summary' ? '<span class="dv-lab">What you built</span>' : '') + lines(m.text) + tok + '</div>';
    }
    chat.addEventListener('click', function (e) {
      if (e.target.closest('[data-chat="check"]')) { check(); return; }
      var x = e.target.closest('[data-unfile]'); if (x) { files.splice(Number(x.dataset.unfile), 1); cur() ? paintChat(false) : paintPage(); return; }
      var q = e.target.closest('.dv-q'); if (q) showOnPage(q.dataset.block, q.dataset.quote);
    });
    // the bit of the page a note is about: the block it names, or the one whose text holds the quote
    function showOnPage(id, quote) {
      var p = cur(); if (!p) return;
      var norm = function (t) { return String(t || '').toLowerCase().replace(/\s+/g, ' ').replace(/[“”"]/g, '').trim(); };
      var b = id && blockOf(p.id, id), qn = norm(quote).slice(0, 40);
      var hit = p.blocks.filter(function (x) { return x.who === 'me' && qn && norm(htmlText(x.html)).indexOf(qn) >= 0; })[0];
      var n = main.querySelector('[data-id="' + ((hit || b || {}).id || '') + '"]');
      if (!n) return;
      root.classList.remove('is-chat');
      n.scrollIntoView({ behavior: 'smooth', block: 'center' });
      n.classList.remove('is-flash'); void n.offsetWidth; n.classList.add('is-flash');
    }

    // ---------------- files: lesson slides and notes, read once by LastMind into a written account kept with the page
    function fileChips() {
      return files.length ? '<div class="dv-files">' + files.map(function (f, i) { return '<span class="dv-file">' + esc(f.name) + '<button type="button" data-unfile="' + i + '" aria-label="Remove ' + esc(f.name) + '">×</button></span>'; }).join('') + '</div>' : '';
    }
    var sendable = function (f) { return f.kind === 'text' ? { name: f.name, kind: 'text', text: f.text } : f.kind === 'pdf' ? { name: f.name, kind: 'pdf', data: f.data } : { name: f.name, kind: 'image', media: f.media, data: f.data }; };
    var readAs = function (f, how) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r[how](f); }); };
    var shrink = function (file) {
      return new Promise(function (ok, no) {
        var url = URL.createObjectURL(file), img = new Image();
        img.onload = function () {
          var k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.86).split(',')[1]);
        };
        img.onerror = function () { URL.revokeObjectURL(url); no(new Error('picture')); };
        img.src = url;
      });
    };
    async function addFiles(list, done) {
      var bad = [];
      for (var i = 0; i < list.length; i++) {
        var f = list[i], name = f.name || 'file';
        if (files.length >= 5) { bad.push('Five files at most at a time.'); break; }
        try {
          if (/^image\//.test(f.type) && !/svg/.test(f.type)) files.push({ name: name, kind: 'image', media: 'image/jpeg', data: await shrink(f) });
          else if (f.type === 'application/pdf' || /\.pdf$/i.test(name)) {
            if (f.size > 20 * 1024 * 1024) { bad.push(name + ' is over 20 MB: save a smaller part of it as a PDF.'); continue; }
            files.push({ name: name, kind: 'pdf', data: String(await readAs(f, 'readAsDataURL')).split(',')[1] });
          } else if (/^text\//.test(f.type) || /\.(txt|md|csv|tex)$/i.test(name)) files.push({ name: name, kind: 'text', text: String(await readAs(f, 'readAsText')).slice(0, 150000) });
          else if (/\.(pptx?|key|docx?)$/i.test(name)) bad.push(name + ' can’t be read yet. Save it as a PDF and add that.');
          else bad.push(name + ' isn’t a file LastMind can read. PDFs, pictures and text work.');
        } catch (e) { bad.push(name + ' couldn’t be opened.'); }
      }
      if (cur()) chatProblem = bad.join(' '); else problem = bad.join(' ');
      done();
    }
    function dropZone(el, done) {
      if (!el) return;
      var input = el.querySelector('input[type=file]');
      input.addEventListener('change', function () { var l = Array.prototype.slice.call(input.files || []); input.value = ''; if (l.length) addFiles(l, done); });
      el.addEventListener('dragover', function (e) { e.preventDefault(); el.classList.add('is-over'); });
      el.addEventListener('dragleave', function () { el.classList.remove('is-over'); });
      el.addEventListener('drop', function (e) { e.preventDefault(); el.classList.remove('is-over'); var l = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || []); if (l.length) addFiles(l, done); });
    }
  }

  window.LMDerive = { init: function (d) { deps = d; }, render: render, _workText: workText };
})();
