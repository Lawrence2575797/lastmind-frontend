/* What a student is likely to be able to do, and when to check it again. Plain rules, no AI; shared by the lessons, the starting test, the weak points page and the map.
   Kept with the mastery record (lesson.js), one entry for each idea and one for each finished lesson or test:
     idea            { s: 'yes' | 'fixed' | 'no', from: lesson id or 'test', at: ms, c: confidence 0-100, n: times asked directly }
     'lesson.<id>'   { s: 'yes', from, at, r: reviews passed in a row, d: when the next review is due }
     'test.start'    { s: 'yes', from: 'start', at }
   how an idea was answered: 'first' | 'second' (right after Try again: that is fine, it is not a gap) | 'taught' (right after being shown) | 'no' */
(function (root) {
  var DAY = 864e5, KNOWN = 55, WEAK = 60, EVERY = [2, 7, 21, 60];
  var isIdea = function (id) { return !/^(lesson|test)\./.test(id); };
  var state = { first: 'yes', second: 'yes', taught: 'fixed', no: 'no' };
  // in a lesson the notes are beside the question, so even a first-time answer leaves room to grow; choosing from a list says a little less than typing
  function base(how, pick) { return { first: pick ? 65 : 70, second: 60, taught: 50, no: 20 }[how]; }
  function raw(x) { return typeof x.c === 'number' ? x.c : { yes: 70, fixed: 50, no: 20 }[x.s]; }
  // confidence today: it fades a point a day once an idea has gone unasked for long enough, by at most 20. What was only worked out from other answers (n: 0) does not fade.
  function now(x, t) {
    if (!x) return null;
    var c = raw(x); if (x.n === 0 || c < WEAK) return c;
    var rest = c >= 90 ? 45 : c >= 80 ? 21 : 7, late = Math.floor(((t || Date.now()) - (x.at || 0)) / DAY) - rest;
    return Math.max(late > 0 ? c - Math.min(20, late) : c, 0);
  }
  // answered in a lesson: doing the lesson again never takes confidence away for a right answer
  function lesson(old, how, pick, from, t) { var b = base(how, pick); return { s: state[how], from: from, at: t, c: how === 'first' || how === 'second' ? Math.max(b, old ? now(old, t) : 0) : b, n: (old && old.n || 0) + 1 }; }
  // answered without the notes, in a review or from the weak points: each right answer closes part of the distance to 100, and is enough to stop it being a weak point
  function recall(old, how, from, t) {
    var c = old ? now(old, t) : 40;
    c = how === 'first' ? Math.max(70, c + (100 - c) * .4) : how === 'second' ? Math.max(WEAK, c + (100 - c) * .2) : how === 'taught' ? 45 : Math.min(c, 25);
    return { s: state[how], from: old && old.from || from, at: t, c: Math.round(c), n: (old && old.n || 0) + 1 };
  }
  function finished(from, t) { return { s: 'yes', from: from, at: t, r: 0, d: t + EVERY[0] * DAY }; }
  // a review passed moves the next one further away; one that needed help brings it back to two days
  function reviewed(old, ok, from, t) { var r = ok ? Math.min((old && old.r || 0) + 1, EVERY.length - 1) : 0; return { s: 'yes', from: old && old.from || from, at: t, r: r, d: t + EVERY[r] * DAY }; }
  function dueAt(x) { return x ? x.d || (x.at || 0) + EVERY[0] * DAY : null; }
  function days(x, t) { return Math.max(1, Math.round((dueAt(x) - t) / DAY)); }

  /* where the student is on the course. course: LM_COURSES entry (lessons with needs); ideas: { lesson: [idea ids] }; m: the record; was: { lesson: true } done in older records.
     known: every idea of the lesson is already there without doing it. open: which lessons can be opened. With the starting test done, a lesson opens once each lesson it
     builds on is done, or at least half there, or is itself needed by a lesson that is: getting the harder thing right says the easier one is in place. */
  function course(list, ideas, m, was, t) {
    var done = {}, known = {}, due = {}, open = {}, ready = {}, tested = !!m['test.start'], far = 0, at = 0, level = {};
    list.forEach(function (l, i) {
      var own = ideas[l.id] || [], have = own.filter(function (c) { var v = now(m[c], t); return v !== null && v >= KNOWN && m[c].s !== 'no'; }).length;
      level[l.id] = own.length ? have / own.length : 0;
      if (m['lesson.' + l.id]) { done[l.id] = true; far = i + 1; } else if (was && was[l.id]) done[l.id] = true;
      else if (tested && own.length && have === own.length) known[l.id] = true;
      var x = m['lesson.' + l.id], d = x ? dueAt(x) : known[l.id] ? m['test.start'].at + EVERY[1] * DAY : null;
      if (d !== null && d <= t) due[l.id] = d;
    });
    while (at < list.length && (done[list[at].id] || known[list[at].id])) at++;
    if (!tested) at = Math.max(at, far);
    if (tested) {
      for (var i = list.length - 1; i >= 0; i--) { var l = list[i]; if (done[l.id] || known[l.id] || level[l.id] >= .5) ready[l.id] = true; if (ready[l.id]) (l.needs || []).forEach(function (n) { ready[n] = true; }); }
      list.forEach(function (l, i) { if (i < far || i <= at || done[l.id] || (l.needs || []).every(function (n) { return ready[n]; })) open[l.id] = true; });
    } else list.forEach(function (l, i) { if (i <= at) open[l.id] = true; });
    return { done: done, known: known, due: due, open: open, at: at, tested: tested, level: level };
  }
  function weak(m, t) { return Object.keys(m).filter(isIdea).map(function (c) { return { id: c, c: now(m[c], t), m: m[c] }; }).filter(function (x) { return x.c < WEAK; }).sort(function (a, b) { return a.c - b.c || (a.m.at || 0) - (b.m.at || 0); }); }

  var api = { isIdea: isIdea, now: now, lesson: lesson, recall: recall, finished: finished, reviewed: reviewed, dueAt: dueAt, days: days, course: course, weak: weak, KNOWN: KNOWN, WEAK: WEAK, EVERY: EVERY, DAY: DAY };
  root.LMSure = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
