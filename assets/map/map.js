/* The home page: the course as a road. LMMap.render(host, { title, topics, papers, test, road, from, onLesson(id), onPaper(id), onWeak() })
   road = { done: { id: true }, at: index of the lesson reached, known: { id: true } shown in the starting test, due: { id: when } waiting for a review, next: { id: when } each lesson’s next review,
            open: { id: true } can be opened, tested: starting test done, weak: how many weak points, work: { id: true } further on but already written in, started }   (LMLessons.road in lesson.js works it out)
   from = the index the road was at when the map was last shown: the road is then drawn on from there, and the next lesson opens as it arrives.
   Everything up to the lesson reached can be opened. After it a lesson is locked, unless the student has work in it or the starting test shows they are ready for it (check/sure.js). Practice papers are past the finish and always open. */
(function () {
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ICON = {
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="10.5" width="13" height="9.5" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
    tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.3 4.3 8.7-9.3"/></svg>',
    flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 21V4M6.5 5h11l-2.6 3.8 2.6 3.8h-11"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M9 6.2v11.6l9-5.8z"/></svg>',
  };
  var calm = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var X = window.LMXmas;                                                         // Christmas (assets/season/christmas.js), in December only
  var f1 = function (n) { return Math.round(n * 10) / 10; };

  // where everything goes, for a page W wide: the stops in order, the stage headings and the height
  function plan(W, stages, titles) {
    var stops = [], heads = [], y = 0, right = false;
    if (W < 640) {
      var side = 0;
      stages.forEach(function (st, s) {
        if (s) side = 1 - side;                                                     // a new stage starts on the side the last one ended, with its heading beside the road
        heads.push({ y: y, s: s, beside: s ? (side ? 'l' : 'r') : '' }); y += s ? 184 : 176;                 // the first heading is centred above the road, so its lesson needs room for a long title and the Start button
        st.forEach(function (it) { stops.push({ it: it, s: s, x: side ? W - 62 : 62, y: y, side: side ? 'l' : 'r' }); side = 1 - side; y += 158; });
        y -= 48;
      });
      return { stops: stops, heads: heads, h: y + 10, phone: true };
    }
    var m = Math.min(170, W * 0.17), most = Math.max(2, Math.min(5, Math.floor((W - 2 * m) / 200) + 1));
    stages.forEach(function (st, s) {
      // the stage name, its count and then the first row: room for the heading (two lines when a long name wraps) above the lesson circles and their snow caps
      var two = titles && String(titles[s] || '').length * 12.6 > Math.min(W * 0.62, 640);
      heads.push({ y: y, s: s }); y += two ? 196 : 164;
      // rows of even length, each running edge to edge so the road always turns at the side
      var rows = Math.ceil(st.length / most), left = st.length, i = 0;
      for (var r = 0; r < rows; r++) {
        var n = Math.ceil(left / (rows - r)); left -= n;
        for (var k = 0; k < n; k++, i++) {
          var f = n === 1 ? 0.5 : k / (n - 1), wave = n > 2 && k > 0 && k < n - 1 ? (k % 2 ? 13 : -13) : 0;
          stops.push({ it: st[i], s: s, x: m + (right ? 1 - f : f) * (W - 2 * m), y: y + wave, side: 'b', row: s + '.' + r, dir: right ? -1 : 1 });
        }
        right = !right; y += 206;
      }
      y -= 60;
    });
    return { stops: stops, heads: heads, h: y, phone: false };
  }
  // the road from one stop to the next
  function leg(a, b, phone) {
    if (phone) { var d = (b.y - a.y) * 0.55; return 'C' + [a.x, a.y + d, b.x, b.y - d, b.x, b.y].map(f1).join(' '); }
    if (a.row === b.row) { var h = (b.x - a.x) * 0.45; return 'C' + [a.x + h, a.y, b.x - h, b.y, b.x, b.y].map(f1).join(' '); }
    var out = a.dir * Math.min(176, a.room * 1.28);                              // out round the side and back in
    return 'C' + [a.x + out, a.y, b.x + out, b.y, b.x, b.y].map(f1).join(' ');
  }
  // faint contour lines behind the road
  function contours(W, H) {
    var s = '', n = Math.max(2, Math.round(H / 620));
    for (var b = 0; b < n; b++) {
      var cx = b % 2 ? W * 0.8 : W * 0.22, cy = (b + 0.5) * H / n, seed = b * 1.7;
      for (var r = 1; r <= 7; r++) {
        var p = '';
        for (var a = 0; a <= 48; a++) { var t = a / 48 * Math.PI * 2, R = r * 46 * (1 + 0.16 * Math.sin(2 * t + seed) + 0.09 * Math.sin(3 * t + seed * 2 + r * 0.22)); p += (a ? 'L' : 'M') + f1(cx + R * 1.35 * Math.cos(t)) + ' ' + f1(cy + R * Math.sin(t)); }
        s += '<path d="' + p + 'Z"/>';
      }
    }
    return s;
  }

  function render(host, o) {
    // the course name; with more than one subject to pick, it opens a list of them
    var many = o.subjects && o.subjects.length > 1;
    function title() {
      if (!many) return '<h1>' + esc(o.title) + '</h1>';
      return '<div class="rm-pick"><h1><button type="button" class="rm-subj" aria-haspopup="listbox" aria-expanded="false" aria-label="' + esc(o.title) + ', change subject">' + esc(o.title) + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg></button></h1>'
        + '<ul class="rm-menu" role="listbox" aria-label="Subjects" hidden>' + o.subjects.map(function (c) {
          return '<li role="option" aria-selected="' + (c.on ? 'true' : 'false') + '"' + (c.soon ? ' aria-disabled="true"' : '') + '><button type="button"' + (c.soon ? ' class="soon" disabled' : ' data-subject="' + esc(c.key) + '"') + ' style="--c:' + esc(c.colour || '#fff') + '"><i aria-hidden="true"></i><span><b>' + esc(c.title) + '</b><small>' + esc(c.board) + ' · ' + (c.soon ? 'Coming soon' : c.count + ' lessons') + '</small></span>' + (c.on ? ICON.tick : '') + '</button></li>';
        }).join('') + '</ul></div>';
    }
    var R = o.locked ? { done: {}, known: {}, due: {}, next: {}, open: {}, work: {}, tested: true, weak: 0, at: 0, started: false } : o.road, flat = [], stages = o.topics.map(function (t) { return t.lessons.map(function (l) { var x = { kind: 'lesson', id: l.id, title: l.title, i: flat.length }; flat.push(x); return x; }); });
    var over = R.at >= flat.length, doneCount = flat.filter(function (x) { return R.done[x.id]; }).length;
    stages[stages.length - 1].push({ kind: 'end', title: 'Exam confidence', i: flat.length });
    var here = flat[Math.min(R.at, flat.length - 1)], go = over ? '' : (R.started ? 'Continue' : 'Start');
    var known = R.known || {}, due = R.due || {}, knownCount = flat.filter(function (x) { return known[x.id]; }).length, dueCount = flat.filter(function (x) { return due[x.id]; }).length;
    var papers = o.locked ? [] : o.papers || [], first = true, width = 0;

    host.innerHTML = '<div class="rm"><header class="rm-top"><div class="rm-id">' + title() + '<p>' + (o.locked ? flat.length + ' lessons. Log in to open them.' : doneCount + ' of ' + flat.length + ' lessons complete') + (!o.locked && knownCount ? ', ' + knownCount + ' already known' : '') + (!o.locked && dueCount ? ', <button type="button" class="rm-due" data-due>' + dueCount + (dueCount === 1 ? ' review' : ' reviews') + ' due</button>' : '') + '</p>'
      + '<div class="rm-bar" role="progressbar" aria-label="Lessons complete" aria-valuemin="0" aria-valuemax="' + flat.length + '" aria-valuenow="' + doneCount + '"><i style="width:' + (doneCount / flat.length * 100) + '%"></i></div></div>'
      + '<div class="rm-acts">' + (o.locked ? '<a class="rm-b" href="/account/?mode=login&returnTo=%2Flearn%2F" data-login>Log in</a><a class="rm-b rm-o" href="/account/?mode=signup&returnTo=%2Flearn%2F" data-login>Create an account</a>' : '') + (o.locked ? '' : o.test && !R.tested ? '<button type="button" class="rm-b" data-test>Starting test<span>Find your level and skip what you know</span></button>' : o.test && R.tested && !R.deep && window.LMSkip ? '<button type="button" class="rm-b" data-deep>Starting test, part 2<span>Skip lessons you already know</span></button>' : '') + (o.onPlan && !o.locked ? '<button type="button" class="rm-b' + (o.week || o.test && !(R.tested && R.deep) ? ' rm-o' : '') + '" data-plan>' + (o.week ? 'My schedule<span>' + (o.week.all ? o.week.done + ' of ' + o.week.all + ' lessons done this week' : 'See your week') + '</span>' : 'Schedule<span>Plan your revision up to your exams</span>') + '</button>' : '') + (o.locked ? '' : '<button type="button" class="rm-b rm-o" data-weak>Weak points' + (R.weak ? '<i class="rm-n">' + R.weak + '</i>' : '') + '</button>') + (papers.length ? '<button type="button" class="rm-b rm-o" data-papers>Practice papers</button>' : '') + (o.onBank && !o.locked ? '<button type="button" class="rm-b rm-o" data-bank>Practice questions</button>' : '') + '</div></header>'
      + '<div class="rm-map"></div>'
      + (papers.length ? '<section class="rm-papers" aria-labelledby="rmPapers"><h2 id="rmPapers">Practice papers</h2><div>' + papers.map(function (p) { return '<button type="button" data-paper="' + esc(p.id) + '"><b>' + esc(p.title) + '</b><span>' + esc(p.spec) + '</span></button>'; }).join('') + '</div></section>' : '')
      + '<button type="button" class="rm-find" hidden>Go to your lesson</button><p class="rm-say" role="status"></p></div>';
    var root = host.querySelector('.rm'), map = host.querySelector('.rm-map'), say = host.querySelector('.rm-say'), find = host.querySelector('.rm-find'), lockedFind = o.locked && host.querySelector('.rm-find') && host.querySelector('.rm-find').remove(), sayT = null, seen = null, inView = false;

    if (X) { X.map(root); var ph = host.querySelector('#rmPapers'); if (ph) { ph.insertAdjacentHTML('afterbegin', X.art(0, 0, 0, 46)); ph.insertAdjacentHTML('beforeend', X.art(1, 0, 0, 46)); } }

    function stateOf(it) { if (o.locked) return 'locked'; return it.kind === 'end' ? (over ? 'done' : 'locked') : it.i === R.at ? 'now' : R.done[it.id] ? 'done' : known[it.id] ? 'known' : (o.week && o.week.ids[it.id]) || (R.open ? R.open[it.id] : it.i < R.at) || R.work && R.work[it.id] ? 'open' : 'locked'; }
    // when a lesson comes back, said under its title
    function review(it) {
      var d = R.next && R.next[it.id]; if (!d || it.i === R.at) return '';
      if (due[it.id]) return 'Review due';
      var n = Math.max(1, Math.round((d - Date.now()) / 864e5)); return n === 1 ? 'Review tomorrow' : 'Review in ' + n + ' days';
    }
    function draw() {
      var W = map.clientWidth; if (!W || W === width) return; width = W;
      var P = plan(W, stages, o.topics.map(function (t) { return t.title; })), S = P.stops, from = first && typeof o.from === 'number' && o.from < R.at && !calm() ? o.from : -1;
      S.forEach(function (s) { s.room = Math.min(s.x, W - s.x) - 18; });
      var d = 'M' + f1(S[0].x) + ' ' + f1(S[0].y), ds = [d], legs = [], bars = [];
      for (var k = 1; k < S.length; k++) { var lg = leg(S[k - 1], S[k], P.phone); d += lg; ds.push(d); legs.push([S[k - 1].x, S[k - 1].y].concat(lg.slice(1).split(' ').map(Number))); }
      if (X) bars = X.stripes(legs, 13.4);
      var html = '<svg class="rm-road" width="' + W + '" height="' + P.h + '" viewBox="0 0 ' + W + ' ' + P.h + '" aria-hidden="true"><g class="rm-land">' + contours(W, P.h) + '</g><path class="rm-edge" d="' + d + '"/><path class="rm-tar" d="' + d + '"/><path class="rm-lane" d="' + d + '"/>' + (X ? '<path class="rm-ahead" d="' + bars.map(function (b) { return b.d; }).join('') + '"/>' : '') + '<path class="rm-gone" d="' + d + '"/>' + (X ? '<path class="rm-cane"/>' : '') + '</svg>';
      // something in the space beside each stage name, on the side away from the road
      if (X && !P.phone) P.heads.forEach(function (h, i) {
        var next = S.filter(function (s) { return s.s === h.s; })[0], edge = Math.min(150, W * 0.15), mid = Math.min(330, W * 0.3), you = S[Math.min(R.at, S.length - 1)];
        if (!i) { html += X.art(2, W / 2 - mid, h.y - 8, 76) + X.art(0, W / 2 + mid, h.y - 8, 76); return; }
        var x = next.x < W / 2 ? W - edge : edge;
        if (Math.abs(you.x - x) > 130 || Math.abs(you.y - h.y) > 190) html += X.art(i, x, h.y - 38, 84);      // never on top of the lesson reached
      });
      html += P.heads.map(function (h) {
        var ls = stages[h.s].filter(function (x) { return x.kind === 'lesson'; }), n = ls.filter(function (x) { return R.done[x.id] || known[x.id]; }).length;
        return '<div class="rm-stage' + (ls[0].i > R.at && ls.every(function (x) { return stateOf(x) === 'locked'; }) ? ' is-ahead' : '') + (h.beside ? ' by-' + h.beside : '') + '" style="top:' + f1(h.y) + 'px"><span>Stage ' + (h.s + 1) + '</span><h2>' + esc(o.topics[h.s].title) + '</h2><small>' + n + ' of ' + ls.length + '</small></div>';
      }).join('');
      html += '<ol class="rm-stops">' + S.map(function (s) {
        var it = s.it, st = stateOf(it), words = { done: 'complete', now: 'your next lesson', open: 'open', known: 'already known, from your starting test', locked: 'locked' }[st], when = it.kind === 'lesson' ? review(it) || (o.week && o.week.ids[it.id] ? 'This week' : '') : '';
        var pc = (st === 'done' || st === 'known') && R.level && typeof R.level[it.id] === 'number' ? R.level[it.id] : null, band = pc === null ? '' : pc >= 60 ? ' c-hi' : pc < 30 ? ' c-lo' : ' c-mid';
        if (pc !== null) when = pc + '%' + (when ? ' · ' + when : '');
        var cls = 'rm-stop is-' + st + band + (/Review due$/.test(when) ? ' has-review' : '') + ' at-' + s.side, pos = ' style="left:' + f1(s.x) + 'px;top:' + f1(s.y) + 'px' + (P.phone ? ';--w:' + (W - 138) + 'px' : '') + '"';
        var end = it.kind === 'end' && st === 'done', endSay = end ? (R.sure || 0) + '%. ' + (dueCount ? dueCount + (dueCount === 1 ? ' review' : ' reviews') + ' due' : 'Reviews and practice papers raise it') : '';
        var inner = '<span class="rm-dot">' + (it.kind === 'end' ? ICON.flag : st === 'locked' ? ICON.lock : st === 'done' || st === 'known' ? ICON.tick : st === 'now' ? ICON.play : '<b>' + (it.i + 1) + '</b>') + (X && st === 'now' ? X.wreath() : '') + '</span><span class="rm-name">' + esc(it.title) + (st === 'now' ? '<em>' + go + '</em>' : end ? '<small><b style="display:block;font-size:1.5rem;color:#fff">' + (R.sure || 0) + '%</b>' + esc(endSay.replace(/^\d+%\. /, '')) + '</small>' : when ? '<small>' + when + '</small>' : '') + '</span>';
        return '<li class="' + cls + '"' + pos + '>' + (it.kind === 'end' ? (end ? '<button type="button" data-end aria-label="' + esc('Exam confidence ' + endSay) + '">' + inner + '</button>' : '<div>' + inner + '</div>') : '<button type="button" data-i="' + it.i + '"' + (st === 'locked' ? ' aria-disabled="true"' : '') + ' aria-label="' + esc(it.title + ', ' + words + (when ? ', ' + when.toLowerCase() : '')) + '">' + inner + '</button>') + '</li>';
      }).join('') + '</ol>';
      map.style.height = P.h + 'px'; map.innerHTML = html;
      if (P.phone) map.querySelectorAll('.rm-name').forEach(function (n) { if (n.offsetHeight > 78) { n.style.position = 'relative'; n.style.top = '-11px'; } });      // a long title sits higher, clear of the road below it

      // the part of the road travelled
      var gone = map.querySelector('.rm-gone'), probe = document.createElementNS('http://www.w3.org/2000/svg', 'path'), total = gone.getTotalLength();
      var far = function (i) { if (i <= 0) return 0; probe.setAttribute('d', ds[Math.min(i, ds.length - 1)]); return probe.getTotalLength(); };
      var lay = function (len) { gone.style.strokeDasharray = len.toFixed(1) + ' ' + (total + 60).toFixed(1); gone.style.visibility = len > 1 ? '' : 'hidden'; if (X) map.querySelector('.rm-cane').setAttribute('d', bars.filter(function (b) { return b.at <= len; }).map(function (b) { return b.d; }).join('')); };
      var now = map.querySelector('.is-now') || map.querySelector('.rm-stop:last-child');
      if (from >= 0) {
        var a = far(from), b = far(R.at), t0 = null, ms = Math.min(2200, 900 + (R.at - from) * 250);
        lay(a); now.classList.add('is-coming');
        var step = function (t) {
          if (!gone.isConnected) return;
          if (t0 === null) t0 = t;
          var q = Math.min(1, Math.max(0, t - t0 - 350) / ms), e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
          lay(a + (b - a) * e);
          if (q < 1) requestAnimationFrame(step); else { now.classList.remove('is-coming'); now.classList.add('is-here'); }
        };
        requestAnimationFrame(step);
      } else lay(far(R.at));

      // a button back to the lesson reached, while it is off the screen
      if (seen) seen.disconnect();
      if (window.IntersectionObserver && !over) { seen = new IntersectionObserver(function (es) { inView = find.hidden = es[es.length - 1].isIntersecting; }, { threshold: 0.2 }); seen.observe(now.firstElementChild); }
      if (first ? R.at > 2 : inView) now.firstElementChild.scrollIntoView({ block: 'center' });
      first = false;
    }
    function setMenu(on) {
      var btn = root.querySelector('.rm-subj'), menu = root.querySelector('.rm-menu'); if (!btn) return;
      btn.setAttribute('aria-expanded', on ? 'true' : 'false'); menu.hidden = !on;
      if (on) (menu.querySelector('[aria-selected="true"] button') || menu.querySelector('button')).focus();
    }
    if (many) {
      document.addEventListener('pointerdown', function shut(e) { if (!root.isConnected) return document.removeEventListener('pointerdown', shut); if (!e.target.closest('.rm-pick')) setMenu(false); });
      root.querySelector('.rm-pick').addEventListener('keydown', function (e) {
        var items = [].slice.call(root.querySelectorAll('.rm-menu button')), at = items.indexOf(document.activeElement);
        if (e.key === 'Escape') { setMenu(false); root.querySelector('.rm-subj').focus(); }
        else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !root.querySelector('.rm-menu').hidden) { e.preventDefault(); items[(at + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
        else if (e.key === 'ArrowDown' && e.target.classList.contains('rm-subj')) { e.preventDefault(); setMenu(true); }
      });
    }
    function tell(t) { say.textContent = t; say.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(function () { say.classList.remove('on'); }, 3200); }

    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('rm-subj')) { setMenu(b.getAttribute('aria-expanded') !== 'true'); return; }
      if (b.dataset.subject) { setMenu(false); if (b.closest('[aria-selected="true"]')) return; return o.onSubject(b.dataset.subject); }
      if (b.dataset.paper) return o.onPaper(b.dataset.paper);
      if (b.hasAttribute('data-test')) return o.onPaper(o.test);
      if (b.hasAttribute('data-plan')) return o.onPlan();
      if (b.hasAttribute('data-deep')) return o.onPaper('skip-test');
      if (b.hasAttribute('data-weak')) return o.onWeak();
      if (b.hasAttribute('data-bank')) return o.onBank();
      var bring = function (box, btn) { box.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); btn.focus({ preventScroll: true }); };
      if (b.hasAttribute('data-papers')) { var p = root.querySelector('.rm-papers'); bring(p, p.querySelector('button')); return; }
      if (b.hasAttribute('data-end')) { var dr = map.querySelector('.has-review button'), pp = root.querySelector('.rm-papers'); if (dr) bring(dr, dr); else if (pp) bring(pp, pp.querySelector('button')); return; }
      if (b.hasAttribute('data-due')) { var dq = map.querySelector('.has-review button'); if (dq) bring(dq, dq); return; }
      if (b === find) { var n = map.querySelector('.is-now button'); bring(n, n); return; }
      if (b.dataset.i === undefined) return;
      var it = flat[Number(b.dataset.i)];
      if (stateOf(it) === 'locked') { var li = b.parentNode; li.classList.remove('no'); void li.offsetWidth; li.classList.add('no'); tell(o.locked ? 'Log in to open the lessons.' : R.tested ? 'Locked until you’ve done the lessons it builds on. Next up: ' + here.title + '.' : 'Locked. Your next lesson is ' + here.title + '.'); return; }
      o.onLesson(it.id);
    });
    draw();
    var ro = new ResizeObserver(function () { if (!map.isConnected) { ro.disconnect(); if (seen) seen.disconnect(); return; } draw(); }); ro.observe(map);
  }
  window.LMMap = { render: render };
})();
