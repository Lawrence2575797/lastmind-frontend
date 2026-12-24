/* The starting test: one paper, its questions in order, worked a line at a time. The papers are made by compile-backend/papers/starting-tests.js. How it is marked:
   only the answer counts, and there is no second go (a test started before 2026-12-22 can still finish its second go). What is new is how it is set out: the code marks the next line to write, and when a line is a sum
   it can be set out in columns (adding and taking away, with the carries) or as a bus stop (dividing, with the remainders). Nothing is marked while working, so the
   test still shows what the student can do on their own.
   LMStartFlow.open(host, paper, { st, save, o, deps }): st is the saved state of the test, as papers.js keeps it; the end goes to LMLearner.finish. */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fr = function (a, b) { return '<span class="fr"><span>' + a + '</span><span>' + b + '</span></span>'; };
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
    flow.lines = flow.lines || {}; flow.box = flow.box || {}; flow.fin = flow.fin || {}; flow.fr = flow.fr || {};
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
    if (how) how.innerHTML = paper.how ? paper.how.map(function (x) { return '<li>' + x + '</li>'; }).join('') : '<li>10 questions, 1 mark each. No calculator.</li><li>Type or say each line of working. Your last line is your answer. You can also tap anywhere in the space to write.</li><li>If you don’t know how to do one, leave it blank. That helps your lessons start in the right place.</li>';
    host.innerHTML = '<section class="lx lx-lesson sf"><header class="lx-bar"><button type="button" class="create-back" data-back>← Map</button><div class="lx-way"><h1>Starting test</h1></div><span class="lx-where"></span></header>'
      + '<div class="pp-scroll"><div class="pp-scale"><div class="pp-doc pp-start' + (W < 820 ? ' pp-narrow' : '') + '">' + pages.body.innerHTML + '</div></div></div><div class="pp-end"></div></section>';
    host.querySelector('[data-back]').addEventListener('click', function () { save(); o.onBack(); });
    var scroll = host.querySelector('.pp-scroll'), scaleBox = host.querySelector('.pp-scale'), doc = host.querySelector('.pp-doc'), end = host.querySelector('.pp-end'), s = 1;
    function fit() {
      s = Math.max(0.35, Math.min(1, (scroll.clientWidth - 2) / W));
      doc.style.transform = 'scale(' + s + ')'; scaleBox.style.width = W * s + 'px'; scaleBox.style.height = doc.offsetHeight * s + 'px';
    }
    var blocks = {};

    // a choice or a written answer (the science tests): pick one, or write on ruled lines, marked by words.js
    function plain(part) {
      var slot = doc.querySelector('.sf-pw[data-q="' + part + '"]'), q = byPart[part].q, shut = false, h;
      if (q.k === 'pick') h = '<div class="ck sf-plain"><fieldset><legend>Choose one</legend>' + q.o.map(function (x, i) { return (i + Number(part)) % q.o.length; }).map(function (i) { var x = q.o[i]; return '<label class="opt"><input type="radio" name="sf-' + part + '" value="' + i + '"' + (String(flow.box[part]) === String(i) ? ' checked' : '') + '><span>' + window.LMCheck.text(x[0]) + '</span></label>'; }).join('') + '</fieldset></div>';
      else { var nl = q.lines || 2; h = '<div class="ck sf-plain"><label class="ck-ruled" style="--n:' + nl + '"><span class="lab">Your answer</span><span class="ck-rl">' + new Array(nl + 1).join('<i></i>') + '<textarea rows="' + nl + '" spellcheck="true" aria-label="Your answer, question ' + part + '">' + esc(flow.box[part] || '') + '</textarea></span></label></div>'; }
      slot.innerHTML = h + '<div class="sf-badge"></div>';
      slot.addEventListener('input', function (ev) { var t = ev.target; flow.box[part] = t.tagName === 'TEXTAREA' ? t.value : t.value; save(); });
      slot.addEventListener('change', function (ev) { if (ev.target.type === 'radio') { flow.box[part] = ev.target.value; save(); } });
      return {
        answer: function () { var v = flow.box[part]; return v == null ? '' : String(v).trim(); },
        shut: function (on) { shut = on; slot.classList.toggle('sf-shut', on); slot.querySelectorAll('input,textarea').forEach(function (x) { x.disabled = on; }); },
        badge: function (t, cls) { var b = slot.querySelector('.sf-badge'); b.textContent = t; b.className = 'sf-badge ' + (cls || ''); },
        focus: function () { slot.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      };
    }
    function block(part) {
      if (byPart[part].q.k === 'pick' || byPart[part].q.k === 'text') return plain(part);
      var slot = doc.querySelector('.sf-pw[data-q="' + part + '"]'), lines = flow.lines[part] = flow.lines[part] || [], q = byPart[part], grid = null, shut = false;
      slot.innerHTML = '<div class="ck sf-steps"></div><div class="sf-wp"><div class="sf-ruled"></div><div class="wp-notes"></div><div class="sf-in wp-dock"><div class="sf-flag">Next line of working</div><div class="sf-ed"></div><div class="sf-bar"><button type="button" class="sf-arrow" aria-label="Move on after a fraction or power" title="Move on after a fraction or power">→</button><button type="button" class="sf-add">Add line</button><button type="button" class="sf-back sf-fin">Finish</button><button type="button" class="sf-back sf-tosteps" hidden>Say the steps instead</button><span class="sf-msg" role="status"></span></div></div></div><div class="sf-donebar"><span>✓ Finished</span><button type="button" class="sf-back sf-reopen">Reopen</button></div><div class="sf-badge"></div>';
      var ruled = slot.querySelector('.sf-ruled'), msg = slot.querySelector('.sf-msg'), liveEl = document.createElement('div');
      liveEl.className = 'sf-live'; liveEl.appendChild(slot.querySelector('.sf-ed')); slot.querySelector('.sf-flag').remove(); slot.querySelector('.sf-add').style.display = 'none'; ruled.appendChild(liveEl);
      // the comment on the line being written sits beside it, on the same line
      var ghosts = document.createElement('div'), noteEl = document.createElement('span'); ghosts.className = 'sf-ghosts'; noteEl.className = 'wl-c sf-note'; noteEl.hidden = true; liveEl.insertBefore(ghosts, liveEl.firstChild); liveEl.appendChild(noteEl);
      var showNote = function (t) { noteEl.hidden = !t; noteEl.innerHTML = t ? '<span><b aria-hidden="true">#</b> ' + esc(t) + '</span>' : ''; };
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
          h += '<div class="sf-l wp-line"><span class="sf-lt" data-ed="' + i + '" title="Click to change this line">' + T(l.t) + '</span>' + (l.c ? '<span class="wl-c">' + String(l.c).split(/;\s+/).map(function (c) { return '<span><b aria-hidden="true">#</b> ' + esc(c) + '</span>'; }).join('') + '</span>' : '') + (!shut && !flow.fin[part] && sumOf(l.t) && !l.set ? '<button type="button" class="sf-set" data-set="' + i + '">Set out in columns</button>' : '') + (!shut && !flow.fin[part] ? '<button type="button" class="sf-x" data-x="' + i + '" aria-label="Remove this line" title="Remove this line">×</button>' : '') + '</div>' + (l.setting ? '<div class="sf-slot" data-slot="' + i + '"></div>' : '');
        });
        ruled.innerHTML = h; if (!flow.fin[part] && !shut) ruled.appendChild(liveEl); else if (liveEl.parentNode) liveEl.remove();
        ruled.querySelectorAll('[data-x]').forEach(function (b) { b.addEventListener('click', function () { var i = Number(b.dataset.x), l = lines[i]; if (grid && grid.i === i) grid = null; lines.splice(i, 1); if (l.grid && lines[i - 1]) lines[i - 1].set = false; save(); paint(); }); });
        ruled.querySelectorAll('[data-set]').forEach(function (b) { b.addEventListener('click', function () { openGrid(Number(b.dataset.set)); }); });
        // click a line to change it: Enter keeps the change, Escape leaves it
        ruled.querySelectorAll('[data-ed]').forEach(function (sp) { sp.addEventListener('click', function () {
          if (shut || flow.fin[part] || sp.querySelector('.math-shortcut-editor')) return;
          var i = Number(sp.dataset.ed), le = deps.makeEditor(' ', { hideShortcutHint: true, answer: true }), el = le.container.querySelector('.math-shortcut-editor'), done = false;
          el.classList.add('sf-field'); sp.innerHTML = ''; sp.appendChild(le.container); le.setHtml((window.LMPad ? LMPad.html(lines[i].t) : esc(lines[i].t)) + (lines[i].c ? ' # ' + esc(lines[i].c) : '')); el.focus(); var cm = sp.parentNode.querySelector('.wl-c'); if (cm) cm.remove();
          var end = function (keep) { if (done) return; done = true; var t = window.LMCheck.read(el, false); if (keep && t) { var h = t.indexOf('#'), mt = (h < 0 ? t : t.slice(0, h)).trim(), c = h < 0 ? '' : t.slice(h + 1).trim(); if (mt) { lines[i].t = mt; if (c) lines[i].c = c; else delete lines[i].c; save(); } } paint(); };
          el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopImmediatePropagation(); end(true); } else if (ev.key === 'Escape') end(false); }, true);
          el.addEventListener('blur', function () { setTimeout(function () { if (!sp.contains(document.activeElement)) end(true); }, 0); });
        }); });
        if (grid) { var sl = ruled.querySelector('[data-slot="' + grid.i + '"]'); if (sl) sl.appendChild(grid.box); }
        slot.classList.toggle('sf-finished', !!flow.fin[part] && !shut);
        fit();
      }
      // a line written down: anything after a # (or said in words) is a comment beside it, like one in Python, and is never marked
      var talk = '', pend = '', sp = {}, join = function (a, b) { return [a, b].filter(Boolean).join('; '); };
      function put(t) {
        t = String(t || ''); var at = t.indexOf('#'), c = join(talk, at >= 0 ? t.slice(at + 1).trim() : ''), mt = (at >= 0 ? t.slice(0, at) : t).trim(); talk = ''; showNote('');
        if (!mt) { if (c) { if (lines.length) lines[lines.length - 1].c = join(lines[lines.length - 1].c, c); else pend = join(pend, c); } return; }
        var l = { t: mt }; c = join(pend, c); pend = ''; if (c) l.c = c; lines.push(l);
      }
      flow.said = flow.said || {}; if (flow.said[part]) { talk = flow.said[part]; showNote(talk); }      // a comment said before the page was left
      function add() {
        var t = text(false); if (!t) { msg.textContent = 'Write the next line first.'; return; }
        msg.textContent = ''; put(t); sp = {}; ed.setHtml(''); flow.box[part] = ''; flow.said[part] = ''; save(); paint(); e.focus({ preventScroll: true });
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
      // tap anywhere in the space to write there; saying the working puts it in the box as maths
      flow.notes = flow.notes || {}; if (window.LMPad) LMPad.notes(slot.querySelector('.sf-wp'), flow.notes[part] = flow.notes[part] || [], deps.makeEditor, function () { save(); fit(); });
      var mb = null; if (window.LMPad && LMPad.canHear()) {
        var bar = slot.querySelector('.sf-bar'); mb = document.createElement('button'); var heard = document.createElement('p');
        mb.type = 'button'; mb.className = 'sf-back sf-mic'; mb.setAttribute('aria-pressed', 'false'); mb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg><span>Say it</span>';
        heard.className = 'sf-heard'; heard.setAttribute('aria-live', 'polite');
        bar.insertBefore(mb, slot.querySelector('.sf-fin')); bar.parentNode.insertBefore(heard, bar.nextSibling);
        var hearing = null, state = function (on, why) { if (!on) hearing = null; mb.classList.toggle('on', on); mb.setAttribute('aria-pressed', on ? 'true' : 'false'); mb.querySelector('span').textContent = on ? 'Stop' : 'Say it'; if (why) msg.textContent = why; };
        mb.addEventListener('click', function () {
          if (hearing) return LMPad.stop();
          var base = null, ctx = function () { return { nums: (String(q.q.q || '') + ' ' + lines.map(function (l) { return l.t; }).join(' ')).replace(/`/g, ' ').match(/\d+(?:\.\d+)?/g) || [] }; };
          // base: what was in the box before this sentence began, put back before the sentence is written for good
          hearing = LMPad.mic({ state: state, pick: function (alts) { return LMPad.best(alts, ctx()); }, miss: function () { heard.textContent = 'I didn’t catch that. Say it again, or type it.'; fit(); },
            heard: function (t) {
              if (!t) return; heard.textContent = ''; if (base === null) base = { h: text(false) ? ed.getHtml() : '', t: text(false), c: talk };
              var v = LMPad.hear(sp, t, base.t, ctx(), true); LMPad.ghost(ghosts, v.done); ed.setHtml(LMPad.html(v.cur.t)); showNote(v.cur.c || (v.none ? base.c : '')); fit();
            }, text: function (raw) {
              if (!slot.isConnected) return LMPad.stop();
              ghosts.innerHTML = ''; if (base !== null) ed.setHtml(base.h); base = null; sp.c = talk;
              var v = LMPad.hear(sp, raw, text(false), ctx()); heard.textContent = v.none ? 'I didn’t catch any maths in “' + raw + '”. Say it again, or type it.' : '';
              if (v.none) { showNote(talk); return fit(); }
              v.done.forEach(function (l) { talk = ''; put(l.t + (l.c ? ' # ' + l.c : '')); });
              talk = v.cur.c; ed.setHtml(v.cur.t ? LMPad.html(v.cur.t) : ''); sp.t = text(false); flow.box[part] = sp.t ? ed.getHtml() : ''; flow.said[part] = talk; save();
              if (v.done.length) paint(); showNote(talk); fit();
              e.focus({ preventScroll: true }); var sel = getSelection(), rg = document.createRange(); rg.selectNodeContents(e); rg.collapse(false); sel.removeAllRanges(); sel.addRange(rg);
            } });
        });
      }
      slot.querySelector('.sf-fin').addEventListener('click', function () {
        if (window.LMPad && mb && mb.classList.contains('on')) LMPad.stop();
        var t = text(false); if (t || talk && lines.length) { put(t); ed.setHtml(''); flow.box[part] = ''; } sp = {}; flow.said[part] = '';
        if (!lines.length) { msg.textContent = 'Write a line of working or your answer first.'; return; }
        msg.textContent = ''; flow.fin[part] = true; if (grid) { lines[grid.i].setting = false; grid = null; } save(); paint();
      });
      slot.querySelector('.sf-reopen').addEventListener('click', function () { flow.fin[part] = false; save(); paint(); e.focus({ preventScroll: true }); });
      e.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.isComposing) { var sel = getSelection(), n = sel.rangeCount && sel.getRangeAt(0).startContainer; n = n && (n.nodeType === 1 ? n : n.parentNode); if (n && n.closest && n.closest('.matrix-spec')) return; ev.preventDefault(); ev.stopPropagation(); add(); } }, true);
      // ---- the lesson way of working (when the question has a set-up): say each step in words, and its line opens with gaps to fill.
      // Nothing is marked while working and no step is ever shown, so the test still shows what the student can do on their own.
      var kit = window.LMCheck.kit, P = null;                 // set-ups with gaps were replaced by the workspace on 2026-12-23
      var fr = flow.fr[part] = flow.fr[part] || { m: null, open: [], said: {}, named: {}, notes: [], g: {}, d: {}, miss: 0, own: false, fresh: true };
      if (P && fr.fresh) { fr.fresh = false; kit.autoOpen(fr, P, q.say); }
      var stepBox = slot.querySelector('.sf-steps'), stepMsg = '', grids = [];
      var stepping = function () { return !!P && !fr.own; };
      var lineOf = function (m, i) { return kit.lineAt(P[m].lines[i], fr.named[m + '|' + i], q.say); };
      function stepLine(t, i, m) {
        var L = kit.parseLine(t), said = fr.said[i] ? '<div class="ck-said">' + esc(fr.said[i]) + '</div>' : ''; if (said) L.lab = '';
        if (L.grid) return said + '<div class="ck-fl ck-fgrid">' + (L.lab ? '<span class="ck-flab">' + window.LMCheck.text(L.lab) + '</span>' : '') + '<div data-grid="' + i + '"></div></div>';
        var k = 0, body = window.LMCheck.nice(L.form.replace(/[□⊞]/g, function (g) { k++; return (g === '⊞' ? ' ' : '') + (90000 + k); }), 1).replace(/900(\d\d)/g, function (x, j) { return '<input class="ck-g" data-l="' + i + '" data-k="' + (Number(j) - 1) + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="gap">'; });
        return said + '<div class="ck-fl">' + (L.lab ? '<span class="ck-flab">' + window.LMCheck.text(L.lab) + '</span>' : '') + '<span class="ck-fm">' + body + '</span></div>';
      }
      function paintSteps(focus) {
        slot.classList.toggle('sf-stepmode', stepping()); slot.querySelector('.sf-tosteps').hidden = !P || stepping();
        if (!stepping()) { stepBox.innerHTML = ''; return; }
        var m = fr.m == null ? 0 : fr.m, lines = P[m].lines, done = !!flow.fin[part] || shut;
        var noteAt = function (i) { return fr.notes.filter(function (x) { return x.at === i; }).map(function (x) { return '<div class="ck-said ck-note">' + esc(x.text) + '</div>'; }).join(''); };
        var h = noteAt(-1) + lines.map(function (t, i) { return fr.m == null || fr.open.indexOf(i) < 0 ? '' : stepLine(lineOf(m, i), i, m) + noteAt(i); }).join('');
        var left = lines.length - (fr.m == null ? 0 : fr.open.length);
        var say = left > 0 && !done ? '<div class="ck-say"><input class="ck-sayin" type="text" autocomplete="off" spellcheck="true" aria-label="the next step, question ' + part + '" placeholder="' + (fr.open.length ? 'What do you do next?' : 'What do you do first?') + '"><button class="b" type="button" data-say>Go</button></div>' : '';
        stepBox.innerHTML = (done ? '' : '<div class="lab">' + (!left ? 'Fill in the gaps' : fr.open.length ? 'Fill in the gaps, then say the next step' : 'Say each step in words') + '</div>')
          + (h || say ? '<div class="ck-frame' + (h ? '' : ' empty') + '">' + h + say + '</div>' : '')
          + (done ? '' : '<div class="row"><button class="b" type="button" data-fin>Finish</button><button class="b o" type="button" data-own>Write it my own way</button></div><p class="msg" role="status">' + esc(stepMsg) + '</p>');
        stepMsg = ''; grids = [];
        stepBox.querySelectorAll('[data-grid]').forEach(function (sl) {
          var i = Number(sl.dataset.grid), L = kit.parseLine(lineOf(m, i)), g = window.LMGrid.make(L.grid, L.a, L.b);
          sl.appendChild(g.el); g.set(fr.d[m + '|' + i]); grids[i] = g;
          g.el.addEventListener('input', function () { fr.d[m + '|' + i] = g.get(); save(); });
        });
        var sayIn = stepBox.querySelector('.ck-sayin');
        if (sayIn) sayIn.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); saidStep(); } });
        stepBox.querySelectorAll('.ck-g').forEach(function (x) {
          var id = m + '|' + x.dataset.l + '.' + x.dataset.k, size = function () { x.style.width = Math.max(2.2, x.value.length * 0.62 + 1.2) + 'em'; };
          if (fr.g[id] != null) x.value = fr.g[id]; size(); if (done) x.disabled = true;
          x.addEventListener('input', function () { fr.g[id] = x.value; size(); save(); });
          x.addEventListener('keydown', function (ev) {
            if (ev.key !== 'Enter') return; ev.preventDefault();
            var all = [].slice.call(stepBox.querySelectorAll('.ck-g')), nx = all[all.indexOf(x) + 1];
            if (nx) nx.focus(); else if (sayIn) sayIn.focus();
          });
        });
        if (focus != null) setTimeout(function () { var el = focus === 'say' ? sayIn : stepBox.querySelector('.ck-g[data-l="' + focus + '"]') || stepBox.querySelector('[data-grid="' + focus + '"] input') || sayIn; if (el) el.focus({ preventScroll: true }); }, 0);
        fit();
      }
      function saidStep() {
        var sayIn = stepBox.querySelector('.ck-sayin'), text = sayIn ? sayIn.value.trim() : '', r;
        if (!text) { stepMsg = 'Type what you would do next, in your own words.'; return paintSteps('say'); }
        r = window.LMSteps.pick(text, P, fr.m, fr.open);
        if (!r.steps.length && r.note) { fr.notes.push({ at: fr.open.length ? Math.max.apply(null, fr.open) : -1, text: text }); fr.miss = 0; stepMsg = 'What calculation does that lead to?'; save(); return paintSteps('say'); }
        if (!r.steps.length) {
          fr.miss++; stepMsg = r.already ? 'That step is already there. What comes after it?' : fr.miss > 1 ? 'I can’t tell which step that is. Try saying it another way, or write it your own way.' : 'I can’t tell which step that is. Try saying it another way.';
          paintSteps('say'); var si = stepBox.querySelector('.ck-sayin'); if (si) { si.value = text; si.select(); } return;
        }
        if (fr.m != null && r.m !== fr.m) [fr.g, fr.d, fr.named].forEach(function (o) {   // moved to another method that starts the same way: bring what was filled in
          Object.keys(o).forEach(function (k) { if (k.indexOf(fr.m + '|') === 0) o[r.m + k.slice(String(fr.m).length)] = o[k]; });
        });
        fr.m = r.m; fr.miss = 0;
        var nums = Object.keys(window.LMSteps.bag(text)).filter(function (k) { return k[0] === 'n'; }).map(function (k) { return Number(k.slice(2)); });
        r.steps.forEach(function (i, j) { fr.open.push(i); if (j === 0) fr.said[i] = text; fr.named[r.m + '|' + i] = nums; });
        kit.autoOpen(fr, P, q.say);
        var first = r.steps.slice().sort(function (a, b) { return a - b; })[0], L = kit.parseLine(lineOf(fr.m, first));
        save(); paintSteps(L.grid || (L.want && L.want.length) ? first : 'say');
      }
      // the answer the set-up gives: the end of its last line, once that line is open and filled in
      function stepAnswer() {
        if (fr.m == null) return '';
        var m = fr.m, last = P[m].lines.length - 1; if (fr.open.indexOf(last) < 0) return '';
        var L = kit.parseLine(lineOf(m, last)), t;
        if (L.grid) t = grids[last] ? grids[last].result() : '';
        else { var vals = L.want.map(function (w, k) { return String(fr.g[m + '|' + last + '.' + k] || '').trim(); }); if (vals.some(function (v) { return !v; })) return ''; t = window.LMLines.fill(L.form, vals); }
        return String(t || '').split(/[=≈]/).pop().trim();
      }
      stepBox.addEventListener('click', function (ev) {
        var b = ev.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-say')) saidStep();
        else if (b.hasAttribute('data-own')) { fr.own = true; save(); paintSteps(); paint(); e.focus({ preventScroll: true }); }
        else if (b.hasAttribute('data-fin')) {
          if (fr.m == null) { stepMsg = 'Say a step first, or write it your own way.'; return paintSteps('say'); }
          flow.fin[part] = true; save(); paintSteps(); paint();
        }
      });
      slot.querySelector('.sf-tosteps').addEventListener('click', function () { fr.own = false; save(); paintSteps('say'); });
      slot.querySelector('.sf-reopen').addEventListener('click', function () { paintSteps(stepping() ? 'say' : null); });
      paintSteps();
      paint();
      // what is handed in: what is in the box if anything is, else the end of the last line written
      var api = {
        // what is written in the notes on the space, lowest first: an answer written there counts too
        notes: function () { return (flow.notes[part] || []).filter(function (n) { return n.h; }).slice().sort(function (a, b) { return b.y - a.y; }).map(function (n) { var d = document.createElement('div'); d.innerHTML = n.h; var t = String(window.LMCheck.read(d, false) || '').split(/=/).pop().trim().replace(/^£/, '').replace(/°$/, ''); if (q.pct && /^[\d.]+\s*%$/.test(t)) t = String(parseFloat(t) / 100); return t; }).filter(Boolean); },
        answer: function () {
          var v = stepping() ? stepAnswer() : text(q.q.k === 'expr'); if (!v && !stepping() && lines.length) v = String(lines[lines.length - 1].t).split(/=/).pop().trim();
          v = String(v || '').replace(/^£/, '').replace(/°$/, '');
          if (q.q.k === 'num') v = v.replace(/^[a-z]\s*=\s*/i, '').replace(/^×\s*/, '').replace(/\s*:\s*1$/, '');
          if (q.pct && /^[\d.]+\s*%$/.test(v)) v = String(parseFloat(v) / 100);
          return v;
        },
        shut: function (on) { shut = on; slot.classList.toggle('sf-shut', on); e.contentEditable = on ? 'false' : 'true'; if (grid) { lines[grid.i].setting = false; grid = null; } paint(); paintSteps(); },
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
        if (!g.ok && blocks[p].notes) blocks[p].notes().some(function (t) { var gn = K.grade(byPart[p].q, t); if (gn.ok) { v = t; g = gn; return true; } return false; });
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
      st.first = m.out; flow.sure = false; save();
      return finish();                                              // no second go (since 2026-12-22): straight to what it shows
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
