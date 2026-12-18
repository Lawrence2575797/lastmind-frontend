/* The lesson check on the page: LMCheck.mount(host, { data, known, events, save(events), onResult(result) }). Rules are in core.js. */
(function () {
  var K = window.LMCheckCore, T = K.text, E = K.Engine;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var tick = '<svg viewBox="0 0 12 12"><path d="M2 6.5 5 9.5 10 3"/></svg>', cross = '<svg viewBox="0 0 12 12"><path d="M3 3 9 9M9 3 3 9"/></svg>';
  var said = { yes: 'Mastered', fixed: 'Mastered, after it was taught', no: 'Not mastered yet', known: 'Already shown', '': 'Not assessed' };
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
    line: ['Hmm, that line doesn’t follow from the one above. Easily done, so have another look.', 'Something slipped in that line. Check it against the one above.'],
    done: ['All the way to the end. That was a lot to hold in your head, and you did it.', 'Every line follows. That’s lovely work.'],
    doneAgain: ['You got to the end, even after it got tricky. That takes real patience.', 'You stuck with it, and you got there. Well done.'],
  };
  var pick = function (k, n) { return SAY[k][n % SAY[k].length]; };

  function mount(host, o) {
    var D = o.data, known = o.known || {}, X = K.make(D, known), Q = D.Q, ev = (o.events || []).slice(), FRESH = [{ e: 'start' }], draft = {}, flash = '', S, uid = 'ck' + Math.random().toString(36).slice(2, 7);
    if (!ev.length) ev = FRESH.slice();                             // the first question shows straight away
    try { S = X.replay(ev); } catch (e) { ev = FRESH.slice(); S = X.replay(ev); }
    host.innerHTML = '<div class="ck"><div class="ck-sheet"></div></div>';
    var sheet = host.querySelector('.ck-sheet'), box = function () { return sheet.querySelector('.ck-in'); };
    var reported = S.phase === 'done', kept = null;
    if (reported) kept = o.onResult({});                            // finished on an earlier visit: make sure the lesson counts as done

    // how many questions in a row have been right first time
    function streak() {
      var n = 0, a = X.replay(ev.slice(0, 1));
      for (var i = 1; i < ev.length; i++) { var b = X.replay(ev.slice(0, i + 1)); if (b.phase === 'wrong' || ev[i].e === 'help') n = 0; else if (ev[i].e === 'answer' && !a.tries && b.n !== a.n) n++; a = b; }
      return n;
    }
    function reply(e, was) {
      var last = S.phase === 'ask' && S.role === 'main' && was.role !== 'probe' && S.main > 1 && S.main === X.total(S) ? ' Last one now.' : '';
      if (e.e === 'help') return S.phase === 'teach' ? pick('stuck', S.n) : S.role === 'probe' && was.role !== 'probe' ? 'That’s okay. Let’s start with a smaller piece of it.' : '';
      if (e.e === 'guided') return S.phase !== 'teach' ? pick('taught', S.n) : '';
      if (e.e !== 'answer' || S.phase === 'wrong' || was.n === S.n) return '';
      if (S.role === 'follow' && was.q !== S.q && was.tries) return 'You got there, well done. Try one more like it, so it really sticks.';
      if (was.role === 'probe') return pick(was.tries ? 'again' : 'small', S.n);
      if (was.tries) return pick('again', S.n) + last;
      var run = streak();
      return (run === 3 ? 'That’s three in a row. You’re on a roll.' : run === 5 ? 'Five in a row! This is seriously good work.' : run === 8 ? 'Eight in a row. Wow.' : pick('yes', S.n)) + last;
    }
    function push(e) {
      var was = S; ev.push(e); draft = {}; S = X.replay(ev); o.save(ev, known);
      flash = reply(e, was);
      if (S.phase === 'done' && !reported) { reported = true; kept = o.onResult(X.result(S)); }
      paint();
    }
    function working(q, W, wrongLine) {
      return '<div class="work">' + E.start(E.make(q.st, q.goal)).map(line).join('') + W.steps.map(function (s) { return '<div class="gap"></div><div class="said">' + esc(s.said) + '</div>' + s.lines.map(line).join(''); }).join('') + W.part.map(function (p) { return '<div class="gap"></div><div class="said">' + esc(p).replace(/-/g, '−').replace('=', ' = ') + '</div>'; }).join('') + (wrongLine ? '<div class="gap"></div><div class="struck">' + esc(wrongLine).replace(/-/g, '−') + '</div>' : '') + '</div>';
    }
    var opts = function (q, type) { return q.o.map(function (x, i) { return '<label class="opt"><input type="' + type + '" name="' + uid + '" value="' + i + '"' + (S.off.indexOf(i) >= 0 ? ' disabled' : '') + '><span>' + T(x[0]) + '</span></label>'; }).join(''); };
    var prompt = function (q) { return '<p class="ask">' + T(q.q) + (q.k === 'step' ? '' : '') + '</p>' + (q.svg || '') + (q.g ? K.graph(q.g, q.lab) : '') + (q.tab ? K.table(q.tab) : ''); };

    function paint() {
      var q = S.q && Q[S.q], h = '', top = '';
      if (S.phase === 'done') h = result();
      else {
        top = '<div class="top"><span>' + (S.role === 'main' ? 'Question ' + S.main + ' of ' + X.total(S) : S.role === 'probe' ? 'A smaller question' : 'One more on this') + '</span>' + (ev.length > 1 ? '<button type="button" data-do="undo">Undo</button>' : '') + '</div>';
        h = flash ? '<p class="flash" role="status">' + flash + '</p>' : '';
        if (S.phase === 'teach') h += teach();
        else {
          h += prompt(q);
          if (q.k === 'step') h += working(q, S.W, S.phase === 'wrong' ? S.typed : '');
          if (S.phase === 'wrong') h += wrong(q);
          else if (S.phase === 'marked') h += '<div class="box" role="status"><p><b>' + pick(S.tries || Object.keys(S.wrong || {}).length || Object.keys(S.helped || {}).length ? 'doneAgain' : 'done', S.n) + '</b></p></div><div class="row"><button class="b" type="button" data-do="next">Next question</button></div>';
          else h += form(q);
          if (ev.length === 1) h += skipped();
        }
      }
      sheet.innerHTML = top + h; restore();
      var f = box() || sheet.querySelector('[data-do=next]') || sheet.querySelector('.box button'); if (f && ev.length > 1) f.focus({ preventScroll: true });
    }
    function skipped() {
      var k = X.ROWS.filter(function (r) { return S.rows[r.id].state === 'known' && known[r.id] !== 'here'; });
      return k.length ? '<p class="ck-soft">Not asked, because you have already shown ' + (k.length === 1 ? 'it' : 'them') + ' in other lessons: ' + k.map(function (r) { return T(r.t); }).join('; ') + '.</p>' : '';
    }
    function form(q) {
      var f = '', again = S.tries ? 'Take your time.' : '';
      if (q.k === 'step') return '<form data-f="step" autocomplete="off"><label class="lab" for="' + uid + 'b">' + esc(E.question(S.W.st) || 'Next line') + '</label><input class="ck-in" id="' + uid + 'b" type="text" maxlength="120" autocapitalize="off" spellcheck="false" enterkeyhint="done"><div class="row"><button class="b">Write it</button><button class="b o" type="button" data-do="help">I’m stuck</button></div><p class="msg" role="status">' + esc(S.W.say || again) + '</p></form>';
      if (q.k === 'pick') f = '<fieldset><legend>Choose one</legend>' + opts(q, 'radio') + '</fieldset>';
      if (q.k === 'many') f = '<fieldset><legend>Tick every one that fits</legend>' + opts(q, 'checkbox') + '</fieldset>';
      if (q.k === 'num' || q.k === 'expr') f = '<label class="lab" for="' + uid + 'b">Your answer</label><input class="ck-in" id="' + uid + 'b" type="text" inputmode="text" maxlength="60" autocapitalize="off" spellcheck="false" enterkeyhint="done">' + (q.unit ? ' <span class="ck-unit">' + T(q.unit) + '</span>' : '');
      return '<form data-f="answer" autocomplete="off">' + f + '<div class="row"><button class="b">Answer</button><button class="b o" type="button" data-do="help">Not sure</button></div><p class="msg" role="status">' + esc(S.say || again) + '</p></form>';
    }
    function wrong(q) {
      var twice = S.last && S.last.twice, g = S.given, a = q.k === 'num' || q.k === 'expr' ? '<p>You wrote ' + (q.k === 'expr' ? T('`' + g + '`') : esc(g).replace(/-/g, '−')) + '.</p>' : q.k === 'pick' ? '<p>You chose ' + T(q.o[g][0]) + '.</p>' : q.k === 'many' ? '<p>You ticked ' + (g.length ? g.map(function (i) { return T(q.o[i][0]); }).join(', ') : 'nothing') + '.</p>' : '';
      var t = twice ? pick('twice', S.n) : pick(q.k === 'step' ? 'line' : 'wrong', S.n + (S.tries || 1) - 1);
      var tr = '<button class="b' + (twice ? ' o' : '') + '" type="button" data-do="retry">Try again</button>', sh = '<button class="b' + (twice ? '' : ' o') + '" type="button" data-do="help">Show me</button>';
      return '<div class="box" role="status">' + a + '<p><b>' + t + '</b></p>' + '<div class="row">' + (twice ? sh + tr : tr + sh) + '</div></div>';
    }
    function teach() {
      var L = X.lesson(S.L.m, S.L.row);
      return '<div class="teach"><p class="ask">' + T(L.clash) + '</p><form data-f="guided" autocomplete="off"><label class="lab" for="' + uid + 'b">' + T(L.g[0]) + '</label><input class="ck-in" id="' + uid + 'b" type="text" maxlength="60" autocapitalize="off" spellcheck="false"><div class="row"><button class="b">Check</button></div><p class="msg" role="status">' + (S.gw > 1 ? T(L.g[2]) : S.gw ? 'Not yet, and that’s fine. Have a read of the explanation below, then try again.' : '') + '</p></form><details' + (S.gw ? ' open' : '') + '><summary>Explain it</summary><ul>' + L.teach.map(function (x) { return '<li>' + T(x) + '</li>'; }).join('') + '</ul></details></div>';
    }
    function result() {
      var rows = X.ROWS.map(function (r) {
        var R = S.rows[r.id], st = R.state === 'pending' || R.state === 'again' ? '' : R.state, m = R.m && D.MIS[R.m];
        var c = st === 'known' ? known[r.id] === 'here' ? '' : ' in ' + esc(D.titles[known[r.id]] || 'another lesson') : m && st !== 'yes' ? '. ' + (st === 'fixed' ? 'Was: ' : 'Likely cause: ') + T(m.t) : '';
        return '<li><span class="dot ' + st + '">' + (st === 'yes' || st === 'fixed' || st === 'known' ? tick : st === 'no' ? cross : '') + '</span><span>' + T(r.t) + '<small>' + said[st] + c + '</small></span></li>';
      }).join('');
      var left = X.ROWS.filter(function (r) { var s = S.rows[r.id].state; return s !== 'yes' && s !== 'fixed' && s !== 'known'; }).length;
      return '<p class="ask" style="margin-bottom:4px">' + (left ? (left < 3 ? 'So close. ' : 'Good effort. ') + (left === 1 ? 'Just one idea' : left + ' ideas') + ' left to show.' : 'You did it. Lesson complete!') + '</p><p class="msg" style="margin:0">' + S.n + (S.n === 1 ? ' question' : ' questions') + ' answered.' + (left ? ' Come back to what’s left when you’re ready.' : ' You’ve shown every idea in this lesson, and that’s something to be proud of.') + '</p><ul class="res">' + rows + '</ul><div class="row">' + (left ? '<button class="b" type="button" data-do="left">Practise what’s left</button>' : o.onMap ? '<button class="b" type="button" data-do="map">Back to the map</button>' : '') + '<button class="b' + (left || o.onMap ? ' o' : '') + '" type="button" data-do="reset">Start again</button>' + (ev.length > 1 ? '<button class="b o" type="button" data-do="undo">Undo</button>' : '') + '</div>';
    }
    function restore() { var b = box(); if (b && draft.box) b.value = draft.box; if (draft.on) sheet.querySelectorAll('input[name="' + uid + '"]').forEach(function (x) { x.checked = draft.on.indexOf(x.value) >= 0; }); }
    function toTop() { if (sheet.getBoundingClientRect().top < 0) sheet.scrollIntoView({ block: 'start' }); }

    sheet.addEventListener('input', function () { var b = box(); draft = { box: b ? b.value : '', on: [].slice.call(sheet.querySelectorAll('input[name="' + uid + '"]:checked')).map(function (x) { return x.value; }) }; });
    sheet.addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, q = Q[S.q], b = box(), text = b ? b.value.trim() : '', on = [].slice.call(f.querySelectorAll('input[name="' + uid + '"]:checked')).map(function (x) { return Number(x.value); }), v;
      if (f.dataset.f === 'step') { if (text) { var n = S.W.steps.length + S.W.part.length; push({ e: 'step', t: text }); if (S.phase === 'ask' && S.W.steps.length + S.W.part.length === n && box()) { box().value = text; box().select(); } } return; }
      if (f.dataset.f === 'guided') { if (text) { push({ e: 'guided', v: text }); toTop(); } return; }
      v = q.k === 'num' || q.k === 'expr' ? text : q.k === 'many' ? on : on.length ? on[0] : null;
      if (v === null || v === '') { f.querySelector('.msg').textContent = q.k === 'pick' ? 'Choose one.' : q.k === 'many' ? 'Tick at least one.' : 'Type an answer first.'; return; }
      push({ e: 'answer', v: v }); toTop();
    });
    host.querySelector('.ck').addEventListener('click', function (e) {
      var b = e.target.closest('[data-do]'); if (!b) return; var d = b.dataset.do;
      if (d === 'undo') { if (ev.length < 2) return; ev.pop(); draft = {}; flash = ''; S = X.replay(ev); o.save(ev, known); paint(); }
      else if (d === 'reset' || d === 'left') Promise.resolve(kept).then(function () { return o.again(d === 'left'); }).then(function (k) { known = k; X = K.make(D, known); ev = FRESH.slice(); draft = {}; flash = ''; reported = false; S = X.replay(ev); o.save(ev, known); paint(); toTop(); });
      else if (d === 'map') Promise.resolve(kept).then(o.onMap);
      else if (d === 'next') { push({ e: 'next' }); toTop(); }
      else if (d === 'retry') push({ e: 'retry' }); else if (d === 'help') { push({ e: 'help' }); toTop(); }
    });
    paint();
  }
  window.LMCheck = { mount: mount };
})();
