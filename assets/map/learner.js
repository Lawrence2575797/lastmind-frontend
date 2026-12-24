/* What LastMind thinks the student can do, shown to the student. The rules for confidence and reviews are in assets/lessons/check/sure.js.
   LMLearner.finish(host, paper, st, o, save): a starting test has been marked: keep what it shows, and say where it leaves them.
   LMLearner.weak(host, o): the weak points: a question on each idea under 60% confidence, least sure first, one after another. o = { subject, onBack, ... } as for a lesson. */
(function () {
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var S = function () { return window.LMSure; }, L = function () { return window.LMLessons; };
  var TICK = '<svg viewBox="0 0 12 12"><path d="M2 6.5 5 9.5 10 3"/></svg>', CROSS = '<svg viewBox="0 0 12 12"><path d="M3 3 9 9M9 3 3 9"/></svg>';
  var bar = function (c) { return '<span class="ck-sure"><i><b style="width:' + c + '%"></b></i>' + c + '% confidence</span>'; };
  var page = function (title, body) { return '<section class="lx lx-lesson"><header class="lx-bar"><button type="button" class="create-back" data-back>← Map</button><div class="lx-way"><h1>' + esc(title) + '</h1></div><span class="lx-where"></span></header><div class="lx-stage"><div class="lx-part"><div class="lx-ask lx-alone"><div class="ck">' + body + '</div></div></div></div></section>'; };

  /* what the answers say. A question right says so about its own ideas, and makes the easier ideas under it likely. Wrong on both goes, or left blank, is a gap in one
     idea: the one that wrong answer points to, or the question's main one. Nothing already shown in a lesson is marked down by a likely. */
  function learn(paper, st, m, t) {
    var ch = {}, ok = {}, gapOf = {}, K = window.LMCheckCore, has = function (c) { return ch[c] || m[c]; };
    var up = function (c, v, n) { var old = has(c); if (old && old.s !== 'no' && S().now(old, t) >= v || old && old.s === 'no' && !n) return; ch[c] = { s: 'yes', from: 'test', at: t, c: v, n: (old && old.n || 0) + n }; };
    var last = function (q) { return st.second && st.second[q.part] || st.first[q.part]; };
    paper.questions.forEach(function (q) { if (!last(q).ok) return; ok[q.part] = true; [q.main].concat(q.also).forEach(function (c) { up(c, st.first[q.part].ok ? 75 : 65, 1); }); });
    paper.questions.forEach(function (q) { if (ok[q.part]) q.infer.forEach(function (c) { up(c, 60, 0); }); });
    (paper.both || []).forEach(function (x) { if (x.need.every(function (p) { return ok[p]; })) x.infer.forEach(function (c) { up(c, 60, 0); }); });
    if (paper.strong && Object.keys(ok).length >= paper.strong.from) Object.keys(paper.strong.if).forEach(function (p) { if (ok[p]) paper.strong.if[p].forEach(function (c) { up(c, 60, 0); }); });
    paper.questions.forEach(function (q) {
      if (ok[q.part]) return;
      var v = last(q).v, hit = v && Object.keys(q.w).filter(function (w) { return q.q.k === 'expr' ? K.equiv(v, w) : K.grade({ k: 'num', a: K.nums(w) }, v).ok; })[0], c = hit ? q.w[hit] : q.main;
      gapOf[q.part] = c; ch[c] = { s: 'no', from: 'test', at: t, c: 20, n: (m[c] && m[c].n || 0) + 1 };
    });
    ch[S().startKey(paper.subject)] = { s: 'yes', from: 'start', at: t };
    return { changes: ch, ok: ok, gapOf: gapOf };
  }

  async function finish(host, paper, st, o, save) {
    var m = await L().mastery.get(), before = await L().road(o.subject, false), got = learn(paper, st, m, Date.now());
    if (!st.kept) { await L().mastery.put(got.changes); st.kept = true; if (save) save(); }
    var after = await L().road(o.subject, false), list = L().lessonsOf(o.subject), ideas = L().ideasOf(o.subject), next = list[Math.min(after.at, list.length - 1)], all = Object.assign({}, m, got.changes);
    // steps: ideas in lessons still to do that will not be asked
    var steps = 0; list.forEach(function (l) { if (!after.done[l.id] && !after.known[l.id]) (ideas[l.id] || []).forEach(function (c) { if (all[c] && all[c].from === 'test' && all[c].s === 'yes') steps++; }); });
    var known = Object.keys(after.known).length, opened = list.filter(function (l) { return after.open[l.id] && !before.open[l.id] && !after.known[l.id]; }).length, right = Object.keys(got.ok).length, gaps = Object.keys(got.gapOf).length;
    var s = function (n, a, b) { return n > 0 ? '<li><b>' + n + '</b> ' + (n === 1 ? a : b) + '</li>' : ''; };
    host.innerHTML = page('Your starting point', '<p class="ask">' + right + ' out of ' + paper.total + (right >= 8 ? '. That’s a strong place to start from.' : right >= 4 ? '. You’ve got a good base to build on.' : '. Now your lessons can start where they’ll help most.') + '</p>'
      + '<ul class="lr-did">' + s(known, 'lesson you can skip', 'lessons you can skip') + s(steps, 'question taken out of other lessons', 'questions taken out of other lessons') + s(opened, 'more lesson unlocked', 'more lessons unlocked') + s(gaps, 'question added to your weak points', 'questions added to your weak points') + '</ul>'
      + '<ul class="res lr-res">' + paper.questions.map(function (q) {
          var yes = got.ok[q.part], a = st.first[q.part];
          return '<li><span class="dot ' + (yes ? 'yes' : 'no') + '">' + (yes ? TICK : CROSS) + '</span><span>' + esc(q.name) + '<small>' + (yes ? a.ok ? 'Right' : 'Right on your second go' : a.blank && !(st.second && !st.second[q.part].blank) ? 'Left blank' : 'Not there yet') + '</small>' + bar(S().now(all[yes ? q.main : got.gapOf[q.part]])) + '</span></li>';
        }).join('') + '</ul>'
      + '<p class="ck-soft">Confidence is how sure LastMind is that you can do something. It goes up as you get questions right, and slips if you haven’t used an idea for a while.</p>'
      + (window.LMSkip && !after.deep ? '<div class="row"><button class="b" type="button" data-deep>Go on to part 2</button><button class="b o" type="button" data-next>Start ' + esc(next.title) + '</button></div><p class="ck-soft">Part 2 goes through the course lesson by lesson, and takes out the ones you already know.</p><div class="row">' : '<div class="row"><button class="b" type="button" data-next>Start ' + esc(next.title) + '</button>') + (gaps ? '<button class="b o" type="button" data-weak>Go through weak points</button>' : '') + '</div>');
    if (window.LMXmas) window.LMXmas.lesson(host);
    host.querySelector('[data-back]').addEventListener('click', function () { o.onBack(); });
    host.querySelector('[data-next]').addEventListener('click', function () { L().openLesson(host, next.id, o); });
    var dp = host.querySelector('[data-deep]'); if (dp) dp.addEventListener('click', function () { if (o.onOpen) o.onOpen('skip-test'); window.LMSkip.open(host, o); });
    var w = host.querySelector('[data-weak]'); if (w) w.addEventListener('click', function () { if (o.onOpen) o.onOpen('weak-points'); weak(host, o); });
    host.scrollIntoView({ block: 'start' });
  }

  // the weak points: one question on each, least sure first, moving on like the practice questions. The list is fixed when the page opens.
  async function weak(host, o) {
    host.innerHTML = '<div class="lx-loading lx-opening"><span class="lm-loading" role="status" aria-label="Loading"><i></i><i></i><i></i></span></div>';
    var gen = host._lrGen = (host._lrGen || 0) + 1, m = await L().mastery.get(), me = await L().me(), list = L().lessonsOf(o.subject), ideas = L().ideasOf(o.subject), of = {};
    list.forEach(function (l) { (ideas[l.id] || []).forEach(function (c) { if (!of[c]) of[c] = l; }); });                    // the lesson each idea is taught in: the first that asks about it
    var rows = S().weak(m, Date.now()).filter(function (x) { return of[x.id]; }), some = Object.keys(m).some(function (c) { return S().isIdea(c) && of[c]; }), at = 0, up = 0, was = {};
    rows.forEach(function (x) { was[x.id] = x.c; });
    if (host._lrGen !== gen) return;
    var shell = function (body) { host.innerHTML = page('Weak points', body); if (window.LMXmas) window.LMXmas.lesson(host); host.querySelector('[data-back]').addEventListener('click', function () { o.onBack(); }); };
    if (!rows.length) return shell('<p class="ask">' + (some ? 'Nothing here right now.' : 'Nothing here yet.') + '</p><p class="ck-soft">' + (some ? 'Every idea you’ve met so far is at ' + S().WEAK + '% confidence or more.' : 'Questions show up here once you’ve answered some and LastMind can see which need more work.') + '</p>');
    async function show() {
      var x = rows[at], set = await L().ideaSet(o.subject, of[x.id].id); if (host._lrGen !== gen) return;
      if (!set) return shell('<p class="ck-soft">Your weak points couldn’t load. Check your internet connection and try again.</p><div class="row"><button class="b" type="button" data-retry>Try again</button></div>'), host.querySelector('[data-retry]').addEventListener('click', show);
      // an idea with no question of its own is only checked inside a worked question (a plan entry with parts): ask that one
      var a = set.data.C[x.id], ask = !a ? [] : a.main || a.spare ? [x.id] : set.data.plan.filter(function (p) { return typeof p !== 'string' && (p.parts || []).indexOf(x.id) >= 0; }).slice(0, 1);
      if (!ask.length) return next();
      shell('<div class="bk-nav"><button type="button" class="b o" data-prev' + (at ? '' : ' disabled') + '>← Previous</button><span>Weak point ' + (at + 1) + ' of ' + rows.length + '</span><button type="button" class="b o" data-skip>Skip →</button></div><div class="bk-q"></div>');
      host.querySelector('[data-prev]').addEventListener('click', function () { if (at > 0) { at--; show(); } });
      host.querySelector('[data-skip]').addEventListener('click', next);
      L().questions(host.querySelector('.bk-q'), set.data, ask, { have: m, me: me, lesson: set.lesson.id, label: at < rows.length - 1 ? 'Next weak point' : 'Finish', done: next,
        end: function (ok) { if (ok && S().now(m[x.id]) >= S().WEAK && !x.gone) { x.gone = 1; up++; } },
        note: function () { var c = S().now(m[x.id]), w = was[x.id]; return c >= S().WEAK ? 'Confidence is up from ' + w + '% to ' + c + '%, so this one leaves your weak points.' : c > w ? 'Confidence is up from ' + w + '% to ' + c + '%.' : 'This one stays on your list for now.'; } });
      host.scrollIntoView({ block: 'start' });
    }
    function next() {
      if (at < rows.length - 1) { at++; return show(); }
      shell('<p class="ask">That’s every weak point for now.</p><p class="ck-soft">' + (up ? up + (up === 1 ? ' has' : ' have') + ' left the list. ' : '') + 'They come back here if LastMind is still unsure, or if you haven’t used them for a while.</p><div class="row"><button class="b" type="button" data-map>Back to map</button></div>');
      host.querySelector('[data-map]').addEventListener('click', function () { o.onBack(); });
    }
    show();
  }
  window.LMLearner = { page: page, finish: finish, weak: weak, learn: learn };
})();
