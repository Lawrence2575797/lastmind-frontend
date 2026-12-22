/* The starting test, one question at a time, worked a line at a time. The questions are the ones in maths/start.js, word for word, and they are marked the same way:
   only the answer counts, with a second go at what was missed. What is new is how it is set out: the code marks the next line to write, and when a line is a sum
   it can be set out in columns (adding and taking away, with the carries) or as a bus stop (dividing, with the remainders). Nothing is marked while working, so the
   test still shows what the student can do on their own.
   LMStartFlow.open(host, paper, { st, save, o, deps }): st is the saved state of the test, as papers.js keeps it; the end goes to LMLearner.finish. */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fr = function (a, b) { return '<span class="fr"><span>' + a + '</span><span>' + b + '</span></span>'; };
  // what the working starts from, where the question gives something to start from
  var SRC = {
    1: '4 + 2 × (−3)<sup>2</sup>', 2: '3.6 ÷ 0.04', 3: '2' + fr(1, 4) + ' − ' + fr(5, 6), 5: '4(<i>x</i> + 3) − 2(<i>x</i> − 5)', 6: '3(2<i>x</i> − 1) = 4<i>x</i> + 7'
  };
  var KEYS = [['^', 'x<sup>2</sup>', 'Power'], ['/', fr('a', 'b'), 'Fraction'], ['~', '√', 'Square root'], ['π', 'π', 'Pi'], ['ArrowRight', '→', 'Move out of the power, fraction or root']];
  var norm = function (s) { return String(s).replace(/[−–]/g, '-').replace(/\s+/g, ''); };

  // ---------- sums set out by code
  // a number as digits, with where its point goes: '12.5' → { d: [1,2,5], dp: 1 }
  function digits(s) { var p = String(s).split('.'); return { d: (p[0] + (p[1] || '')).split('').map(Number), dp: (p[1] || '').length }; }
  function pad(x, n, dp) { var d = x.d.slice(), z = dp - x.dp; while (z-- > 0) d.push(0); while (d.length < n) d.unshift(null); return d; }
  function cell(cls, max) { return '<input class="sf-d ' + cls + '" inputmode="numeric" maxlength="' + (max || 1) + '" autocomplete="off" autocorrect="off" aria-label="digit">'; }
  function tidy(a) { var s = a.map(function (x) { return x === '' || x == null ? '' : x; }).join(''); return s; }

  // kind: '+', '−', '÷'. Returns { el, result(), focus() }; result() is the line to write, or '' when nothing has been filled in
  function setOut(kind, aText, bText) {
    var A = digits(aText), B = digits(bText), root = document.createElement('div'), order = [], res, h;
    root.className = 'sf-grid';
    if (kind === '÷') {
      var n = A.d.length, q, r, pt = function (i) { return A.dp && i === n - A.dp ? '<i class="sf-pt">.</i>' : ''; };
      h = '<div class="sf-bus"><div class="sf-brow"><span class="sf-dv sf-gap">' + esc(bText) + '</span>';
      for (var i = 0; i < n; i++) h += '<span class="sf-bc">' + pt(i) + cell('sf-q') + '</span>';
      h += '</div><div class="sf-brow sf-bline"><span class="sf-dv">' + esc(bText) + '</span>';
      for (i = 0; i < n; i++) h += '<span class="sf-bc">' + pt(i) + '<span class="sf-dg">' + A.d[i] + '</span>' + cell('sf-r sf-sm') + '</span>';
      root.innerHTML = h + '</div></div><p class="sf-note">Write each answer above its digit. Write any remainder small, in front of the next digit.</p>';
      q = [].slice.call(root.querySelectorAll('.sf-q')); r = [].slice.call(root.querySelectorAll('.sf-r'));
      for (i = 0; i < n; i++) { order.push(q[i]); order.push(r[i]); }
      res = function () {
        var s = tidy(q.map(function (x) { return x.value; })); if (!s) return '';
        var left = r[n - 1].value, w = A.dp ? s.slice(0, n - A.dp) + '.' + s.slice(n - A.dp) : s;
        w = w.replace(/^0+(?=\d)/, '').replace(/^\./, '0.').replace(/\.$/, '');
        return aText + ' ÷ ' + bText + ' = ' + w + (left && left !== '0' ? ' remainder ' + left : '');
      };
    } else {
      var dp = Math.max(A.dp, B.dp), w = Math.max(A.d.length + (dp - A.dp), B.d.length + (dp - B.dp)), add = kind === '+', cols = add ? w + 1 : w, off = cols - w;
      var top = pad(A, w, dp), bot = pad(B, w, dp), cut = cols - dp, small = [], ans = [];
      var row = function (cls, f) { var s = '<div class="sf-row ' + cls + '">'; for (var c = 0; c < cols + 1; c++) s += (dp && c === cut + 1 ? '<i class="sf-pt">.</i>' : '') + f(c); return s + '</div>'; };
      // column 0 of each row holds the sign; the digits follow
      h = '<div class="sf-col">' + row('sf-top', function (c) { return c === 0 ? '<span class="sf-op"></span>' : cell('sf-sm sf-c' + (add ? '' : ' sf-c2'), add ? 1 : 2); });
      h += row('sf-num', function (c) { var d = c === 0 ? '' : top[c - 1 - off]; return '<span class="' + (c ? 'sf-dg' : 'sf-op') + '">' + (d == null ? '' : d) + '</span>'; });
      h += row('sf-num sf-bot', function (c) { var d = c === 0 ? '' : bot[c - 1 - off]; return c === 0 ? '<span class="sf-op">' + kind + '</span>' : '<span class="sf-dg">' + (d == null ? '' : d) + '</span>'; });
      h += row('sf-ans', function (c) { return c === 0 ? '<span class="sf-op"></span>' : cell('sf-a'); });
      root.innerHTML = h + '</div><p class="sf-note">' + (add ? 'Start on the right. Write any carry small, above the next column.' : 'Start on the right. If you change a number to take away from, write the new number above it.') + '</p>';
      small = [].slice.call(root.querySelectorAll('.sf-c')); ans = [].slice.call(root.querySelectorAll('.sf-a'));
      for (var c = cols - 1; c >= 0; c--) { if (add) { order.push(ans[c]); if (c) order.push(small[c - 1]); } else { order.push(small[c]); order.push(ans[c]); } }
      res = function () {
        var s = tidy(ans.map(function (x) { return x.value; })); if (!s) return '';
        var v = dp ? s.slice(0, s.length - dp) + '.' + s.slice(s.length - dp) : s;
        v = v.replace(/^0+(?=\d)/, '').replace(/^\./, '0.').replace(/\.$/, '');
        return aText + ' ' + kind + ' ' + bText + ' = ' + v;
      };
    }
    // typing a digit moves to the next place to write; backspace on an empty one goes back
    order.forEach(function (x, i) {
      x.addEventListener('input', function () { x.value = x.value.replace(/[^\d]/g, ''); if (x.value.length >= x.maxLength && order[i + 1]) order[i + 1].focus(); });
      x.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !x.value && order[i - 1]) { e.preventDefault(); order[i - 1].focus(); } else if (e.key === 'Enter') { e.preventDefault(); x.blur(); } });
      x.addEventListener('focus', function () { order.forEach(function (y) { y.classList.toggle('sf-now', y === x); }); });
    });
    return { el: root, result: res, focus: function () { if (order[0]) order[0].focus(); } };
  }
  // a line that is a sum set out in columns: 12 + 49, 305 − 78, 360 ÷ 4
  function sumOf(text) {
    var t = norm(text).replace(/×/g, '*'), m = /^(\d+(?:\.\d+)?)([+\-÷])(\d+(?:\.\d+)?)$/.exec(t);
    if (!m) return null;
    var a = m[1], k = m[2], b = m[3];
    if (a.length + b.length > 14) return null;
    if (k === '+') return { kind: '+', a: a, b: b };
    if (k === '-') return Number(a) >= Number(b) ? { kind: '−', a: a, b: b } : null;
    return /^\d+$/.test(b) && Number(b) >= 2 && Number(b) <= 12 ? { kind: '÷', a: a, b: b } : null;
  }

  // ---------- the test: the paper as it was, in order, with a box for the next line of working under each question
  function open(host, paper, c) {
    var st = c.st, o = c.o, deps = c.deps, K = window.LMCheckCore, flow = st.flow = st.flow || {};
    flow.lines = flow.lines || {}; flow.box = flow.box || {}; flow.fin = flow.fin || {};
    var save = function () { if (c.save) c.save(); };
    var byPart = {}; paper.questions.forEach(function (q) { byPart[q.part] = q; });
    var W = st.w = st.w || (host.clientWidth < 620 ? 440 : 820), T = function (t) { return window.LMCheck.text('`' + t + '`'); };

    // the paper's own pages, with the space and the answer box under each question swapped for somewhere to write
    var pages = new DOMParser().parseFromString('<body>' + paper.sheets.join('') + '</body>', 'text/html');
    pages.querySelectorAll('.q[data-q]').forEach(function (q) {
      var sp = q.querySelector('.space'), a = q.querySelector('.ans');
      if (a) a.remove();
      if (sp) { var w = pages.createElement('div'); w.className = 'sf-pw'; w.dataset.q = q.dataset.q; sp.replaceWith(w); }
    });
    var how = pages.querySelector('.st-how');
    if (how) how.innerHTML = '<li>10 questions, 1 mark each. No calculator.</li><li>Write your working one line at a time in the box under each question. Your last line is your answer.</li><li>If you don’t know how to do one, leave it blank. That helps your lessons start in the right place.</li>';
    host.innerHTML = '<section class="lx lx-lesson sf"><header class="lx-bar"><button type="button" class="create-back" data-back>← Map</button><div class="lx-way"><h1>Starting test</h1></div><span class="lx-where"></span></header>'
      + '<div class="pp-scroll"><div class="pp-scale"><div class="pp-doc pp-start' + (W < 820 ? ' pp-narrow' : '') + '">' + pages.body.innerHTML + '</div></div></div><div class="pp-end"></div></section>';
    host.querySelector('[data-back]').addEventListener('click', function () { save(); o.onBack(); });
    var scroll = host.querySelector('.pp-scroll'), scaleBox = host.querySelector('.pp-scale'), doc = host.querySelector('.pp-doc'), end = host.querySelector('.pp-end'), s = 1;
    function fit() {
      s = Math.max(0.35, Math.min(1, (scroll.clientWidth - 2) / W));
      doc.style.transform = 'scale(' + s + ')'; scaleBox.style.width = W * s + 'px'; scaleBox.style.height = doc.offsetHeight * s + 'px';
    }
    var blocks = {};

    function block(part) {
      var slot = doc.querySelector('.sf-pw[data-q="' + part + '"]'), lines = flow.lines[part] = flow.lines[part] || [], src = SRC[part], q = byPart[part], grid = null, shut = false;
      slot.innerHTML = '<div class="sf-ruled"></div><div class="sf-in"><div class="sf-flag">Next line of working</div><div class="sf-ed"></div><div class="sf-bar"><button type="button" class="sf-arrow" aria-label="Move on after a fraction or power" title="Move on after a fraction or power">→</button><button type="button" class="sf-add">Add line</button><button type="button" class="sf-back sf-fin">Finish</button><span class="sf-msg" role="status"></span></div></div><div class="sf-donebar"><span>✓ Finished</span><button type="button" class="sf-back sf-reopen">Reopen</button></div><div class="sf-badge"></div>';
      var ruled = slot.querySelector('.sf-ruled'), msg = slot.querySelector('.sf-msg');
      var ed = deps.makeEditor(' ', { hideShortcutHint: true, answer: true }), e = ed.container.querySelector('.math-shortcut-editor');
      e.classList.add('sf-field'); e.spellcheck = false; e.setAttribute('autocapitalize', 'off'); e.setAttribute('autocorrect', 'off'); e.setAttribute('role', 'textbox'); e.setAttribute('aria-label', 'Next line of working, question ' + part); e.setAttribute('enterkeyhint', 'done'); e.setAttribute('autocomplete', 'off');
      slot.querySelector('.sf-ed').appendChild(ed.container);
      if (flow.box[part]) ed.setHtml(flow.box[part]);
      ed.onChange(function () { flow.box[part] = ed.getHtml(); save(); });
      // phone keyboards send no key press for these, only the text: treat it as the key, so the maths box makes a fraction, power or root
      var within = false;
      slot.querySelector('.sf-ed').addEventListener('beforeinput', function (ev) {
        if (within || !ev.cancelable || ev.isComposing || ev.inputType !== 'insertText' || !/^[\/^~]$/.test(ev.data || '')) return;
        ev.preventDefault(); ev.stopPropagation();
        if (e.dispatchEvent(new KeyboardEvent('keydown', { key: ev.data, bubbles: true, cancelable: true }))) { within = true; document.execCommand('insertText', false, ev.data); within = false; }
      }, true);
      // gets out of a fraction, power or root to carry on writing after it
      var arrow = slot.querySelector('.sf-arrow');
      arrow.addEventListener('pointerdown', function (ev) { ev.preventDefault(); }); arrow.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
      arrow.addEventListener('click', function () { if (!e.contains(document.activeElement)) e.focus(); e.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); });
      var text = function (expr) { return window.LMCheck.read(e, expr); };
      function paint() {
        var h = '';
        lines.forEach(function (l, i) {
          h += '<div class="sf-l"><span>' + T(l.t) + '</span>' + (!shut && !flow.fin[part] && sumOf(l.t) && !l.set ? '<button type="button" class="sf-set" data-set="' + i + '">Set out in columns</button>' : '') + (!shut && !flow.fin[part] ? '<button type="button" class="sf-x" data-x="' + i + '" aria-label="Remove this line" title="Remove this line">×</button>' : '') + '</div>' + (l.setting ? '<div class="sf-slot" data-slot="' + i + '"></div>' : '');
        });
        ruled.innerHTML = h;
        ruled.querySelectorAll('[data-x]').forEach(function (b) { b.addEventListener('click', function () { var i = Number(b.dataset.x), l = lines[i]; if (grid && grid.i === i) grid = null; lines.splice(i, 1); if (l.grid && lines[i - 1]) lines[i - 1].set = false; save(); paint(); }); });
        ruled.querySelectorAll('[data-set]').forEach(function (b) { b.addEventListener('click', function () { openGrid(Number(b.dataset.set)); }); });
        if (grid) { var sl = ruled.querySelector('[data-slot="' + grid.i + '"]'); if (sl) sl.appendChild(grid.box); }
        slot.classList.toggle('sf-finished', !!flow.fin[part] && !shut);
        fit();
      }
      function add() {
        var t = text(false); if (!t) { msg.textContent = 'Write the next line first.'; return; }
        msg.textContent = ''; lines.push({ t: t }); ed.setHtml(''); flow.box[part] = ''; save(); paint(); e.focus({ preventScroll: true });
      }
      function openGrid(i) {
        var sm = sumOf(lines[i].t); if (!sm) return;
        if (grid) { lines[grid.i].setting = false; grid = null; }
        lines[i].setting = true; var g = setOut(sm.kind, sm.a, sm.b), bx = document.createElement('div'); bx.className = 'sf-setbox'; bx.appendChild(g.el);
        var r = document.createElement('div'); r.className = 'sf-bar'; r.innerHTML = '<button type="button" class="sf-add" data-use>Use it</button><button type="button" class="sf-back" data-no>Close</button>'; bx.appendChild(r);
        r.querySelector('[data-use]').addEventListener('click', function () { var t = g.result(); if (!t) { g.focus(); return; } lines[i].setting = false; lines[i].set = true; grid = null; lines.splice(i + 1, 0, { t: t, grid: true }); save(); paint(); });
        r.querySelector('[data-no]').addEventListener('click', function () { lines[i].setting = false; grid = null; paint(); });
        grid = { i: i, box: bx }; paint(); g.focus();
      }
      slot.querySelector('.sf-add').addEventListener('click', add);
      slot.querySelector('.sf-fin').addEventListener('click', function () {
        var t = text(false); if (t) { lines.push({ t: t }); ed.setHtml(''); flow.box[part] = ''; }
        if (!lines.length) { msg.textContent = 'Write a line of working or your answer first.'; return; }
        msg.textContent = ''; flow.fin[part] = true; if (grid) { lines[grid.i].setting = false; grid = null; } save(); paint();
      });
      slot.querySelector('.sf-reopen').addEventListener('click', function () { flow.fin[part] = false; save(); paint(); e.focus({ preventScroll: true }); });
      e.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.isComposing) { var sel = getSelection(), n = sel.rangeCount && sel.getRangeAt(0).startContainer; n = n && (n.nodeType === 1 ? n : n.parentNode); if (n && n.closest && n.closest('.matrix-spec')) return; ev.preventDefault(); ev.stopPropagation(); add(); } }, true);
      paint();
      // what is handed in: what is in the box if anything is, else the end of the last line written
      var api = {
        answer: function () {
          var v = text(q.q.k === 'expr'); if (!v && lines.length) v = String(lines[lines.length - 1].t).split(/=/).pop().trim();
          v = String(v || '').replace(/^£/, '').replace(/°$/, '');
          if (q.q.k === 'num') v = v.replace(/^[a-z]\s*=\s*/i, '');
          if (q.pct && /^[\d.]+\s*%$/.test(v)) v = String(parseFloat(v) / 100);
          return v;
        },
        shut: function (on) { shut = on; slot.classList.toggle('sf-shut', on); e.contentEditable = on ? 'false' : 'true'; if (grid) { lines[grid.i].setting = false; grid = null; } paint(); },
        badge: function (t, cls) { var b = slot.querySelector('.sf-badge'); b.textContent = t; b.className = 'sf-badge ' + (cls || ''); },
        focus: function () { slot.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      };
      return api;
    }
    paper.questions.forEach(function (q) { blocks[q.part] = block(q.part); });
    fit();
    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { if (!scroll.isConnected) { ro.disconnect(); return; } fit(); }); ro.observe(scroll); }

    // ---- marking: the answers only, then a second go at what was missed
    var setTotal = function (n) { var t = doc.querySelector('.pp-total'); if (t) t.textContent = n == null ? '' : n + ' / ' + paper.total; };
    function mark(only) {
      var out = {}, odd = [];
      only.forEach(function (p) {
        var v = blocks[p].answer(), g = v ? K.grade(byPart[p].q, v) : { blank: 1 };
        if (g.unread) odd.push(p);
        out[p] = { v: v, ok: !!g.ok, blank: !!g.blank };
      });
      return { out: out, odd: odd };
    }
    function finish() { flow.done = true; save(); window.LMLearner.finish(host, paper, st, o, c.save); }
    function panel(msg, again) {
      end.innerHTML = (msg ? '<p class="pp-msg" role="status">' + msg + '</p>' : '') + (again ? '<div class="pp-sure"><button type="button" data-go>Finish test</button><button type="button" data-skip>Skip the second go</button></div>' : '<button type="button" class="pp-finish">Finish test</button>');
      var go = end.querySelector('[data-go], .pp-finish'); if (go) go.addEventListener('click', handIn);
      var sk = end.querySelector('[data-skip]'); if (sk) sk.addEventListener('click', finish);
    }
    function handIn() {
      var again = !!flow.again, only = again ? paper.questions.map(function (q) { return q.part; }).filter(function (p) { return !st.first[p].ok; }) : paper.questions.map(function (q) { return q.part; });
      var m = mark(only);
      if (m.odd.length) { blocks[m.odd[0]].focus(); return panel('The answer to question ' + m.odd.join(', ') + ' couldn’t be read. Make your last line just the answer.', again); }
      var blank = only.filter(function (p) { return m.out[p].blank; }).length;
      if (blank && !flow.sure) { flow.sure = true; save(); return panel((blank === 1 ? 'One question is' : blank + ' questions are') + ' blank. Press Finish test again if that’s how you want to leave it.', again); }
      if (again) { st.second = m.out; return finish(); }
      st.first = m.out; st.again = true; flow.again = true; flow.sure = false; save();
      var got = paper.questions.filter(function (q) { return m.out[q.part].ok; }).length; setTotal(got);
      if (got === paper.total) return finish();
      lock(); panel('Have a second go at the ' + (paper.total - got === 1 ? 'one' : paper.total - got) + ' left. Right on a second go is fine: it won’t count as a weak point.', true);
      var first = paper.questions.filter(function (q) { return !m.out[q.part].ok; })[0]; blocks[first.part].focus();
    }
    // the ones that were right are closed; the others stay open
    function lock() {
      paper.questions.forEach(function (q) { var a = st.first[q.part]; blocks[q.part].shut(a.ok); blocks[q.part].badge(a.ok ? '✓ Right' : a.blank ? 'Left blank, have a go' : 'Not quite, have another go', a.ok ? 'sf-yes' : 'sf-no'); });
      fit();
    }
    if (flow.done && st.first) return finish();
    if (flow.again && st.first) { setTotal(paper.questions.filter(function (q) { return st.first[q.part].ok; }).length); lock(); panel('Have a second go at what is left.', true); }
    else panel('');
  }
  window.LMStartFlow = { open: open };
})();
