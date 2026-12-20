/* Practice questions: single questions by stage, no steps. LMBank.open(host, o): the stages, then the questions of one stage a question at a time.
   o = { subject, onBack, ... } as for a lesson. Answering here does not change what the map or the reviews think you know. */
(function () {
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var L = function () { return window.LMLessons; };
  var page = function (title, body, back) { return '<section class="lx lx-lesson"><header class="lx-bar"><button type="button" class="create-back" data-back>' + esc(back || '← Map') + '</button><div class="lx-way"><h1>' + esc(title) + '</h1></div><span class="lx-where"></span></header><div class="lx-stage"><div class="lx-part"><div class="lx-ask lx-alone"><div class="ck">' + body + '</div></div></div></div></section>'; };
  var shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var topics = function (o) { return ((window.LM_COURSES || {})[o.subject] || {}).topics || []; };

  function open(host, o) {
    var list = topics(o);
    host.innerHTML = page('Practice questions', '<div class="bk-cards">' + list.map(function (t, i) {
      return '<button type="button" class="bk-card" data-stage="' + i + '"><small>Stage ' + (i + 1) + '</small><b>' + esc(t.title) + '</b></button>';
    }).join('') + '</div>');
    if (window.LMXmas) window.LMXmas.lesson(host);
    host.querySelector('[data-back]').addEventListener('click', function () { o.onBack(); });
    host.querySelector('.ck').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && b.dataset.stage !== undefined) stage(host, o, Number(b.dataset.stage)); });
    host.scrollIntoView({ block: 'start' });
  }

  // every single question the stage's ideas can ask (not the steps), each with its idea and the lesson's data
  async function load(o, t) {
    var sets = await Promise.all(t.lessons.map(function (l) { return L().ideaSet(o.subject, l.id); })), pool = [];
    sets.forEach(function (set, k) {
      if (!set) return;
      var D = set.data, id = t.lessons[k].id;
      Object.keys(D.C).forEach(function (c) {
        var a = D.C[c]; if (!a || a.lesson !== id) return;
        var qs = [].concat(a.main || [], a.spare || [], a.rev || [], a.probes || []).filter(function (q, i, all) { return q && all.indexOf(q) === i && D.Q[q] && D.Q[q].k !== 'step'; });
        qs.forEach(function (q) { pool.push({ c: c, q: q, set: set }); });
      });
    });
    return pool;
  }

  async function stage(host, o, i) {
    var t = topics(o)[i], title = 'Stage ' + (i + 1) + ': ' + t.title, again = function () { open(host, o); };
    host.innerHTML = page(title, '<div class="lx-loading"><span class="lm-loading" role="status" aria-label="Loading"><i></i><i></i><i></i></span></div>', '← Practice questions');
    host.querySelector('[data-back]').addEventListener('click', again);
    var pool = []; try { pool = await load(o, t); } catch (e) { pool = []; }
    if (!pool.length) {
      host.innerHTML = page(title, '<p class="ck-soft">The questions couldn’t load. Check your internet connection and try again.</p><div class="row"><button class="b" type="button" data-retry>Try again</button></div>', '← Practice questions');
      host.querySelector('[data-back]').addEventListener('click', again); host.querySelector('[data-retry]').addEventListener('click', function () { stage(host, o, i); }); return;
    }
    var left = shuffle(pool), seen = [], at = -1, right = 0, counted = {}, last = null;
    var show = function () {
      var x = seen[at];
      host.innerHTML = page(title, '<div class="bk-nav"><button type="button" class="b o" data-prev' + (at ? '' : ' disabled') + '>← Previous</button><span>Question ' + (at + 1) + '</span><button type="button" class="b o" data-skip>Skip →</button></div><div class="bk-q"></div>', '← Practice questions');
      if (window.LMXmas) window.LMXmas.lesson(host);
      host.querySelector('[data-back]').addEventListener('click', again);
      host.querySelector('[data-prev]').addEventListener('click', function () { if (at > 0) { at--; show(); } });
      host.querySelector('[data-skip]').addEventListener('click', next);
      var D = x.set.data, a = D.C[x.c], C = Object.assign({}, D.C), other = [].concat(a.main || [], a.spare || [], a.rev || []).filter(function (q) { return q !== x.q && D.Q[q] && D.Q[q].k !== 'step'; })[0], n = at;
      C[x.c] = Object.assign({}, a, { main: x.q, spare: other || x.q });
      L().questions(host.querySelector('.bk-q'), Object.assign({}, D, { C: C }), [x.c], {
        have: {}, me: null, lesson: x.set.lesson.id, fixed: true, track: false, label: 'Next question', done: next,
        end: function (ok) { if (ok && !counted[n]) { counted[n] = 1; right++; } },
        note: function () { return right + ' right so far in this stage.'; },
      });
      host.scrollIntoView({ block: 'start' });
    };
    var next = function () {
      if (at < seen.length - 1) { at++; return show(); }
      if (!left.length) left = shuffle(pool);
      // not the same idea twice in a row, when there is another
      var k = left.findIndex(function (x) { return !last || x.c !== last.c; }); if (k < 0) k = 0;
      last = left.splice(k, 1)[0]; seen.push(last); at = seen.length - 1; show();
    };
    next();
  }

  window.LMBank = { open: open };
})();
