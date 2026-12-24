/* The rules of the schedule, with nothing about the page (that is plan.js) and no AI. Days are 'YYYY-MM-DD' in the student's own time.
   A subject here: { key, lessons: [{ id, title, min, rev, late }] (only those in the student's course, in order; late: needed for Paper 2 only), done: { id: 1 } (done or skipped in the starting test),
   next: { id: day its review is due }, papers: [ids not done yet], exams: [days] }.
   The numbers that shape a week are here: reviews take at most SHARE of it, a week never asks for more than TOP hours, and a step up is at most a quarter more than the student has been doing. */
(function (root) {
  var SHARE = 0.35, TOP = 7, AGAIN = 1.15, PAPER = 100, GAPS = [7, 28];           // AGAIN: some reviews come round again; PAPER: a paper and going over it, in minutes
  var two = function (n) { return (n < 10 ? '0' : '') + n; };
  var day = function (d) { return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); };
  var date = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); };
  var add = function (s, n) { var d = date(s); d.setDate(d.getDate() + n); return day(d); };
  var gap = function (a, b) { return Math.round((date(b) - date(a)) / 864e5); };
  var dow = function (s) { return (date(s).getDay() + 6) % 7; };                   // 0 is Monday
  var monday = function (s) { return add(s, -dow(s)); };
  var sum = function (a, f) { return a.reduce(function (n, x) { return n + f(x); }, 0); };

  // the exams of the subjects chosen, first and last, and the day to have the lessons done by: Easter, or a week before the first exam once Easter is too close
  function dates(subs, year, today) {
    var E = (root.LM_EXAMS || {})[year], all = []; subs.forEach(function (s) { (E[s] || []).forEach(function (d, i) { all.push({ s: s, n: i + 1, d: d }); }); });
    all.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    var first = all[0] ? all[0].d : E.easter, last = all[all.length - 1] ? all[all.length - 1].d : first, ready = add(first, -7);
    return { all: all, first: first, last: last, easter: E.easter, goal: gap(today, E.easter) >= 14 ? E.easter : ready, byEaster: gap(today, E.easter) >= 14, ready: ready, guess: !!E.guess };
  }
  // the lesson to take next: the subject that is least far through what it has left. tight: what Paper 1 and Maths need comes before anything only Paper 2 needs
  function lane(S, tight, on) {
    var best = null, score = 0;
    S.forEach(function (s) {
      var l = s.q[s.i]; if (!l) return;
      var end = l.late || s.exams.length < 2 || s.key === 'maths' ? s.exams[s.exams.length - 1] : s.exams[0]; if (on && end && on >= end) { if (!l.late && s.key !== 'maths') { while (s.q[s.i] && !s.q[s.i].late) s.i++; l = s.q[s.i]; if (!l) return; } else return; }
      var v = s.i / s.q.length + (tight && l.late ? 10 : 0) - s.q.length / 1e4;
      if (!best || v < score) { best = s; score = v; }
    });
    return best;
  }
  // day by day from today to the last exam. hours(monday) is what that week holds. Says when the lessons are done, how many are done before their exam, and what each week looks like
  function run(subs, today, days, hours, D, pace, tight) {
    var S = subs.map(function (s) { return { key: s.key, exams: s.exams, i: 0, n: 0, q: s.lessons.filter(function (l) { return !s.done[l.id]; }), papers: s.papers.slice() }; });
    var total = sum(S, function (s) { return s.q.length; }), due = [], weeks = [], done = 0, finish = total ? null : today, bl = 0, br = 0, bp = 0, per = days.filter(Boolean).length || 7;
    subs.forEach(function (s) { s.lessons.forEach(function (l) { if (s.done[l.id]) due.push({ s: s.key, l: l, d: s.next[l.id] || add(today, 14), k: 1 }); }); });
    var endOf = {}; subs.forEach(function (s) { endOf[s.key] = s.exams[s.exams.length - 1]; });
    for (var d = today, w = null; d < D.last; d = add(d, 1)) {
      var m = monday(d); if (!w || w.start !== m) { w = { start: m, lessons: [], reviews: 0, papers: [], mins: 0 }; weeks.push(w); }
      if (!days[dow(d)]) continue;
      var t = hours(m) * 60 / per, late = d >= D.goal && S.some(function (s) { return s.papers.length; });
      // papers begin at the goal, one a week while lessons are left; once the lessons are done they get what is left of the week
      if (late && finish === null) { var cut = Math.min(t, PAPER / per); bp += cut; t -= cut; }
      br += t * SHARE; bl += t * (1 - SHARE);
      due.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
      while (due.length && due[0].d <= d && br > 0) { var y = due.shift(); if (endOf[y.s] <= d) continue; var c = y.l.rev * AGAIN * pace; br -= c; w.mins += c; w.reviews++; if (++y.k < GAPS.length + 1) { y.d = add(d, GAPS[y.k - 1] || 28); due.push(y); } }
      if (br > 0 && !(due.length && due[0].d <= d)) { bl += br; br = 0; }
      while (bl > 0) {
        var s = lane(S, tight, d); if (!s) { bp += bl; bl = 0; if (finish === null) finish = d; break; }
        var l = s.q[s.i++]; s.n++; done++; bl -= l.min * pace; w.mins += l.min * pace; w.lessons.push({ s: s.key, id: l.id, title: l.title }); due.push({ s: s.key, l: l, d: add(d, GAPS[0]), k: 1 });
        if (done === total) finish = d;
      }
      while (bp >= PAPER) {
        var p = S.filter(function (s) { return s.papers.length && endOf[s.key] > d; }).sort(function (a, b) { return b.papers.length - a.papers.length || (a.exams[0] < b.exams[0] ? -1 : 1); })[0]; if (!p) { bp = 0; break; }
        bp -= PAPER; w.papers.push({ s: p.key, id: p.papers.shift() }); w.mins += PAPER;
      }
    }
    return { total: total, done: done, finish: done === total ? finish : null, weeks: weeks };
  }
  // proportional when everything fits before the exams; otherwise what is examined first comes first
  function forecast(subs, today, days, hours, D, pace) {
    var a = run(subs, today, days, hours, D, pace, false); if (a.finish && a.finish <= D.ready) return a;
    var b = run(subs, today, days, hours, D, pace, true); b.tight = true; return b;
  }
  // the fewest hours a week that finish the lessons by a day; null if more than `most` would be needed
  function need(subs, today, days, D, pace, by, most) {
    for (var h = 1; h <= most; h += 0.5) { var f = forecast(subs, today, days, function () { return h; }, D, pace); if (f.finish && f.finish <= by) return h; }
    return null;
  }
  // what the student has really been doing: the average of the last two whole weeks since they started, in minutes; null until there is one
  function lately(log, today, start) {
    var m = monday(today), got = [];
    for (var i = 1; i <= 2; i++) { var a = add(m, -7 * i); if (a < start) break; var n = 0; for (var j = 0; j < 7; j++) { var L = log[add(a, j)] || {}; Object.keys(L).forEach(function (k) { n += L[k]; }); } got.push(n); }
    return got.length ? got.reduce(function (x, y) { return x + y; }, 0) / got.length : null;
  }
  // this week in minutes: what they chose, unless they have been doing a good deal less (a step up from that) or more (that)
  function load(hours, over, was) {
    var c = hours * 60; if (typeof over === 'number') return { mins: over * 60, why: 'over' };
    if (was === null || c === 0) return { mins: c, why: 'set' };
    if (was < c * 0.75) return { mins: Math.min(c, Math.max(60, Math.round(Math.max(was * 1.25, was + 30) / 15) * 15)), why: 'step' };
    if (was > c * 1.15) return { mins: Math.min(Math.round(was / 15) * 15, Math.max(c, TOP * 60)), why: 'more' };
    return { mins: c, why: 'set' };
  }
  // the lessons and papers of one week, fixed when the week begins so that the list stays still while it is worked through
  function week(subs, today, days, mins, D, pace, tight) {
    var end = add(monday(today), 6), left = 0, all = days.filter(Boolean).length || 7; for (var d = today; d <= end; d = add(d, 1)) if (days[dow(d)]) left++;
    var t = mins * left / all, rev = 0, items = [];
    subs.forEach(function (s) { s.lessons.forEach(function (l) { if (s.done[l.id] && s.next[l.id] && s.next[l.id] <= end) rev += l.rev * pace; }); });
    t -= Math.min(rev, mins * left / all * SHARE);
    var S = subs.map(function (s) { return { key: s.key, exams: s.exams, i: 0, q: s.lessons.filter(function (l) { return !s.done[l.id]; }) }; }), any = lane(S, tight, today);
    var P = subs.filter(function (s) { return s.papers.length && s.exams[s.exams.length - 1] > today; }).sort(function (a, b) { return b.papers.length - a.papers.length || (a.exams[0] < b.exams[0] ? -1 : 1); });
    var paper = function () { var p = P[0]; if (!p) return false; items.push({ k: 'p', s: p.key, id: p.papers[0] }); P.shift(); t -= PAPER; return true; };
    if (left && mins > 0 && (today >= D.goal || end >= D.goal || !any) && t >= (any ? PAPER * 0.8 : PAPER * 0.5)) paper();
    while (left && t > 0) { var s = lane(S, tight, today); if (!s) break; var l = s.q[s.i], c = l.min * pace; if (items.length && c > t * 1.6) break; s.i++; t -= c; items.push({ k: 'l', s: s.key, id: l.id }); }
    if (!any) while (t >= PAPER * 0.8 && paper());
    return items;
  }
  // which day each thing falls on. Reviews go on the day they are due (or the next day worked), and what is not done is spread over the days that are left
  function spread(todo, today, days, size) {
    var end = add(monday(today), 6), on = [], out = {}; for (var d = today; d <= end; d = add(d, 1)) if (days[dow(d)]) on.push(d);
    if (!on.length) on = [today];
    on.forEach(function (d) { out[d] = []; }); var full = {}; on.forEach(function (d) { full[d] = 0; });
    todo.filter(function (x) { return x.k === 'r'; }).forEach(function (x) { var d = on.filter(function (o) { return o >= x.d; })[0] || on[on.length - 1]; out[d].push(x); full[d] += size(x); });
    var rest = todo.filter(function (x) { return x.k !== 'r'; }), all = sum(rest, size) + sum(on, function (d) { return full[d]; }), each = all / on.length, i = 0;
    rest.forEach(function (x) { while (i < on.length - 1 && full[on[i]] + size(x) / 2 > each) i++; out[on[i]].push(x); full[on[i]] += size(x); });
    return on.map(function (d) { return { d: d, items: out[d], mins: full[d] }; });
  }
  // how this student's time compares with the estimates, once they have finished three lessons with a time: between two thirds and half as long again
  function pace(times, mins, done) {
    var a = 0, b = 0, n = 0; Object.keys(times).forEach(function (id) { if (done[id] && mins[id] && times[id] >= mins[id] * 0.25) { a += Math.min(times[id], mins[id] * 3); b += mins[id]; n++; } });
    return n < 3 ? 1 : Math.max(0.67, Math.min(1.5, a / b));
  }
  var api = { TOP: TOP, PAPER: PAPER, day: day, date: date, add: add, gap: gap, dow: dow, monday: monday, dates: dates, forecast: forecast, need: need, lately: lately, load: load, week: week, spread: spread, pace: pace };
  root.LMPlanCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
