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
  async function read() { var p = (await L().store.get(await KEY())) || {}; p.log = p.log || {}; p.times = p.times || {}; return p; }
  function merge(a, b) {
    var newer = function (x, y) { return !x ? y : !y ? x : y.at > x.at ? y : x; }, o = { set: newer(a.set, b.set), week: newer(a.week, b.week), log: Object.assign({}, a.log), times: Object.assign({}, a.times) };
    Object.keys(b.log || {}).forEach(function (d) { o.log[d] = Object.assign({}, o.log[d]); Object.keys(b.log[d]).forEach(function (k) { o.log[d][k] = Math.max(o.log[d][k] || 0, b.log[d][k]); }); });
    Object.keys(b.times || {}).forEach(function (k) { o.times[k] = Math.max(o.times[k] || 0, b.times[k]); });
    return o;
  }
  async function token() { try { var r = await deps.supabase.auth.getSession(), s = r.data && r.data.session; return s && !s.user.is_anonymous ? s.access_token : ''; } catch (e) { return ''; } }
  // the account's copy, once a visit, waited for only briefly
  async function pull() {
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
      var x = { key: s, lessons: [], done: {}, known: r.known, next: {}, papers: [], exams: (window.LM_EXAMS[set.year] || {})[s] || [] }, T = window.LM_TIMES[s];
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
    var D = set ? P.dates(set.subjects, set.year, now) : null, pace = P.pace(p.times, mins, doneAll), was = set ? P.lately(p.log, now, set.start) : null;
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
  var find = function (c, x) { var s = c.subs.filter(function (y) { return y.key === x.s; })[0]; if (!s) return null; if (x.k === 'p') { var pp = window.LMPapers.list(x.s).filter(function (q) { return q.id === x.id; })[0]; return pp && { title: pp.title, min: P.PAPER, done: s.papers.indexOf(x.id) < 0 }; } var l = s.lessons.filter(function (y) { return y.id === x.id; })[0]; return l && { title: l.title, min: l.min * c.pace, done: !!s.done[l.id], known: !!s.known[l.id] }; };
  // this week's list: made when the week begins or the choices change, then left alone
  async function ensure(p, c, more) {
    var m = P.monday(c.now), w = p.week, set = p.set;
    var since = Math.max.apply(null, [set.at].concat(set.subjects.map(function (s) { return c.state[s] ? c.state[s].testAt : 0; })));   // a starting test taken since can take lessons out
    if (w && w.start === m && w.at >= since && !more) return w;
    var kept = w && w.start === m ? w.items.filter(function (x) { var f = find(c, x); return f && (more || f.done && !f.known); }) : [];
    var f = ahead(p, c), mins = more ? 45 * 7 / Math.max(1, P.dow(c.now) === 6 ? 1 : 7 - P.dow(c.now)) : c.load.mins, spent = 0;
    if (!more) kept.forEach(function (x) { spent += find(c, x).min; });
    var had = {}; kept.forEach(function (x) { had[x.id] = 1; });
    var subs = more ? c.subs.map(function (s) { return Object.assign({}, s, { next: {}, papers: [], lessons: s.lessons.filter(function (l) { return !had[l.id] || s.done[l.id]; }) }); }) : c.subs;
    var days = more ? [true, true, true, true, true, true, true] : set.days, fresh = P.week(subs, c.now, days, mins, c.D, c.pace, f.tight);
    w = { start: m, load: Math.round(c.load.mins), at: Math.max(Date.now(), set.at), items: kept.concat(fresh.filter(function (x) { return !had[x.id]; })) };
    p.week = w; await write(function (q) { q.week = w; }, true); return w;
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
      out.push('What’s examined first comes first in your plan, so your time goes where it counts most.');
      var full = P.need(c.subs, c.now, set.days, D, c.pace, D.ready, P.TOP);
      if (full && full > h) out.push(hrs(full) + ' a week would cover everything with time to spare.');
      else if (!f.finish && h + 1 <= P.TOP) { var g = ahead(p, c, h + 1); if (g.done > f.done) out.push('One more hour a week would take that to ' + (g.done === g.total ? 'all ' + g.total : g.done) + '.'); }
    }
    if (step) {
      out.unshift((c.was < 10 ? 'It’s been quiet lately, so this week starts small, at ' + span(c.load.mins) : 'You’ve been doing about ' + span(c.was) + ' a week, so this week is ' + span(c.load.mins)) + '. It builds back up to the ' + hrs(set.hours) + ' you chose.');
      var stay = ahead(p, c, c.load.mins / 60); if (stay.done < f.done) out.splice(1, 0, 'Staying at ' + span(c.load.mins) + ' a week would cover ' + stay.done + ', so each step up makes a real difference.');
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
    var shell = function (body) { host.innerHTML = window.LMLearner.page('Your schedule', '<div class="sc">' + body + '</div>'); host.querySelector('[data-back]').addEventListener('click', function () { o.onBack(); }); host.scrollIntoView({ block: 'start' }); };
    var all = function (sel, f) { host.querySelectorAll(sel).forEach(function (b) { b.addEventListener('click', function () { f(b); }); }); };
    var ready = function (set) { return set && set.subjects.length && set.subjects.every(function (s) { return c.state[s] && (c.state[s].tested || c.state[s].scratch); }); };
    if (p.set && p.set.ready && ready(p.set)) return show(); return setup();

    async function again() { p = await read(); c = await look(p); if (live()) return show(); }

    // scratch: they pressed Start from scratch on the schedule itself
    function setup(scratch) {
      var y0 = today() < '2027-06-14' ? 2027 : 2028, years = Object.keys(window.LM_EXAMS).map(Number).filter(function (y) { return y >= y0; });
      var set = Object.assign({ subjects: KEYS.filter(function (s) { return c.state[s] && c.state[s].tested; }), science: 'separate', tier: 'higher', year: y0, hours: 0, days: [true, true, true, true, true, true, false], start: '', over: {} }, p.set || {}), picked = !!set.hours;
      set.scratch = Object.assign({}, set.scratch);
      if (!set.subjects.length) set.subjects = ['maths'];
      var pill = function (n, v, t, on, type) { return '<label class="sc-pill"><input type="' + type + '" name="' + n + '" value="' + v + '"' + (on ? ' checked' : '') + '><span>' + t + '</span></label>'; };
      shell('<p class="ask">' + (p.set && p.set.ready ? 'Change your schedule' : 'Let’s plan your revision') + '</p><p class="ck-soft">Choose your subjects and LastMind works out what to do each week, up to your exams.</p>'
        + '<fieldset><legend>Subjects</legend><div class="sc-pills">' + KEYS.map(function (s) { return pill('sub', s, NAME[s], set.subjects.indexOf(s) >= 0, 'checkbox'); }).join('') + '</div></fieldset><div data-tests></div><div data-rest></div>');
      var draftSave = function () { set.at = Date.now(); var ok = set.ready; return write(function (q) { q.set = Object.assign({}, set, { ready: !!ok, hours: picked ? set.hours : 0 }); }, true); };
      // a schedule already made only changes when they save it
      var changed = async function () { if (!set.ready) draftSave(); c = await look({ log: p.log, times: p.times, set: set }); if (live()) rest(); };
      var fromScratch = function () { set.subjects.forEach(function (s) { set.scratch[s] = Date.now(); }); return changed(); };
      host.querySelectorAll('[name=sub]').forEach(function (x) { x.addEventListener('change', function () { set.subjects = KEYS.filter(function (s) { return host.querySelector('[name=sub][value=' + s + ']').checked; }); if (!set.ready) draftSave(); rest(); }); });
      if (scratch === true) fromScratch(); else rest();
      function rest() {
        var box = host.querySelector('[data-tests]'), more = host.querySelector('[data-rest]');
        if (!set.subjects.length) { box.innerHTML = '<p class="ck-soft">Choose at least one subject.</p>'; more.innerHTML = ''; return; }
        var scr = set.subjects.filter(function (s) { return c.state[s].scratch; }).length;
        box.innerHTML = '<h2>Where to start</h2><p class="ck-soft">A starting test finds the lessons you can skip. Starting from scratch begins every subject at its first lesson.</p><ul class="sc-list">' + set.subjects.map(function (s) {
          var st = c.state[s];
          return '<li><b style="color:' + colour(s) + '">' + NAME[s] + '</b><span>' + (st.scratch ? 'From the first lesson' : st.tested ? 'Starting test done' : 'About 30 minutes') + '</span>'
            + (st.scratch && st.tested ? '<button class="b o" type="button" data-keep="' + s + '">Use my test</button>' : st.tested ? '' : '<button class="b' + (st.scratch ? ' o' : '') + '" type="button" data-test="' + s + '">Start the test</button>') + '</li>';
        }).join('') + '</ul>' + (scr < set.subjects.length ? '<div class="row"><button class="b o" type="button" data-scratch>Start from scratch</button></div>' : '');
        box.querySelectorAll('[data-test]').forEach(function (b) { b.addEventListener('click', function () { var s = b.dataset.test; draftSave().then(function () { o.go(s, TESTS[s]); }); }); });
        box.querySelectorAll('[data-keep]').forEach(function (b) { b.addEventListener('click', function () { delete set.scratch[b.dataset.keep]; changed(); }); });
        var sb = box.querySelector('[data-scratch]'); if (sb) sb.addEventListener('click', fromScratch);
        if (!ready(set)) { more.innerHTML = ''; return; }
        var sci = set.subjects.some(function (s) { return s !== 'maths'; });
        more.innerHTML = (years.length > 1 ? '<fieldset><legend>When are your exams?</legend><div class="sc-pills">' + years.map(function (y) { return pill('year', y, 'Summer ' + y, set.year === y, 'radio'); }).join('') + '</div></fieldset>' : '')
          + (sci ? '<fieldset><legend>Which science do you take?</legend><div class="sc-pills">' + pill('science', 'separate', 'Separate sciences', set.science === 'separate', 'radio') + pill('science', 'combined', 'Combined Science', set.science === 'combined', 'radio') + '</div></fieldset>' : '')
          + '<fieldset><legend>Which tier?</legend><div class="sc-pills">' + pill('tier', 'higher', 'Higher', set.tier === 'higher', 'radio') + pill('tier', 'foundation', 'Foundation', set.tier === 'foundation', 'radio') + '</div></fieldset>'
          + '<fieldset><legend>Which days can you revise?</legend><div class="sc-pills">' + DAYS.map(function (d, i) { return pill('day', i, d.slice(0, 3), set.days[i], 'checkbox'); }).join('') + '</div></fieldset>'
          + '<fieldset><legend>How long can you give LastMind each week?</legend><div class="sc-step"><button type="button" class="b o" data-less aria-label="Less time">−</button><output aria-live="polite"></output><button type="button" class="b o" data-more aria-label="More time">+</button></div><p class="ck-soft" data-each></p></fieldset>'
          + '<div class="sc-say" data-say></div><div class="row"><button class="b" type="button" data-save>' + (set.ready ? 'Save changes' : 'Make my schedule') + '</button>' + (set.ready ? '<button class="b o" type="button" data-cancel>Cancel</button>' : '') + '</div>';
        if (!picked) set.hours = 0;
        var chosen = !!set.hours, tell = async function (settle) {
          var was = { log: p.log, times: p.times, set: Object.assign({}, set, { hours: set.hours || 3, over: {} }) }; c = await look(was); if (!live()) return; c.was = null; c.load = P.load(was.set.hours, undefined, null);
          if (!chosen) { var n = P.need(c.subs, c.now, set.days, c.D, c.pace, c.D.goal, P.TOP) || P.TOP; set.hours = n; chosen = settle !== false; was.set.hours = n; c.load = P.load(n, undefined, null); }
          var nd = set.days.filter(Boolean).length; host.querySelector('.sc-step output').textContent = hrs(set.hours); host.querySelector('[data-each]').textContent = nd ? 'About ' + span(set.hours * 60 / nd) + ' a day.' : 'Choose at least one day.';
          var w = words(was, c, ahead(was, c)); host.querySelector('[data-say]').innerHTML = '<p><b>' + w[0] + '</b></p><p>' + w[1].join(' ') + '</p>'; host.querySelector('[data-save]').disabled = !nd;
        };
        var step = function (n) { chosen = picked = true; set.hours = Math.max(1, Math.min(10, set.hours + n)); tell(); };
        more.querySelector('[data-less]').addEventListener('click', function () { step(-0.5); }); more.querySelector('[data-more]').addEventListener('click', function () { step(0.5); });
        more.querySelectorAll('input').forEach(function (x) { x.addEventListener('change', function () { var n = x.name; if (n === 'day') set.days = DAYS.map(function (d, i) { return more.querySelector('[name=day][value="' + i + '"]').checked; }); else set[n] = n === 'year' ? Number(x.value) : x.value; if (set.days.some(Boolean)) tell(); else host.querySelector('[data-save]').disabled = true; }); });
        more.querySelector('[data-save]').addEventListener('click', function () { set.ready = true; set.at = Date.now(); if (!set.start) set.start = today(); write(function (q) { q.set = set; }, true).then(again); });
        var cn = more.querySelector('[data-cancel]'); if (cn) cn.addEventListener('click', again);
        tell();
      }
    }

    async function show() {
      var set = p.set, w = await ensure(p, c), f = ahead(p, c), said = words(p, c, f), m = P.monday(c.now), D = c.D; if (!live()) return;
      var items = w.items.map(function (x) { return Object.assign({}, x, find(c, x) || { gone: 1 }); }).filter(function (x) { return !x.gone; }), done = items.filter(function (x) { return x.done; }), left = items.filter(function (x) { return !x.done; }), revs = reviews(c);
      var plan = P.spread(left.concat(revs), c.now, set.days, function (x) { return x.min; }), spent = 0; for (var i = 0; i < 7; i++) { var g = p.log[P.add(m, i)] || {}; Object.keys(g).forEach(function (k) { spent += g[k]; }); }
      var row = function (x) {
        var kind = x.k === 'r' ? 'Review' : x.k === 'p' ? 'Practice paper' : 'Lesson', wait = x.k === 'r' && x.was > c.now, inner = '<i style="background:' + colour(x.s) + '"></i><span><b>' + esc(x.title) + '</b><small>' + NAME[x.s] + ' · ' + kind + (x.done ? '' : ' · ' + span(x.min)) + '</small></span>';
        return '<li>' + (wait ? '<div class="sc-item">' + inner + '</div>' : '<button type="button" class="sc-item" data-s="' + x.s + '" data-id="' + x.id + '">' + inner + '<em>' + (x.done ? 'Done' : 'Start') + '</em></button>') + '</li>';
      };
      var next = D.all.filter(function (e) { return e.d >= c.now; }), topics = function (k) {
        var by = {}; k.lessons.forEach(function (l) { var s = by[l.s] = by[l.s] || { n: 0, a: l.title, b: '' }; s.n++; s.b = l.title; });
        return KEYS.filter(function (s) { return by[s]; }).map(function (s) { return '<span><b style="color:' + colour(s) + '">' + NAME[s] + '</b> ' + esc(by[s].a) + (by[s].n > 1 ? ' to ' + esc(by[s].b) : '') + ' (' + by[s].n + ')</span>'; }).join('');
      };
      shell('<p class="ask">' + said[0] + '</p>' + said[1].map(function (t) { return '<p class="ck-soft">' + t + '</p>'; }).join('')
        + (next.length ? '<p class="sc-exam"><b>Next exam:</b> ' + NAME[next[0].s] + ' Paper ' + next[0].n + ', ' + (D.guess ? 'around ' : '') + dm(next[0].d) + ' (' + (P.gap(c.now, next[0].d) >= 14 ? many(Math.floor(P.gap(c.now, next[0].d) / 7), 'week') : many(P.gap(c.now, next[0].d), 'day')) + ' away)</p>' : '')
        + '<div class="sc-head"><h2>This week</h2><span>' + (spent >= 1 ? span(spent) + ' done, ' : '') + many(left.length + revs.length, 'thing') + ' to do</span></div>'
        + (left.length + revs.length ? plan.filter(function (d) { return d.items.length || d.d === c.now; }).map(function (d) { return '<section class="sc-day' + (d.d === c.now ? ' is-today' : '') + '"><h3>' + (d.d === c.now ? 'Today' : DAYS[P.dow(d.d)]) + '<small>' + (d.items.length ? 'about ' + span(d.mins) : 'nothing set') + '</small></h3><ul>' + d.items.map(row).join('') + '</ul></section>'; }).join('')
          : '<p class="ck-soft">' + ((set.over || {})[m] === 0 && !done.length ? 'You’re having this week off. The weeks ahead already allow for it.' : 'That’s everything for this week. Well done.') + '</p>')
        + '<div class="row">' + (!left.length && f.total ? '<button class="b" type="button" data-extra>Do a bit more</button>' : '') + '<button class="b o" type="button" data-edit>Change my schedule</button>' + (set.subjects.every(function (s) { return c.state[s].scratch; }) ? '' : '<button class="b o" type="button" data-scratch>Start from scratch</button>') + '</div>'
        + '<label class="sc-over">Time for this week <select data-over><option value="">As planned</option>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (h) { return '<option value="' + h + '"' + ((set.over || {})[m] === h ? ' selected' : '') + '>' + (h ? hrs(h) : 'Having the week off') + '</option>'; }).join('') + '</select></label>'
        + (done.length ? '<details class="sc-done"><summary>Done this week (' + done.length + ')</summary><ul>' + done.map(row).join('') + '</ul></details>' : '')
        + '<h2>The weeks ahead</h2><ol class="sc-weeks">' + f.weeks.slice(1).map(function (k) {
          var ex = D.all.filter(function (e) { return P.monday(e.d) === k.start; }), hol = D.easter && P.monday(D.easter) === k.start;
          return '<li' + (ex.length ? ' class="has-exam"' : '') + '><b>' + dm(k.start) + '</b><div>' + (hol ? '<span>Easter weekend</span>' : '') + ex.map(function (e) { return '<span class="sc-x">' + NAME[e.s] + ' Paper ' + e.n + ', ' + (D.guess ? 'around ' : '') + DAYS[P.dow(e.d)] + ' ' + dm(e.d) + '</span>'; }).join('') + topics(k) + k.papers.map(function (q) { var t = window.LMPapers.list(q.s).filter(function (z) { return z.id === q.id; })[0]; return '<span><b style="color:' + colour(q.s) + '">' + NAME[q.s] + '</b> ' + esc(t ? t.title : 'Practice paper') + '</span>'; }).join('') + (k.reviews ? '<span class="sc-r">' + many(k.reviews, 'review') + '</span>' : '') + '</div></li>';
        }).join('') + '</ol><p class="ck-soft">This moves with you: miss a day, or get ahead, and the weeks are worked out again.</p>');
      all('.sc-item[data-id]', function (b) { o.go(b.dataset.s, b.dataset.id); });
      all('[data-edit]', function () { setup(); }); all('[data-scratch]', function () { setup(true); }); all('[data-extra]', function () { ensure(p, c, true).then(again); });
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
