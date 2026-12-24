/* The second part of the starting test: which lessons the student can already do. It goes through the course in order, so the early lessons are looked at most closely.
   A lesson is taken out only when every one of its main questions (<subject>/key.js, the ones its other ideas lead up to) is right with no help. One slip in a lesson is allowed:
   the same idea is asked again with a different question. A second miss, or saying it isn't known yet, keeps the lesson in. It stops after four lessons in a row are kept, or at the end of a set of questions if the student has had enough.
   No AI: marked by the same rules as the lessons. What each answer means for the record is LMSure.passed.   LMSkip.open(host, o): o as for a lesson. */
(function () {
  var SET = 24, STOP = 4;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var S = function () { return window.LMSure; }, L = function () { return window.LMLessons; };

  // the next lesson to ask about, or null. st: { kept: [ids], out: [ids] }; have: { done, known } from the road; keys: main ideas of each lesson
  function pick(list, have, st, keys) {
    return list.filter(function (l) { return !have.done[l.id] && !have.known[l.id] && st.out.indexOf(l.id) < 0 && st.kept.indexOf(l.id) < 0 && (keys[l.id] || []).length; })[0] || null;
  }
  // the ideas to ask, hardest (last) first, and the question for each: not the one the lesson itself opens with, and written rather than picked from a list where there is one
  function plan(D, ids) {
    return ids.filter(function (c) { return D.C[c] && ask(D, c); }).reverse();
  }
  function ask(D, c, again) {
    var a = D.C[c], all = [a.spare, a.main].filter(function (q) { return q && D.Q[q] && D.Q[q].k !== 'step'; });
    all.sort(function (a, b) { return (D.Q[a].k === 'pick') - (D.Q[b].k === 'pick'); });
    return again ? all[1] : all[0];
  }

  async function open(host, o) {
    host.innerHTML = '<div class="lx-loading lx-opening"><span class="lm-loading" role="status" aria-label="Loading"><i></i><i></i><i></i></span></div>';
    var gen = host._lrGen = (host._lrGen || 0) + 1, live = function () { return host._lrGen === gen && host.isConnected; };
    var got = await Promise.all([L().keys(o.subject), L().me(), L().ready()]), keys = got[0], me = got[1], KEY = me + ':skip:' + o.subject, list = L().lessonsOf(o.subject), ideas = L().ideasOf(o.subject);
    var st = (await L().store.get(KEY)) || { kept: [], out: [], run: 0, n: 0, upTo: SET, cur: null };
    if (!live()) return;
    var save = function () { return L().store.set(KEY, st); };
    var shell = function (body) {
      host.innerHTML = window.LMLearner.page('Starting test, part 2', body); if (window.LMXmas) window.LMXmas.lesson(host);
      host.querySelector('[data-back]').addEventListener('click', function () { o.onBack(); }); host.scrollIntoView({ block: 'start' });
    };
    var on = function (sel, f) { var b = host.querySelector(sel); if (b) b.addEventListener('click', f); };
    var outs = function () { return st.out.length === 1 ? '1 lesson' : st.out.length + ' lessons'; };

    if (!st.n && !st.begun) {
      shell('<p class="ask">Which lessons do you already know?</p><p class="ck-soft">You’ll get a few questions on each lesson, starting from the beginning of the course. Get them all right and that lesson comes out of your plan. If you haven’t learned something yet, say so and it stays in.</p><p class="ck-soft">It takes about 20 minutes. Have some paper for working, and stop whenever you like: your place is kept.</p><div class="row"><button class="b" type="button" data-go>Start part 2</button></div>');
      on('[data-go]', function () { st.begun = 1; save(); step(); }); return;
    }
    step();

    async function step() {
      var road = await L().road(o.subject, false); if (!live()) return;
      var l = st.cur ? list.filter(function (x) { return x.id === st.cur.id; })[0] : null;
      if (!l) {
        if (st.run >= STOP) return end();
        l = pick(list, road, st, keys); if (!l) return end();
        if (st.n >= st.upTo) return rest();
      }
      var set = await L().ideaSet(o.subject, l.id); if (!live()) return;
      if (!set) { shell('<p class="ck-soft">The next question couldn’t load. Check your internet connection and try again.</p><div class="row"><button class="b" type="button" data-retry>Try again</button></div>'); return on('[data-retry]', step); }
      var ids = plan(set.data, keys[l.id]);
      if (!ids.length) { st.kept.push(l.id); st.cur = null; await save(); return step(); }   // nothing to ask it with: it stays in
      if (!st.cur) st.cur = { id: l.id, at: 0 };
      var c = ids[st.cur.at], C = {}; if (!c) { st.cur.at = 0; c = ids[0]; }
      C[c] = Object.assign({}, set.data.C[c], { main: ask(set.data, c, st.cur.again), spare: null });
      shell('<div class="bk-nav"><span>' + esc(l.title) + ', question ' + (st.cur.at + 1) + ' of ' + ids.length + '</span><span>' + (st.out.length ? outs() + ' taken out so far' : '') + '</span></div><div class="bk-q"></div><div class="row"><button type="button" class="lk" data-stop>Finish the test here</button></div>');
      on('[data-stop]', end);
      var used = false;
      L().questions(host.querySelector('.bk-q'), Object.assign({}, set.data, { C: Object.assign({}, set.data.C, C) }), [c], { have: {}, me: me, lesson: l.id, fixed: true, track: false, done: function () {},
        test: async function (ok, unsure) {
          if (used) return; used = true; st.n++;
          if (!ok && !unsure && !st.cur.slip && ask(set.data, c, true)) { st.cur.slip = st.cur.again = 1; }
          else if (!ok) { st.kept.push(l.id); st.run++; st.cur = null; }
          else if (st.cur.at < ids.length - 1) { st.cur.at++; st.cur.again = 0; }
          else {
            var m = await L().mastery.get(); await L().mastery.put(S().passed(m, ideas[l.id] || [], ids, l.id, Date.now(), st.out.length));
            st.out.push(l.id); st.run = 0; st.cur = null;
          }
          await save(); if (live()) step();
        } });
    }
    // the end of a set of questions: carry on, or leave it there
    function rest() {
      shell('<p class="ask">' + (st.out.length ? 'You’ve taken out ' + outs() + ' so far.' : 'That’s the first set done.') + '</p><p class="ck-soft">There are more lessons to look at. Carry on if you think you know some of them, or finish here.</p><div class="row"><button class="b" type="button" data-more>Carry on</button><button class="b o" type="button" data-stop>Finish the test</button></div>');
      on('[data-more]', function () { st.upTo = st.n + SET; save(); step(); }); on('[data-stop]', end);
    }
    async function end() {
      var ch = {}; ch[S().deepKey(o.subject)] = { s: 'yes', from: 'start', at: Date.now() }; await L().mastery.put(ch); if (!live()) return;
      var r = await L().road(o.subject, false), left = list.filter(function (l) { return !r.done[l.id] && !r.known[l.id]; }), next = left[0]; if (!live()) return;
      shell('<p class="ask">' + (st.out.length ? 'That’s ' + outs() + ' you don’t need to do.' : 'Now your lessons can start in the right place.') + '</p>'
        + (st.out.length ? '<p class="ck-soft">A short review of each will come up over the next few weeks, to keep them fresh.</p><ul class="res lr-res">' + st.out.map(function (id) { return '<li><span class="dot yes"><svg viewBox="0 0 12 12"><path d="M2 6.5 5 9.5 10 3"/></svg></span><span>' + esc(list.filter(function (l) { return l.id === id; })[0].title) + '</span></li>'; }).join('') + '</ul>' : '')
        + '<p class="ck-soft">' + left.length + ' of ' + list.length + ' lessons are left in this course.</p><div class="row">' + (o.onPlan ? '<button class="b" type="button" data-plan>Make my schedule</button>' : '') + (next ? '<button class="b' + (o.onPlan ? ' o' : '') + '" type="button" data-next>Start ' + esc(next.title) + '</button>' : '') + '</div>');
      on('[data-plan]', function () { o.onPlan(); }); on('[data-next]', function () { L().openLesson(host, next.id, o); });
    }
  }
  window.LMSkip = { open: open, pick: pick, plan: plan, ask: ask };
})();
