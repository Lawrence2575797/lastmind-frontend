/* What a student is likely to be able to do, and when to check it again. Plain rules, no AI; shared by the lessons, the starting test, the weak points page and the map.
   Kept with the mastery record (lesson.js), one entry for each idea and one for each finished lesson or test:
     idea            { s: 'yes' | 'fixed' | 'no', from: lesson id or 'test', at: ms, c: confidence 0-100, n: times asked directly }
     'lesson.<id>'   { s: 'yes', from, at, r: reviews passed in a row, d: when the next review is due }
     'test.start'    { s: 'yes', from: 'start', at }
     'test.<id>'     { s: 'yes', from, at, d } the review of a lesson known from the starting test, put off until d
     'test.paper'    { s: 'yes', from, at } the full starting test (since 2026-12-24: early lessons in depth, later ones lightly) is done; 'test.paper.<subject>' for the others
     'open.<id>'     { s: 'yes', from: 'test', at } a later lesson the starting test unlocked. It says nothing about knowing it: the lesson still has to be done
   how an idea was answered: 'first' | 'second' (right after Try again: that is fine, it is not a gap) | 'taught' (right after being shown) | 'no' */
(function (root) {
  var DAY = 864e5, KNOWN = 55, WEAK = 60, EVERY = [7, 28, 90], SOON = 3, LATER = 2;   // reviews (2026-12-24, lighter): a week after the lesson, four weeks after that, then not until three months; one that had slipped comes back in SOON days, one put off in LATER
  var isIdea = function (id) { return !/^(lesson|test|open)\./.test(id); };
  var state = { first: 'yes', second: 'yes', taught: 'fixed', no: 'no' };
  // in a lesson the notes are beside the question, so even a first-time answer leaves room to grow; choosing from a list says a little less than typing
  function base(how, pick) { return { first: pick ? 65 : 70, second: 60, taught: 50, no: 20 }[how]; }
  function raw(x) { return typeof x.c === 'number' ? x.c : { yes: 70, fixed: 50, no: 20 }[x.s]; }
  // confidence today: it fades a point a day once an idea has gone unasked for long enough, by at most 20. What was only worked out from other answers (n: 0) does not fade.
  function now(x, t) {
    if (!x) return null;
    var c = raw(x); if (x.n === 0 || c < WEAK) return c;
    var rest = c >= 90 ? 60 : c >= 80 ? 35 : 21, late = Math.floor(((t || Date.now()) - (x.at || 0)) / DAY) - rest;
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
  // a review passed moves the next one further away; one that needed help comes back in a few days, a step earlier
  function reviewed(old, ok, from, t) { var was = old && old.r || 0, r = ok ? Math.min(was + 1, EVERY.length - 1) : Math.max(0, Math.min(was, EVERY.length - 1) - 1); return { s: 'yes', from: old && old.from || from, at: t, r: r, d: t + (ok ? EVERY[r] : SOON) * DAY }; }
  // an idea used by a harder question that was right: as fresh as today, and no surer than it was
  function refreshed(old, t) { return { s: old.s, from: old.from, at: t, c: Math.round(now(old, t)), n: Math.max(1, old.n || 0) }; }
  // a review the student would rather not do now comes back in two days, on the step it was at
  function skipped(m, id, t) { var ch = {}, x = m['lesson.' + id], d = t + LATER * DAY; if (x) ch['lesson.' + id] = { s: 'yes', from: x.from, at: t, r: x.r || 0, d: d }; else ch['test.' + id] = { s: 'yes', from: 'test', at: t, d: d }; return ch; }
  // confidence in a whole lesson: the average of its ideas
  function level(m, ids, t) { return ids.length ? Math.round(ids.reduce(function (n, c) { return n + (now(m[c], t) || 0); }, 0) / ids.length) : 0; }
  function dueAt(x) { return x ? x.d || (x.at || 0) + EVERY[0] * DAY : null; }
  function days(x, t) { return Math.max(1, Math.round((dueAt(x) - t) / DAY)); }

  /* where the student is on the course. course: LM_COURSES entry (lessons with needs); ideas: { lesson: [idea ids] }; m: the record; was: { lesson: true } done in older records.
     known: every idea of the lesson is already there without doing it. open: which lessons can be opened. With the starting test done, a lesson opens once each lesson it
     builds on is done, or at least half there, or is itself needed by a lesson that is: getting the harder thing right says the easier one is in place. */
  // each subject has its own starting test: 'test.start' is the Maths one, 'test.start.<subject>' any other (startKey)
  var startKey = function (subject) { return !subject || subject === 'maths' ? 'test.start' : 'test.start.' + subject; };
  function course(list, ideas, m, was, t, subject) {
    var sk = startKey(subject), done = {}, known = {}, due = {}, open = {}, next = {}, ready = {}, tested = !!m[sk], far = 0, at = 0, half = {}, eve = new Date(t).setHours(23, 59, 59, 999);   // a review is due all day on its day
    list.forEach(function (l, i) {
      var own = ideas[l.id] || [], have = own.filter(function (c) { var v = now(m[c], t); return v !== null && v >= KNOWN && m[c].s !== 'no'; }).length;
      half[l.id] = own.length ? have / own.length : 0;
      if (m['lesson.' + l.id]) { done[l.id] = true; far = i + 1; } else if (was && was[l.id]) done[l.id] = true;
      else if (tested && own.length && have === own.length) known[l.id] = true;
      var x = m['lesson.' + l.id], d = x ? dueAt(x) : known[l.id] ? (m['test.' + l.id] || {}).d || m[sk].at + EVERY[0] * DAY : null;
      if (d !== null) next[l.id] = d;
      if (d !== null && d <= eve) due[l.id] = d;
    });
    while (at < list.length && (done[list[at].id] || known[list[at].id])) at++;
    if (!tested) at = Math.max(at, far);
    if (tested) {
      for (var i = list.length - 1; i >= 0; i--) { var l = list[i]; if (done[l.id] || known[l.id] || half[l.id] >= .5 || m['open.' + l.id]) ready[l.id] = true; if (ready[l.id]) (l.needs || []).forEach(function (n) { ready[n] = true; }); }
      list.forEach(function (l, i) { if (i < far || i <= at || done[l.id] || (l.needs || []).every(function (n) { return ready[n]; })) open[l.id] = true; });
    } else list.forEach(function (l, i) { if (i <= at) open[l.id] = true; });
    return { done: done, known: known, due: due, next: next, open: open, at: at, tested: tested, deep: !!m[deepKey(subject)] };
  }
  function weak(m, t) { return Object.keys(m).filter(isIdea).map(function (c) { return { id: c, c: now(m[c], t), m: m[c] }; }).filter(function (x) { return x.c < WEAK; }).sort(function (a, b) { return a.c - b.c || (a.m.at || 0) - (b.m.at || 0); }); }

  var deepKey = function (subject) { return !subject || subject === 'maths' ? 'test.paper' : 'test.paper.' + subject; };
  // a lesson the starting test showed is already there: every question on it was right, so what they build on is likely too.
  // k: how many lessons were skipped before it, so the first reviews are spread over four weeks instead of landing together
  function passed(m, ids, asked, lesson, t, k) {
    var ch = {}; ids.forEach(function (c) { var o = m[c], v = o ? now(o, t) : 0, own = asked.indexOf(c) >= 0; if (own ? v >= 75 && o.s !== 'no' : v >= 60 && o.s !== 'no') return; ch[c] = { s: 'yes', from: 'test', at: t, c: own ? 75 : 60, n: (o && o.n || 0) + (own ? 1 : 0) }; });
    ch['test.' + lesson] = { s: 'yes', from: 'test', at: t, d: t + (7 + k % 22) * DAY }; return ch;
  }
  var api = { deepKey: deepKey, passed: passed, isIdea: isIdea, now: now, lesson: lesson, recall: recall, finished: finished, reviewed: reviewed, refreshed: refreshed, skipped: skipped, level: level, dueAt: dueAt, days: days, course: course, startKey: startKey, weak: weak, KNOWN: KNOWN, WEAK: WEAK, EVERY: EVERY, DAY: DAY };
  root.LMSure = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
