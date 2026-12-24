/* The lesson check: fixed rules, no probabilities, no AI. Shared by every lesson; each lesson only supplies data (assets/lessons/<subject>/checks/<id>.js).
   It asks one question per idea, in the order the ideas build on each other, and skips an idea the student has already shown in another lesson.
   Every wrong answer gets a second go. State is rebuilt from a list of events, so undo is "drop the last event".
   D.second: right after Try again counts as shown (since 2026-12-18); without it, one more question was asked.
   Events: {e:'start'} {e:'step', t} {e:'answer', v} {e:'retry'} {e:'help'} {e:'guided', v} {e:'next'}
   Lesson data: { lesson, plan: [concept id | work], C: { id: { t, lesson, main, spare, mis, probes, teach } }, Q, MIS, titles }
     work = { work: question id, again: question id, parts: [concept ids], part: { misconception: concept }, stuck: { code: concept }, def: concept,
              guard: [regex, message], partial: [misconception, concept], shape: [[regex, misconception]], reveal: { concept: text } }
   Questions: pick { q, o: [[text, true] | [text, mis|null, why]] }  many { q, o: [[text, bool, mis]] }  num { q, a: [numbers], ord, w: { 'n,n': [mis, why] }, pair }
              step { q, st, a, s: [lines], tri, goal }   Optional on any: g (quadratic graph), tab (table), svg (a picture)
   Teaching (a misconception, or a concept's own): { t, clash, teach: [lines], g: [question, answer, why], check } */
