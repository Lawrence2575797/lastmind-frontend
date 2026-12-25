/* The lesson check on the page: LMCheck.mount(host, { data, known, events, save(events), onResult(result) }). Rules are in core.js. */
(function () {
  var K = window.LMCheckCore, T = K.text, E = K.Engine;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var tick = '<svg viewBox="0 0 12 12"><path d="M2 6.5 5 9.5 10 3"/></svg>', cross = '<svg viewBox="0 0 12 12"><path d="M3 3 9 9M9 3 3 9"/></svg>';
  var said = { yes: 'Right first time', second: 'Right on your second go', fixed: 'Learned here', no: 'Not there yet', known: 'Already shown', '': 'Not assessed' };
  var line = function (l) { var c = l.ans ? ' ans' : ''; return l.w ? '<div class="w' + c + '">' + l.w.h + '</div>' : '<div class="l' + c + '">' + l.l.h + '</div><div class="e' + c + '">=</div><div class="r' + c + '">' + l.r.h + '</div>'; };

  // what LastMind says back, as a person would. Each list is gone through in turn, so the same words never come twice running;
  // only true things are said (a run of three is really three, and nobody is told it was easy).
  var SAY = {
    yes: ['Yes, that’s it. Lovely.', 'Really nice work, first go.', 'Beautiful. Keep going.', 'Yes! That’s exactly how it’s done.', 'Spot on. You should be pleased with that.', 'Got it! Love that.'],
    again: ['You got there. Going back to it was the hard part, and you did it.', 'There it is! Well done for not giving up on it.', 'Yes, you’ve got it. That second look paid off.'],
    small: ['Yes, that part is solid.', 'Good, you’ve got that bit.', 'Lovely. That helps a lot.'],
    taught: ['That’s it! Now take that back to the question.', 'Yes, you’ve got it. Back to the question, and take your time.', 'There we go. Let’s use it on the question.'],
    stuck: ['That’s okay. Let’s work it out together.', 'No problem at all. We’ll take it slowly.', 'Good on you for saying so. Let’s look at it together.'],
    wrong: ['Not quite, but don’t worry. Have another look at it.', 'Ah, not this time. That’s all right, have another go.', 'Not that one. Take a breath, and look at it again.'],
    twice: ['This one has caught you again, and that’s okay. Shall we look at it together?', 'Same snag as before. It happens to everyone, so let’s sort it out together.'],
    end: ['Each line follows, but that isn’t the answer yet. What does the question ask for?', 'Your working holds together. Read the question again: is that what it asks for?'],
    line: ['Hmm, that line doesn’t follow from the one above. Easily done, so have another look.', 'Something slipped in that line. Check it against the one above.'],
    done: ['All the way to the end. That was a lot to hold in your head, and you did it.', 'Every line follows. That’s lovely work.'],
    follows: ['Yes, that follows. What comes next?', 'Good, that’s true. Keep going.', 'That works. What’s the next line?'],
    written: ['Okay, that’s down. What comes next?', 'Got it. Where does that take you?', 'That’s written down. Keep going.'],
    doneLoose: ['All the way to the end. That was a lot to hold in your head, and you did it.', 'That’s the right answer. Lovely work.'],   // a line was written down but couldn't be checked, so nothing is claimed about the lines
    doneAgain: ['You got to the end, even after it got tricky. That takes real patience.', 'You stuck with it, and you got there. Well done.'],
  };
  var pick = function (k, n) { return SAY[k][n % SAY[k].length]; };

  // What is in the maths editor, as the line of text the marking reads: 11/12, x^2, √6, (x+3)/4, 2 1/2.
  function read(node, expr) {
    var A = '\u0001', Z = '\u0002';
    function kids(n) { return n ? [].map.call(n.childNodes, one).join('') : ''; }
    var plain = function (t) { return t.split(A).join('').split(Z).join('').trim(); };
    function one(n) {
      if (n.nodeType === 3) return n.textContent.replace(/\u200b/g, '').replace(/\u00a0/g, ' ');
      if (n.nodeType !== 1) return '';
      var c = n.classList, a, b;
      if (n.tagName === 'BR') return ' ';
      if (c.contains('frac')) {
        a = plain(kids(n.querySelector('.frac-num'))); b = plain(kids(n.querySelector('.frac-den'))); if (!a && !b) return '';
        if (/[,=;]|\b(and|or)\b/i.test(b)) return a + '/' + b;         // carried on typing in the bottom of the fraction: 1/2, 3/4
        if (/.[-+−–,=]/.test(a)) a = '(' + a + ')';
        if (!/^(\d*\.?\d+|[a-zπ]|√\d+)$/i.test(b)) b = '(' + b + ')';
        return A + a + '/' + b + Z;
      }
      if (n.tagName === 'SUP') { a = plain(kids(n)); return a ? '^' + (/^(\d+|[a-z])$/i.test(a) ? a : '(' + a + ')') : ''; }
      if (n.tagName === 'SUB') { a = plain(kids(n)); return a ? '_' + a : ''; }
      if (c.contains('root-n')) { a = plain(kids(n.querySelector('.root-index'))); return (a ? '^(' + a + ')' : '') + '√'; }
      if (c.contains('root')) { a = plain(kids(n.querySelector('.root-radicand'))); return a ? '√' + (/^(\d+|[a-zπ])$/i.test(a) ? a : '(' + a + ')') : '√'; }
      if (c.contains('mx')) return [].map.call(n.querySelectorAll('.mx-cell'), function (x) { return plain(kids(x)); }).join(', ');
      return kids(n);
    }
    var t = kids(node);
    t = t.replace(/(\d+)\s*\u0001(\d+\/\d+)\u0002/g, expr ? '($1+$2)' : '$1 $2');                    // a whole number and a fraction
    return t.replace(/([÷/^]\s*)\u0001([^\u0001\u0002]*)\u0002/g, '$1($2)').replace(/\u0001([^\u0001\u0002]*)\u0002(?=\s*[\d^])/g, '($1)').replace(/[\u0001\u0002]/g, '').replace(/\s+/g, ' ').trim();
  }
  // a typed line shown back as maths: powers, fractions, spacing, and single letters in italics (it)
  var nice = function (s, it) {
    var h = esc(s).replace(/\*/g, '×').replace(/-/g, '−').replace(/\s*([=×÷+≈])\s*/g, ' $1 ').replace(/([\w)²³πθ°%])\s*−\s*/g, '$1 − ').replace(/√\((\d+|[a-z])\)/gi, '√$1')
      .replace(/\^\(([^()]+)\)/g, '<sup>$1</sup>').replace(/\^(−?\d+|[a-z])/gi, '<sup>$1</sup>');
    var top = '(?:√?\\d+(?:\\.\\d+)?(?:<sup>[^<]*</sup>)?[a-zπ]?|\\d*[a-zπ]|\\((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))+\\))', un = function (x) { return /^\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)$/.test(x) && !/^\([^()]*\)\(/.test(x) ? x.slice(1, -1).trim() : x; };
    h = h.replace(new RegExp('(^|[^\\w)>√])(' + top + ')/(' + top + ')', 'gi'), function (m, p, a, b) { return p + '<span class="fr"><span>' + un(a) + '</span><span>' + un(b) + '</span></span>'; });
    return it ? h.split(/(<[^>]+>|&\w+;)/).map(function (x, i) { return i % 2 ? x : x.replace(/(^|[^a-zA-Z])([a-zA-Z])(?![a-zA-Z])/g, '$1<i>$2</i>'); }).join('') : h;
  };
  var KEYS = [['^', 'x<sup>2</sup>', 'Power'], ['/', '<span class="fr"><span>a</span><span>b</span></span>', 'Fraction'], ['~', '√', 'Square root'], ['π', 'π', 'Pi'], ['ArrowRight', '→', 'Move out of the power, fraction or root']];

  // ---- set-up helpers, shared with the starting test (startflow.js): kept free of any one question's state
  var squash = function (t) { return String(t).replace(/[\s`*]/g, '').replace(/[−–]/g, '-').replace(/×/g, 'x'); };
  var given = function (lines, i, q) { var b = lines[i].split(' :: '); if (b.length > 1) return false; b = b[0];
    if (/^\s*[=≈]\s*(\[[^\]]*\]|\{[^}]*\})\s*$/.test(b)) return true;
    var m = i === lines.length - 1 && /^([^\[\]{}=≈]+)[=≈]/.exec(b); if (!m) return false;
    return /^\s*[\w.]+\s*$/.test(m[1]) || (String(q || '').match(/`[^`]*`/g) || []).map(squash).indexOf(squash(m[1])) >= 0; };
  function named(t, q) {
    var b = t.split(' :: '); if (b.length < 2) return false;
    var S = window.LMSteps, lb = S.bag(b[0]), qb = S.bag(String(q || '').replace(/`[^`]*`/g, ' ')), qa = S.bag(String(q || '').replace(/`/g, ' ')), ks = Object.keys(lb);
    if (ks.some(function (k) { return k[0] === 'i'; }) && ks.every(function (k) { return k[0] === 'n' || qb[k] || (k[0] === 'w' && qa[k]) || (k[0] === 'w' && Object.keys(S.bag(k.slice(2))).some(function (j) { return j[0] === 'i' && qb[j]; })); })) return 'named';
    return /^\s*\[[^\]]*\]\s*$/.test(b.slice(1).join(' :: ')) ? 'read' : false;
  }
  function autoOpen(keep, P, q) {
    if (keep.m == null) {
      var L = P.length === 1 && P[0].lines, ask = L ? L.filter(function (t, i) { return !given(L, i, q); }).map(function (t) { return named(t, q); }) : [];
      if (!L || !(ask.length <= 1 ? ask.every(Boolean) : ask.every(function (x) { return x === 'named'; }))) return;
      keep.m = 0; L.forEach(function (t, i) { keep.open.push(i); }); return;
    }
    var lines = P[keep.m].lines; for (var i = 1; i < lines.length; i++) if (keep.open.indexOf(i) < 0 && keep.open.indexOf(i - 1) >= 0 && given(lines, i, q)) keep.open.push(i);
    keep.open.sort(function (a, b) { return a - b; });
  }
  function parseLine(t) {
    var m = t.split(' :: '), lab = m.length > 1 ? m[0] : '', body = m.length > 1 ? m.slice(1).join(' :: ') : t, want = [];
    var g = /^#([+\-−×÷])\|([^|]+)\|([^|]+)$/.exec(body); if (g) return { lab: lab, grid: g[1] === '-' ? '−' : g[1], a: g[2], b: g[3] };
    var form = body.replace(/\[([^\]]*)\]|\{([^}]*)\}/g, function (x, a, b) { want.push(a !== undefined ? a : b); return a !== undefined ? '□' : '⊞'; });
    return { lab: lab, form: form, want: want };
  }
  function lineAt(t, said, qtext) {
    if (!said) return t;
    var cut = t.split(' :: '), lab = cut.length > 1 ? cut[0] + ' :: ' : '', body = cut.length > 1 ? cut.slice(1).join(' :: ') : t, e = body.search(/[=≈]/);
    if (e <= 0 || /^#/.test(body)) return t;
    var lhs = body.slice(0, e); if ((String(qtext || '').match(/`[^`]*`/g) || []).map(squash).indexOf(squash(lhs)) >= 0) return t;
    lhs = lhs.split(/(\[[^\]]*\]|\{[^}]*\})/).map(function (bit, j) {
      return j % 2 ? bit : bit.replace(/(^|[\s(])(-?\d+(?:\.\d+)?)(?=$|[\s)])/g, function (x, pre, v) { return said.indexOf(Number(v)) >= 0 ? x : pre + '[' + v + ']'; });
    }).join('');
    return lab + lhs + body.slice(e);
  }
  function mount(host, o) {
    var D = o.data, known = o.known || {}, X = K.make(D, known), Q = D.Q, ev = (o.events || []).slice(), FRESH = [{ e: 'start' }], draft = {}, talkNow = '', whyText = '', whyQ = null, flash = '', tried = false, slip = null, S, uid = 'ck' + Math.random().toString(36).slice(2, 7);
    if (!ev.length) ev = FRESH.slice();                             // the first question shows straight away
    try { S = X.replay(ev); } catch (e) { ev = FRESH.slice(); S = X.replay(ev); }
    host.innerHTML = '<div class="ck"><div class="ck-sheet"></div></div>';
    var sheet = host.querySelector('.ck-sheet'), field = null, box = function () { return field; };
    // in a lesson (o.part) the questions come a part at a time: from..to are the part's places in the plan, and what follows is the next part
    var P = o.part, inPart = function (s) { return !P || (s.phase !== 'done' && s.at >= P.from && s.at <= P.to); }, opened = true;
    var sure = function (c) { var v = o.sure ? o.sure(c) : null; return v === null || v === undefined ? '' : '<span class="ck-sure"><i><b style="width:' + v + '%"></b></i>' + v + '% confidence</span>'; };
    var canUndo = function () { return ev.length > 1 && !(P && P.noUndo) && (!P || P.finish || P.to >= P.from && X.replay(ev.slice(0, -1)).at >= P.from && X.replay(ev.slice(0, -1)).at <= P.to); };
    var reported = S.phase === 'done', kept = null;
    if (reported) kept = o.onResult({});                            // finished on an earlier visit: make sure the lesson counts as done

    // how many questions in a row have been right first time
    function streak() {
      var n = 0, a = X.replay(ev.slice(0, 1));
      for (var i = 1; i < ev.length; i++) { var b = X.replay(ev.slice(0, i + 1)); if (b.phase === 'wrong' || ev[i].e === 'help') n = 0; else if (/^(answer|line)$/.test(ev[i].e) && !a.tries && b.n !== a.n) n++; a = b; }
      return n;
    }
    function reply(e, was) {
      var last = S.phase === 'ask' && S.role === 'main' && was.role !== 'probe' && S.main > 1 && S.main === X.total(S) ? ' Last one now.' : '';
      if (e.e === 'help') return S.phase === 'teach' ? pick('stuck', S.n) : S.role === 'probe' && was.role !== 'probe' ? 'That’s okay. Let’s start with a smaller piece of it.' : '';
      if (e.e === 'guided') return S.phase !== 'teach' ? pick('taught', S.n) : '';
      if (!/^(answer|line|submit)$/.test(e.e) || S.phase === 'wrong' || was.n === S.n) return '';
      if (S.role === 'follow' && was.q !== S.q && was.tries) return 'You got there, well done. Try one more like it, so it really sticks.';
      if (was.role === 'probe') return pick(was.tries ? 'again' : 'small', S.n);
      if (was.tries) return pick('again', S.n) + last;
      var run = streak();
      return (run === 3 ? 'That’s three in a row. You’re on a roll.' : run === 5 ? 'Five in a row! This is seriously good work.' : run === 8 ? 'Eight in a row. Wow.' : pick('yes', S.n)) + last;
    }
    function push(e) {
      if ((e.e === 'line' || e.e === 'guided' && e.w) && talkNow && e.t !== '') { e.c = e.c ? talkNow + '; ' + e.c : talkNow; talkNow = ''; }
      if (e.e === 'line') sp = {};
      var was = S; ev.push(e); draft = {}; S = X.replay(ev); o.save(ev, known);
      flash = reply(e, was); if (S.phase !== 'teach' || was.phase !== 'teach') tried = false;
      if (e.e === 'answer' && flash && Q[was.q] && Q[was.q].k === 'text' && window.LMWords) { var fm = LMWords.mark(Q[was.q], e.v); flash += '<span class="ck-full">' + fm.of + ' of ' + fm.of + ' mark' + (fm.of === 1 ? '' : 's') + ': ' + fm.got.map(function (i) { return T(Q[was.q].pts[i].m); }).join('; ') + '</span>'; }   // full marks on a written answer: what earned them
      if (o.onIdeas) { var a = X.how(was), b = X.how(S), d = {}, any = 0; Object.keys(b).forEach(function (c) { if (!a[c] || a[c].how !== b[c].how) { d[c] = b[c]; any = 1; } }); if (any) o.onIdeas(d); }
      if (S.phase === 'done' && !reported) { reported = true; kept = o.onResult(X.result(S)); }
      paint();
    }
    function working(q, W, wrongLine) {
      return '<div class="work">' + E.start(E.make(q.st, q.goal)).map(line).join('') + W.steps.map(function (s) { return '<div class="gap"></div><div class="said">' + nice(s.said) + '</div>' + s.lines.map(line).join(''); }).join('') + W.part.map(function (p) { return '<div class="gap"></div><div class="said">' + esc(p).replace(/-/g, '−').replace('=', ' = ') + '</div>'; }).join('') + (wrongLine ? '<div class="gap"></div><div class="struck">' + nice(wrongLine) + '</div>' : '') + '</div>';
    }
    var lined = function (q) { return q.k === 'num' || q.k === 'expr'; };                  // answered a line of working at a time
    var opts = function (q, type) { return q.o.map(function (x, i) { return '<label class="opt"><input type="' + type + '" name="' + uid + '" value="' + i + '"' + (S.off.indexOf(i) >= 0 ? ' disabled' : '') + '><span>' + T(x[0]) + '</span></label>'; }).join(''); };
    var prompt = function (q) { return '<p class="ask">' + T(q.q) + (q.k === 'step' ? '' : '') + '</p>' + (q.svg || '') + (q.g ? K.graph(q.g, q.lab) : '') + (q.tab ? K.table(q.tab) : ''); };

    // the answer box: the same maths keyboard as the notes
    var worded = function (L) { return !K.nums(L.g[1]); };     // a 'try one' answered in words, not maths: a plain box
    var spot = function (label, id) { return '<div class="lab" id="' + uid + 'l">' + label + '</div><div class="ck-box"' + (id ? ' data-k="' + id + '"' : '') + '></div>'; };
    function setBox() {
      var ats = [].slice.call(sheet.querySelectorAll('.ck-box, .ck-gap')); field = null; if (!ats.length) return;
      var q = Q[S.q], form = ats[0].closest('form'), gap = ats[0].className === 'ck-gap', expr = S.phase !== 'teach' && !!q && (gap || q.k === 'expr'), now = null;
      var caps = String(S.phase === 'teach' ? X.lesson(S.L.m, S.L.row).g[1] : q.a || '').match(/[A-Z]/g) || [];
      var all = ats.map(function (at, i) { return one(at, i); });
      // Enter goes to the next empty gap, then writes the line
      function enter(i) { var e = all.filter(function (x, j) { return j !== i && !x.text(); })[0]; if (gap && e && all[i].text()) e.focus(); else form.requestSubmit(); }
      function one(at, i) {
        var name = gap ? ['aria-label', 'Gap ' + (i + 1) + ' of ' + ats.length] : ['aria-labelledby', uid + 'l'], me;
        if (!o.makeEditor) {
          var x = document.createElement('input'); x.className = 'ck-in'; x.type = 'text'; x.maxLength = 120; x.spellcheck = false; x.autocapitalize = 'off'; x.setAttribute(name[0], name[1]); at.appendChild(x);
          x.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); enter(i); } });
          return { text: function () { return x.value.trim(); }, get: function () { return x.value; }, set: function (v) { x.value = v; }, focus: function () { x.focus({ preventScroll: true }); } };
        }
        var ed = o.makeEditor(' ', { hideShortcutHint: true, answer: true, fracPower: expr && !!q && /\^\(\d+\/\d+\)/.test(q.a) }), e = ed.container.querySelector('.math-shortcut-editor');
        e.classList.add('ck-in'); e.spellcheck = false; e.setAttribute('autocapitalize', 'off'); e.setAttribute('autocorrect', 'off'); e.setAttribute('enterkeyhint', gap && i < ats.length - 1 ? 'next' : 'done');
        e.setAttribute('role', 'textbox'); e.setAttribute(name[0], name[1]);
        at.appendChild(ed.container);
        // capital letters the answer itself uses are typed with Shift as usual, not as Greek
        at.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' && !ev.isComposing) { var s = window.getSelection(), n = s.rangeCount && s.getRangeAt(0).startContainer; n = n && (n.nodeType === 1 ? n : n.parentNode); if (n && n.closest('.matrix-spec')) return; ev.preventDefault(); ev.stopPropagation(); enter(i); }
          else if (ev.shiftKey && !ev.ctrlKey && !ev.metaKey && !ev.altKey && caps.indexOf(ev.key) >= 0) { ev.preventDefault(); ev.stopPropagation(); document.execCommand('insertText', false, ev.key); }
        }, true);
        // phone keyboards send no key press for these, only the text: treat it as the key
        var within = false;
        at.addEventListener('beforeinput', function (ev) { if (within || !ev.cancelable || ev.isComposing || ev.inputType !== 'insertText' || !/^[/^~]$/.test(ev.data || '')) return; ev.preventDefault(); ev.stopPropagation(); me.hit(ev.data); }, true);
        e.addEventListener('focus', function () { now = me; });
        ed.onChange(function () { if (field && all.indexOf(me) >= 0) draft.box = field.get(); });
        me = { el: e, text: function () { return read(e, expr); }, get: function () { return ed.getHtml(); }, set: function (v) { ed.setHtml(v); },
          hit: function (k) { if (e.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })) && k.length === 1) { within = true; document.execCommand('insertText', false, k); within = false; } },
          focus: function () { e.focus({ preventScroll: true }); var s = window.getSelection(), r = document.createRange(); r.selectNodeContents(e); r.collapse(false); s.removeAllRanges(); s.addRange(r); } };
        return me;
      }
      if (o.makeEditor) {
        var keys = document.createElement('div'); keys.className = 'ck-keys';
        keys.classList.add('one');   // just the arrow, to get out of a fraction or power; / and ^ are typed
        keys.innerHTML = KEYS.map(function (k, i) { return i === 4 ? '<button type="button" data-k="' + i + '" aria-label="' + k[2] + '">' + k[1] + '</button>' : ''; }).join('');
        keys.addEventListener('pointerdown', function (ev) { ev.preventDefault(); });
        keys.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
        keys.addEventListener('click', function (ev) { var b = ev.target.closest('button'), on = now || all[0]; if (!b) return; if (!on.el.contains(document.activeElement)) on.focus(); on.hit(KEYS[b.dataset.k][0]); });
        (gap ? sheet.querySelector('.ck-fill') : ats[0]).insertAdjacentElement(gap ? 'afterend' : 'beforeend', keys);
      }
      field = !gap ? all[0] : {
        vals: function () { return all.map(function (x) { return x.text(); }); },
        text: function () { var v = this.vals(); return v.every(Boolean) ? window.LMLines.fill(S.form.t, v) : ''; },
        get: function () { return all.map(function (x) { return x.get(); }); }, set: function (v) { if (Array.isArray(v)) v.forEach(function (x, i) { if (all[i]) all[i].set(x); }); },
        focus: function () { (all.filter(function (x) { return !x.text(); })[0] || all[0]).focus(); } };
    }
    // a step set out for the student, with gaps to fill in
    function gapped() {
      var n = 0, h = nice(S.form.t.replace(/[□⊞]/g, function (g) { n++; return (g === '⊞' ? ' ' : '') + (90000 + n); }), 1).replace(/900\d\d/g, '<span class="ck-gap"></span>');
      return '<div class="lab">Fill in the gaps' + (/⊞/.test(S.form.t) ? ', with a + or − where there’s no sign' : '') + '</div><div class="ck-fill">' + h + '</div>';
    }
    var freeBtn = '<button class="b o" type="button" data-do="free">Write it all myself</button>';
    // ---- set-up questions (frames.js): the method laid out with gaps, one step at a time. The student says what to do next in their own words
    // (steps.js finds which step they mean) and that line opens with its gaps. A line: 'label :: maths' or just maths, with [value] for a gap and
    // {value} for a gap that takes its own + or −; or '#×|23|47' for a written method in a grid (grid.js). The values are never shown: they only back
    // up the marking of a line that can't be read as maths. A set-up with more than one method is { m: [lines, lines] }; the first step said picks one.
    var own = null, fv = {}, grids = [], plans = {}, sayMsg = '';
    var framed = function () { return false; };   // set-ups with gaps were replaced by the workspace on 2026-12-23
    var planOf = function (qid) { return plans[qid] = plans[qid] || window.LMSteps.plan(Q[qid].f); };
    // a step that needs no deciding opens by itself: working the line above out ('= [v]'), or a last line that only gives the answer ('x ≈ [v]',
    // or the question's own maths '= [v]'). A question opens whole when saying its steps would only repeat the question: each step's name is
    // in the question's own words or ideas ('the a terms' for 'Simplify …', 'the digit after the 2nd decimal place' for 'Round … to 2 decimal places'),
    // or the one step left is reading off a value ('the total turn :: [360]').
    var keepOf = function (qid) { if (!fv[qid]) { fv[qid] = { g: {}, d: {}, m: null, open: [], said: {}, named: {}, notes: [], shown: 0, miss: 0, focus: null }; autoOpen(fv[qid], planOf(qid), Q[qid].q); } return fv[qid]; };
    // a line as it is shown: once a step is opened by their words, the numbers of its calculation that they didn't say are gaps too,
    // so nothing is worked out for them (a line that starts from the question's own maths keeps it)
    function lineOf(keep, m, i) { return lineAt(planOf(S.q)[m].lines[i], keep.named[m + '|' + i], Q[S.q].q); }
    function frameHtml(q) {
      var keep = keepOf(S.q), P = planOf(S.q), m = keep.m == null ? 0 : keep.m, lines = P[m].lines, n = 0;
      var noteAt = function (i) { return keep.notes.filter(function (x) { return x.at === i; }).map(function (x) { return '<div class="ck-said ck-note">' + esc(x.text) + '</div>'; }).join(''); };
      var h = noteAt(-1) + lines.map(function (t, i) {
        if (keep.m == null || keep.open.indexOf(i) < 0) return '';
        return lineHtml(lineOf(keep, m, i), i) + noteAt(i);
      }).join('');
      function lineHtml(t, i) {
        var L = parseLine(t), said = keep.said[i] ? '<div class="ck-said">' + esc(keep.said[i]) + '</div>' : ''; if (said) L.lab = '';
        if (L.grid) return said + '<div class="ck-fl ck-fgrid">' + (L.lab ? '<span class="ck-flab">' + T(L.lab) + '</span>' : '') + '<div data-grid="' + i + '"></div></div>';
        var k = 0, body = nice(L.form.replace(/[□⊞]/g, function (g) { k++; n++; return (g === '⊞' ? ' ' : '') + (90000 + k); }), 1).replace(/900(\d\d)/g, function (x, j) { return '<input class="ck-g" data-l="' + i + '" data-k="' + (Number(j) - 1) + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="gap">'; });
        return said + '<div class="ck-fl">' + (L.lab ? '<span class="ck-flab">' + T(L.lab) + '</span>' : '') + '<span class="ck-fm">' + body + '</span></div>';
      }
      var left = lines.length - (keep.m == null ? 0 : keep.open.length), say = '';
      if (left > 0) say = '<div class="ck-say"><input class="ck-sayin" type="text" autocomplete="off" spellcheck="true" aria-label="the next step" placeholder="' + (keep.open.length ? 'What do you do next?' : 'What do you do first?') + '"><button class="b" type="button" data-do="say">Go</button></div>'
        + (keep.miss ? '<button class="ck-shownext" type="button" data-do="shownext">Show me the next step</button>' : '');
      return '<div class="lab">' + (!left ? 'Fill in the gaps' : keep.open.length ? 'Fill in the gaps, then say the next step' : 'Say each step in words') + '</div><div class="ck-frame' + (h ? '' : ' empty') + '">' + h + say + '</div>' + nudge()
        + '<div class="row">' + '<button class="b" type="button" data-do="fsub">Submit</button>' + '<button class="b o" type="button" data-do="help">Not sure</button><button class="b o" type="button" data-do="own">Write it my own way</button></div><p class="msg" role="status">' + esc(sayMsg || (S.tries ? 'Take your time.' : '')) + '</p>';
    }
    // after painting: the grids put in, whatever was filled in before put back, and the cursor where it should be
    function frameUp() {
      var q = Q[S.q], keep = keepOf(S.q), m = keep.m == null ? 0 : keep.m, lines = planOf(S.q)[m].lines; grids = []; sayMsg = '';
      sheet.querySelectorAll('[data-grid]').forEach(function (slot) {
        var i = Number(slot.dataset.grid), L = parseLine(lineOf(keep, m, i)), g = window.LMGrid.make(L.grid, L.a, L.b);
        slot.appendChild(g.el); g.set(keep.d[m + '|' + i]); grids[i] = g;
        g.el.addEventListener('input', function () { keep.d[m + '|' + i] = g.get(); });
      });
      var sayIn = sheet.querySelector('.ck-sayin');
      if (sayIn) sayIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saidStep(); } });
      sheet.querySelectorAll('.ck-g').forEach(function (x) {
        var id = m + '|' + x.dataset.l + '.' + x.dataset.k, size = function () { x.style.width = Math.max(2.2, x.value.length * 0.62 + 1.2) + 'em'; };
        if (keep.g[id] != null) x.value = keep.g[id]; size();
        x.addEventListener('input', function () { keep.g[id] = x.value; size(); });
        x.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter') return; e.preventDefault();
          var all = [].slice.call(sheet.querySelectorAll('.ck-g')), nx = all[all.indexOf(x) + 1], empty = all.filter(function (y) { return !y.value.trim(); })[0];
          if (nx) nx.focus(); else if (sayIn) sayIn.focus(); else if (empty) empty.focus(); else sendFrame();
        });
      });
      var f = keep.focus; keep.focus = null;
      if (f != null) setTimeout(function () {
        var el = f === 'say' ? sayIn : sheet.querySelector('.ck-g[data-l="' + f + '"]') || (sheet.querySelector('[data-grid="' + f + '"] input'));
        if (el) el.focus({ preventScroll: false });
      }, 0);
    }
    // they said a step: open the line(s) it means
    function saidStep(show) {
      var keep = keepOf(S.q), P = planOf(S.q), sayIn = sheet.querySelector('.ck-sayin'), text = sayIn ? sayIn.value.trim() : '', r;
      if (show) { r = window.LMSteps.next(P, keep.m, keep.open); keep.shown++; text = ''; }
      else {
        if (!text) { sayMsg = 'Type what you would do next, in your own words.'; var mg = sheet.querySelector('.msg'); if (mg) mg.textContent = sayMsg; sayMsg = ''; if (sayIn) sayIn.focus(); return; }
        r = window.LMSteps.pick(text, P, keep.m, keep.open);
        if (!r.steps.length && r.note) {
          keep.notes.push({ at: keep.open.length ? Math.max.apply(null, keep.open) : -1, text: text }); keep.miss = 0;
          sayMsg = 'What calculation does that lead to?'; keep.focus = 'say'; paint(); return;
        }
        if (!r.steps.length) {
          var again = r.already;
          keep.miss++; sayMsg = again ? 'That step is already there. What comes after it?' : 'I can’t tell which step that is. Try saying it another way.';
          paint(); var si = sheet.querySelector('.ck-sayin'); if (si) { si.value = text; si.focus(); si.select(); } return;
        }
      }
      if (keep.m != null && r.m !== keep.m) [keep.g, keep.d, keep.named].forEach(function (o) {   // moved to another method that starts the same way: bring what they filled in
        Object.keys(o).forEach(function (k) { if (k.indexOf(keep.m + '|') === 0) o[r.m + k.slice(String(keep.m).length)] = o[k]; });
      });
      keep.m = r.m; keep.miss = 0;
      var nums = Object.keys(window.LMSteps.bag(text)).filter(function (k) { return k[0] === 'n'; }).map(function (k) { return Number(k.slice(2)); });
      r.steps.forEach(function (i, j) { keep.open.push(i); if (j === 0 && text) keep.said[i] = text; if (text) keep.named[r.m + '|' + i] = nums; });
      autoOpen(keep, P, Q[S.q].q);
      var first = r.steps.slice().sort(function (a, b) { return a - b; })[0], L = parseLine(lineOf(keep, keep.m, first));
      keep.focus = L.grid || (L.want && L.want.length) ? first : 'say';
      paint();
    }
    var same = function (a, b) {
      var V = window.LMLines.value, x = V(K, String(a).replace(/−/g, '-')), y = V(K, String(b).replace(/−/g, '-'));
      if (isFinite(x) && isFinite(y)) return Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x));
      return String(a).replace(/[\s*]/g, '').replace(/−/g, '-').toLowerCase() === String(b).replace(/[\s*]/g, '').replace(/−/g, '-').toLowerCase() || (K.equiv ? (function () { try { return K.equiv(String(a), String(b)); } catch (e) { return false; } })() : false);
    };
    function sendFrame() {
      var keep = keepOf(S.q), P = planOf(S.q), m = keep.m == null ? 0 : keep.m, lines = P[m].lines, ts = [], xs = [], gap = false, msg = sheet.querySelector('.msg');
      if (keep.m == null || keep.open.length < lines.length) { if (msg) msg.textContent = 'Say the next step first.'; var si = sheet.querySelector('.ck-sayin'); if (si) si.focus(); return; }
      lines.forEach(function (t, i) {
        var L = parseLine(lineOf(keep, m, i));
        if (L.grid) { var r = grids[i] ? grids[i].result() : ''; if (!r) gap = true; ts.push(r); xs.push(null); return; }
        var vals = L.want.map(function (w, k) { var v = String(keep.g[m + '|' + i + '.' + k] || '').trim(); if (!v) gap = true; return v; });
        ts.push(window.LMLines.fill(L.form, vals).replace(/^\s*=\s*/, '= ')); xs.push(L.want.length ? (L.want.every(function (w, k) { return same(vals[k], w); }) ? 1 : 0) : null);
      });
      if (gap) { if (msg) msg.textContent = 'Fill in every gap first. If you’re stuck, press Not sure.'; var e1 = [].slice.call(sheet.querySelectorAll('.ck-g')).filter(function (x) { return !x.value.trim(); })[0]; if (e1) e1.focus(); return; }
      push({ e: 'frame', ts: ts, x: xs, h: keep.shown }); toTop();
    }
    function paint() {
      var q = S.q && Q[S.q], h = '', top = ''; padKey = '';
      if (P && !P.finish && !inPart(S)) h = gate();
      else if (S.phase === 'done') h = result();
      else {
        top = '<div class="top"><span>' + (S.phase === 'teach' ? 'Working it out together' : S.role === 'main' ? 'Question ' + S.main + ' of ' + X.total(S) : S.role === 'opt' ? 'You’ve already shown this' + (known[S.row] && known[S.row] !== 'here' && D.titles[known[S.row]] ? ' in ' + esc(D.titles[known[S.row]]) : '') + ', so this one is up to you' : S.role === 'probe' ? 'A smaller question' : 'One more on this') + '</span>' + (S.row && S.phase !== 'teach' ? sure(S.row) : '') + (canUndo() ? '<button type="button" data-do="undo">Undo</button>' : '') + (S.role === 'opt' && S.phase !== 'teach' ? '<button type="button" data-do="skip">Skip it</button>' : '') + '</div>';
        h = flash ? '<p class="flash" role="status">' + flash + '</p>' : '';
        if (S.phase === 'teach') h += teach();
        else {
          h += prompt(q);
          var on = S.phase === 'ask', liveLine = on ? live(q.k === 'step' ? esc(E.question(S.W.st) || 'Next line') : 'Next line', q.unit) : '';
          var wsp = q.k === 'step' ? workspace(S.q, working(q, S.W, S.phase === 'wrong' ? S.typed : '') + liveLine) : lined(q) ? workspace(S.q, sofar(S.lines, window.LMLines.setup(q, K).src, S.phase === 'wrong' ? S.given : '', on, liveLine)) : '', pre = h; h = '';
          if (wsp && on) { h = pre + form(q, wsp); wsp = ''; pre = ''; }
          else if (S.phase === 'wrong') h += wrong(q);
          else if (framed(q) && S.phase === 'ask') h += frameHtml(q);
          else if (S.phase === 'marked') h += (Q[S.q] && Q[S.q].say && S.why ? '<div class="ck-why-done"><span class="lab">' + T(Q[S.q].say) + '</span><p>' + esc(S.why) + '</p></div>' : '') + '<div class="box" role="status"><p><b>' + pick(S.tries || Object.keys(S.wrong || {}).length || Object.keys(S.helped || {}).length ? 'doneAgain' : (S.lines || []).every(function (l) { return l.ok; }) ? 'done' : 'doneLoose', S.n) + '</b></p></div>' + (endsPart() ? (P.note ? '<p class="ck-soft">' + esc(P.note()) + '</p>' : '') + partRows() + '<div class="row"><button class="b" type="button" data-do="nexton">' + (P.label || (P.last ? 'Finish lesson' : 'Continue')) + '</button></div>' : '<div class="row"><button class="b" type="button" data-do="next">Next question</button></div>');
          else if (!h) h += form(q);
          h = pre + (wsp ? docked(wsp, h) : h);
        }
      }
      if (S.form) S.form = null;                                   // a gap line from a run saved before 2026-12-23: the plain box instead
      sheet.innerHTML = top + h; base = null; if (sheet.querySelector('.ck-frame')) frameUp(); setBox(); restore();
      var wp = sheet.querySelector('[data-wp]'); if (wp && window.LMPad && padKey) LMPad.notes(wp, pads[padKey] = pads[padKey] || [], o.makeEditor, function () { var tip = wp.querySelector('.wp-tip'); if (tip) tip.remove(); });
      if (hearing) { if (sheet.querySelector('.ck-mic')) micState(true); else LMPad.stop(); }
      var f = box() || sheet.querySelector('[data-do=next], [data-do=try]') || sheet.querySelector('.box button'); if (f && ev.length > 1 && !(P && opened)) f.focus({ preventScroll: true }); opened = false;
    }
    // the last question of a part: what the part showed goes under it, and one button moves on
    function endsPart() { return !!(P && !P.finish && !inPart(X.replay(ev.concat([{ e: 'next' }])))); }
    function partRows() {
      var ids = []; D.plan.slice(P.from, P.to + 1).forEach(function (p) { ids = ids.concat(typeof p === 'string' ? [p] : p.parts); });
      var rows = X.ROWS.filter(function (r) { return ids.indexOf(r.id) >= 0; });
      return rows.length ? '<ul class="res">' + rows.map(row).join('') + '</ul>' : '';
    }
    // the end of a part
    function gate() {
      return (flash ? '<p class="flash" role="status">' + flash.replace(' Last one now.', '') + '</p>' : '') + (P.note ? '<p class="ck-soft">' + esc(P.note()) + '</p>' : '') + partRows()
        + '<div class="row"><button class="b" type="button" data-do="on">' + (P.label || (P.last ? 'Finish lesson' : 'Continue')) + '</button>'
        + '</div>';
    }
    // ws: the workspace for a question worked a line at a time, with the line being written already on it (live)
    // a maths answer that is partly in words ('Give a reason'): the words go in their own ruled box under the working, written as said, never as a # comment
    function written(q) {
      if (!q.say || !q.pts) return '';
      if (whyQ !== S.q) { whyQ = S.q; whyText = ''; }
      var nl = q.lines || 2;
      return '<label class="ck-ruled ck-why" style="--n:' + nl + '"><span class="lab">' + T(q.say) + '</span><span class="ck-rl">' + new Array(nl + 1).join('<i></i>') + '<textarea rows="' + nl + '" spellcheck="true" aria-label="' + esc(q.say.replace(/`/g, '')) + '">' + esc(whyText) + '</textarea></span></label>';
    }
    function form(q, ws) {
      var f = '', again = S.tries ? 'Take your time.' : '';
      if (q.k === 'step') return '<form data-f="step" autocomplete="off">' + docked(ws, heardLine + '<div class="row">' + micBtn() + '<button class="b o" type="button" data-do="help">I’m stuck</button></div><p class="msg" role="status">' + esc(S.W.say || again) + '</p>') + '</form>';
      if (lined(q)) return '<form data-f="line" autocomplete="off">' + docked(ws, nudge() + heardLine + '<div class="row"><button class="b" type="button" data-do="submit">Submit</button>' + micBtn() + '<button class="b o" type="button" data-do="help">Not sure</button></div><p class="msg" role="status">' + esc(S.say ? '' : S.lines.length ? '' : again || 'Enter writes a line down. Submit marks your answer.') + '</p>') + written(q) + '</form>';
      if (q.k === 'pick') f = '<fieldset><legend>Choose one</legend>' + opts(q, 'radio') + '</fieldset>';
      if (q.k === 'many') f = '<fieldset><legend>Tick every one that fits</legend>' + opts(q, 'checkbox') + '</fieldset>';
      if (q.k === 'text') { var nl = q.lines || Math.max(2, Math.ceil((q.marks || 1) * 1.5)); f = '<label class="ck-ruled" style="--n:' + nl + '"><span class="lab">Your answer <small>(' + (q.marks || 1) + ' mark' + ((q.marks || 1) === 1 ? '' : 's') + ')</small></span><span class="ck-rl">' + new Array(nl + 1).join('<i></i>') + '<textarea rows="' + nl + '" spellcheck="true" aria-label="Your answer">' + esc(draft.tx != null ? draft.tx : S.tries && typeof S.given === 'string' ? S.given : '') + '</textarea></span></label>'; }
      if (lined(q) && S.form) f = gapped();
      else if (q.k === 'num' || q.k === 'expr') f = '<div class="ck-line' + (q.unit === '£' ? ' pre' : '') + '">' + spot('Next line') + (q.unit ? '<span class="ck-unit">' + T(q.unit) + '</span>' : '') + '</div>' + heardLine;
      return (lined(q) ? nudge() : '') + '<form data-f="' + (lined(q) ? 'line' : 'answer') + '" autocomplete="off">' + f + '<div class="row"><button class="b">' + (lined(q) ? 'Write it' : 'Answer') + '</button>' + (lined(q) ? micBtn() : '') + (lined(q) && S.lines.length ? '<button class="b o" type="button" data-do="submit">Submit</button>' : '') + (S.form ? freeBtn : '') + '<button class="b o" type="button" data-do="help">Not sure</button>' + (lined(q) && q.f && own === S.q ? '<button class="b o" type="button" data-do="frame">Use the set-up</button>' : '') + '</div><p class="msg" role="status">' + esc(lined(q) ? (S.say || S.form ? '' : q.f && own === S.q && !S.lines.length ? '' : S.lines.length ? '' : again || 'Enter writes a line down. Submit marks your answer.') : S.say || again) + '</p></form>';
    }
    // a written answer once marked: what they wrote, the marks, and which points earned them (a point not earned is never named: that would give it away)
    function marks(q) {
      var m = S.mk; if (!m) return '';
      var back = m.lost.some(function (l) { return l.back; }), worded = m.lost.filter(function (l) { return l.precise; });
      return '<blockquote class="ck-wrote">' + esc(S.given) + '</blockquote><p class="ck-score"><b>' + m.score + ' of ' + m.of + ' mark' + (m.of === 1 ? '' : 's') + '</b></p>'
        + (m.got.length ? '<ul class="ck-pts">' + m.got.map(function (i) { return '<li>' + T(q.pts[i].m) + '</li>'; }).join('') + '</ul>' : '')
        + (back ? '<p>One cause and effect is the wrong way round. Which happens first?</p>' : worded.length ? '<p>' + T(worded[0].why) + '</p>' : '');
    }
    function wrong(q) {
      var twice = S.last && S.last.twice, g = S.given, a = q.k === 'num' || q.k === 'expr' ? '<p>' + (S.badAt ? 'Line ' + S.badAt + ' isn’t right: ' : 'You wrote ') + (q.k === 'expr' ? T('`' + g + '`') : nice(g)) + '.</p>' : q.k === 'pick' ? '<p>You chose ' + T(q.o[g][0]) + '.</p>' : q.k === 'many' ? '<p>You ticked ' + (g.length ? g.map(function (i) { return T(q.o[i][0]); }).join(', ') : 'nothing') + '.</p>' : q.k === 'text' ? marks(q) : '';
      var t = twice ? pick('twice', S.n) : pick(S.endWrong ? 'end' : q.k === 'step' || lined(q) && S.lines.length ? 'line' : 'wrong', S.n + (S.tries || 1) - 1);
      var tr = '<button class="b' + (twice ? ' o' : '') + '" type="button" data-do="retry">Try again</button>', sh = '<button class="b' + (twice ? '' : ' o') + '" type="button" data-do="help">Show me</button>';
      return '<div class="box" role="status">' + a + '<p><b>' + t + '</b></p>' + '<div class="row">' + (twice ? sh + tr : tr + sh) + '</div></div>';
    }
    // when something hasn’t clicked: first their own question with how it works, then one question to try, never both at once
    function teach() {
      var L = X.lesson(S.L.m, S.L.row), own = Q[S.after === 'work' && S.back ? S.back.q : S.q];
      if (!tried) return '<div class="teach">' + prompt(own) + '<p class="how">Here’s how it works</p><ul class="steps">' + L.teach.map(function (x) { return '<li>' + T(x) + '</li>'; }).join('') + '</ul><div class="row"><button class="b" type="button" data-do="try">I’m ready to try one</button></div></div>';
      return '<div class="teach"><p class="ask">' + T(L.g[0]) + '</p>' + (function () {
        var said = '<p class="msg" role="status">' + (S.gw > 1 ? T(L.g[2]) : S.gw ? 'Not yet, and that’s fine. Have another go, or look at how it works again.' : '') + '</p>';
        if (worded(L)) return sofar(S.gl) + '<form data-f="guided" autocomplete="off"><label class="lab" for="' + uid + 'p">Your answer</label><input class="ck-plain" id="' + uid + 'p" type="text" autocomplete="off" spellcheck="true"><div class="row"><button class="b">Answer</button>' + micBtn() + '<button class="b o" type="button" data-do="how">Show me how again</button></div>' + said + '</form>';
        return '<form data-f="guided" autocomplete="off">' + docked(workspace('g' + S.q + S.L.row, sofar(S.gl, '', '', false, live('Next line'))), nudge() + heardLine + '<div class="row"><button class="b">Check</button>' + micBtn() + '<button class="b o" type="button" data-do="how">Show me how again</button></div><p class="ck-soft">Enter writes a line down and checks it.</p>' + said) + '</form>';
      })() + '</div>';
    }
    // the working written so far, starting from the question’s own expression
    function sofar(a, src, struck, rm, liveLine) {
      if (!a.length && !struck && !liveLine) return '';
      return '<div class="wk">' + (src ? '<div class="wl wl-src">' + nice(src, 1) + '</div>' : '') + a.map(function (l, i) { return (l.said ? '<div class="said">' + esc(l.said) + '</div>' : '') + '<div class="wl' + (rm ? ' wl-ed' : '') + (l.bad ? ' wl-bad' : '') + '"' + (rm ? ' data-line="' + i + '" title="Click to change this line"' : '') + '><span class="wl-t">' + nice(l.t, 1) + '</span>' + (l.c ? '<span class="wl-c">' + l.c.split(/;\s+/).map(function (c) { return '<span><b aria-hidden="true">#</b> ' + esc(c) + '</span>'; }).join('') + '</span>' : '') + (rm ? '<button type="button" class="wx" data-do="unline" data-i="' + i + '" aria-label="Remove this line" title="Remove this line">×</button>' : '') + '</div>'; }).join('') + (struck ? '<div class="wl struck">' + nice(struck, 1) + '</div>' : '') + (liveLine || '') + '</div>';
    }
    // the line being written, on the workspace under the others: what is typed or said shows here as it is written
    function live(label, unit) { return '<div class="wp-ghosts"></div><div class="wp-live' + (unit === '£' ? ' pre' : '') + '"><span class="wp-sr' + (label === 'Next line' ? '' : ' show') + '" id="' + uid + 'l">' + label + '</span><div class="ck-box"></div>' + (unit ? '<span class="ck-unit">' + T(unit) + '</span>' : '') + '<span class="wl-c wp-talk"' + (talkNow || S.pc ? '' : ' hidden') + '><b aria-hidden="true">#</b> <span>' + esc(talkNow || S.pc || '') + '</span></span></div>'; }
    // the workspace: the lines written so far in a neat column, and anywhere else on it the student can write their own notes (never marked)
    var pads = {}, padKey = '';
    // what is written in the notes on the workspace, lowest on the page first: Submit reads them too, so an answer written there counts
    function noteTexts() {
      return (pads[padKey] || []).filter(function (n) { return n.h; }).slice().sort(function (a, b) { return b.y - a.y; }).map(function (n) { var d = document.createElement('div'); d.innerHTML = n.h; return read(d, false); }).filter(Boolean);
    }
    function workspace(key, inner) {
      padKey = key; var n = (pads[key] || []).length;
      return '<div class="ck-wp" data-wp>' + '<div class="wp-lines">' + inner + '</div><div class="wp-notes"></div>' + (n ? '' : '<span class="wp-tip">Tap anywhere here to write your own working</span>') + '<!--dock--></div>';
    }
    // the box to write in (and what is said back) sits in the bottom right of the workspace, under the lines, so it never covers them
    var docked = function (w, inside) { return w.replace('<!--dock-->', '<div class="wp-dock">' + inside + '</div>'); };
    var micSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
    var micBtn = function () { return window.LMPad && LMPad.canHear() ? '<button class="b o ck-mic" type="button" data-do="mic" aria-pressed="false">' + micSvg + '<span>Say it</span></button>' : ''; };
    var heardLine = '<p class="ck-heard" aria-live="polite"></p>';
    function nudge() { var t = S.say || (S.tell === 'ok' ? pick('follows', S.lines.length + S.gl.length) : S.tell === 'on' ? pick('written', S.lines.length + S.gl.length) : S.tell) || ''; return t ? '<p class="nudge" role="status">' + esc(t) + '</p>' : ''; }
    function row(r) {
      var R = S.rows[r.id], st = R.state === 'pending' || R.state === 'again' ? '' : R.state, m = R.m && D.MIS[R.m];
      var c = st === 'known' ? known[r.id] === 'here' ? '' : ' in ' + esc(D.titles[known[r.id]] || 'another lesson') : m && st !== 'yes' ? '. ' + (st === 'fixed' ? 'Was: ' : 'Likely cause: ') + T(m.t) : '';
      return '<li><span class="dot ' + st + '">' + (st === 'yes' || st === 'fixed' || st === 'known' ? tick : st === 'no' ? cross : '') + '</span><span>' + T(r.t) + '<small>' + (st === 'yes' && R.go2 ? said.second : said[st]) + c + '</small>' + sure(r.id) + '</span></li>';
    }
    function result() {
      var rows = X.ROWS.map(row).join('');
      var left = X.ROWS.filter(function (r) { var s = S.rows[r.id].state; return s !== 'yes' && s !== 'fixed' && s !== 'known'; }).length;
      return '<p class="ask" style="margin-bottom:4px">' + (left ? (left < 3 ? 'So close. ' : 'Good effort. ') + (left === 1 ? 'Just one idea' : left + ' ideas') + ' left to show.' : 'You did it. Lesson complete!') + '</p><p class="msg" style="margin:0">' + S.n + (S.n === 1 ? ' question' : ' questions') + ' answered.' + (left ? ' Come back to what’s left when you’re ready.' : ' You’ve shown every idea in this lesson, and that’s something to be proud of.' + (o.after ? ' ' + esc(o.after()) : '')) + '</p><ul class="res">' + rows + '</ul><div class="row">' + (left ? '<button class="b" type="button" data-do="left">Practise what’s left</button>' : o.onMap ? '<button class="b" type="button" data-do="map">Back to map</button>' : '') + '<button class="b' + (left || o.onMap ? ' o' : '') + '" type="button" data-do="reset">Start again</button>' + '</div>';
    }
    function restore() { var b = box(); if (b && draft.box) b.set(draft.box); if (draft.on) sheet.querySelectorAll('input[name="' + uid + '"]').forEach(function (x) { x.checked = draft.on.indexOf(x.value) >= 0; }); }
    // long working: keep the box and buttons, or what was said about the line, on the screen
    function seen() { var x = sheet.querySelector('.box') || sheet.querySelector('form'); if (x && x.getBoundingClientRect().bottom > innerHeight - 12) x.scrollIntoView({ block: 'end' }); }
    // an answer that couldn’t be read stays in the box to be put right
    function put(v) { if (box() && v) { draft.box = v; box().set(v); box().focus(); } }
    function toTop() { if (sheet.getBoundingClientRect().top < (P ? 80 : 0)) sheet.scrollIntoView({ block: 'start' }); }

    sheet.addEventListener('input', function (ev0) { if (ev0.target && ev0.target.closest && ev0.target.closest('.ck-why')) whyText = ev0.target.value; var b = box(), ta = sheet.querySelector('.ck-rl textarea'); if (ta && ta.scrollHeight > ta.clientHeight + 2) { var rl = ta.parentNode, n = Math.ceil((ta.scrollHeight - 4) / 34); rl.style.setProperty('--n', n); while (rl.querySelectorAll('i').length < n) rl.insertBefore(document.createElement('i'), ta); } draft = { tx: ta ? ta.value : undefined, box: b ? b.get() : '', on: [].slice.call(sheet.querySelectorAll('input[name="' + uid + '"]:checked')).map(function (x) { return x.value; }) }; });
    sheet.addEventListener('submit', function (e) {
      e.preventDefault(); if (S.form && box() && !box().text()) { e.target.querySelector('.msg').textContent = 'Fill in every gap first.'; box().focus(); return; }
      var f = e.target, q = Q[S.q], b = box(), text = b ? b.text() : '', held = b ? b.get() : '', had = S.q, gap = !!S.form, vals = gap && b && b.vals ? b.vals() : null, sent = function (e) { if (vals) e.f = vals; return e; }, on = [].slice.call(f.querySelectorAll('input[name="' + uid + '"]:checked')).map(function (x) { return Number(x.value); }), v;
      if (f.dataset.f === 'guided' && f.querySelector('.ck-plain')) { text = f.querySelector('.ck-plain').value.trim(); held = ''; };
      if (f.dataset.f === 'step') { if (text) { var n = S.W.steps.length + S.W.part.length; push({ e: 'step', t: text }); if (S.phase === 'wrong' && gap) slip = held; if (S.phase === 'ask' && !!S.form === gap && S.W && S.W.steps.length + S.W.part.length === n) put(held); } return; }
      if (f.dataset.f === 'guided') { if (text) { push({ e: 'guided', v: text, w: 1 }); if (S.phase === 'teach' && (S.say ? !/^Good idea/.test(S.say) : !S.tell)) put(held); toTop(); } return; }
      if (f.dataset.f === 'line') {
        if (!text) { f.querySelector('.msg').textContent = 'Write the next line first.'; return; }
        push({ e: 'line', t: text, k: 1 }); if (S.phase === 'wrong') slip = held; if (S.phase === 'ask' && S.q === had && S.say && !/^Good idea/.test(S.say)) put(held); if (S.q !== had || S.phase === 'teach') toTop(); else seen(); return;
      }
      v = q.k === 'text' ? f.querySelector('textarea').value.trim() : q.k === 'num' || q.k === 'expr' ? text : q.k === 'many' ? on : on.length ? on[0] : null;
      if (v === null || v === '') { f.querySelector('.msg').textContent = q.k === 'pick' ? 'Choose one.' : q.k === 'many' ? 'Tick at least one.' : q.k === 'text' ? 'Write your answer on the lines first.' : 'Type an answer first.'; return; }
      push({ e: 'answer', v: v }); if (S.phase === 'ask' && S.q === had && S.say) put(held); toTop();
    });
    // a line on the workspace is changed where it is: click it, write, Enter (Escape leaves it as it was)
    function editLine(wl, i) {
      var l = S.lines[i], q = Q[S.q]; if (!l || !o.makeEditor || wl.querySelector('.math-shortcut-editor')) return;
      var ed = o.makeEditor(' ', { hideShortcutHint: true, answer: true }), el = ed.container.querySelector('.math-shortcut-editor'), shut = false;
      el.classList.add('ck-in', 'wl-in'); el.spellcheck = false; el.setAttribute('aria-label', 'Change line ' + (i + 1));
      wl.innerHTML = ''; wl.appendChild(ed.container); ed.setHtml(window.LMPad ? LMPad.html(l.t) : esc(l.t));
      el.focus(); var sel = getSelection(), rg = document.createRange(); rg.selectNodeContents(el); rg.collapse(false); sel.removeAllRanges(); sel.addRange(rg);
      var end = function (keep) { if (shut) return; shut = true; var t = read(el, q.k === 'expr'); if (keep && t && t !== l.t) push({ e: 'reline', i: i, t: t }); else paint(); };
      el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); ev.stopImmediatePropagation(); end(true); } else if (ev.key === 'Escape') { ev.preventDefault(); end(false); } }, true);
      el.addEventListener('blur', function () { setTimeout(function () { if (!wl.contains(document.activeElement)) end(true); }, 0); });
    }
    host.querySelector('.ck').addEventListener('click', function (e) {
      var wl = e.target.closest('.wl[data-line]'); if (wl && !e.target.closest('button') && S.phase === 'ask') return editLine(wl, Number(wl.dataset.line));
      var b = e.target.closest('[data-do]'); if (!b) return; var d = b.dataset.do;
      if (d === 'undo') { if (ev.length < 2) return; ev.pop(); draft = {}; flash = ''; S = X.replay(ev); o.save(ev, known); if (P && P.finish) return P.again(S.at); paint(); }
      else if (d === 'on') P.next();
      else if (d === 'reset' || d === 'left') Promise.resolve(kept).then(function () { return o.again(d === 'left'); }).then(function (k) { known = k; X = K.make(D, known); ev = FRESH.slice(); draft = {}; flash = ''; reported = false; S = X.replay(ev); o.save(ev, known); if (P) return P.again(d === 'left' ? S.at : -1); paint(); toTop(); });
      else if (d === 'map') Promise.resolve(kept).then(o.onMap);
      else if (d === 'try' || d === 'how') { tried = d === 'try'; flash = ''; draft = {}; paint(); toTop(); if (box()) box().focus(); }
      else if (d === 'next') { push({ e: 'next' }); toTop(); }
      else if (d === 'nexton') { push({ e: 'next' }); P.next(); }
      else if (d === 'skip') { push({ e: 'skip' }); toTop(); }
      else if (d === 'free') push({ e: 'free' });
      else if (d === 'unline') push({ e: 'unline', i: Number(b.dataset.i) });
      else if (d === 'fsub') sendFrame();
      else if (d === 'mic') { if (hearing) LMPad.stop(); else { base = null; hearing = LMPad.mic({ text: spoke, heard: hearSoFar, pick: function (alts) { return LMPad.best(alts, ctxNow()); }, miss: function () { tellHeard('I didn’t catch that. Say it again, or type it.'); }, state: micState }); } }
      else if (d === 'say') saidStep();
      else if (d === 'shownext') saidStep(true);
      else if (d === 'own') { own = S.q; paint(); }
      else if (d === 'frame') { own = null; paint(); }
      else if (d === 'submit') { var bx = box(), tx = bx ? bx.text() : ''; if (!tx && !S.lines.length) { var mg = sheet.querySelector('.msg'); if (mg) mg.textContent = 'Write your answer on the line first.'; if (bx) bx.focus(); return; } if (tx) { var n0 = S.lines.length; push({ e: 'line', t: tx, k: 1 }); if (S.lines.length === n0 || S.phase !== 'ask') return; } var wq = Q[S.q], wt = sheet.querySelector('.ck-why textarea'); if (wq && wq.say && wq.pts && wt && !wt.value.trim()) { var mw = sheet.querySelector('.msg'); if (mw) mw.textContent = 'Write the words part of your answer in the box below the working too.'; wt.focus(); return; } push({ e: 'submit', k: 1, n: noteTexts(), w: wt ? wt.value.trim() : undefined }); toTop(); }
      else if (d === 'retry') { push({ e: 'retry' }); if (S.form && slip) put(slip); slip = null; } else if (d === 'help') { push({ e: 'help' }); toTop(); }
    });
    // ---- saying the working: what is heard goes into the box as maths ('x squared' is written x²); "next line" writes it down
    var hearing = null;
    function micState(on, why) {
      if (!on) hearing = null;
      sheet.querySelectorAll('.ck-mic').forEach(function (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.querySelector('span').textContent = on ? 'Stop' : 'Say it'; });
      if (why) { var m = sheet.querySelector('.msg'); if (m) m.textContent = why; }
    }
    // what is being said shows on the line as it is said, then is kept when the sentence ends
    var base = null, sp = {};
    // on a line of working, what is said is read as lines with their comments (LMPad.hear); 'divide both sides by 4', said as something to do on an empty line, is still carried out ('dividing both sides by 4' is a comment)
    var byLine = function (t) { return !!sheet.querySelector('form[data-f="line"]') && ((typedWas !== null ? typedWas : box() && box().text()) || talkNow || /\b[a-z]{3,}ing\b/i.test(t) || !LMPad.maths(t, ctxNow()).said); };
    function talkIs(t) { talkNow = t; var tk = sheet.querySelector('.wp-talk'); if (tk) { tk.hidden = !t; tk.querySelector('span').textContent = t; } }
    // the numbers in the question and the working so far: speech recognition runs "18 over 72" together as 1872, and these put it right
    function ctxNow() { var q = S.q && Q[S.q], tx = (q ? q.q : '') + ' ' + (S.phase === 'teach' && S.L ? X.lesson(S.L.m, S.L.row).g[0] : '') + ' ' + (S.lines || []).concat(S.gl || []).map(function (l) { return l.t; }).join(' '); return { nums: tx.replace(/`/g, ' ').match(/\d+(?:\.\d+)?/g) || [] }; }
    function tellHeard(t) { var x = sheet.querySelector('.ck-heard'); if (x) x.textContent = t; }
    var typedWas = null;
    function hearSoFar(t) {
      if (!t) return; var b = box(), gh = sheet.querySelector('.wp-ghosts');
      if (b && gh && byLine(t)) {
        tellHeard(''); if (base === null) base = b.text() ? b.get() + ' ' : ''; if (typedWas === null) typedWas = b.text();
        var v = LMPad.hear(sp, t, typedWas, ctxNow(), true), tk = sheet.querySelector('.wp-talk'), c = v.cur.c || (v.none ? talkNow : '');
        LMPad.ghost(gh, v.done); b.set(LMPad.html(v.cur.t)); if (tk) { tk.hidden = !c; tk.querySelector('span').textContent = c; } return;
      }
      tellHeard('“' + t + '”'); if (!b) return;
      if (base === null) base = b.text() ? b.get() + ' ' : '';
      var m = LMPad.maths(t, ctxNow()), all = (m.lines || []).concat(m.t).join(' '); b.set(base + LMPad.html(base ? all : LMPad.bare(all)));
    }
    function spoke(raw) {
      if (!sheet.isConnected) return LMPad.stop();
      var whyIn = sheet.querySelector('.ck-why textarea');
      if (whyIn && document.activeElement === whyIn) { whyIn.value = (whyIn.value ? whyIn.value.replace(/\s*$/, ' ') : '') + raw.replace(/\s*\bnew line\b\s*/gi, '\n').replace(/^./, function (c) { return whyIn.value ? c : c.toUpperCase(); }); whyText = whyIn.value; tellHeard(''); return; }
      var b = box(), plainIn = sheet.querySelector('.ck-plain'), m = LMPad.maths(raw, ctxNow());
      if (b && base !== null) { b.set(base.replace(/ $/, '')); } base = null; typedWas = null;
      var gh = sheet.querySelector('.wp-ghosts'); if (gh) gh.innerHTML = '';
      if (b && byLine(raw)) {
        sp.c = talkNow; var at = S.q, mine = sp, v = LMPad.hear(sp, raw, b.text(), ctxNow());
        tellHeard(v.none ? 'I didn’t catch any maths in “' + raw + '”. Say it again, or type it.' : ''); if (v.none) return talkIs(talkNow);
        // each finished line goes down with its comment, and is checked as it lands; one that needs looking at stops there
        for (var li = 0; li < v.done.length; li++) { talkIs(''); b.set(''); push({ e: 'line', t: v.done[li].t, c: v.done[li].c || undefined, k: 1 }); if (S.phase !== 'ask' || S.q !== at) { sp = {}; return; } b = box(); if (!b) return; }
        sp = mine; talkIs(v.cur.c); b.set(v.cur.t ? LMPad.html(v.cur.t) : ''); sp.t = b.text(); draft.box = b.get(); b.focus(); return;
      }
      tellHeard(!m.t && !(m.lines || []).length && !m.note && !m.send ? 'I didn’t catch any maths in “' + raw + '”. Say it again, or type it.' : '');
      if (!b && plainIn) { plainIn.value = (plainIn.value ? plainIn.value + ' ' : '') + raw; plainIn.focus(); return; }
      if (!b || !m.t && !m.send) return;
      // whole lines said before the last one ('… so x = 4') go down first, each checked as it lands
      var fS = sheet.querySelector('form[data-f="step"]'), f0 = sheet.querySelector('form[data-f="line"]') || fS, down = function (t) { if (!fS) return push({ e: 'line', t: t, k: 1 }); var n = S.W ? S.W.steps.length + S.W.part.length : 0; push({ e: 'step', t: t }); if (S.W && S.W.steps.length + S.W.part.length === n) { var bb = box(); if (bb) bb.set(LMPad.html(t)); stuck = true; } }, stuck = false;
      // a finished line in the box and a new statement said after it ('k = 10/4' after 'y = kx'): the box goes down as its own line first
      if (f0 && b.text() && LMPad.fresh(b.text(), (m.lines && m.lines[0]) || m.t)) { down(b.text()); if (S.phase !== 'ask' || stuck) return; b = box(); if (!b) return; b.set(''); }
      if (f0 && m.lines && m.lines.length) { var before = b.text(); for (var i = 0; i < m.lines.length; i++) { down(i === 0 && before ? before + ' ' + m.lines[i] : LMPad.bare(m.lines[i])); if (S.phase !== 'ask' || stuck) return; } b = box(); if (!b) return; b.set(''); m.t = LMPad.bare(m.t); }
      // what was said in words is a comment: beside the line being written, or beside the line above when nothing is being written
      if (m.note && !fS) {
        if (m.t || b.text()) { talkNow = talkNow ? talkNow + '; ' + m.note : m.note; var tk = sheet.querySelector('.wp-talk'); if (tk) { tk.hidden = false; tk.querySelector('span').textContent = talkNow; } }
        else { push({ e: 'line', t: '', c: m.note, k: 1 }); return; }
      }
      if (m.t) {
        var on = !!b.text(), joined = on ? b.text() + ' ' + m.t : LMPad.bare(m.t), cut = LMPad.chain(joined).split(/\s*¶\s*/);
        // carrying on the line turned it into a new statement ('y = k/x' then '= k/4 = 10'): the finished part goes down first
        if (f0 && cut.length > 1) { for (var ci = 0; ci < cut.length - 1; ci++) { down(cut[ci]); if (S.phase !== 'ask' || stuck) return; } b = box(); if (!b) return; b.set(LMPad.html(cut[cut.length - 1])); }
        else { var add = LMPad.html(on ? m.t : LMPad.bare(m.t)); b.set((on ? b.get() + ' ' : '') + add); }
        draft.box = b.get(); b.focus();
      }
      else if (!m.send) return;
      if (m.send && b.text()) { var f = sheet.querySelector('form[data-f]'); if (f) f.requestSubmit(); }
    }
    paint();
  }
  window.LMCheck = { mount: mount, read: read, text: T, nice: nice, kit: { parseLine: parseLine, given: given, named: named, autoOpen: autoOpen, lineAt: lineAt } };
})();
