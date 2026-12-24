/* The schedule: what to do this week and how far it gets the student before their exams. The rules are in core.js, lesson times and exam dates in data.js. No AI.
   Kept on the device and with the account (GET/PUT /tutor/plan): { set: what they chose (scratch: { subject: when they chose to start it from its first lesson }), week: this week's list, log: minutes worked each day, times: minutes on each lesson }.
   LMPlan.open(host, o): o = { onBack(), go(subject, id) } opens the page; go opens a lesson, paper or test. LMPlan.glance(subject): this week's lessons, for the map.
   LMPlan.at(id): what is open now ('' for the map), so the time spent can be counted. */
(function () {
  var P = window.LMPlanCore, deps = null, KEYS = ['maths', 'biology', 'chemistry', 'physics'], NAME = { maths: 'Maths', biology: 'Biology', chemistry: 'Chemistry', physics: 'Physics' };
  var TESTS = { maths: 'maths-test', biology: 'biology-test', chemistry: 'chemistry-test', physics: 'physics-test' }, LATE = { biology: 4, chemistry: 5, physics: 4 };   // the first stage that is on Paper 2
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var L = function () { return window.LMLessons; }, today = function () { return P.day(new Date()); };
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var dm = function (d) { var x = P.date(d); return x.getDate() + ' ' + MON[x.getMonth()]; };
  var span = function (m) { m = Math.round(m); if (m < 60) return m + ' min'; var h = Math.floor(m / 60), r = Math.round(m % 60 / 5) * 5; if (r === 60) { h++; r = 0; } return h + (h === 1 ? ' hour' : ' hours') + (r ? ' ' + r + ' min' : ''); };
  var hrs = function (h) { return (h % 1 ? Math.floor(h) + '½' : h) + (h === 1 ? ' hour' : ' hours'); };
  var many = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };
  var colour = function (s) { return ((window.LM_LOOK || {})[s] || ['#2c664b'])[0]; };

  // ---------- kept on the device, and with the account
  var asked = {}, sendT = null, dev = '';
  try { dev = localStorage.getItem('lm-dev') || ''; if (!dev) { dev = Math.random().toString(36).slice(2, 10); localStorage.setItem('lm-dev', dev); } } catch (e) { dev = 'here'; }
  var KEY = async function () { return (await L().me()) + ':plan'; };
  // the work is spread over the whole week: which days they revise is not asked (since 2026-12-24)
  var WEEK = [true, true, true, true, true, true, true];
  async function read() { var p = (await L().store.get(await KEY())) || {}; p.log = p.log || {}; p.times = p.times || {}; if (p.set) p.set.days = WEEK.slice(); return p; }
  function merge(a, b) {
    var newer = function (x, y) { return !x ? y : !y ? x : y.at > x.at ? y : x; }, o = { set: newer(a.set, b.set), week: newer(a.week, b.week), log: Object.assign({}, a.log), times: Object.assign({}, a.times) };
    Object.keys(b.log || {}).forEach(function (d) { o.log[d] = Object.assign({}, o.log[d]); Object.keys(b.log[d]).forEach(function (k) { o.log[d][k] = Math.max(o.log[d][k] || 0, b.log[d][k]); }); });
    Object.keys(b.times || {}).forEach(function (k) { o.times[k] = Math.max(o.times[k] || 0, b.times[k]); });
    return o;
  }
  async function token() { try { var r = await deps.supabase.auth.getSession(), s = r.data && r.data.session; return s && !s.user.is_anonymous ? s.access_token : ''; } catch (e) { return ''; } }
  // the account's copy, once a visit, waited for only briefly
  // never waits more than 5 seconds: with a server asleep the plan kept on this device is shown, and what arrives later is used next time
  function pull() { return Promise.race([pullNow(), new Promise(function (go) { setTimeout(go, 5000); })]); }
  async function pullNow() {
    var k = await KEY(); if (asked[k]) return asked[k];
    return asked[k] = (async function () {
      var t = await token(); if (!t || navigator.onLine === false) return;
      var ctl = window.AbortController ? new AbortController() : null, stop = ctl && setTimeout(function () { ctl.abort(); }, 6000);
      try { var r = await fetch(deps.backend + '/tutor/plan', { headers: { Authorization: 'Bearer ' + t }, signal: ctl ? ctl.signal : undefined }); if (r.ok) { var b = await r.json(); await L().store.set(k, merge(await read(), b.plan || {})); } else delete asked[k]; } catch (e) { delete asked[k]; } finally { clearTimeout(stop); }
    })();
  }
  async function send() { var t = await token(); if (!t) return; try { await fetch(deps.backend + '/tutor/plan', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ plan: await read() }) }); } catch (e) { /* kept here, sent next time */ } }
  var line = Promise.resolve();
  // change may answer false: nothing to keep
  function write(change, soon) { line = line.then(async function () { var p = await read(); if (change(p) === false) return; await L().store.set(await KEY(), p); clearTimeout(sendT); sendT = setTimeout(send, soon ? 300 : 60000); }).catch(function () { /* storage blocked: this visit only */ }); return line; }

  // ---------- the time really spent: counted while something is open, the page is in front and the student has done something in the last two minutes
  var open_ = '', moved = 0, tick = 15;
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove'].forEach(function (e) { document.addEventListener(e, function () { moved = Date.now(); }, { passive: true, capture: true }); });
  setInterval(function () {
    if (!open_ || open_ === 'schedule' || document.hidden || Date.now() - moved > 12e4 || !L() || !document.querySelector('.subject-home .lx-lesson, .subject-home .pp')) return;
    var id = open_, h = document.querySelector('.subject-home .lx-way h1'), first = !(h && /^Review:/.test(h.textContent)) && KEYS.some(function (s) { return ((window.LM_TIMES || {})[s] || {})[id]; }), d = today();
    // only for a student who has made a schedule (the privacy policy says so)
    write(function (p) { if (!p.set || !p.set.ready) return false; var x = p.log[d] = p.log[d] || {}; x[dev] = Math.round(((x[dev] || 0) + tick / 60) * 100) / 100; if (first) p.times[id] = Math.round(((p.times[id] || 0) + tick / 60) * 100) / 100; });
  }, tick * 1000);

  // ---------- where the student is, in the shape core.js wants
  async function look(p, only) {
    var set = p.set, now = today(), subs = [], state = {}, mins = {}, doneAll = {};
    for (var i = 0; i < KEYS.length; i++) {
      var s = KEYS[i]; if (!window.LM_COURSES[s] || only && only.indexOf(s) < 0) continue;
      var r = await L().road(s, false, (set && set.scratch || {})[s] || 0); state[s] = { tested: r.tested && r.deep, scratch: r.scratch, testAt: r.testAt };
      if (!set || set.subjects.indexOf(s) < 0) continue;
      var x = { key: s, lessons: [], done: {}, known: r.known, left: r.left, firstAt: r.firstAt, reviewAt: r.reviewAt, next: {}, papers: [], exams: (window.LM_EXAMS[set.year] || {})[s] || [] }, T = window.LM_TIMES[s];
      window.LM_COURSES[s].topics.forEach(function (t, ti) { t.lessons.forEach(function (l) {
        var m = T[l.id] || [15, 4, '']; if (s !== 'maths' && set.science === 'combined' && m[2].indexOf('s') >= 0 || set.tier === 'foundation' && m[2].indexOf('h') >= 0) return;
        x.lessons.push({ id: l.id, title: l.title, stage: t.title, min: m[0], rev: m[1], late: s !== 'maths' && ti >= LATE[s] }); mins[l.id] = m[0];
        if (r.done[l.id] || r.known[l.id]) { x.done[l.id] = 1; if (r.done[l.id]) doneAll[l.id] = 1; if (r.next[l.id]) x.next[l.id] = P.day(new Date(r.next[l.id])); }
      }); });
      // the practice papers are Higher tier, and the science ones are for the separate sciences
      if (window.LMPapers && set.tier === 'higher' && (s === 'maths' || set.science !== 'combined')) {
        var all = window.LMPapers.list(s).filter(function (q) { return /^Practice Paper/.test(q.title); }), me = await L().me();
        for (var j = 0; j < all.length; j++) { var k = await L().store.get(me + ':paper:' + all[j].id); if (!(k && k.marking)) x.papers.push(all[j].id); }
      }
      subs.push(x);
    }
    var D = set ? P.dates(set.subjects, set.year, now) : null, pace = P.pace(p.times, mins, doneAll), was = set ? P.lately(p.log, now, set.start, set.over) : null;
    var load = set ? P.load(set.hours, (set.over || {})[P.monday(now)], was) : null;
    return { now: now, subs: subs, state: state, D: D, pace: pace, was: was, load: load };
  }
  // from the next week on, a one-off week no longer counts
  // after a quiet spell the weeks build back up to the time they chose, as load() will set them if each one is done
  function ahead(p, c, h) {
    var m = P.monday(c.now), flat = typeof h === 'number', base = flat ? { mins: h * 60 } : P.load(p.set.hours, undefined, c.was), at = {};
    for (var w = m, x = base.mins, i = 0; i < 90; i++, w = P.add(w, 7)) { at[w] = !flat && !i && c.load.why === 'over' ? c.load.mins : x; if (base.why === 'step') x = P.load(p.set.hours, undefined, x).mins; }
    return P.forecast(c.subs, c.now, p.set.days, function (w) { return (at[w] === undefined ? base.mins : at[w]) / 60; }, c.D, c.pace);
  }
  var find = function (c, x) { var s = c.subs.filter(function (y) { return y.key === x.s; })[0]; if (!s) return null; if (x.k === 'p') { var pp = window.LMPapers.list(x.s).filter(function (q) { return q.id === x.id; })[0]; return pp && { title: pp.title, min: P.PAPER, done: s.papers.indexOf(x.id) < 0 }; } var l = s.lessons.filter(function (y) { return y.id === x.id; })[0]; return l && { title: l.title, min: l.min * c.pace, done: !!s.done[l.id], known: !!s.known[l.id], left: s.left[l.id] }; };
  // This week's list: made when the week begins or the choices change, then left still while it is worked through. It corrects itself:
  // a new week starts with what was left from the one before, then the next lessons up to the time there is; a lesson done that wasn't on the list takes the place of one that was.
  // w = { start, load, at, items: [{ k, s, id, c: 1 when left from before }], last: { start, done, all } the week before }
  async function ensure(p, c, more) {
    var m = P.monday(c.now), w = p.week, set = p.set, keep = function (x) { p.week = x; return write(function (q) { q.week = x; }, true).then(function () { return x; }); };
    var since = Math.max.apply(null, [set.at].concat(set.subjects.map(function (s) { return c.state[s] ? c.state[s].testAt : 0; })));   // a starting test taken since can take lessons out
    if (w && w.start === m && w.at >= since && !more) {
      var list = w.items.slice(), n = 0;
      c.subs.forEach(function (s) { s.lessons.forEach(function (l) {
        if (!(s.firstAt[l.id] > w.at) || list.some(function (x) { return x.id === l.id; })) return;
        var open = list.filter(function (x) { return x.k === 'l' && !(find(c, x) || { done: 1 }).done; }), out = open.filter(function (x) { return x.s === s.key; }).pop() || open.pop();
        if (out) list.splice(list.indexOf(out), 1); list.push({ k: 'l', s: s.key, id: l.id }); n++;
      }); });
      return n ? keep(Object.assign({}, w, { items: list, at: Date.now() })) : w;
    }
    var same = w && w.start === m, seen = w ? w.items.map(function (x) { return { x: x, f: find(c, x) }; }).filter(function (y) { return y.f; }) : [];
    var kept = same ? seen.filter(function (y) { return more || y.f.done && !y.f.known; }).map(function (y) { return y.x; }) : [], last = same ? w.last : undefined;
    if (w && !same) { var dn = seen.filter(function (y) { return y.f.done; }).length; last = { start: w.start, done: dn, all: seen.length }; }
    var f = ahead(p, c), left = 7 - P.dow(c.now), mins = more ? 45 * 7 / left : c.load.mins, room = mins * left / 7, used = 0, had = {};
    kept.forEach(function (x) { had[x.id] = 1; });
    // what was left over goes first, as far as there is time for it and its exam is still to come
    var over = more ? [] : seen.filter(function (y) {
      if (y.f.done || same && !y.x.c || used >= room) return false;
      var s = c.subs.filter(function (z) { return z.key === y.x.s; })[0], l = s.lessons.filter(function (z) { return z.id === y.x.id; })[0], end = l && !l.late && s.key !== 'maths' && s.exams.length > 1 ? s.exams[0] : s.exams[s.exams.length - 1];
      if (end && c.now >= end) return false; used += y.f.min; return true;
    }).map(function (y) { had[y.x.id] = 1; return { k: y.x.k, s: y.x.s, id: y.x.id, c: 1 }; });
    var subs = c.subs.map(function (s) { return Object.assign({}, s, more ? { next: {}, papers: [] } : { papers: s.papers.filter(function (q) { return !had[q]; }) }, { lessons: s.lessons.filter(function (l) { return !had[l.id] || s.done[l.id]; }) }); });
    var fresh = room - used > 5 ? P.week(subs, c.now, set.days, mins - used * 7 / left, c.D, c.pace, f.tight) : [];
    w = { start: m, load: Math.round(c.load.mins), at: Math.max(Date.now(), set.at), items: kept.concat(over, fresh.filter(function (x) { return !had[x.id]; })) };
    if (last) w.last = last; return keep(w);
  }
  // the weeks after this one, taking this week's list as done; if it isn't, next Monday works them out again
  function later(p, c, w) {
    var nm = P.add(P.monday(c.now), 7), todo = {}; w.items.forEach(function (x) { todo[x.id] = 1; });
    var subs = c.subs.map(function (s) {
      var done = Object.assign({}, s.done), next = Object.assign({}, s.next); s.lessons.forEach(function (l) { if (todo[l.id] && !done[l.id]) { done[l.id] = 1; next[l.id] = P.add(nm, 5); } });
      return Object.assign({}, s, { done: done, next: next, papers: s.papers.filter(function (q) { return !todo[q]; }) });
    });
    return ahead(p, Object.assign({}, c, { now: nm, subs: subs, was: c.load.why === 'step' ? c.load.mins : c.was, load: { mins: c.load.mins, why: 'set' } })).weeks;
  }
  // the reviews that fall this week, longest waiting first, and no more than a fair share of it
  function reviews(c) {
    var end = P.add(P.monday(c.now), 6), all = [], room = Math.max(15, c.load.mins * 0.4), out = [];
    c.subs.forEach(function (s) { s.lessons.forEach(function (l) { var d = s.next[l.id]; if (s.done[l.id] && d && d <= end) all.push({ k: 'r', s: s.key, id: l.id, title: l.title, min: l.rev * c.pace, d: d < c.now ? c.now : d, was: d }); }); });
    all.sort(function (a, b) { return a.was < b.was ? -1 : a.was > b.was ? 1 : 0; });
    all.forEach(function (x) { if (room > 0) { room -= x.min; out.push(x); } }); return out;
  }

  // ---------- what it says about how far they will get: true, and never a verdict on them
  function words(p, c, f) {
    var D = c.D, set = p.set, out = [], first = D.all[0], weeks = function (a, b) { var n = Math.floor(P.gap(a, b) / 7); return many(n, 'week'); };
    var h = Math.round((c.load.why === 'over' ? P.load(set.hours, undefined, c.was).mins : c.load.mins) / 30) / 2, head, step = c.load.why === 'step'; if (step) h = set.hours;
    if (!f.total) { head = 'Every lesson in your plan is done.'; out.push('Reviews and practice papers are what raise your confidence from here.'); return [head, out]; }
    if (f.finish && f.finish <= D.ready) {
      head = 'You’re on course to finish every lesson by ' + dm(f.finish) + (D.byEaster && f.finish <= D.easter && P.gap(f.finish, D.easter) < 60 ? ', in time for Easter.' : '.');
      out.push('That leaves ' + weeks(f.finish, D.first) + ' before your first exam for reviews and practice papers.');
      if (D.byEaster && f.finish > D.easter) { var n = P.need(c.subs, c.now, set.days, D, c.pace, D.easter, P.TOP); if (n && n > h) out.push(hrs(n) + ' a week would finish them by Easter.'); }
    } else {
      head = f.finish ? 'You’re on course to cover every lesson before the paper it’s needed for.' : (step ? 'Building back up to ' : 'At ') + hrs(h) + ' a week, you’ll cover ' + f.done + ' of ' + f.total + ' lessons before your exams.';
      var full = P.need(c.subs, c.now, set.days, D, c.pace, D.ready, P.TOP);
      if (full && full > h) out.push(hrs(full) + ' a week would cover everything with time to spare.');
      else if (!f.finish && h + 1 <= P.TOP) { var g = ahead(p, c, h + 1); if (g.done > f.done) out.push('One more hour a week would take that to ' + (g.done === g.total ? 'all ' + g.total : g.done) + '.'); }
    }
    if (step) {
      out.unshift((c.was < 10 ? 'It’s been quiet lately, so this week starts small, at ' + span(c.load.mins) : 'You’ve been doing about ' + span(c.was) + ' a week, so this week is ' + span(c.load.mins)) + '. It builds back up to the ' + hrs(set.hours) + ' you chose.');
    }
    if (c.load.why === 'more') out.unshift('You’ve been doing about ' + span(c.was) + ' a week, more than you planned, so your weeks now match that.');
    if (D.guess) out.push('The dates for summer ' + set.year + ' haven’t been published yet, so these are estimates.');
    return [head, out];
  }

  // ---------- the page
  async function open(host, o) {
    host.innerHTML = '<div class="lx-loading lx-opening"><span class="lm-loading" role="status" aria-label="Loading"><i></i><i></i><i></i></span></div>';
    var gen = host._lrGen = (host._lrGen || 0) + 1, live = function () { return host._lrGen === gen && host.isConnected; };
    await pull(); var p = await read(), c = await look(p); if (!live()) return;
    var shell = function (body) { host.innerHTML = window.LMLearner.page('Your schedule', '<div class="sc">' + body + '</div>'); host.querySelector('[data-back]').addEventListener('click', function () { o.onBack(); }); if (!quiet) host.scrollIntoView({ block: 'start' }); };
    var all = function (sel, f) { host.querySelectorAll(sel).forEach(function (b) { b.addEventListener('click', function () { f(b); }); }); };
    var ready = function (set) { return set && set.subjects.length && set.subjects.every(function (s) { return c.state[s] && (c.state[s].tested || c.state[s].scratch); }); };
    // The ticks keep up by themselves: with what was finished on another device, looked up once the page is showing and each time the student comes back to it, and in another tab.
    // Nothing is redrawn unless something has changed, and the page stays where it was scrolled to
    var quiet = false, listing = false, looked = 0, busy = false;
    var sign = function (x) { return JSON.stringify([x.now, x.subs.map(function (s) { return [s.key, Object.keys(s.done).sort(), s.reviewAt, s.left, s.papers]; })]); };
    async function keepUp(ask) {
      if (busy || !listing || !live()) return; busy = true;
      try {
        if (ask && Date.now() - looked > 2e4) { looked = Date.now(); await L().road(p.set.subjects[0], true); }
        var q = await read(), n = await look(q); if (!live() || !listing || sign(n) === sign(c)) return;
        p = q; c = n; var sc = host.closest('.content') || document.scrollingElement, top = sc.scrollTop, wide = host.querySelector('.sc-rest[open]'); quiet = true;
        await show(); var d = host.querySelector('.sc-rest'); if (wide && d) d.open = true; sc.scrollTop = top;
      } catch (e) { /* tried again next time */ } finally { quiet = false; busy = false; }
    }
    var back_ = function () { if (!live()) { document.removeEventListener('visibilitychange', back_); window.removeEventListener('focus', back_); return; } if (!document.hidden) keepUp(true); };
    document.addEventListener('visibilitychange', back_); window.addEventListener('focus', back_);
    if (p.set && p.set.ready && ready(p.set)) return show().then(function () { keepUp(true); }); return setup();

    async function again() { p = await read(); c = await look(p); if (live()) return show(); }

    function setup() {
      listing = false;
      var y0 = today() < '2027-06-14' ? 2027 : 2028, years = Object.keys(window.LM_EXAMS).map(Number).filter(function (y) { return y >= y0; });
      var set = Object.assign({ subjects: KEYS.filter(function (s) { return c.state[s] && c.state[s].tested; }), science: 'separate', tier: 'higher', year: y0, hours: 0, days: WEEK.slice(), start: '', over: {} }, p.set || {}), picked = !!set.hours;
      set.scratch = Object.assign({}, set.scratch);
      if (!set.subjects.length) set.subjects = ['maths'];
      var pill = function (n, v, t, on, type) { return '<label class="sc-pill"><input type="' + type + '" name="' + n + '" value="' + v + '"' + (on ? ' checked' : '') + '><span>' + t + '</span></label>'; };
      shell('<p class="ask">' + (p.set && p.set.ready ? 'Change your schedule' : 'Let’s plan your revision') + '</p><p class="ck-soft">Choose your subjects and LastMind works out what to do each week, up to your exams.</p>'
        + '<fieldset><legend>Subjects</legend><div class="sc-pills">' + KEYS.map(function (s) { return pill('sub', s, NAME[s], set.subjects.indexOf(s) >= 0, 'checkbox'); }).join('') + '</div></fieldset><div data-tests></div><div data-rest></div>');
      var draftSave = function () { set.at = Date.now(); var ok = set.ready; return write(function (q) { q.set = Object.assign({}, set, { ready: !!ok, hours: picked ? set.hours : 0 }); }, true); };
      // a schedule already made only changes when they save it
      var changed = async function () { if (!set.ready) draftSave(); c = await look({ log: p.log, times: p.times, set: set }); if (live()) rest(); };
      host.querySelectorAll('[name=sub]').forEach(function (x) { x.addEventListener('change', function () { set.subjects = KEYS.filter(function (s) { return host.querySelector('[name=sub][value=' + s + ']').checked; }); if (!set.ready) draftSave(); rest(); }); });
      rest();
      function rest() {
        var box = host.querySelector('[data-tests]'), more = host.querySelector('[data-rest]');
        if (!set.subjects.length) { box.innerHTML = '<p class="ck-soft">Choose at least one subject.</p>'; more.innerHTML = ''; return; }
        box.innerHTML = '<h2>Where to start</h2><p class="ck-soft">A starting test finds the lessons you can skip. Starting from scratch begins at the first lesson.</p><ul class="sc-list">' + set.subjects.map(function (s) {
          var st = c.state[s];
          return '<li><b style="color:' + colour(s) + '">' + NAME[s] + '</b><span>' + (st.scratch ? 'From the first lesson' : st.tested ? 'Starting test done' : 'About 30 minutes') + '</span>'
            + '<div class="sc-do">' + (st.scratch && st.tested ? '<button class="b o" type="button" data-keep="' + s + '">Use my test</button>' : st.tested ? '' : '<button class="b' + (st.scratch ? ' o' : '') + '" type="button" data-test="' + s + '">Start the test</button>')
            + (st.scratch ? '' : '<button class="b o" type="button" data-scratch="' + s + '" aria-label="Start ' + NAME[s] + ' from scratch">Start from scratch</button>') + '</div></li>';
        }).join('') + '</ul>';
        box.querySelectorAll('[data-test]').forEach(function (b) { b.addEventListener('click', function () { var s = b.dataset.test; draftSave().then(function () { o.go(s, TESTS[s]); }); }); });
        box.querySelectorAll('[data-keep]').forEach(function (b) { b.addEventListener('click', function () { delete set.scratch[b.dataset.keep]; changed(); }); });
        box.querySelectorAll('[data-scratch]').forEach(function (b) { b.addEventListener('click', function () { set.scratch[b.dataset.scratch] = Date.now(); changed(); }); });
        if (!ready(set)) { more.innerHTML = ''; return; }
        var sci = set.subjects.some(function (s) { return s !== 'maths'; });
        more.innerHTML = (years.length > 1 ? '<fieldset><legend>When are your exams?</legend><div class="sc-pills">' + years.map(function (y) { return pill('year', y, 'Summer ' + y, set.year === y, 'radio'); }).join('') + '</div></fieldset>' : '')
          + (sci ? '<fieldset><legend>Which science do you take?</legend><div class="sc-pills">' + pill('science', 'separate', 'Separate sciences', set.science === 'separate', 'radio') + pill('science', 'combined', 'Combined Science', set.science === 'combined', 'radio') + '</div></fieldset>' : '')
          + '<fieldset><legend>Which tier?</legend><div class="sc-pills">' + pill('tier', 'higher', 'Higher', set.tier === 'higher', 'radio') + pill('tier', 'foundation', 'Foundation', set.tier === 'foundation', 'radio') + '</div></fieldset>'
          + '<fieldset><legend>How long can you give LastMind each week?</legend><div class="sc-step"><button type="button" class="b o" data-less aria-label="Less time">−</button><output aria-live="polite"></output><button type="button" class="b o" data-more aria-label="More time">+</button></div><p class="ck-soft" data-each></p></fieldset>'
          + '<div class="sc-say" data-say></div><div class="row"><button class="b" type="button" data-save>' + (set.ready ? 'Save changes' : 'Make my schedule') + '</button>' + (set.ready ? '<button class="b o" type="button" data-cancel>Cancel</button>' : '') + '</div>';
        if (!picked) set.hours = 0;
        var chosen = !!set.hours, tell = async function (settle) {
          var was = { log: p.log, times: p.times, set: Object.assign({}, set, { hours: set.hours || 3, over: {} }) }; c = await look(was); if (!live()) return; c.was = null; c.load = P.load(was.set.hours, undefined, null);
          if (!chosen) { var n = P.need(c.subs, c.now, set.days, c.D, c.pace, c.D.goal, P.TOP) || P.TOP; set.hours = n; chosen = settle !== false; was.set.hours = n; c.load = P.load(n, undefined, null); }
          host.querySelector('.sc-step output').textContent = hrs(set.hours); host.querySelector('[data-each]').textContent = 'About ' + span(set.hours * 60 / 7) + ' a day.';
          var w = words(was, c, ahead(was, c)); host.querySelector('[data-say]').innerHTML = '<p><b>' + w[0] + '</b></p><p>' + w[1].join(' ') + '</p>';
        };
        var step = function (n) { chosen = picked = true; set.hours = Math.max(1, Math.min(10, set.hours + n)); tell(); };
        more.querySelector('[data-less]').addEventListener('click', function () { step(-0.5); }); more.querySelector('[data-more]').addEventListener('click', function () { step(0.5); });
        more.querySelectorAll('input').forEach(function (x) { x.addEventListener('change', function () { var n = x.name; set[n] = n === 'year' ? Number(x.value) : x.value; tell(); }); });
        more.querySelector('[data-save]').addEventListener('click', function () { set.ready = true; set.at = Date.now(); if (!set.start) set.start = today(); write(function (q) { q.set = set; }, true).then(again); });
        var cn = more.querySelector('[data-cancel]'); if (cn) cn.addEventListener('click', again);
        tell();
      }
    }

    async function show() {
      listing = true;
      var set = p.set, w = await ensure(p, c), f = ahead(p, c), said = words(p, c, f), m = P.monday(c.now), sun = P.add(m, 6), D = c.D, wk = later(p, c, w); if (!live()) return;
      var items = w.items.map(function (x) { return Object.assign({}, x, find(c, x) || { gone: 1 }); }).filter(function (x) { return !x.gone; }), m0 = P.date(m).setHours(0, 0, 0, 0);
      // reviews done this week count towards it too
      c.subs.forEach(function (s) { s.lessons.forEach(function (l) { if (s.reviewAt[l.id] >= m0) items.push({ k: 'r', s: s.key, id: l.id, title: l.title, min: l.rev, done: 1 }); }); });
      var revs = reviews(c), wait = revs.filter(function (x) { return x.was > c.now; }), done = items.filter(function (x) { return x.done; }), left = revs.filter(function (x) { return x.was <= c.now; }).concat(items.filter(function (x) { return !x.done; }));
      var todo = left.length + wait.length, all_ = todo + done.length, mins = left.concat(wait).reduce(function (n, x) { return n + x.min; }, 0), first = true;
      var short = function (d) { var x = P.date(d); return x.getDate() + ' ' + MON[x.getMonth()].slice(0, 3); };
      var row = function (x) {
        var kind = x.k === 'r' ? 'Review' : x.k === 'p' ? 'Practice paper' : 'Lesson', later_ = !x.done && x.k === 'r' && x.was > c.now, main = !x.done && !later_ && first; if (main) first = false;
        var inner = '<i class="sc-tick' + (x.done ? ' on' : '') + '" style="color:' + colour(x.s) + '">' + (x.done ? '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5 5 9.5 10 3"/></svg>' : '') + '</i><span><b>' + esc(x.title) + '</b><small><strong style="color:' + colour(x.s) + '">' + NAME[x.s] + '</strong> · ' + kind + (x.done ? '' : ' · ' + span(x.min)) + (x.c && !x.done ? (w.last && w.last.start === P.add(m, -7) ? ' · from last week' : ' · from before') : '') + (x.left && !x.done ? ' · ' + many(x.left, 'idea') + ' left to show' : '') + '</small></span><em' + (main ? ' class="go"' : '') + '>' + (x.done ? 'Done' : later_ ? 'From ' + DAYS[P.dow(x.was)] : x.left ? 'Finish' : 'Start') + '</em>';
        return '<li' + (x.done ? ' class="is-done"' : '') + '>' + (later_ || x.done && x.k === 'r' ? '<div class="sc-item">' + inner + '</div>' : '<button type="button" class="sc-item" data-s="' + x.s + '" data-id="' + x.id + '">' + inner + '</button>') + '</li>';
      };
      var off = (set.over || {})[m] === 0;
      // what happened last week, and what the plan did about it
      var L0 = w.last, back = items.filter(function (x) { return x.c; }).length, note = '';
      if (L0 && L0.all) {
        if (L0.start !== P.add(m, -7)) note = 'Welcome back. Your plan has been worked out again from this week' + (back ? ', starting with what was left.' : '.');
        else if (L0.done >= L0.all) note = 'You finished everything last week. Your plan has moved on.';
        else note = (L0.done ? 'You finished ' + L0.done + ' of ' + L0.all + ' last week. ' : '') + (back ? (L0.done ? 'What was left' : 'What was left from last week') + ' comes first this week, and the weeks after have been worked out again.' : 'Your plan has been worked out again from here.');
      }
      var next = D.all.filter(function (e) { return e.d >= c.now; }), topics = function (k) {
        var by = {}; k.lessons.forEach(function (l) { var s = by[l.s] = by[l.s] || { n: 0, a: l.title, b: '' }; s.n++; s.b = l.title; });
        return KEYS.filter(function (s) { return by[s]; }).map(function (s) { return '<p><b style="color:' + colour(s) + '">' + NAME[s] + '</b><span>' + esc(by[s].a) + (by[s].n > 1 ? ' <i>to</i> ' + esc(by[s].b) : '') + '<small>' + many(by[s].n, 'lesson') + '</small></span></p>'; }).join('');
      };
      var weekRow = function (k) {
        var ex = D.all.filter(function (e) { return P.monday(e.d) === k.start; }), hol = D.easter && P.monday(D.easter) === k.start;
        var body = ex.map(function (e) { return '<p class="sc-x"><b style="color:' + colour(e.s) + '">' + NAME[e.s] + '</b><span>Paper ' + e.n + ' exam, ' + (D.guess ? 'around ' : '') + DAYS[P.dow(e.d)] + ' ' + dm(e.d) + '</span></p>'; }).join('') + topics(k)
          + k.papers.map(function (q) { var t = window.LMPapers.list(q.s).filter(function (z) { return z.id === q.id; })[0]; return '<p><b style="color:' + colour(q.s) + '">' + NAME[q.s] + '</b><span>' + esc(t ? t.title : 'Practice paper') + '</span></p>'; }).join('') + (k.reviews ? '<p><b>Reviews</b><span>' + many(k.reviews, 'short review') + '</span></p>' : '');
        return '<li' + (ex.length ? ' class="has-exam"' : '') + '><h3>' + short(k.start) + ' to ' + short(P.add(k.start, 6)) + '<small>' + (k.mins >= 5 ? 'about ' + span(Math.round(k.mins / 15) * 15 || 15) : '') + (hol ? (k.mins >= 5 ? ', ' : '') + 'Easter weekend' : '') + '</small></h3><div>' + (body || '<p><span>Nothing set</span></p>') + '</div></li>';
      };
      shell('<div class="sc-top"><p class="ask">' + said[0] + '</p>' + said[1].map(function (t) { return '<p class="ck-soft">' + t + '</p>'; }).join('')
        + (next.length ? '<p class="sc-exam"><b>Next exam:</b> ' + NAME[next[0].s] + ' Paper ' + next[0].n + ', ' + (D.guess ? 'around ' : '') + dm(next[0].d) + ' (' + (P.gap(c.now, next[0].d) >= 14 ? many(Math.floor(P.gap(c.now, next[0].d) / 7), 'week') : many(P.gap(c.now, next[0].d), 'day')) + ' away)</p>' : '') + '</div>'
        + '<section class="sc-week"><header><h2>This week</h2><span>' + dm(m) + ' to ' + dm(sun) + '</span></header>'
        + (all_ ? '<div class="sc-prog"><i role="progressbar" aria-label="Done this week" aria-valuemin="0" aria-valuemax="' + all_ + '" aria-valuenow="' + done.length + '"><b style="width:' + Math.round(done.length / all_ * 100) + '%"></b></i><span><b>' + done.length + ' of ' + all_ + ' done</b>' + (todo ? ', about ' + span(mins) + ' left' : '') + '</span></div>' : '')
        + (off ? '<p class="sc-note">You’re having this week off. The weeks ahead already allow for it' + (todo ? ', and these reviews are only here if you want them.' : '.') + '</p>' : note ? '<p class="sc-note">' + note + '</p>' : '')
        + (todo || off ? '' : '<p class="sc-note">That’s everything for this week. Well done.</p>')
        + '<ul>' + left.concat(wait, done).map(row).join('') + '</ul>'
        + '<footer>' + (!items.some(function (x) { return !x.done; }) && f.total ? '<button class="b" type="button" data-extra>Do a bit more</button>' : '') + '<label class="sc-over">Time for this week <select data-over><option value="">As planned</option>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (h) { return '<option value="' + h + '"' + ((set.over || {})[m] === h ? ' selected' : '') + '>' + (h ? hrs(h) : 'Having the week off') + '</option>'; }).join('') + '</select></label><button class="b o" type="button" data-edit>Change my schedule</button></footer></section>'
        + (wk.length ? '<h2>The weeks ahead</h2><p class="ck-soft">Each week is worked out again from what you’ve finished, so anything missed is fitted back in.</p><ol class="sc-weeks">' + wk.slice(0, 4).map(weekRow).join('') + '</ol>'
          + (wk.length > 4 ? '<details class="sc-rest"><summary>See every week up to your exams</summary><ol class="sc-weeks">' + wk.slice(4).map(weekRow).join('') + '</ol></details>' : '') : ''));
      all('.sc-item[data-id]', function (b) { o.go(b.dataset.s, b.dataset.id); });
      all('[data-edit]', function () { setup(); }); all('[data-extra]', function () { ensure(p, c, true).then(again); });
      host.querySelector('[data-over]').addEventListener('change', function () { var v = this.value; write(function (q) { q.set.over = q.set.over || {}; if (v === '') delete q.set.over[m]; else q.set.over[m] = Number(v); q.set.at = Date.now(); }, true).then(again); });
    }
  }
  // this week, for the map of one subject: { ids: { lesson: true }, left, done } or null without a schedule
  async function glance(subject) {
    try {
      var p = await read(); if (!p.set || !p.set.ready || p.set.subjects.indexOf(subject) < 0) return null;
      var c = await look(p, p.set.subjects), w = await ensure(p, c), ids = {}, n = 0, d = 0;
      w.items.forEach(function (x) { if (x.k !== 'l') return; var f = find(c, x); if (!f) return; n++; if (f.done) d++; else if (x.s === subject) ids[x.id] = true; });
      return { ids: ids, all: n, done: d };
    } catch (e) { return null; }
  }
  // when they chose to start this subject from scratch, or 0 (lesson.js road)
  async function scratch(subject) { try { var p = await read(); return (p.set && p.set.scratch || {})[subject] || 0; } catch (e) { return 0; } }
  window.LMPlan = { init: function (d) { deps = d; }, open: open, glance: glance, scratch: scratch, pull: pull, at: function (id) { open_ = id || ''; moved = Date.now(); }, _read: read, _write: write };
})();