(function (root) {
  var E = root.Engine || (typeof require !== 'undefined' ? require('./engine.js') : null);
  var has = function (a, x) { return a.indexOf(x) >= 0; };
  var clean = function (s) { return String(s).replace(/`/g, ''); };

  // ---------- maths text
  var WORDS = /^(sin|cos|tan|log|cm|mm|km|kg|mg|ml|min|hr|hrs|mph|and|or|of|to|is|the|ratio|HCF|LCM|mean|median|mode|range)$/;
  function maths(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/(\d)-(?=\d)/g, '$1 − ').replace(/-/g, '−')
      .replace(/[a-zA-Z]+/g, function (w) { return w.length > 1 && WORDS.test(w) ? '<span class="up">' + w + '</span>' : w.replace(/([a-zA-Z])/g, '<i>$1</i>'); })
      .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>').replace(/\^(−?[\d.]+|<i>.<\/i>)/g, '<sup>$1</sup>').replace(/_(\d)/g, '<sub>$1</sub>')
      .replace(/\s*(=|≠|≤|≥|&lt;|&gt;|×|÷|±|≈)\s*/g, ' $1 ').replace(/(<\/i>|<\/sup>|\d|\)|%)([+−])(?=[\d(<√π]|\s)/g, '$1 $2 ').replace(/,\s*/g, ', ').replace(/(\d+)\/(\d+)/g, '<span class="fr"><span>$1</span><span>$2</span></span>');
  }
  function text(s) { return String(s).replace(/`([^`]+)`/g, function (_, m) { return '<span class="mx">' + maths(m) + '</span>'; }); }
  function graph(c, pts) {                                        // y = ax² + bx + c with numbered axes; c[3] zooms in to that height
    var f = function (x) { return c[0] * x * x + c[1] * x + c[2]; }, v = -c[1] / (2 * c[0]), lo = Math.floor(Math.min(0, v - 3)), hi = Math.ceil(Math.max(0, v + 3)), y0 = c[3] ? -1 : Math.min(-1, Math.floor(f(v)) - 1), y1 = c[3] || Math.max(6, c[2] + 1);
    var W = 300, H = 240, X = function (x) { return 16 + (x - lo) / (hi - lo) * (W - 32); }, Y = function (y) { return 12 + (y1 - y) / (y1 - y0) * (H - 24); }, s = '', lab = '', i;
    for (i = lo; i <= hi; i++) s += '<path class="gl" d="M' + X(i) + ' ' + Y(y0) + 'V' + Y(y1) + '"/>', lab += (i ? '<text x="' + X(i) + '" y="' + (c[3] ? Y(y0) - 5 : Y(0) + 15) + '" text-anchor="middle">' + String(i).replace('-', '−') + '</text>' : '');
    for (i = Math.ceil(y0); i <= y1; i++) { s += '<path class="gl" d="M' + X(lo) + ' ' + Y(i) + 'H' + X(hi) + '"/>'; if (i && (c[3] || i % 2 === 0)) lab += '<text x="' + (X(0) - 5) + '" y="' + (Y(i) + 4) + '" text-anchor="end">' + String(i).replace('-', '−') + '</text>'; }
    s += '<path class="ax" d="M' + X(lo) + ' ' + Y(0) + 'H' + X(hi) + 'M' + X(0) + ' ' + Y(y0) + 'V' + Y(y1) + '"/>';
    var d = ''; for (i = lo; i <= hi + 0.001; i += 0.05) if (f(i) <= y1) d += (d ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(f(i)).toFixed(1); s += '<path class="cv" d="' + d + '"/>' + lab;
    (pts || []).forEach(function (p) { s += '<circle cx="' + X(p[1]) + '" cy="' + Y(p[2]) + '" r="5"/><text class="pt" x="' + (X(p[1]) + 9) + '" y="' + (Y(p[2]) - 8) + '">' + p[0] + '</text>'; });
    return '<svg class="graph" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Graph of a quadratic">' + s + '</svg>';
  }
  function table(t) { return '<table class="vals"><tbody>' + t.map(function (r) { return '<tr>' + r.map(function (c, i) { return i ? '<td>' + text(String(c)) + '</td>' : '<th>' + text(String(c)) + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; }

  // ---------- reading answers
  function nums(t0) {
    var t = String(t0).replace(/(\d*\.?\d*)\s*(π|pi\b)/gi, function (_, n) { return String((n ? Number(n) : 1) * Math.PI); }).replace(/[−–]/g, '-').replace(/[£$%°]/g, ' ').replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/\b[a-z]\s*=/gi, ' ').replace(/\b(or|and|then)\b|[;&]/gi, ',').replace(/-\s+(?=[\d.])/g, '-').replace(/\s*\/\s*/g, '/').replace(/(\d)\s*[a-z]+\b/gi, '$1').trim()
      .replace(/(-?)(\d+)\s+(\d+)\/(\d+)/g, function (_, g, w, n, d) { return g + (Number(w) + Number(n) / Number(d)); });
    var out = t.split(/[\s,:]+/).filter(Boolean).map(function (b) { var m = b.match(/^([-+]?\d*\.?\d+)(?:\/(\d*\.?\d+))?$/); return m ? Number(m[1]) / Number(m[2] || 1) : NaN; });
    return out.length && out.every(isFinite) ? out : null;
  }
  var same = function (x, y) { return Math.abs(x - y) < 1e-9 * Math.max(1, Math.abs(y)); };
  var match = function (n, a, ord) { if (n.length !== a.length) return false; var p = ord ? n : n.slice().sort(function (x, y) { return x - y; }), q = ord ? a : a.slice().sort(function (x, y) { return x - y; }); return p.every(function (v, i) { return same(v, q[i]); }); };
  function pairFault(p, q, sum, prod) {
    var P = p * q, S = p + q, flip = [[-p, -q], [-p, q], [p, -q]].some(function (f) { return f[0] * f[1] === prod && f[0] + f[1] === sum; });
    if (P === prod && S === sum) return null;
    if (flip) return ['M62', 'Right sizes, wrong signs'];
    if (P === sum && S === prod) return ['M51', 'Multiplies to ' + sum + ' and adds to ' + prod + ': the jobs of the two numbers are swapped'];
    if ((p === sum && q === prod) || (p === prod && q === sum)) return ['M52', 'The numbers from the expression were copied into the brackets'];
    if (P === prod) return ['M60', 'Multiplies to ' + prod + ', but adds to ' + S + ' and not ' + sum];
    if (S === sum) return ['M61', 'Adds to ' + sum + ', but multiplies to ' + P + ' and not ' + prod];
    return [null, 'Neither the product nor the sum is right'];
  }
  // an expression typed by a student, worked out for given values of its letters; NaN if it can't be read
  function evalExpr(src, vars) {
    var s = String(src).replace(/[−–]/g, '-').replace(/[×·*]/g, '*').replace(/÷/g, '/').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\s+/g, '').replace(/sqrt/gi, '√').replace(/pi/gi, 'π'), i = 0, bad = false;
    function sum() { var v = term(); while (s[i] === '+' || s[i] === '-') { var g = s[i++]; var t = term(); v = g === '+' ? v + t : v - t; } return v; }
    function term() { var v = unary(); for (;;) { if (s[i] === '*') { i++; v *= unary(); } else if (s[i] === '/') { i++; v /= unary(); } else if (i < s.length && /[\da-z(.√π]/i.test(s[i])) v *= power(); else return v; } }
    function unary() { if (s[i] === '-') { i++; return -unary(); } if (s[i] === '+') { i++; return unary(); } return power(); }
    function power() { var b = atom(); if (s[i] === '^') { i++; var e = s[i] === '(' ? atom() : s[i] === '-' ? (i++, -atom()) : atom(); return Math.pow(b, e); } return b; }
    function atom() {
      var m;
      if (s[i] === '(') { i++; var v = sum(); if (s[i] !== ')') bad = true; i++; return v; }
      if (s[i] === '√') { i++; return Math.sqrt(power()); }
      if (s[i] === 'π') { i++; return Math.PI; }
      if ((m = s.slice(i).match(/^\d*\.?\d+/))) { i += m[0].length; return Number(m[0]); }
      if (/[a-z]/i.test(s[i] || '')) { var c = s[i++]; if (!(c in vars)) bad = true; return vars[c]; }
      bad = true; i++; return NaN;
    }
    if (!s) return NaN; var r = sum(); return bad || i < s.length ? NaN : r;
  }
  var SAMPLE = [[1.37, 0.61, 2.13], [2.29, 1.73, 0.47], [0.83, 3.11, 1.57]];
  function equiv(x, y) {
    var ls = (String(x) + String(y)).match(/[a-z]/gi) || [], L = ls.filter(function (c, k) { return ls.indexOf(c) === k; });
    return SAMPLE.every(function (row, r) { var v = {}; L.forEach(function (c, k) { v[c] = row[k % 3] + k * 0.31 + r * 0.07; }); var p = evalExpr(x, v), q = evalExpr(y, v); return isFinite(p) && isFinite(q) && Math.abs(p - q) < 1e-7 * Math.max(1, Math.abs(q)); });
  }
  var terms = function (t) { var d = 0, n = 1, s = String(t).replace(/\s+/g, '').replace(/^[-+]/, ''); for (var k = 0; k < s.length; k++) { if (s[k] === '(') d++; else if (s[k] === ')') d--; else if (!d && (s[k] === '+' || s[k] === '-' || s[k] === '−') && !/[*/^(]/.test(s[k - 1])) n++; } return n; };
  function gradeExpr(q, v) {
    var t = String(v).replace(/^[a-z]\s*=\s*/i, ''), probe = {}; (t.match(/[a-z]/gi) || []).forEach(function (c) { probe[c] = 1.1 + 0.37 * (c.charCodeAt(0) % 13); });
    if (!isFinite(evalExpr(t, probe))) return { unread: 1 };
    if (equiv(t, q.a)) {
      if (q.form === 'square' && (!/\)\s*(\^\s*2|²)/.test(t) || terms(t) > terms(q.a))) return { mis: q.formMis || null, why: 'Equal, but not written as a completed square' };
      if (q.form === 'single') { var cnt = function (u, re) { return (String(u).match(re) || []).length; }; if (cnt(t, /\//g) > cnt(q.a, /\//g) || cnt(t, /[a-z]/gi) > cnt(q.a, /[a-z]/gi)) return { mis: q.formMis || null, why: 'Equal, but not simplified to a single fraction' }; }
      if (q.form === 'surd') {
        var roots = (t.replace(/sqrt\s*\(?\s*(\d+)\s*\)?/gi, '√$1').match(/√\s*\(?\s*\d+/g) || []).map(function (r) { return Number(r.replace(/\D/g, '')); });
        if (roots.some(function (n) { for (var k = 2; k * k <= n; k++) if (n % (k * k) === 0) return true; return false; })) return { mis: q.formMis || null, why: 'Equal, but the surd can be simplified' };
        if (/\/\s*\(?[^)]*(√|sqrt)/i.test(t)) return { mis: q.formMis || null, why: 'Equal, but there is still a surd in the denominator' };
        if (terms(t) > terms(q.a)) return { mis: q.formMis || null, why: 'Equal, but like terms are not collected' };
      }
      if (q.form === 'expanded' && /\(/.test(t)) return { mis: q.formMis || null, why: 'Equal, but the brackets are still there' };
      if (q.form === 'factorised' && !/\(/.test(t)) return { mis: q.formMis || null, why: 'Equal, but not factorised' };
      if (q.form === 'factorised' && q.full && !q.full.some(function (f) { return t.replace(/\s+/g, '').indexOf(f) >= 0; })) return { mis: q.formMis || null, why: 'Equal, but not fully factorised' };
      if ((q.form === 'simplified' || q.form === 'expanded') && terms(t) > terms(q.a)) return { mis: q.formMis || null, why: 'Equal, but like terms are not collected' };
      return { ok: 1 };
    }
    var w = q.w || {}, hit = Object.keys(w).filter(function (k) { return equiv(t, k.replace(/^[a-z]\s*=\s*/i, '')); })[0];
    return hit ? { mis: w[hit][0], why: w[hit][1] } : { mis: null, why: 'Wrote ' + t + '. It fits no known error' };
  }
  function grade(q, v) {
    if (q.k === 'expr') return gradeExpr(q, v);
    if (q.k === 'text') {                                         // a written answer, marked point by point (words.js)
      if (!String(v || '').trim()) return { unread: 1 };
      var mk = (typeof LMWords !== 'undefined' ? LMWords : (typeof window !== 'undefined' ? window : globalThis).LMWords).mark(q, v);
      return mk.score >= mk.of ? { ok: 1, mk: mk } : { mis: mk.mis, why: mk.score + ' of ' + mk.of + ' marks. ' + mk.why, mk: mk };
    }
    var i, o;
    if (q.k === 'pick') { o = q.o[v]; return o[1] === true ? { ok: 1 } : { mis: o[1] || null, why: o[2] || 'Chose ' + clean(o[0]) }; }
    if (q.k === 'many') {
      for (i = 0; i < q.o.length; i++) { o = q.o[i]; if (has(v, i) !== o[1]) return { mis: o[2] || null, why: (o[1] ? 'Did not tick ' : 'Ticked ') + clean(o[0]) }; }
      return { ok: 1 };
    }
    var n = nums(q.a.length > 1 ? String(v).replace(/,/g, ', ') : v); if (!n) return { unread: 1 };
    var gcd = function (x, y) { return y ? gcd(y, x % y) : x; }, fr = String(v).match(/(\d+)\s*\/\s*(\d+)/);
    if (q.simplest && match(n, q.a, q.ord) && fr && gcd(Number(fr[1]), Number(fr[2])) > 1) return { mis: q.simplest === true ? null : q.simplest, why: 'The right size, but not in its simplest form' };
    if (match(n, q.a, q.ord) || (q.tol && n.length === 1 && q.a.length === 1 && Math.abs(n[0] - q.a[0]) <= q.tol + 1e-12)) return { ok: 1 };
    if (q.pair) { if (n.length !== 2) return { mis: null, why: 'Two numbers were needed' }; var f = pairFault(n[0], n[1], q.pair[0], q.pair[1]); return { mis: f[0], why: f[1] }; }
    var w = q.w || {}, hit = Object.keys(w).filter(function (k) { return match(n, nums(k.replace(/,/g, ' , ')), q.ord); })[0];
    return hit ? { mis: w[hit][0], why: w[hit][1] } : { mis: null, why: 'Wrote ' + String(v) + '. It fits no known error' };
  }

  // ---------- the writing tool inside a question
  var BAD = /^(Those multiply|That isn’t equal|That line doesn’t follow|Try a number here)/;
  var tidy = function (t) { return String(t).toLowerCase().replace(/[−–]/g, '-').replace(/²/g, '^2').replace(/\s+/g, ''); };
  function brackets(t) { var m = tidy(t).match(/\(x([+-]\d+)\)\(x([+-]\d+)\)/); return m ? [Number(m[1]), Number(m[2])] : null; }
  function calc(s, n) {
    s = tidy(s); var i = 0;
    function sum() { var g = 1, v; if (s[i] === '-') { g = -1; i++; } v = g * prod(); while (s[i] === '+' || s[i] === '-') { g = s[i++] === '-' ? -1 : 1; v += g * prod(); } return v; }
    function prod() { var v = pow(); while (i < s.length && /[\dx(]/.test(s[i])) v *= pow(); return v; }
    function pow() { var v = NaN, m; if (s[i] === '(') { i++; v = sum(); i++; } else if (s[i] === 'x') { v = n; i++; } else if ((m = s.slice(i).match(/^[\d.]+/))) { v = Number(m[0]); i += m[0].length; } else i++; if (s.substr(i, 2) === '^2') { v *= v; i += 2; } return v; }
    var r = sum(); return i >= s.length ? r : NaN;
  }
  var fits = function (eqn, n) { var h = eqn.split('='); return Math.abs(calc(h[0], n) - calc(h[1], n)) < 1e-9; };
  function fault(q, st, typed) {                                  // what a line that does not follow might mean
    var t = tidy(typed), b = brackets(t), m, shown = E.start(st).map(function (l) { return l.w ? tidy(l.w.t) : tidy(l.l.t + '=' + l.r.t); });
    if (b && q.tri) return pairFault(b[0], b[1], q.tri[0], q.tri[1]) || [null, 'This line does not follow'];
    if (/divide(d)?(bothsides)?byx|^\/x|÷x/.test(t)) return ['MB0', 'Tried to divide by `x`'];
    var two = brackets(q.st);
    if (two && !/=/.test(q.st) && (m = t.replace(/^=/, '').match(/^x\^2([+-]\d*x)?([+-]\d+)?$/))) {
      var mid = m[1] ? Number(m[1].replace('x', '').replace(/^([+-])$/, '$11')) : 0, end = Number(m[2] || 0), P = two[0] * two[1], S = two[0] + two[1];
      if (!m[1]) return ['M03', 'No middle term'];
      if (end === S && end !== P) return ['M04', 'The end number was added, not multiplied'];
      if (end === P && has(two, mid)) return ['M03', 'Only one of the two middle products'];
      if (Math.abs(end) === Math.abs(P)) return ['M01', 'Right sizes, wrong signs'];
      return [null, 'This line is not equal to the one above'];
    }
    if ((m = t.match(/^\(?x[+-]\d+\)?=(-?\d+)/)) && Number(m[1]) !== 0 && /\)\(/.test(q.st + shown.join())) return ['M81', 'Set a bracket equal to a number that is not `0`'];
    if (/^[a-z]=/.test(t)) {
      var vs = nums(t.replace(/or/g, ',')) || [], eqs = shown.filter(function (s) { return /=/.test(s); }), works = function (n) { return eqs.some(function (s) { return fits(s, n); }); };
      if (vs.length && vs.some(function (n) { return !works(n) && works(-n); })) return ['M90', 'The size is right and the sign is not'];
      if (!/\^|\)\(/.test(q.st)) return ['M91', 'The last step does not give the right value'];
    }
    return [null, 'This line does not follow from the one above'];
  }
  function stuck(q, W) {
    var t = W.lines.length ? W.lines[W.lines.length - 1] : tidy(q.st);
    if (/=/.test(q.st) && /\^|\)\(/.test(q.st)) {
      if (/^x[+-]\d+=0/.test(t)) return ['QF9', 'It stopped at the linear equations'];
      if (/(\)\(|^x\().*=0$/.test(t)) return ['QF8', 'It stopped once the brackets were written'];
      if (/=0$/.test(t)) return ['QF7', 'It stopped before the brackets'];
      return ['', 'It stopped before one side was `0`'];
    }
    if (q.tri) return ['QF6', 'It stopped before the brackets'];
    return ['', 'It stopped before the end'];
  }
  function work(q) { return { st: E.make(q.st, q.goal), steps: [], bad: [], lines: [], part: [], say: '' }; }
  function type(q, W, typed) {
    var raw = typed.trim(), t = raw, m; W.say = '';
    var F = '(\\d*x\\s*[-+−]\\s*\\d+|\\d*x)', two = new RegExp('^([a-z\\s:,\'’-]*?)\\s*\\(?\\s*' + F + '\\s*\\)?\\s*(?:and|,|&|times|×|\\*)?\\s*\\(?\\s*' + F + '\\s*\\)?\\s*(?:=\\s*0)?\\s*$', 'i');
    if ((m = t.match(two)) && (m[1].trim() === '' || /factor|bracket|split|into|write|as/i.test(m[1]))) { var f1 = m[2].replace(/\s+/g, ''), f2 = m[3].replace(/\s+/g, ''), lone = function (f) { return /^\d*x$/.test(f); }; t = lone(f1) ? f1 + '(' + f2 + ')' : lone(f2) ? f2 + '(' + f1 + ')' : '(' + f1 + ')(' + f2 + ')'; }
    if (W.part.length && /^x\s*=\s*[-−]?[\d./]+$/i.test(t) && !has(W.part, tidy(t))) t = W.part.join(' or ') + ' or ' + t;
    var on = W.lines[W.lines.length - 1] || '', f = t.match(/^x\s*=\s*([-−]?\d+)\s*\/\s*(\d+)$/i);
    if (f && /\)\(/.test(on) && !W.part.length) {
      if (fits(on, Number(tidy(f[1])) / Number(f[2]))) { W.part.push(tidy(t)); W.say = raw.replace(/-/g, '−') + ' is noted. Is that all?'; }
      else { W.bad.push({ t: raw, f: fault(q, W.st, t) }); W.say = 'That line doesn’t follow from the one above. Try again, or press “I’m stuck”.'; }
      return;
    }
    var r = E.say(W.st, t);
    if (r.lines.length || E.question(r.st) !== E.question(W.st)) {
      W.steps.push({ said: raw, lines: r.lines }); W.st = r.st; W.part = [];
      r.lines.forEach(function (l) { W.lines.push(tidy(l.w ? l.w.t : l.l.t + '=' + l.r.t)); }); return;
    }
    if (/^That is one solution/.test(r.say) && /^x\s*=/i.test(raw)) { if (!has(W.part, tidy(raw))) W.part.push(tidy(raw)); W.say = raw.replace(/-/g, '−') + ' is noted. Is that all?'; return; }
    if (BAD.test(r.say)) { W.bad.push({ t: raw, f: fault(q, W.st, t) }); W.say = 'That line doesn’t follow from the one above. Try again, or press “I’m stuck”.'; return; }
    W.say = r.say;
  }

  // ---------- the rules
  // known: { concept id: lesson id } for ideas already shown in another lesson, which are not asked again
  function make(D, known) {
    known = known || {};
    var Q = D.Q, MIS = D.MIS || {}, C = D.C, ROWS = [], ROW = {}, WK = null;
    var addRow = function (id, inWork) { if (ROW[id]) return; var c = C[id]; if (!c) throw new Error('No concept ' + id); var r = { id: id, t: c.t, lesson: c.lesson, work: !!inWork }; ROWS.push(r); ROW[id] = r; };
    D.plan.forEach(function (p) { if (typeof p === 'string') addRow(p); else { WK = p; p.parts.forEach(function (c) { addRow(c, true); }); } });
    var skip = function (id) { return !ROW[id].work && known[id] && known[id] !== D.lesson; };
    var WORK = WK ? [WK.work, WK.again].filter(Boolean) : [];
    var lesson = function (m, row) { return m && MIS[m] ? MIS[m] : C[row] && C[row].teach || MIS[C[row] && C[row].mis]; };

    function blank() {
      var rows = {}; ROWS.forEach(function (r) { rows[r.id] = { state: skip(r.id) ? 'known' : '', why: [] }; });
      return { phase: 'idle', at: -1, n: 0, main: 0, q: null, role: null, row: null, tries: 0, off: [], W: null, rows: rows, seen: [], maybe: {}, found: [], taught: [], fixed: {}, log: [], last: null, L: null, gw: 0, lines: [], gl: [], form: null, after: null, probes: [], pm: null, asked: {}, alias: {} };
    }
    function log(S, t) { S.log.push({ t: t, n: S.n }); }
    function ask(S, id, role, row) {
      var q = Q[id]; S.q = id; S.role = role; S.row = row; S.tries = 0; S.off = []; S.lines = []; S.pc = ''; S.why = ''; S.form = null; S.say = ''; S.phase = 'ask'; S.last = null; S.mk = null; S.endWrong = 0; S.n++;
      if (role === 'main') S.main++;
      if (q.k === 'step') { S.W = work(q); S.wrong = {}; S.helped = {}; }
      if (!has(S.seen, id)) S.seen.push(id); if (row) S.asked[row] = (S.asked[row] || 0) + 1;
    }
    function next(S) {
      for (;;) {
        S.at++; var p = D.plan[S.at];
        if (p === undefined) { S.phase = 'done'; S.q = null; return; }
        // an idea already shown elsewhere (another lesson, or the starting test) is still asked, but can be skipped (the 'skip' event)
        if (typeof p === 'string') { if (skip(p)) { if (D.oldSkip) { log(S, C[p].t + ': already shown in ' + (D.titles[known[p]] || 'another lesson') + ', so not asked again.'); continue; } return ask(S, C[p].main, 'opt', p); } return ask(S, C[p].main, 'main', p); }
        S.wat = 0; return ask(S, p.work, 'main', null);
      }
    }
    function note(S, m, why, row) {
      S.last = { m: m, why: why, row: row }; if (m && row && S.rows[row]) S.rows[row].m = m;
      if (!m || !MIS[m]) { log(S, why + '. It fits no known error.'); S.last.m = null; return; }
      if (!has(S.found, m)) S.found.push(m);
      if (S.maybe[m]) { S.last.twice = 1; log(S, why + '. This is the second answer that fits “' + MIS[m].t + '”, so it is confirmed.'); }
      else log(S, why + '. Possible cause: “' + MIS[m].t + '”. One answer is not proof.');
      S.maybe[m] = (S.maybe[m] || 0) + 1;
    }
    function done(S, row, ok) {
      var r = S.rows[row]; r.state = ok ? (S.fixed[row] ? 'fixed' : 'yes') : 'no';
      log(S, C[row].t + (ok ? (S.fixed[row] ? ': shown unaided after it was taught.' : ': shown unaided.') : ': not shown unaided.'));
    }
    function teach(S, m, row, after) {
      S.phase = 'teach'; S.L = { m: m, row: row }; S.gw = 0; S.gl = []; S.form = null; S.say = ''; S.tell = ''; S.after = after; S.fixed[row] = 1;
      if (m && !has(S.taught, m)) S.taught.push(m); if (m && !has(S.found, m)) S.found.push(m);
      log(S, 'Taught: ' + (m ? '“' + MIS[m].t + '”' : C[row].t) + '.');
    }
    // a question not asked yet, not another idea's own question (asked here, it would come round again when that idea is reached; since 2026-12-24),
    // and not the spare of another idea the student has already shown right (that would feel like being asked it again)
    function fresh(S, x, row) {
      if (!x || !Q[x] || has(S.seen, x)) return false;
      return !Object.keys(C).some(function (r) { return r !== row && (C[r].main === x || C[r].spare === x && S.rows[r] && /^(yes|fixed|known)$/.test(S.rows[r].state)); });
    }
    function follow(S, row) {
      S.rows[row].go2 = 1;
      var m = S.rows[row].m, c = [m && MIS[m] && MIS[m].check, C[row].spare].filter(function (x) { return fresh(S, x, row); })[0];
      if (c && (S.asked[row] || 0) < 3) { log(S, 'One more question on this, to tell a slip from a cause.'); return ask(S, c, 'follow', row); }
      done(S, row, false); next(S);
    }
    function method(S) { return stuck(Q[S.q], S.W)[0]; }
    var partOf = function (S) { return S.row || (WK.stuck || {})[method(S)] || WK.def || WK.parts[0]; };
    function finishWork(S) {
      var k = WORK.indexOf(S.q); S.phase = 'marked';
      WK.parts.forEach(function (row) {
        var r = S.rows[row], ok = (!S.wrong[row] || D.second && S.wrong[row] === 1) && !S.helped[row]; if (S.wrong[row] || k === 1) r.go2 = 1;
        if (k === 1 && r.state !== 'again') return;
        if (ok) done(S, row, true); else if (k === 0 && WK.again) { r.state = 'again'; log(S, C[row].t + ': needed help or a second go, so one more will be asked.'); } else done(S, row, false);
      });
    }
    function rowWork(S) {
      var row = S.row; S.phase = 'marked';
      if (S.wrong[row]) S.rows[row].go2 = 1;
      if ((!S.wrong[row] || D.second && S.wrong[row] === 1) && !S.helped[row]) return done(S, row, true);
      var c = C[row].spare; if (c && !has(S.seen, c)) { S.queue = c; log(S, 'Finished with a second go or with help, so one more like it will be asked.'); return; }
      done(S, row, false);
    }
    function finish(S) { if (S.row) rowWork(S); else finishWork(S); }
    function reveal(S) {
      var q = Q[S.q], p = partOf(S), rv = WK && WK.reveal && WK.reveal[p], t = S.row ? clean(q.a) : rv || (p === (WK.def || WK.parts[0]) ? clean(q.s[0]) : clean(q.a));
      type(q, S.W, t); S.W.say = 'That line has been written in for you.'; log(S, 'Stuck again after teaching, so the line was written in.');
      if (E.done(S.W.st)) finish(S); else S.phase = 'ask';
    }
    function help(S) {
      var q = Q[S.q], L = S.last, row;
      if (q.k === 'step') {
        S.back = { q: S.q, W: S.W, wrong: S.wrong, helped: S.helped, tries: S.tries, role: S.role, row: S.row };
        if (!L && S.W.part.length && WK && WK.partial && !S.row) { var pp = WK.partial; note(S, pp[0], 'Gave one solution and stopped', pp[1]); S.helped[pp[1]] = 1; return teach(S, null, pp[1], 'work'); }
        row = L ? L.row : partOf(S); S.helped[row] = 1;
        if (!L) {
          var s = stuck(q, S.W), wrote = S.W.lines[S.W.lines.length - 1] || ''; log(S, s[1] + '.');
          var sh = (WK && !S.row && WK.shape || []).filter(function (x) { return new RegExp(x[0]).test(wrote); })[0]; if (sh) return teach(S, sh[1], row, 'work');
        }
        if (S.W.taught && S.W.taught[row]) return reveal(S);
        if (L && L.m && MIS[L.m].other && MIS[L.m].check && fresh(S, MIS[L.m].check, row)) { S.probes = [MIS[L.m].check]; S.pm = L.m; S.pfail = null; log(S, 'Before teaching, one question to see whether the solving itself is the problem.'); return probe(S, row); }
        if (L && L.m) return teach(S, L.m, row, 'work');
        S.probes = (C[row].probes || []).filter(function (x) { return fresh(S, x, row); }); S.pm = null; S.pfail = null;
        if (S.probes.length) log(S, 'The cause is not clear, so the step is broken into a smaller question.');
        return probe(S, row);
      }
      if (S.role === 'probe') { var m = L && L.m || S.pm; return teach(S, m && !MIS[m].other ? m : null, S.prow, 'work'); }
      row = S.row; return teach(S, L && L.m || S.lineMis && MIS[S.lineMis] && S.lines.length && S.lineMis || S.rows[row].m || null, row, 'follow');
    }
    function probe(S, row) {
      S.prow = row; var id = S.probes.shift();
      if (!id) return teach(S, null, row, 'work');
      S.n++; S.q = id; S.role = 'probe'; S.form = null; S.lines = []; S.pc = ''; S.why = ''; S.say = ''; S.tries = 0; S.off = []; S.last = null; S.phase = 'ask'; if (!has(S.seen, id)) S.seen.push(id);
    }
    function probed(S, ok) {
      var id = S.probes.shift();
      if (id) { S.n++; S.q = id; S.form = null; S.lines = []; S.pc = ''; S.why = ''; S.say = ''; S.tries = 0; S.off = []; S.last = null; S.phase = 'ask'; if (!has(S.seen, id)) S.seen.push(id); return; }
      var m = S.pm;
      if (m && MIS[m].other && ok) { S.alias[m] = MIS[m].other; log(S, 'Right, so the solving is fine. The cause is “' + MIS[MIS[m].other].t + '”.'); return teach(S, MIS[m].other, S.prow, 'work'); }
      teach(S, S.pfail || m || null, S.prow, 'work');
    }
    function back(S) { var b = S.back; S.form = null; S.lines = []; S.pc = ''; S.why = ''; S.say = ''; S.q = b.q; S.W = b.W; S.wrong = b.wrong; S.helped = b.helped; S.role = b.role; S.row = b.row; S.tries = b.tries; S.last = null; S.phase = 'ask'; }
    function guidedOk(L, v) {
      var alts = [L.g[1]].concat(String(L.g[3] || '').split('|').filter(Boolean)), n = nums(v);
      if (nums(L.g[1])) return !!n && alts.some(function (x) { var a = nums(x); return a && match(n, a, false); });
      var w = function (s) { return clean(s).toLowerCase().replace(/[^a-z0-9.]+/g, ' ').trim(); };
      var said = ' ' + w(v) + ' ';                                 // words: the answer, or a sentence with it in ("it is the nucleus")
      return [L.g[1]].concat(String(L.g[3] || '').split('|')).some(function (x) { return x && (w(v) === w(x) || said.indexOf(' ' + w(x) + ' ') >= 0); });
    }

    // a written line as kept: whether it follows is worked out now but only shown at Submit
    function kept(y) { var l = y.line ? y.line : { t: y.t, ok: 0, bad: { mis: y.mis || null, why: y.why } }; if (y.done !== undefined) l.d = y.done; return l; }
    // a comment on the working, like one in Python: '# halve both sides' (said, or typed after a #). It sits beside the line it explains and is
    // never marked; on its own it goes beside the line above, or waits for the next line
    function step(S, e) {
      if ((e.e === 'line' || e.e === 'guided' && e.w) && (e.c || /#/.test(String(e.t || e.v || '')))) {
        var raw = String(e.e === 'line' ? e.t : e.v), at = raw.indexOf('#'), c = String(e.c || '') + (at >= 0 ? (e.c ? '; ' : '') + raw.slice(at + 1) : ''), mt = (at >= 0 ? raw.slice(0, at) : raw).trim();
        c = c.replace(/^[\s#]+|\s+$/g, ''); var into = e.e === 'line' ? S.lines : S.gl;
        if (!mt) { if (c) { if (into.length) into[into.length - 1].c = (into[into.length - 1].c ? into[into.length - 1].c + '; ' : '') + c; else S.pc = (S.pc ? S.pc + '; ' : '') + c; } return; }
        var e2 = Object.assign({}, e); delete e2.c; if (e.e === 'line') e2.t = mt; else e2.v = mt;
        var n0 = into.length; stepIn(S, e2); into = e.e === 'line' ? S.lines : S.gl;
        if (into.length > n0) { into[into.length - 1].c = (S.pc ? S.pc + '; ' : '') + c; S.pc = ''; }
        return;
      }
      var m0 = e.e === 'line' ? S.lines.length : e.e === 'guided' ? S.gl.length : -1; stepIn(S, e);
      if (S.pc && m0 >= 0) { var into2 = e.e === 'line' ? S.lines : S.gl; if (into2.length > m0) { into2[into2.length - 1].c = S.pc; S.pc = ''; } }
    }
    function stepIn(S, e) {
      var q = S.q && Q[S.q];
      if (e.e === 'start') { if (S.phase === 'idle') { log(S, 'Started.'); next(S); } return; }
      if (!q && e.e !== 'next' && e.e !== 'guided') return;
      if (e.e === 'skip') {                                        // an optional question left: the idea stays as already shown
        if (S.role !== 'opt' || S.phase === 'teach') return;
        var sr = S.rows[S.row]; if (sr && sr.state !== 'yes' && sr.state !== 'no' && sr.state !== 'fixed') sr.state = 'known';
        log(S, C[S.row].t + ': already shown in ' + (D.titles[known[S.row]] || 'another lesson') + ', so skipped.'); S.queue = null; return next(S);
      }
      if (e.e === 'free') { S.form = null; S.say = ''; return; }     // would rather write the whole line
      if (e.e === 'step') {
        if (!S.W) return;
        if (S.phase === 'ask' && e.g && !S.form && !/[=^²]/.test(e.t)) {
          var gp = LN().gaps(String(e.t), S.W.lines[S.W.lines.length - 1] || q.st, { u: 'x' }, { k: 'num', q: '' }, api);
          if (gp && gp.form && !gp.want) { S.form = { t: gp.form, said: String(e.t) }; S.W.say = ''; return; }
        }
        var raw = String(e.t || '').trim(), had = S.W.bad.length, note_ = '', n0 = S.W.steps.length;
        // '5x = 25 # adding 7': the maths is checked, and the note is shown with it, never marked (since 2026-12-24)
        if (raw.indexOf('#') > 0) { note_ = raw.slice(raw.indexOf('#')).replace(/^[\s#]+|\s+$/g, ''); raw = raw.slice(0, raw.indexOf('#')).trim(); }
        if (WK && WK.guard && !S.row && /^x\s*=/i.test(raw) && /\^2/.test(q.st) && !S.W.lines.some(function (l) { return new RegExp(WK.guard[0]).test(l); })) { S.W.say = WK.guard[1]; return; }
        var before = partOf(S); type(q, S.W, raw);
        if (S.W.bad.length > had) {
          var b = S.W.bad[S.W.bad.length - 1], mm = S.alias[b.f[0]] || b.f[0], row = S.row || (WK.part || {})[mm] || before; S.W.bad.pop(); S.wrong[row] = (S.wrong[row] || 0) + 1; S.tries++;
          S.W.say = ''; S.phase = 'wrong'; S.typed = raw; note(S, mm, 'Wrote “' + raw + '”. ' + (mm === b.f[0] ? b.f[1] : 'The signs are read off the brackets again'), row); return;
        }
        if (note_ && S.W.steps.length > n0) S.W.steps[S.W.steps.length - 1].said = note_.charAt(0).toUpperCase() + note_.slice(1);
        if (!S.W.say) S.form = null; if (E.done(S.W.st)) finish(S); return;
      }
      // a line of working (since 2026-12-22): written down, never judged until Submit; 'line' is the old way, kept so old runs replay
      if (e.e === 'wline') {
        if (S.phase !== 'ask') return;
        var w = LN().next(q, S.lines, e.t, api, { gaps: e.g, form: e.f && S.form, vals: e.f }); S.say = w.say || ''; S.tell = '';
        if (w.form) { S.form = { t: w.form, said: w.said, want: w.want }; return; }
        if (w.say) return;
        S.lines.push(kept(w)); S.form = null; log(S, 'Wrote the line “' + S.lines[S.lines.length - 1].t + '”.'); return;
      }
      // a line put right on the workspace (2026-12-23): it is read again where it stands, and so is every line after it. A line that no longer
      // follows is kept, marked, and named; Submit will not mark the answer while one is there
      if (e.e === 'reline') {
        if (S.phase !== 'ask' || !S.lines[e.i] || !String(e.t || '').trim()) return;
        var all = S.lines.map(function (l, i) { return i === e.i ? { t: e.t } : l; }); S.lines = []; S.pc = ''; S.why = ''; S.say = ''; S.form = null; S.tell = '';
        all.forEach(function (l, i) { var r = LN().next(q, S.lines, l.t, api, {}); var k = r.say ? { t: l.t, ok: 0 } : kept(r); if (l.said && i !== e.i) k.said = l.said; S.lines.push(k); });
        var bad = -1; S.lines.some(function (l, i) { if (l.bad) { bad = i; return true; } return false; });
        S.tell = bad >= 0 ? 'Line ' + (bad + 1) + ' isn’t right yet. Click it to put it right.' : 'ok';
        log(S, 'Changed line ' + (e.i + 1) + ' to “' + e.t + '”.'); return;
      }
      if (e.e === 'unline') {                                      // a line taken out: the ones after it are read again
        if (S.phase !== 'ask' || !S.lines[e.i]) return;
        var rest = S.lines.filter(function (l, i) { return i !== e.i; }); S.lines = []; S.pc = ''; S.why = ''; S.say = ''; S.form = null;
        rest.forEach(function (l) { var r = LN().next(q, S.lines, l.t, api, {}); var k = r.say ? { t: l.t, ok: 0 } : kept(r); if (l.said) k.said = l.said; S.lines.push(k); });
        return;
      }
      // a set-up question handed in (frames.js): every line filled in at once, then marked like Submit. x[i]: 1 or 0 when the gaps of line i were checked
      // against the set-up's own values (used only where the line can't be read as maths), null when not
      if (e.e === 'frame') {
        if (S.phase !== 'ask' || !e.ts || !e.ts.length) return;
        S.lines = []; S.pc = ''; S.why = ''; S.say = ''; S.form = null;
        e.ts.forEach(function (t, i) {
          var w = LN().next(q, S.lines, t, api, {}), x = e.x && e.x[i], l;
          if (w.form || w.say) { l = { t: t, ok: x === 1 ? 1 : 0 }; if (x === 0) l.bad = { mis: null, why: 'Wrote “' + t + '”' }; }
          else { l = kept(w); if (x === 1 && l.bad) { delete l.bad; l.ok = 1; } }
          S.lines.push(l);
        });
        log(S, 'Filled in the set-up: ' + e.ts.join(' | ') + '.');
        e = { e: 'submit' };
      }
      if (e.e === 'submit') {
        if (S.phase !== 'ask' || !S.lines.length) return;
        var bi = -1; S.lines.some(function (l, i) { if (l.bad) { bi = i; return true; } return false; });
        if (bi >= 0) { var bl = S.lines[bi]; S.lines = S.lines.slice(0, bi); S.given = bl.t; S.badAt = bi + 1; S.endWrong = 0; S.tries++; S.phase = 'wrong'; if (S.row && bl.bad.mis && MIS[bl.bad.mis]) S.rows[S.row].m = bl.bad.mis; return note(S, bl.bad.mis, bl.bad.why, S.row || S.prow); }
        var fl = S.lines[S.lines.length - 1], sides = String(fl.t).split(/=|≈/), fv = fl.d !== undefined ? fl.d : sides[sides.length - 1].trim();
        // an answer written in a note on the workspace counts too (e.n: the notes, lowest on the page first)
        if (e.n && e.n.length && !grade(q, fv).ok) e.n.some(function (t) { var ns = String(t).split(/=|≈/), nv = ns[ns.length - 1].trim(); if (nv && grade(q, nv).ok) { fv = nv; return true; } return false; });
        S.sub = 1; S.keep = !!e.k; e = { e: 'answer', v: fv, w: e.w };
      }
      if (e.e === 'line') {                                        // one line of working; it goes on until a line reaches the answer
        if (S.phase !== 'ask') return;
        var y = LN().next(q, S.lines, e.t, api, { gaps: e.g, form: e.f && S.form, vals: e.f }); S.say = y.say || ''; S.tell = '';
        if (y.form) { S.form = { t: y.form, said: y.said, want: y.want }; return; }
        if (y.say) return;
        if (y.line && y.done === undefined) { S.lines.push(y.line); S.form = null; S.lineMis = y.mis || null; S.tell = y.tell || (y.line.ok ? 'ok' : 'on'); log(S, 'Wrote the line “' + y.line.t + '”.'); return; }
        // the workspace (e.k, since 2026-12-23): a line that reaches an answer is written down like any other, and Submit marks it
        if (e.k && y.line && y.done !== undefined) { var dl = y.line; dl.d = y.done; S.lines.push(dl); S.form = null; S.tell = 'If that’s your answer, press Submit.'; log(S, 'Wrote the line “' + dl.t + '”.'); return; }
        // on the workspace a line that doesn't follow is written down and marked, never handed in: Submit marks the answer, and not while it is there
        if (e.k && y.wrong) { var lone = !S.lines.length; S.lines.push(kept(y)); S.form = null; S.tell = lone ? 'That isn’t right yet. Click the line to change it.' : 'That line doesn’t follow from the one above. Click it to put it right.'; log(S, 'Wrote the line “' + (y.t || e.t) + '”, which doesn’t follow.'); return; }
        if (y.wrong) { S.given = y.t; S.tries++; S.phase = 'wrong'; if (S.row && y.mis && MIS[y.mis]) S.rows[S.row].m = y.mis; return note(S, y.mis, y.why, S.row || S.prow); }
        e = { e: 'answer', v: y.done };
      }
      if (e.e === 'answer') {
        var sub = S.sub, keep = S.keep; S.sub = 0; S.keep = false; S.badAt = 0; S.endWrong = 0;
        var g = grade(q, e.v); if (e.w !== undefined) S.why = e.w;
        // a maths answer with a words part (q.say): the words are marked as a written answer, and both have to be right
        if (q.say && q.pts && q.k !== 'text' && !g.unread) {
          var LW = typeof LMWords !== 'undefined' ? LMWords : (typeof window !== 'undefined' ? window : globalThis).LMWords;
          if (!String(e.w || '').trim()) { S.say = 'Write the words part of your answer too.'; return; }
          var wm = LW.mark({ k: 'text', q: q.q, marks: q.pts.length, pts: q.pts }, e.w);
          if (g.ok && wm.score < wm.of) g = { mis: wm.mis || null, why: 'The maths is right; the reason is not there yet. ' + wm.why };
        }
        if (g.unread && sub) { S.say = 'End with a line that gives your answer, then submit.'; return; } if (g.unread) { S.say = q.k === 'text' ? 'Write your answer on the lines first.' : q.k === 'expr' ? 'That couldn’t be read. Use letters, numbers, + − × ÷, ^ for powers and brackets.' : 'Type a number, or numbers with a comma between them.'; return; } S.say = ''; S.given = e.v; S.mk = g.mk || null;
        if (g.ok) {
          if (S.role === 'probe') { log(S, 'Right' + (S.tries ? ' on the second go' : '') + '.'); return probed(S, !S.tries); }
          if (S.tries === 0) { done(S, S.row, true); if (keep) { S.phase = 'marked'; return; } return next(S); }
          if (D.second && S.tries === 1) { S.rows[S.row].go2 = 1; log(S, 'Right on the second go, which is fine.'); done(S, S.row, true); if (keep) { S.phase = 'marked'; return; } return next(S); }
          log(S, 'Right on the second go. That could be a slip, or could be elimination.'); return follow(S, S.row);
        }
        if (sub) { S.given = S.lines.pop().t; S.endWrong = 1; }                       // the last line is the one struck through
        S.tries++; if (q.k === 'pick') S.off.push(e.v); S.phase = 'wrong';
        if (S.role === 'probe' && !S.pfail) S.pfail = g.mis && MIS[g.mis] ? g.mis : null;
        if (S.row && g.mis && MIS[g.mis]) S.rows[S.row].m = g.mis;
        return note(S, g.mis || null, g.why, S.row || S.prow);
      }
      if (e.e === 'retry') { if (S.phase === 'wrong') { S.phase = 'ask'; S.last = null; S.endWrong = 0; } return; }
      if (e.e === 'help') { if (S.phase === 'teach' || S.phase === 'marked') return; if (!S.last) log(S, q.k === 'step' ? 'Pressed “I’m stuck”.' : 'Said they were not sure.'); return help(S); }
      if (e.e === 'guided') {
        if (S.phase !== 'teach') return;
        var L = lesson(S.L.m, S.L.row);
        if (!guidedOk(L, e.v)) {
          if (!e.w || !nums(L.g[1])) { S.gw++; return; }
          var z = LN().next({ k: 'num', q: L.g[0], a: nums(L.g[1]) }, S.gl, e.v, api, { gaps: e.g, form: e.f && S.form, vals: e.f }); S.say = z.say || ''; S.tell = ''; if (z.form) { S.form = { t: z.form, said: z.said, want: z.want }; return; } if (z.say) return;
          if (z.line && z.done === undefined) { S.gl.push(z.line); S.form = null; S.tell = z.tell || (z.line.ok ? 'ok' : 'on'); return; }
          if (z.wrong || !guidedOk(L, z.done)) { S.gw++; return; }
        }
        if (S.after === 'work') { back(S); S.W.taught = S.W.taught || {}; S.W.taught[S.L.row] = 1; S.W.say = 'Carry on from where you were.'; return; }
        return follow(S, S.L.row);
      }
      if (e.e === 'next') {
        if (S.phase !== 'marked') return;
        if (S.queue) { var c = S.queue; S.queue = null; return ask(S, c, 'follow', S.row); }
        if (WK && S.q === WK.work && WK.again && WK.parts.some(function (r) { return S.rows[r].state === 'again'; })) return ask(S, WK.again, 'main', null);
        return next(S);
      }
    }
    function replay(events) { var S = blank(); events.forEach(function (e) { step(S, e); }); return S; }
    // questions a student with no mistakes would answer, given what is already known
    var base = D.plan.filter(function (p) { return typeof p !== 'string' || !skip(p); }).length;
    var total = function (S) { return base + (WK && WK.again && has(S.seen, WK.again) ? 1 : 0); };
    // what the check found, for keeping with the account: { concept: 'yes' | 'fixed' | 'no' }
    var result = function (S) { var o = {}; ROWS.forEach(function (r) { var s = S.rows[r.id].state; if (s === 'yes' || s === 'fixed' || s === 'no') o[r.id] = s; }); return o; };
    // how each idea was shown: 'first' go, 'second' go, 'taught' first, or 'no'; pick: by choosing from a list
    var how = function (S) { var o = {}, s = result(S); Object.keys(s).forEach(function (c) { var q = Q[C[c].main]; o[c] = { how: s[c] === 'no' ? 'no' : s[c] === 'fixed' ? 'taught' : S.rows[c].go2 ? 'second' : 'first', pick: !!(q && q.o) }; }); return o; };
    return { how: how, replay: replay, ROWS: ROWS, lesson: lesson, total: total, result: result, skip: skip, Q: Q, MIS: MIS, C: C };
  }

  var LN = function () { return root.LMLines || (typeof require !== 'undefined' ? require('./lines.js') : null); };
  var api = { make: make, grade: grade, equiv: equiv, evalExpr: evalExpr, nums: nums, type: type, work: work, stuck: stuck, tidy: tidy, text: text, maths: maths, graph: graph, table: table, Engine: E };
  root.LMCheckCore = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
