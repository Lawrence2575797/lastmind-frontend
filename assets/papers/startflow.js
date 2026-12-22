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

  // ---------- the test
  function open(host, paper, c) {
    var st = c.st, o = c.o, deps = c.deps, K = window.LMCheckCore, flow = st.flow = st.flow || { lines: {}, at: 0, round: 1, cur: {} };
    var doc = new DOMParser().parseFromString(paper.sheets.join(''), 'text/html'), Q = {};
    doc.querySelectorAll('.q[data-q]').forEach(function (q) {
      var n = q.children[1].cloneNode(true); n.querySelectorAll('.space, .ans').forEach(function (x) { x.remove(); });
      Q[q.dataset.q] = n.innerHTML;
    });
    var parts = paper.questions.map(function (q) { return q.part; }), byPart = {}; paper.questions.forEach(function (q) { byPart[q.part] = q; });
    var order = function () { return flow.round === 2 ? parts.filter(function (p) { return !st.first[p].ok; }) : parts; };
    var save = function () { if (c.save) c.save(); };
    var page = function (body) {
      host.innerHTML = '<section class="lx lx-lesson sf"><header class="lx-bar"><button type="button" class="create-back" data-back>← Map</button><div class="lx-way"><h1>Starting test</h1></div><span class="lx-where"></span></header><div class="ck"><div class="ck-sheet">' + body + '</div></div></section>';
      host.querySelector('[data-back]').addEventListener('click', function () { save(); o.onBack(); });
      return host.querySelector('.ck-sheet');
    };

    function finish() {
      flow.done = true; st.again = false; save();
      window.LMLearner.finish(host, paper, st, o, c.save);
    }
    function between() {
      var left = parts.filter(function (p) { return !st.first[p].ok; }), got = paper.total - left.length;
      if (!left.length) return finish();
      var sheet = page('<p class="ask">' + got + ' / ' + paper.total + '</p><p>Have a second go at the ' + (left.length === 1 ? 'one' : left.length) + ' left. Right on a second go is fine: it won’t count as a weak point.</p><div class="row"><button type="button" class="b" data-go>Have a second go</button><button type="button" class="b o" data-skip>Skip</button></div>');
      sheet.querySelector('[data-go]').addEventListener('click', function () { flow.round = 2; flow.at = 0; flow.cur = {}; save(); ask(); });
      sheet.querySelector('[data-skip]').addEventListener('click', finish);
    }
    function answered(part, res) {
      flow.cur[part] = res; flow.at++; save();
      if (flow.at < order().length) return ask();
      if (flow.round === 1) { st.first = flow.cur; flow.cur = {}; flow.at = 0; flow.round = 1.5; save(); return between(); }
      st.second = flow.cur; finish();
    }

    function ask() {
      var list = order(), part = list[flow.at], q = byPart[part], lines = (flow.lines[part + ':' + flow.round] = flow.lines[part + ':' + flow.round] || []), grid = null, ed = null, msg = '';
      var src = SRC[part];
      var sheet = page('<div class="top"><span>' + (flow.round === 2 ? 'Second go: question ' : 'Question ') + (flow.at + 1) + ' of ' + list.length + '</span></div>'
        + '<div class="ask sf-q">' + Q[part] + '</div><div class="sf-work"></div>');
      var work = sheet.querySelector('.sf-work');
      var T = function (t) { return window.LMCheck.text('`' + t + '`'); };
      function box() {
        var e = ed.container.querySelector('.math-shortcut-editor'); return e;
      }
      function readBox(expr) { return window.LMCheck.read(box(), expr); }
      function paint(keepText) {
        var held = keepText && ed ? ed.getHtml() : '';
        var h = (src ? '<div class="sf-l sf-given"><span>' + src + '</span></div>' : '');
        lines.forEach(function (l, i) {
          var s = sumOf(l.t);
          h += '<div class="sf-l"><span>' + T(l.t) + '</span>' + (s && !l.set ? '<button type="button" class="sf-set" data-set="' + i + '">Set out in columns</button>' : '') + '</div>';
          if (l.setting) h += '<div class="sf-slot" data-slot="' + i + '"></div>';
        });
        h += '<div class="sf-next"><div class="sf-flag" id="sfl">' + (lines.length || src ? 'Next line of working' : 'First line of working') + '</div><div class="sf-ed ck-box"></div></div>'
          + '<p class="msg" role="status">' + esc(msg) + '</p><div class="sf-btns"><button type="button" class="b o" data-line>Write the line</button><button type="button" class="b" data-ans>That’s my answer</button></div><button type="button" class="sf-skip" data-blank>I don’t know this one</button>';
        work.innerHTML = h;
        ed = deps.makeEditor(' ', { hideShortcutHint: true, answer: true });
        var e = ed.container.querySelector('.math-shortcut-editor');
        e.classList.add('ck-in'); e.spellcheck = false; e.setAttribute('autocapitalize', 'off'); e.setAttribute('autocorrect', 'off'); e.setAttribute('role', 'textbox'); e.setAttribute('aria-labelledby', 'sfl'); e.setAttribute('enterkeyhint', 'done');
        work.querySelector('.sf-ed').appendChild(ed.container);
        var keys = document.createElement('div'); keys.className = 'ck-keys';
        keys.innerHTML = KEYS.map(function (k, i) { return '<button type="button" data-k="' + i + '" aria-label="' + k[2] + '">' + k[1] + '</button>'; }).join('');
        keys.addEventListener('pointerdown', function (ev) { ev.preventDefault(); }); keys.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
        keys.addEventListener('click', function (ev) {
          var b = ev.target.closest('button'); if (!b) return; if (!e.contains(document.activeElement)) e.focus();
          var k = KEYS[b.dataset.k][0]; if (e.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })) && k.length === 1) document.execCommand('insertText', false, k);
        });
        work.querySelector('.sf-next').appendChild(keys);
        if (held) ed.setHtml(held);
        e.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.isComposing) { var s = getSelection(), n = s.rangeCount && s.getRangeAt(0).startContainer; n = n && (n.nodeType === 1 ? n : n.parentNode); if (n && n.closest && n.closest('.matrix-spec')) return; ev.preventDefault(); ev.stopPropagation(); writeLine(); } }, true);
        work.querySelectorAll('[data-set]').forEach(function (b) { b.addEventListener('click', function () { openGrid(Number(b.dataset.set)); }); });
        work.querySelector('[data-line]').addEventListener('click', writeLine);
        work.querySelector('[data-ans]').addEventListener('click', submit);
        work.querySelector('[data-blank]').addEventListener('click', function () { answered(part, { v: '', ok: false, blank: true }); });
        if (grid) { var slot = work.querySelector('.sf-slot[data-slot="' + grid.i + '"]'); if (slot) { slot.appendChild(grid.box); } }
        if (!grid) { e.focus({ preventScroll: true }); setTimeout(function () { var n = work.querySelector('.sf-next'); if (n && n.isConnected) n.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 120); }
      }
      function writeLine() {
        var t = readBox(false); if (!t) { msg = 'Write the next line first.'; return paint(true); }
        lines.push({ t: t }); msg = ''; save(); paint();
      }
      function openGrid(i) {
        var s = sumOf(lines[i].t); if (!s) return;
        lines[i].setting = true; var g = setOut(s.kind, s.a, s.b), box = document.createElement('div'); box.className = 'sf-setbox';
        box.appendChild(g.el);
        var row = document.createElement('div'); row.className = 'row';
        row.innerHTML = '<button type="button" class="b" data-use>Use it</button><button type="button" class="b o" data-no>Close</button>';
        box.appendChild(row);
        row.querySelector('[data-use]').addEventListener('click', function () {
          var r = g.result(); if (!r) { g.focus(); return; }
          lines[i].setting = false; lines[i].set = true; grid = null; lines.splice(i + 1, 0, { t: r, grid: true }); save(); paint();
        });
        row.querySelector('[data-no]').addEventListener('click', function () { lines[i].setting = false; grid = null; paint(); });
        grid = { i: i, box: box, g: g }; paint(); g.focus();
      }
      function submit() {
        var v = readBox(q.q.k === 'expr');
        if (!v && lines.length) v = String(lines[lines.length - 1].t).split(/=/).pop().trim();
        if (!v) { msg = 'Type your answer in the box first.'; return paint(true); }
        v = v.replace(/^£/, '').replace(/°$/, '');
        if (q.q.k === 'num') v = v.replace(/^[a-z]\s*=\s*/i, '');
        if (q.pct && /^[\d.]+\s*%$/.test(v)) v = String(parseFloat(v) / 100);
        var g = K.grade(q.q, v);
        if (g.unread) { msg = 'That couldn’t be read. Write just the answer.'; return paint(true); }
        answered(part, { v: v, ok: !!g.ok, blank: false });
      }
      paint();
      sheet.scrollIntoView({ block: 'start' });
    }

    if (flow.done && st.first) return finish();
    if (flow.round === 1.5) return between();
    if (flow.at >= order().length) { flow.at = 0; }
    ask();
  }
  window.LMStartFlow = { open: open };
})();
