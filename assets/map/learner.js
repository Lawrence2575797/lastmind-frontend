/* What LastMind thinks the student can do, shown to the student. The rules for confidence and reviews are in assets/lessons/check/sure.js.
   LMLearner.finish(host, paper, st, o, save): a starting test has been marked: keep what it shows, and say where it leaves them.
   LMLearner.weak(host, o): the weak points: a question on each idea under 60% confidence, least sure first, one after another. o = { subject, onBack, ... } as for a lesson. */
(function () {
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var S = function () { return window.LMSure; }, L = function () { return window.LMLessons; };
  var TICK = '<svg viewBox="0 0 12 12"><path d="M2 6.5 5 9.5 10 3"/></svg>', CROSS = '<svg viewBox="0 0 12 12"><path d="M3 3 9 9M9 3 3 9"/></svg>';
  var bar = function (c) { return '<span class="ck-sure"><i><b style="width:' + c + '%"></b></i>' + c + '% confidence</span>'; };
  var page = function (title, body) { return '<section class="lx lx-lesson"><header class="lx-bar"><button type="button" class="create-back" data-back>← Map</button><div class="lx-way"><h1>' + esc(title) + '</h1></div><span class="lx-where"></span></header><div class="lx-stage"><div class="lx-part"><div class="lx-ask lx-alone"><div class="ck">' + body + '</div></div></div></div></section>'; };

  /* what the answers say (the papers are made by compile-backend/papers/starting-tests.js).
     The early lessons are asked about in depth (q.lesson). A question right shows its own ideas; every question on a lesson right, and the lesson is skipped. One that is wrong is a gap
     in one idea: the one that wrong answer points to, or the question's main one. One left blank says nothing: the lesson just stays in.
     Further on (q.open) a right answer only unlocks those lessons. It never marks them, or any idea in them, as known, and a wrong one is not a gap. */
  function learn(paper, st, m, t) {
    var ch = {}, ok = {}, gapOf = {}, K = window.LMCheckCore, all = {}, skipped = [], opened = [], ideas = L().ideasOf(paper.subject);
    var last = function (q) { return st.second && st.second[q.part] || st.first[q.part]; };
    var up = function (c, v) { var old = ch[c] || m[c]; if (old && old.s !== 'no' && S().now(old, t) >= v) return; ch[c] = { s: 'yes', from: 'test', at: t, c: v, n: (old && old.n || 0) + 1 }; };
    paper.questions.forEach(function (q) {
      var a = last(q), hit; if (a.ok) ok[q.part] = true;
      if (q.open) { if (a.ok) q.open.forEach(function (l) { opened.push(l); ch['open.' + l] = { s: 'yes', from: 'test', at: t }; }); return; }
      var l = all[q.lesson] = all[q.lesson] || { n: 0, got: 0, asked: [] }; l.n++; l.asked.push(q.main);
      if (a.ok) { l.got++; return up(q.main, 75); }
      if (a.blank) return;
      hit = Object.keys(q.w).filter(function (w) { return q.q.k === 'expr' ? K.equiv(a.v, w) : q.q.k === 'pick' ? String(a.v) === w : K.grade({ k: 'num', a: K.nums(w), ord: q.q.ord }, a.v).ok; })[0];
      gapOf[q.part] = hit ? q.w[hit] : q.main;
    });
    paper.questions.forEach(function (q) { if (!q.open && ok[q.part]) q.also.forEach(function (c) { up(c, 65); }); });
    Object.keys(gapOf).forEach(function (p) { var c = gapOf[p]; ch[c] = { s: 'no', from: 'test', at: t, c: 20, n: (m[c] && m[c].n || 0) + 1 }; });
    L().lessonsOf(paper.subject).forEach(function (l) {
      var a = all[l.id]; if (!a || a.got < a.n || m['lesson.' + l.id]) return;
      Object.assign(ch, S().passed(Object.assign({}, m, ch), ideas[l.id] || [], a.asked, l.id, t, skipped.length)); skipped.push(l.id);
    });
    ch[S().startKey(paper.subject)] = { s: 'yes', from: 'start', at: t }; ch[S().deepKey(paper.subject)] = { s: 'yes', from: 'start', at: t };
    return { changes: ch, ok: ok, gapOf: gapOf, skipped: skipped, opened: opened };
  }

  async function finish(host, paper, st, o, save) {
    var m = await L().mastery.get(), before = await L().road(o.subject, false), got = learn(paper, st, m, Date.now());
    if (!st.kept) { await L().mastery.put(got.changes); st.kept = true; if (save) save(); }
    var after = await L().road(o.subject, false), list = L().lessonsOf(o.subject), ideas = L().ideasOf(o.subject), next = list[Math.min(after.at, list.length - 1)], all = Object.assign({}, m, got.changes);
    var last = function (q) { return st.second && st.second[q.part] || st.first[q.part]; };
    // steps: ideas in lessons still to do that will not be asked
    var steps = 0; list.forEach(function (l) { if (!after.done[l.id] && !after.known[l.id]) (ideas[l.id] || []).forEach(function (c) { if (all[c] && all[c].from === 'test' && all[c].s === 'yes') steps++; }); });
    var known = Object.keys(after.known).length, opened = list.filter(function (l) { return after.open[l.id] && !before.open[l.id] && !after.known[l.id]; }).length, right = Object.keys(got.ok).length, gaps = Object.keys(got.gapOf).length;
    var s = function (n, a, b) { return n > 0 ? '<li><b>' + n + '</b> ' + (n === 1 ? a : b) + '</li>' : ''; };
    var back_ = encodeURIComponent('/learn/?test=' + paper.subject);
    host.innerHTML = page('Your starting point', '<p class="ask">' + right + ' out of ' + paper.total + (right >= paper.total * .75 ? '. That’s a strong place to start from.' : right >= paper.total * .35 ? '. You’ve got a good base to build on.' : '. Now your lessons can start where they’ll help most.') + '</p>'
      + '<ul class="lr-did">' + s(known, 'lesson you can skip', 'lessons you can skip') + s(steps, 'question taken out of other lessons', 'questions taken out of other lessons') + s(opened, 'more lesson unlocked', 'more lessons unlocked') + s(gaps, 'question added to your weak points', 'questions added to your weak points') + '</ul>'
      + '<ul class="res lr-res">' + paper.questions.map(function (q) {
          var yes = got.ok[q.part], blank = !yes && last(q).blank, c = all[yes ? q.main : got.gapOf[q.part]];
          return '<li><span class="dot ' + (yes ? 'yes' : blank ? '' : 'no') + '">' + (yes ? TICK : blank ? '' : CROSS) + '</span><span>' + esc(q.name) + '<small>' + (q.open ? (yes ? 'Right: lesson unlocked' : blank ? 'Left blank' : 'Not there yet') : yes ? 'Right' : blank ? 'Left blank' : 'Not there yet') + '</small>' + (q.open || blank || !c ? '' : bar(S().now(c))) + '</span></li>';
        }).join('') + '</ul>'
      + '<p class="ck-soft">Confidence is how sure LastMind is that you can do something. It goes up as you get questions right, and slips if you haven’t used an idea for a while.</p>'
      + (o.free ? '<div class="lr-next"><p class="ask">Next: ' + esc(next.title) + '</p><p class="ck-soft">' + (o.free === 'guest' ? 'Create an account to keep this result. It’s free, and your lessons will start from here.' : 'Your lessons start from here, with what you know already taken out.') + ' LastMind is £8.99 a month for every subject, and you can cancel any time.</p><div class="row">'
        + (o.free === 'guest' ? '<a class="b" data-keep href="/account/?mode=signup&returnTo=' + back_ + '">Create a free account</a><a class="b o" data-keep href="/account/?mode=login&returnTo=' + back_ + '">Log in</a>' : '<button class="b" type="button" data-sub>Start learning</button>') + '<button class="b o" type="button" data-more>Test another subject</button>' + (o.free === 'guest' ? '<button class="b o" type="button" data-again>Take it again</button>' : '') + '</div></div>'
      : '<div class="row">' + (o.onPlan ? '<button class="b" type="button" data-plan>Make my schedule</button>' : '') + '<button class="b' + (o.onPlan ? ' o' : '') + '" type="button" data-next>Start ' + esc(next.title) + '</button>' + (gaps ? '<button class="b o" type="button" data-weak>Go through weak points</button>' : '') + '</div>'));
    if (window.LMXmas) window.LMXmas.lesson(host);
    host.querySelector('[data-back]').addEventListener('click', function () { o.onBack(); });
    if (o.free) {
      // the next step is worth seeing without scrolling past every question
      host.querySelector('.lr-did').after(host.querySelector('.lr-next'));
      host.querySelector('[data-more]').addEventListener('click', function () { o.onBack(); });
      // with no account only: someone else on the same device, or a fresh start
      var ag = host.querySelector('[data-again]'); if (ag) ag.addEventListener('click', async function () {
        if (!ag.dataset.sure) { ag.dataset.sure = 1; ag.textContent = 'Clear this result and start again'; return; }
        var g = (await L().store.get('guest:mastery')) || {}; mine(o.subject).forEach(function (k) { delete g[k]; }); await L().store.set('guest:mastery', g);
        await L().store.set('guest:paper:' + paper.subject + '-test', null); window.LMPapers.open(host, paper.subject + '-test', o);
      });
      var sb = host.querySelector('[data-sub]'); if (sb) sb.addEventListener('click', function () { o.onSubscribe(); });
      host.scrollIntoView({ block: 'start' }); return;
    }
    host.querySelector('[data-next]').addEventListener('click', function () { L().openLesson(host, next.id, o); });
    var pl = host.querySelector('[data-plan]'); if (pl) pl.addEventListener('click', function () { o.onPlan(); });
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
  /* A test done before they had an account. It is kept on the device as 'guest', and moves into the account they create or log in to from this page: pressing one of those
     links leaves a note (KEEP), so on a shared device it never lands in the account of someone who simply logs in later. A subject the account has already been tested on is left as it is. */
  var KEEP = 'lm-keep-test', SUBS = ['maths', 'biology', 'chemistry', 'physics'];
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="/account/"]'); if (!a) return; try { if (Object.keys(localStorage).some(function (k) { return /^sb-.*-auth-token$/.test(k); })) return; localStorage.setItem(KEEP, Date.now()); } catch (x) { /* storage blocked: the result stays on this device */ } }, true);
  // everything a starting test writes for a subject
  function mine(s) { var ideas = L().ideasOf(s), k = [S().startKey(s), S().deepKey(s)]; L().lessonsOf(s).forEach(function (l) { k = k.concat('test.' + l.id, 'open.' + l.id, ideas[l.id] || []); }); return k; }
  async function adopt() {
    var t = 0; try { t = Number(localStorage.getItem(KEEP)); } catch (e) { return false; }
    if (!t) return false;
    var me = await L().me(), st = L().store; if (me === 'guest') return false;
    try { localStorage.removeItem(KEEP); } catch (e) { /* tried again next time */ }
    var g = (await st.get('guest:mastery')) || {}, some = SUBS.filter(function (s) { return g[S().deepKey(s)]; });
    if (Date.now() - t > 2 * 864e5 || !some.length) return false;
    await L().ready(); await L().road(some[0], true);                      // what the account already has, first
    var m = await L().mastery.get(), ch = {};
    for (var i = 0; i < some.length; i++) {
      var s = some[i]; if (m[S().deepKey(s)]) continue;
      mine(s).forEach(function (k) { if (g[k] && !m[k]) ch[k] = g[k]; });
      var p = await st.get('guest:paper:' + s + '-test'); if (p) await st.set(me + ':paper:' + s + '-test', p);
    }
    if (Object.keys(ch).length) await L().mastery.put(ch);
    await st.set('guest:mastery', {}); for (var j = 0; j < some.length; j++) await st.set('guest:paper:' + some[j] + '-test', null);
    return !!Object.keys(ch).length;
  }
  window.LMLearner = { adopt: adopt, page: page, finish: finish, weak: weak, learn: learn };
})();
