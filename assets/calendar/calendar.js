/* LastMind: the student's calendar. A week at a time, today highlighted. On the right: reviews and next steps above, comments on the chosen event below.
   The events live in LastMind's records (the same memory the lessons use), so LastMind can add, move and remove them from the chat. */
(function () {
  var deps = null;
  var DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var KIND = { exam: 'Exam', test: 'Test', review: 'Review', study: 'Study', busy: 'Busy', other: 'Task' };

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  // dates are the student's own calendar days, as YYYY-MM-DD
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var fromIso = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  var addDays = function (s, n) { var d = fromIso(s); d.setDate(d.getDate() + n); return iso(d); };
  var today = function () { return iso(new Date()); };
  var monday = function (s) { var d = fromIso(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
  var daysBetween = function (a, b) { return Math.round((fromIso(b) - fromIso(a)) / 86400000); };
  var longDate = function (s) { var d = fromIso(s); return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
  var whenText = function (s) {
    var n = daysBetween(today(), s);
    if (n === 0) return 'Today'; if (n === 1) return 'Tomorrow'; if (n === -1) return 'Yesterday';
    if (n < 0) return Math.abs(n) + ' days ago'; return 'In ' + n + ' days';
  };

  // every course's lessons, in teaching order, with the subject they belong to
  function lessons() {
    var all = window.LM_COURSES || {}, out = [];
    Object.keys(all).forEach(function (k) { all[k].topics.forEach(function (t) { t.lessons.forEach(function (l) { out.push({ id: l.id, title: l.title, topic: t.title, ready: l.ready, subject: k, subjectTitle: all[k].title }); }); }); });
    return out;
  }
  var lessonOf = function (id) { return lessons().filter(function (x) { return x.id === id; })[0] || null; };
  var titleOf = function (id) { var l = lessons().filter(function (x) { return x.id === id; })[0]; return l ? l.title : id; };

  async function session() { try { var r = await deps.supabase.auth.getSession(); return r.data && r.data.session; } catch (e) { return null; } }
  async function readMemory(ses) { return (window.LMLessons && ses ? await window.LMLessons.memory(ses.user.id) : null) || { notes: '', issues: [], covered: [], calendar: [] }; }

  // ---------- what to do next: open issues first, then the next lesson not yet covered
  function nextSteps(mem) {
    var all = lessons(), covered = new Set(mem.covered || []), cal = mem.calendar || [], steps = [];
    var planned = function (id) { return cal.some(function (e) { return e.lesson === id && !e.done && e.kind !== 'review' && e.date >= today(); }); };
    var open = (mem.issues || []).filter(function (i) { return i.status === 'open' && i.node; });
    var byLesson = {};
    open.forEach(function (i) { (byLesson[i.node] = byLesson[i.node] || []).push(i); });
    Object.keys(byLesson).slice(0, 2).forEach(function (id) {
      var list = byLesson[id];
      steps.push({ lesson: id, subject: (lessonOf(id) || {}).subjectTitle || '', title: 'Fix: ' + titleOf(id), why: list[0].text + (list.length > 1 ? ' (and ' + (list.length - 1) + ' more)' : ''), event: 'Fix issues: ' + titleOf(id), planned: planned(id) });
    });
    // then the next lesson not yet covered in each subject, starting with the subjects the student has begun
    var subjects = []; all.forEach(function (l) { if (subjects.indexOf(l.subject) < 0) subjects.push(l.subject); });
    var begun = function (k) { return all.some(function (l) { return l.subject === k && (covered.has(l.id) || byLesson[l.id]); }); };
    subjects.sort(function (a, b) { return (begun(b) ? 1 : 0) - (begun(a) ? 1 : 0); });
    subjects.forEach(function (k) {
      if (steps.length >= 4) return;
      var l = all.filter(function (x) { return x.subject === k && x.ready && !covered.has(x.id) && !byLesson[x.id]; })[0]; if (!l) return;
      var started = begun(k);
      steps.push({ lesson: l.id, subject: l.subjectTitle, title: 'Start: ' + l.title, why: l.subjectTitle + ': ' + (started ? 'the next lesson you have not covered yet (' + l.topic + ').' : 'where the course begins (' + l.topic + ').'), event: 'Lesson: ' + l.title, planned: planned(l.id) });
    });
    return steps;
  }
  // the first day from tomorrow with nothing else booked, so plans spread out rather than falling on set days
  function freeDay(mem) {
    var cal = mem.calendar || [];
    for (var n = 1; n <= 21; n++) {
      var d = addDays(today(), n);
      if (!cal.some(function (e) { return e.date === d && !e.done; })) return d;
    }
    return addDays(today(), 1);
  }

  // ---------- the page
  function render(host, o) {
    var state = { week: monday(today()), selected: null, mem: null, problem: '', busy: false, signedIn: false };
    host.innerHTML = '<section class="cal" aria-labelledby="calTitle"><div class="cal-loading"><span class="lm-loading" role="status" aria-label="Loading"><i></i><i></i><i></i></span></div></section>';
    var root = host.querySelector('.cal');

    var load = async function () {
      var ses = await session();
      state.signedIn = !!(ses && !ses.user.is_anonymous);
      state.mem = await readMemory(ses);
      if (!root.isConnected) return;
      paint();
      // the account's copy, so the calendar is the same on every device
      if (!state.signedIn) return;
      try {
        var r = await fetch(deps.backend + '/tutor/memory', { headers: { Authorization: 'Bearer ' + ses.access_token } });
        var b = r.ok ? await r.json() : null, mine = b && b.memory;
        if (!mine || (!mine.notes && !(mine.issues || []).length && !(mine.covered || []).length && !(mine.calendar || []).length)) return;
        if (JSON.stringify(mine) === JSON.stringify(state.mem)) return;
        state.mem = mine; await window.LMLessons.memory(ses.user.id, mine);
        if (root.isConnected) paint();
      } catch (e) { /* the copy on this device stands */ }
    };

    // a change made here goes to the server, which hands back the updated records
    var change = async function (ops, preview) {
      if (state.busy) return;
      var ses = await session();
      if (!ses || ses.user.is_anonymous) { state.problem = '<a href="/account/?returnTo=%2Flearn%2F">Log in</a> to keep a calendar.'; paint(); return; }
      if (navigator.onLine === false) { state.problem = 'You’re offline. Reconnect to the internet, then try again.'; paint(); return; }
      var before = state.mem;
      if (preview) { var shown = JSON.parse(JSON.stringify(before)); preview(shown); state.mem = shown; }
      state.busy = !preview; state.problem = ''; paint();
      try {
        var r = await fetch(deps.backend + '/tutor/calendar', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ses.access_token }, body: JSON.stringify({ ops: ops, today: today(), memory: before }) });
        var b = await r.json().catch(function () { return {}; });
        if (r.ok && b.memory) { state.mem = b.memory; await window.LMLessons.memory(ses.user.id, b.memory); }
        else { state.mem = before; state.problem = r.status === 429 ? 'Slow down a moment, then try again.' : 'That didn’t save. Try again.'; }
      } catch (e) { state.mem = before; state.problem = 'The calendar couldn’t be reached. Check your internet connection, then try again.'; }
      state.busy = false;
      if (root.isConnected) paint();
    };

    var events = function () { return (state.mem && state.mem.calendar) || []; };
    var byId = function (id) { return events().filter(function (e) { return e.id === id; })[0] || null; };

    function chip(e) {
      return '<button type="button" data-drag-ev="' + esc(e.id) + '" class="cal-ev cal-' + e.kind + (e.done ? ' cal-done' : '') + (state.selected === e.id ? ' cal-sel' : '') + '" data-ev="' + esc(e.id) + '">'
        + (e.time ? '<span class="cal-ev-time">' + esc(e.time) + '</span>' : '')
        + '<span class="cal-ev-t">' + esc(e.title) + '</span>'
        + (e.done ? '<span class="cal-ev-tick" aria-label="Done">✓</span>' : '')
        + (state.selected === e.id ? '<span class="cal-ev-x" role="button" aria-label="Remove from the calendar" title="Remove from the calendar" data-x="' + esc(e.id) + '">×</span>' : '') + '</button>';
    }

    function weekHtml() {
      var t = today(), cols = '';
      for (var k = 0; k < 7; k++) {
        var d = addDays(state.week, k), list = events().filter(function (e) { return e.date === d; });
        cols += '<div data-date="' + d + '" class="cal-day' + (d === t ? ' cal-today' : '') + (d < t ? ' cal-past' : '') + '">'
          + '<div class="cal-day-h"><span>' + DAY_NAMES[k] + '</span><b>' + fromIso(d).getDate() + '</b>' + (d === t ? '<em>Today</em>' : '') + '</div>'
          + '<div class="cal-day-evs">' + list.map(chip).join('') + '</div></div>';
      }
      return cols;
    }

    function weekLabel() {
      var a = fromIso(state.week), b = fromIso(addDays(state.week, 6));
      if (a.getMonth() === b.getMonth()) return a.getDate() + ' – ' + b.getDate() + ' ' + MONTHS[a.getMonth()] + ' ' + a.getFullYear();
      return a.getDate() + ' ' + MONTHS[a.getMonth()].slice(0, 3) + ' – ' + b.getDate() + ' ' + MONTHS[b.getMonth()].slice(0, 3) + ' ' + b.getFullYear();
    }

    function countdown() {
      var t = today(), ex = events().filter(function (e) { return e.kind === 'exam' && e.date >= t; })[0];
      if (!ex) return '';
      var n = daysBetween(t, ex.date);
      return '<span class="cal-count">' + (n === 0 ? esc(ex.title) + ' is today' : n + ' day' + (n === 1 ? '' : 's') + ' until ' + esc(ex.title)) + '</span>';
    }

    function planHtml() {
      var t = today(), mem = state.mem || {};
      var reviews = events().filter(function (e) { return e.kind === 'review' && !e.done; }).slice(0, 5);
      var steps = nextSteps(mem);
      var rv = reviews.length ? reviews.map(function (e) {
        var late = e.date < t;
        return '<li class="cal-item cal-drag' + (late ? ' cal-late' : '') + '" data-drag-ev="' + esc(e.id) + '"><div><b>' + esc(titleOf(e.lesson) || e.title) + '</b><span>' + (late ? 'Overdue · ' : '') + esc(whenText(e.date)) + ' · ' + esc(longDate(e.date)) + '</span></div>'
          + '<div class="cal-acts">' + (e.lesson ? '<button type="button" class="cal-btn" data-open="' + esc(e.lesson) + '">Open</button>' : '') + '<button type="button" class="cal-btn cal-btn-main" data-done="' + esc(e.id) + '">Done</button></div></li>';
      }).join('') : '<li class="cal-none">No reviews yet. When you finish a lesson, its first review is booked three days later, then at longer gaps each time.</li>';
      var st = steps.length ? steps.map(function (s, i) {
        return '<li class="cal-item cal-drag" data-drag-step="' + i + '"><div><b>' + esc(s.title) + '</b><span>' + esc(s.why) + '</span></div>'
          + '<div class="cal-acts"><button type="button" class="cal-btn" data-open="' + esc(s.lesson) + '">Open</button>' + (s.planned ? '<span class="cal-planned">Planned</span>' : '<button type="button" class="cal-btn cal-btn-main" data-plan="' + i + '">Plan it</button>') + '</div></li>';
      }).join('') : '<li class="cal-none">Every lesson is covered. Keep up your reviews.</li>';
      return '<h2 class="cal-side-h">Reviews</h2><ul class="cal-list">' + rv + '</ul><h2 class="cal-side-h">Next steps</h2><ul class="cal-list">' + st + '</ul>';
    }

    function commentsHtml() {
      var e = state.selected && byId(state.selected);
      if (!e) return '<h2 class="cal-side-h">Comments</h2><p class="cal-none">No comments</p>';
      var mem = state.mem || {}, comments = [];
      if (e.note) comments.push({ who: 'LastMind', text: e.note });
      if (e.lesson) (mem.issues || []).filter(function (i) { return i.node === e.lesson; })
        .sort(function (a, b) { return (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1); })
        .forEach(function (i) { comments.push({ who: i.status === 'open' ? 'From your work with LastMind' : 'Fixed', text: i.text, fixed: i.status !== 'open' }); });
      var controls = '<div class="cal-ctl"><label>Date <input type="date" class="cal-date" value="' + esc(e.date) + '"></label>'
        + (!e.done && e.kind !== 'busy' ? '<button type="button" class="cal-btn cal-btn-main" data-done="' + esc(e.id) + '">Done</button>' : '')
        + (e.lesson ? '<button type="button" class="cal-btn" data-open="' + esc(e.lesson) + '">Open lesson</button>' : '')
        + '<button type="button" class="cal-btn cal-btn-quiet" data-remove="' + esc(e.id) + '">Remove</button></div>';
      return '<h2 class="cal-side-h">Comments</h2><div class="cal-evhead"><span class="cal-kind cal-' + e.kind + '">' + KIND[e.kind] + '</span><b>' + esc(e.title) + '</b><span>' + esc(longDate(e.date)) + (e.time ? ' · ' + esc(e.time) : '') + (e.done ? ' · done' : '') + '</span></div>'
        + controls
        + (comments.length ? '<ul class="cal-comments">' + comments.map(function (c) { return '<li' + (c.fixed ? ' class="cal-fixed"' : '') + '><small>' + esc(c.who) + '</small><p>' + esc(c.text) + '</p></li>'; }).join('') + '</ul>' : '<p class="cal-none">No comments</p>');
    }

    function paint() {
      // the chosen event: kept if it still exists, otherwise today's first, otherwise this week's first
      if (state.selected && !byId(state.selected)) state.selected = null;
      if (!state.selected) {
        var wk = events().filter(function (e) { return e.date >= state.week && e.date <= addDays(state.week, 6); });
        var first = wk.filter(function (e) { return e.date === today(); })[0] || wk.filter(function (e) { return e.date >= today(); })[0] || wk[0];
        if (first) state.selected = first.id;
      }
      root.innerHTML = '<div class="cal-head"><h1 class="lib-title" id="calTitle">Calendar</h1>' + countdown()
        + '<div class="cal-nav"><button type="button" class="cal-btn" data-week="-1" aria-label="Previous week">‹</button><span class="cal-range">' + weekLabel() + '</span><button type="button" class="cal-btn" data-week="1" aria-label="Next week">›</button><button type="button" class="cal-btn" data-week="0">Today</button></div></div>'
        + (state.signedIn ? '' : '<p class="cal-problem"><a href="/account/?returnTo=%2Flearn%2F">Log in</a> to keep a calendar.</p>')
        + (state.problem ? '<p class="cal-problem">' + state.problem + '</p>' : '')
        + '<div class="cal-body' + (state.busy ? ' cal-saving' : '') + '"><div class="cal-week">' + weekHtml() + '</div>'
        + '<aside class="cal-side"><section class="cal-plan">' + planHtml() + '</section><section class="cal-notes">' + commentsHtml() + '</section></aside></div>'
        + '<p class="cal-tip">' + (window.matchMedia && window.matchMedia('(pointer: coarse)').matches ? 'Press and hold' : 'Drag') + ' an event to move it to another day, or a review or next step to put it on one. Ask LastMind to add a test, an exam or anything else.</p>';
    }

    // ---------- drag and drop: events between days, and reviews or next steps from the panel onto a day.
    // A mouse drags once it has moved a few pixels; a finger has to press and hold first, so the page still scrolls normally.
    var drag = null, justDragged = false;
    function dayAt(x, y) { var el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('.cal-day[data-date]') : null; }
    function weekBtnAt(x, y) { var el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('[data-week]') : null; }
    // near the top or bottom of the screen the page scrolls, so a next step can be carried up to the week on a phone
    function scroller() {
      for (var n = root.parentNode; n && n !== document.body; n = n.parentNode) {
        var oy = getComputedStyle(n).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 4) return n;
      }
      return document.scrollingElement || document.documentElement;
    }
    function autoScroll() {
      var d = drag; if (!d || !d.on) return;
      var top = 0, bottom = window.innerHeight, sc = d.sc;
      if (sc !== document.scrollingElement && sc !== document.documentElement) { var r = sc.getBoundingClientRect(); top = Math.max(0, r.top); bottom = Math.min(bottom, r.bottom); }
      var edge = 70, v = 0;
      if (d.py < top + edge) v = -Math.ceil((top + edge - d.py) / 5);
      else if (d.py > bottom - edge) v = Math.ceil((d.py - (bottom - edge)) / 5);
      if (v) { sc.scrollTop += v; moveDrag(d.px, d.py); }
      d.raf = requestAnimationFrame(autoScroll);
    }
    function startDrag(d) {
      d.on = true; d.sc = scroller(); d.raf = requestAnimationFrame(autoScroll);
      var src = d.el.classList.contains('cal-ev') ? d.el : (d.el.querySelector('b') || d.el);
      var g = document.createElement('div');
      g.className = 'cal-ghost cal-ev ' + (d.el.classList.contains('cal-ev') ? Array.prototype.filter.call(d.el.classList, function (c) { return /^cal-(exam|test|review|study|busy|other)$/.test(c); }).join(' ') : (d.step != null ? 'cal-study' : 'cal-review'));
      g.textContent = src.textContent.replace('✓', '').trim();
      document.body.appendChild(g); d.ghost = g;
      root.classList.add('cal-is-dragging');
      if (navigator.vibrate && d.touch) try { navigator.vibrate(12); } catch (e) { /* not on this device */ }
    }
    function moveDrag(x, y) {
      var d = drag; if (!d || !d.on) return;
      d.px = x; d.py = y;
      d.ghost.style.transform = 'translate(' + (x + 12) + 'px,' + (y + 10) + 'px) rotate(-2deg)';
      var day = dayAt(x, y);
      root.querySelectorAll('.cal-drop').forEach(function (n) { if (n !== day) n.classList.remove('cal-drop'); });
      if (day) day.classList.add('cal-drop');
      // holding over the week arrows turns the page, so a thing can go to any week
      var wb = weekBtnAt(x, y);
      if (wb && wb.dataset.week !== '0') {
        if (!d.flip) d.flip = setTimeout(function () { d.flip = null; state.week = addDays(state.week, 7 * +wb.dataset.week); paint(); root.classList.add('cal-is-dragging'); }, 550);
      } else if (d.flip) { clearTimeout(d.flip); d.flip = null; }
    }
    function endDrag(x, y, cancelled) {
      var d = drag; drag = null;
      if (!d) return;
      clearTimeout(d.hold); clearTimeout(d.flip); if (d.raf) cancelAnimationFrame(d.raf);
      document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerup', onUp); document.removeEventListener('pointercancel', onCancel);
      if (!d.on) return;
      d.ghost.remove(); root.classList.remove('cal-is-dragging');
      root.querySelectorAll('.cal-drop').forEach(function (n) { n.classList.remove('cal-drop'); });
      justDragged = true; setTimeout(function () { justDragged = false; }, 0);
      var day = !cancelled && dayAt(x, y); if (!day) return;
      var date = day.dataset.date;
      if (d.ev) {
        var e = byId(d.ev); if (!e || e.date === date) return;
        state.selected = e.id;
        change([{ op: 'move', id: e.id, date: date }], function (m) { m.calendar.forEach(function (x) { if (x.id === e.id) x.date = date; }); });
      } else if (d.step != null) {
        var s = nextSteps(state.mem || {})[d.step]; if (!s) return;
        change([{ op: 'add', date: date, title: s.event, kind: 'study', subject: s.subject || '', lesson: s.lesson }], function (m) { m.calendar.push({ id: 'new', date: date, time: '', title: s.event, kind: 'study', subject: s.subject || '', lesson: s.lesson, step: 0, done: false, note: '' }); })
          .then(function () { var made = events().filter(function (x) { return x.date === date && x.lesson === s.lesson && x.kind === 'study'; })[0]; if (made) { state.selected = made.id; paint(); } });
      }
    }
    function onMove(ev) {
      var d = drag; if (!d) return;
      if (!d.on) {
        var far = Math.abs(ev.clientX - d.x) + Math.abs(ev.clientY - d.y);
        if (d.touch) { if (far > 10) endDrag(0, 0, true); return; }   // a finger that moves before the hold is scrolling
        if (far < 6) return;
        startDrag(d);
      }
      moveDrag(ev.clientX, ev.clientY);
    }
    function onUp(ev) { endDrag(ev.clientX, ev.clientY, false); }
    function onCancel() { endDrag(0, 0, true); }
    // off the calendar entirely; a planned lesson then shows again in Next steps, ready to plan
    function removeEv(id) {
      if (state.selected === id) state.selected = null;
      change([{ op: 'remove', id: id }], function (m) { m.calendar = (m.calendar || []).filter(function (e) { return e.id !== id; }); });
    }

    // while a finger drags, the page must not scroll under it
    document.addEventListener('touchmove', function (ev) { if (drag && drag.on && root.isConnected) ev.preventDefault(); }, { passive: false });
    root.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0 || state.busy) return;
      if (ev.target.closest('[data-x]')) return;
      var el = ev.target.closest('[data-drag-ev], [data-drag-step]');
      // the buttons inside a list item (Open, Done, Plan it) are pressed, not dragged
      if (!el || (ev.target.closest('button') && ev.target.closest('button') !== el)) return;
      drag = { el: el, ev: el.dataset.dragEv || null, step: el.dataset.dragStep != null ? +el.dataset.dragStep : null, x: ev.clientX, y: ev.clientY, touch: ev.pointerType !== 'mouse', on: false };
      if (drag.touch) { var d = drag; d.hold = setTimeout(function () { if (drag === d) { startDrag(d); moveDrag(d.x, d.y); } }, 380); }
      else ev.preventDefault();   // no text selection while dragging with a mouse
      document.addEventListener('pointermove', onMove); document.addEventListener('pointerup', onUp); document.addEventListener('pointercancel', onCancel);
    });
    // a long press would otherwise open the phone's menu over the event
    root.addEventListener('contextmenu', function (ev) { if (ev.target.closest('[data-drag-ev], [data-drag-step]')) ev.preventDefault(); });

    root.addEventListener('click', function (ev) {
      if (justDragged) return;
      var x = ev.target.closest('[data-x]'); if (x && root.contains(x)) { removeEv(x.dataset.x); return; }
      var b = ev.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.dataset.week !== undefined) { var w = +b.dataset.week; state.week = w === 0 ? monday(today()) : addDays(state.week, 7 * w); state.selected = null; paint(); return; }
      if (b.dataset.ev) { state.selected = b.dataset.ev; paint(); return; }
      if (b.dataset.open) { if (o.openLesson) o.openLesson(b.dataset.open); return; }
      if (b.dataset.done) { change([{ op: 'done', id: b.dataset.done }]); return; }
      if (b.dataset.remove) { removeEv(b.dataset.remove); return; }
      if (b.dataset.plan !== undefined) {
        var s = nextSteps(state.mem || {})[+b.dataset.plan]; if (!s) return;
        var day = freeDay(state.mem || {});
        change([{ op: 'add', date: day, title: s.event, kind: 'study', subject: s.subject || '', lesson: s.lesson }]).then(function () {
          // show the week the plan landed in, with it chosen
          var made = events().filter(function (e) { return e.date === day && e.lesson === s.lesson && e.kind === 'study'; })[0];
          if (made) { state.week = monday(day); state.selected = made.id; paint(); }
        });
      }
    });
    root.addEventListener('change', function (ev) {
      if (!ev.target.classList.contains('cal-date') || !state.selected || !ev.target.value) return;
      var id = state.selected, d = ev.target.value;
      change([{ op: 'move', id: id, date: d }]).then(function () { state.week = monday(d); state.selected = id; paint(); });
    });
    load();
  }

  window.LMCalendar = {
    init: function (d) { deps = d; },
    render: render,
    _nextSteps: nextSteps, _freeDay: freeDay,
  };
})();
