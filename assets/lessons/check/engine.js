/* ENGINE: no AI. Reads what the student typed, works out which move it is, does it exactly, and returns the lines to write. */
var Engine = (function () {
  // ---- exact fractions
  var gcd = function (a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; };
  var F = function (n, d) { d = d === undefined ? 1 : d; var g = gcd(n, d), s = d < 0 ? -1 : 1; return { n: s * n / g || 0, d: s * d / g }; };
  var add = function (p, q) { return F(p.n * q.d + q.n * p.d, p.d * q.d); }, mul = function (p, q) { return F(p.n * q.n, p.d * q.d); };
  var neg = function (p) { return F(-p.n, p.d); }, inv = function (p) { return F(p.d, p.n); }, abs = function (p) { return F(Math.abs(p.n), p.d); }, same = function (p, q) { return p.n === q.n && p.d === q.d; };
  var root = function (n) { var r = Math.round(Math.sqrt(n)); return r * r === n ? r : null; };

  // ---- polynomials: { 'xx': 3, 'x': 5, '': -2 } is 3x² + 5x − 2
  var ONE = { '': F(1) }, C = function (f) { return f.n ? { '': f } : {}; };
  var keys = function (p) { return Object.keys(p).sort(function (a, b) { return b.length - a.length || (a < b ? -1 : 1); }); };
  var plus = function (p, q) { var r = Object.assign({}, p); Object.keys(q).forEach(function (k) { var v = r[k] ? add(r[k], q[k]) : q[k]; if (v.n) r[k] = v; else delete r[k]; }); return r; };
  var times = function (p, q) { var r = {}; Object.keys(p).forEach(function (a) { Object.keys(q).forEach(function (b) { var o = {}; o[(a + b).split('').sort().join('')] = mul(p[a], q[b]); r = plus(r, o); }); }); return r; };
  var scale = function (p, k) { return times(p, C(k)); }, minus = function (p, q) { return plus(p, scale(q, F(-1))); };
  var isC = function (p) { return Object.keys(p).every(function (k) { return k === ''; }); }, con = function (p) { return p[''] || F(0); };
  var eqP = function (p, q) { return !Object.keys(minus(p, q)).length; }, vars = function (p) { return Object.keys(p).join('').split('').filter(function (c, i, a) { return a.indexOf(c) === i; }); };
  var put = function (p, v, f) { var r = {}; Object.keys(p).forEach(function (k) { var n = k.split(v).length - 1, o = {}, c = p[k]; for (var i = 0; i < n; i++) c = mul(c, f); if (c.n) { o[k.split(v).join('')] = c; r = plus(r, o); } }); return r; };

  // ---- writing: HTML for the page, words for tests and screen readers
  var M = function (h, t) { return { h: h, t: t }; }, txt = function (t) { return M('<span class="m">' + t + '</span>', t); };
  var join = function () { var a = [].concat.apply([], arguments); return M('<span>' + a.map(function (x) { return x.h; }).join('') + '</span>', a.map(function (x) { return x.t; }).join('')); };
  var frac = function (p, q) { return M('<span class="f"><span>' + p.h + '</span><span>' + q.h + '</span></span>', '(' + p.t + ')/(' + q.t + ')'); };
  var sqrt = function (m) { return M('<span class="q"><svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-label="square root of"><path d="M0 12.5L2.4 11L5.2 19.2L9.6 0"/></svg><span>' + m.h + '</span></span>', '√(' + m.t + ')'); };
  var V = function (v) { return M('<i>' + v + '</i>', v); }, sup = function (n) { return M('<sup>' + n + '</sup>', n === 2 ? '²' : '^' + n); }, par = function (m) { return join(txt('('), m, txt(')')); };
  var num = function (f) { var m = f.d === 1 ? txt(String(Math.abs(f.n))) : frac(txt(String(Math.abs(f.n))), txt(String(f.d))); return f.n < 0 ? join(txt('−'), m) : m; };
  var letters = function (k) { var out = []; k.split('').forEach(function (c, i) { if (k[i - 1] === c) return; out.push(V(c)); var n = k.split(c).length - 1; if (n > 1) out.push(sup(n)); }); return out; };
  var mono = function (k, f) { if (!k) return num(abs(f)); var c = Math.abs(f.n), top = join(c === 1 ? [] : [txt(String(c))], letters(k)); return f.d === 1 ? top : frac(top, txt(String(f.d))); };
  // an amount of money or a measurement: a decimal if it ends, otherwise a fraction
  var dec = function (f) { var d = f.d || 1; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1 ? txt((f.n < 0 ? '−' : '') + String(Math.abs(f.n) / f.d)) : num(f); };

  // ---- a side: products still in brackets (f), then loose terms in the order they were written (q); or a finished surd (s)
  var E = function (p) { var ks = keys(p), up = ks.length > 1 && ks[0].length === 1 && p[ks[0]].n < 0 ? ks.filter(function (k) { return p[k].n > 0; })[0] : undefined; if (up !== undefined) ks = [up].concat(ks.filter(function (k) { return k !== up; })); return { f: [], q: ks.map(function (k) { return [k, p[k]]; }) }; };
  var B = function (k, ps, rest) { return { f: [{ k: k, p: ps }], q: rest ? E(rest).q : [] }; };
  var val = function (e) { var r = {}; e.f.forEach(function (g) { r = plus(r, g.p.reduce(times, C(g.k))); }); e.q.forEach(function (t) { var o = {}; o[t[0]] = t[1]; r = plus(r, o); }); return r; };
  var showForm = function (g) {
    var bits = [], k = abs(g.k); if (!(k.n === 1 && k.d === 1)) bits.push(num(k));
    g.p.forEach(function (p, i) { if (i && eqP(p, g.p[i - 1])) return; var n = g.p.filter(function (q) { return eqP(p, q); }).length, ks = keys(p); bits.push(ks.length === 1 ? mono(ks[0], p[ks[0]]) : par(show(E(p)))); if (n > 1) bits.push(sup(n)); });
    return join(bits);
  };
  var show = function (e) {
    if (e.s) return e.s;
    var ps = e.f.map(function (g) { return [g.k.n < 0, showForm(g)]; }).concat(e.q.map(function (t) { return [t[1].n < 0, mono(t[0], t[1])]; }));
    if (!ps.length) return txt('0');
    return join(ps.map(function (p, i) { return join(txt(i ? (p[0] ? ' − ' : ' + ') : p[0] ? '−' : ''), p[1]); }));
  };
  var many = function (e) { return e.f.length + e.q.length > 1; }, lead = function (e) { return e.f.length ? e.f[0].k.n < 0 : e.q.length ? e.q[0][1].n < 0 : false; };
  var wrap = function (e) { return many(e) ? par(show(e)) : show(e); }, safe = function (e) { return many(e) || lead(e) ? par(show(e)) : show(e); };

  // ---- reading maths that was typed: 3x + 7, (x+2)(x+3), 10% of 240, √169
  function parse(s, base) {
    var t = s.replace(/\s+/g, '').match(/\d+(?:\.\d+)?|\.\d+|[a-z]|[-+*/^()%√@]/g) || [], i = 0, bad = false;
    if (t.join('') !== s.replace(/\s+/g, '') || /[\d.]\s+[\d.]/.test(s)) return null;
    function number(v) { var dp = (v.split('.')[1] || '').length; return F(Math.round(Number(v) * Math.pow(10, dp)), Math.pow(10, dp)); }
    function atom() {
      var c = t[i++], r;
      if (c === undefined) { bad = true; return {}; }
      if (c === '(') { r = sum(); if (t[i++] !== ')') bad = true; }
      else if (c === '√') { r = atom(); var k = isC(r) ? con(r) : null, a = k && k.n >= 0 ? root(k.n) : null, b = k && root(k.d); if (a === null || !b) { bad = true; return {}; } r = C(F(a, b)); }
      else if (/[\d.]/.test(c[0])) r = C(number(c)); else if (/[a-z]/.test(c)) { r = {}; r[c] = F(1); } else { bad = true; return {}; }
      while (t[i] === '^' || t[i] === '%') { if (t[i++] === '%') r = scale(r, F(1, 100)); else { var n = Number(t[i++]); if (!(n >= 0 && n <= 6 && n % 1 === 0)) { bad = true; return {}; } var b0 = r; r = ONE; while (n--) { r = times(r, b0); if (!small(r)) { bad = true; return {}; } } } }
      return r;
    }
    function unary() { if (t[i] === '-') { i++; return scale(unary(), F(-1)); } if (t[i] === '+') i++; return atom(); }
    function prod() {
      var r = unary();
      while (i < t.length && !/^[-+)]$/.test(t[i])) {
        if (t[i] === '/') { i++; var d = unary(); if (!isC(d) || !con(d).n) { bad = true; return {}; } r = scale(r, inv(con(d))); }
        else { if (t[i] === '*') { i++; r = times(r, unary()); } else r = times(r, atom()); }
        if (!small(r)) { bad = true; return {}; }
      }
      return r;
    }
    function sum() { var r = prod(); while (t[i] === '+' || t[i] === '-') { var m = t[i++] === '-'; r = m ? minus(r, prod()) : plus(r, prod()); } return r; }
    var r = sum(); return bad || i < t.length || !small(r) ? null : r;
  }
  var small = function (p) { return Object.keys(p).every(function (k) { return k.length < 7 && Math.abs(p[k].n) < 1e9 && p[k].d < 1e9; }); };
  // the same thing typeset as it was typed
  function typeset(s) {
    var out = [], prev = '';
    (s.replace(/\*(?=\s*of)|\s+/g, ' ').match(/\d+\/\d+(?=\s*of)|\d+(?:\.\d+)?|\bof\b|[a-z]|\^\d|[-+*/()%√=]/g) || []).forEach(function (c) {
      var operand = /[\da-z)%]$/.test(prev) && prev !== 'of';
      out.push(/\d\/\d/.test(c) ? frac(txt(c.split('/')[0]), txt(c.split('/')[1])) : c === 'of' ? txt(' of ') : /^[a-z]$/.test(c) ? V(c) : c[0] === '^' ? sup(Number(c[1])) : c === '*' ? txt(' × ') : c === '/' ? txt(' ÷ ') : c === '=' ? txt(' = ') : c === '+' ? txt(' + ') : c === '-' ? txt(operand ? ' − ' : '−') : txt(c));
      prev = c;
    });
    return join(out);
  }

  // ---- factorising: the common factor first, then two brackets if there are two
  function factor(p) {
    var ks = keys(p); if (!ks.length || isC(p)) return null;
    var g = ks.reduce(function (a, k) { return a ? gcd(a, p[k].n) : Math.abs(p[k].n); }, 0), l = ks.reduce(function (a, k) { return a * p[k].d / gcd(a, p[k].d); }, 1);
    var k0 = F(p[ks[0]].n < 0 ? -g : g, l), q = scale(p, inv(k0)), com = ks[0].split('').filter(function (c, i, a) { var n = a.slice(0, i + 1).filter(function (d) { return d === c; }).length; return ks.every(function (k) { return k.split(c).length - 1 >= n; }); }).join('');
    var out = [], strip = {}; Object.keys(q).forEach(function (k) { var r = k; com.split('').forEach(function (c) { r = r.replace(c, ''); }); strip[r] = q[k]; });
    if (com && ks.length > 1) { var m = {}; m[com] = F(1); out.push(m); } else if (com) return null;
    var v = vars(strip), two = null;
    if (v.length === 1 && strip[v[0] + v[0]]) {
      var a = strip[v[0] + v[0]].n, b = (strip[v[0]] || F(0)).n, c = (strip[''] || F(0)).n, d = b * b - 4 * a * c, s = d >= 0 ? root(d) : null;
      if (s !== null) two = [F(-b + s, 2 * a), F(-b - s, 2 * a)].map(function (r) { var f = {}; f[v[0]] = F(r.d); return plus(f, C(F(-r.n))); });
    }
    if (two) out = out.concat(two); else { if (!out.length && Math.abs(k0.n) === 1 && k0.d === 1) return null; out.push(strip); }
    return { k: k0, p: out };
  }

  // ---- reading the sentence
  var WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20 };
  var VOCAB = ('subtract subtracted subtracting minus take taking away remove deduct add added adding plus multiply multiplied multiplying times divide divided dividing halve double triple expand expanding simplify collect gather '
    + 'brackets bracket both sides side each from then with left right move cancel equation equations negative half quarter third number numbers terms term like factorise factorize factor factors square squares squared root cubed first second substitute substituting '
    + 'formula quadratic complete completing pythagoras theorem angles angle triangle percent percentage increase decrease reduce reduced together them that this these those there what have make into equal equals when same than over value answer line '
    + 'goes giving gives should would could write find work using whole form every price original straight makes adds total degrees hypotenuse outer inner outside inside last everything foil plug other results zero find calculate out').split(' ').concat(Object.keys(WORDS));
  var dist = function (a, b) {                                                // typing slips: letters wrong, missing, extra or swapped
    var d = [], i, j; for (i = 0; i <= a.length; i++) { d[i] = [i]; for (j = 1; j <= b.length; j++) d[i][j] = i ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? d[i - 2][j - 2] + 1 : 99) : j; }
    return d[a.length][b.length];
  };
  var fix = function (w) {
    if (w.length < 4 || VOCAB.indexOf(w) >= 0) return w;
    var best = w, bd = w.length >= 6 ? 3 : 2;
    VOCAB.forEach(function (v) { if (v.length < 4) return; var d = dist(w, v); if (d < bd) { bd = d; best = v; } });
    return best;
  };
  function clean(s) {
    s = s.toLowerCase().replace(/[−–—]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/½/g, '1/2').replace(/¼/g, '1/4').replace(/²/g, '^2').replace(/³/g, '^3').replace(/[’'£°?!]/g, '').replace(/\.+\s*$/, '').replace(/(\d),(\d{3})\b/g, '$1$2');
    s = s.replace(/[a-z]+/g, fix).replace(/\b[a-z]+\b/g, function (w) { return w in WORDS ? WORDS[w] : w; });
    return s.replace(/\+\s*\/\s*-|\bplus (or )?minus\b/g, '±').replace(/\bper ?cent(age)?\b/g, '%').replace(/\s+%/g, '%').replace(/\s*\bsquared\b/g, '^2').replace(/\s*\bcubed\b/g, '^3').replace(/\b(a |1 )?half\b/g, '1/2').replace(/\b(a |1 )?quarter\b/g, '1/4').replace(/\b(a |1 )third\b/g, '1/3')
      .replace(/([\d)%])\s*x\s*(?=\d)/g, '$1 * ').replace(/\s+/g, ' ').trim();
  }
  var VERB = 'subtract(?:ed|ing)?|minus|take|taking|remove|deduct|add(?:ed|ing)?|plus|multipl(?:y|ied|ying)|times|divid(?:e|ed|ing)|halve|double|triple|expand(?:ing)?|simplify|collect|gather|move|cancel|factori[sz]e|factor|substitut(?:e|ing)|put|square|set|find';

  var SAY = {
    none: 'That couldn’t be read as a step. Say what to do and what to do it to, or type the maths.',
    amount: 'By how much? Include the number or the term.',
    side: 'That would unbalance the equation. Whatever you do to one side, do to the other.',
    follow: 'That line doesn’t follow from the one above. Check it, or say what you did to get there.',
    equal: 'Those aren’t equal. Check the calculation.', notsame: 'That isn’t equal to the line above. Check each term.',
    how: 'How? Say the operation, and what you are doing it with.', many: 'One step at a time: what is the next thing to do?',
    which: 'Which one, the first or the second?', value: 'Which value is going in, and which equation is it going into?',
    zero: 'Dividing by 0 isn’t possible.', mzero: 'Multiplying by 0 loses everything in the equation.',
    byx: 'Try a number here. A letter could be 0, so multiplying or dividing by it isn’t safe.',
    nob: 'There are no brackets to expand.', nextexp: 'The brackets need dealing with first.', simple: 'This is already as simple as it can be.', big: 'That number is too big to work with here.',
    nofac: 'This doesn’t factorise any further with whole numbers.', notzero: 'That works when the brackets multiply to make 0.',
    needzero: 'One side has to be 0 first.', noquad: 'That needs an x² term.', noroot: 'Get the squared part on its own first.', negroot: 'A negative number has no real square root, so there is no solution.',
    change: 'That would change the value of the expression. Rewrite it without changing what it is worth.', half: 'That is one solution. Is there another?',
    pairnums: 'Check the two totals: they multiply to the number on its own, and add to the number in front of x.', value2: 'Check that value, or say the step that gets there.',
    like: 'Check that: combine the numbers in front, signs included.', terms2: 'Check those terms against the line above, signs included.',
    pairleft: 'Not every pair has been multiplied yet. Which one is left?', terms: 'Check those terms against the brackets, signs included.', twice: 'That pair is already done. Which pair is left?', product: 'Check that multiplication.',
    abcall: 'Give all three: a, b and c.', abc: 'Check those against ax² + bx + c = 0, signs included.', values: 'Check the calculation.', rootwrong: 'Check the square root.', pm: 'That is one square root. Is there another?',
    mult: 'Check the multiplier. What percentage of the original do you end up with?', still: 'There are still brackets in that.', whole: 'Write the whole line, both sides.', unfactored: 'Write it as things multiplied together.', square: 'Write it as a bracket squared, then a number.', diagram: 'That doesn’t match the diagram. Check it again.',
  };
  var R = function (k) { return { say: k }; };
  // moves where finding the result is the real work: the student is asked for it, and it is checked
  var ASK = { factor: 'Into what factors?', expand: 'What does it expand to?', simplify: 'What does it simplify to?', square: 'What does it become?', abc: 'What are a, b and c?', values: 'What values does that give?', root: 'What does each side become?', fact: 'What equation does that give?', mult: 'What would you multiply by?' };
  var ask = function (st, p) { return { st: copy(st, { pending: p }), ask: true }; };
  var question = function (st) { return st.pending ? ASK[st.pending.kind] : ''; };
  // a typed side that keeps its brackets: 2(x + 3), (x + 2)(x + 4), (x + 3)² − 1
  function form(s) {
    var m = s.replace(/[\s*]/g, '').match(/^(-?\d*)([a-z]?)((?:\([^()]+\)(?:\^2)?)+)([-+][^()]+)?$/); if (!m) return null;
    var ps = [], ok = true; if (m[2]) ps.push(parse(m[2]));
    (m[3].match(/\([^()]+\)(?:\^2)?/g) || []).forEach(function (g) { var p = parse(g.replace(/\^2$/, '')); if (!p || !Object.keys(p).length) { ok = false; return; } ps.push(p); if (/\^2$/.test(g)) ps.push(p); });
    var k = m[1] === '' ? 1 : m[1] === '-' ? -1 : Number(m[1]), rest = m[4] ? parse(m[4]) : {}; if (!ok || !rest || !k) return null;
    if (ps.every(isC)) return null;
    return { f: [{ k: F(k), p: ps }], q: E(rest).q };
  }
  // typed terms kept as they were written, before like terms are collected
  function loose(s) { var q = [], ok = !/[()]/.test(s); if (ok) (s.replace(/\s+/g, '').match(/[-+]?[^-+]+/g) || []).forEach(function (t) { var p = parse(t), k = p && Object.keys(p); if (!k || k.length !== 1) ok = false; else q.push([k[0], p[k[0]]]); }); return ok && q.length ? { f: [], q: q } : null; }
  var nums = function (c) { var t = c.replace(/\b[a-z]\s*(=|is\b)/g, ' ').replace(/\b(or|and|is|are|it|they|the|values?)\b|,/g, ' ').replace(/-\s+/g, '-').trim(); return /^(-?\d+(\.\d+)?(\/\d+)?\s*)+$/.test(t) ? t.split(/\s+/).map(function (x) { var p = parse(x); return p ? con(p) : F(0); }) : null; };
  var splitPM = function (c) { return c.replace(/([^=]+)=\s*±\s*(\d[\d./]*)/g, '$1= $2 or $1= -$2'); };
  // ---- brackets opened one pair of terms at a time: "multiply x by x", "then -3 by 4", "add them all"
  function bracket(st) {
    var spots = st.kind === 'expr' ? [['e', st.e]] : st.eqs.reduce(function (a, q, i) { return a.concat([['l', q.l, i], ['r', q.r, i]]); }, []);
    for (var i = 0; i < spots.length; i++) {
      var e = spots[i][1], g = e.f.length === 1 && !e.q.length && e.f[0]; if (!g) continue;
      var fs = g.p.slice(); if (!same(g.k, F(1))) fs.unshift(C(g.k)); if (fs.length !== 2) continue;
      var ts = fs.map(function (p) { return E(p).q.map(function (t) { var o = {}; o[t[0]] = t[1]; return o; }); });
      return { g: g, side: spots[i][0], i: spots[i][2], a: ts[0], b: ts[1], fs: fs, got: st.parts && st.parts.g === g ? st.parts.got : [] };
    }
    return null;
  }
  var SUM = /^(and |now )?(add|adding|sum|total|combine|plus|put)\b(?!.*\d)(?!.*\b(first|second|equations?)\b)/;
  function pairs(c, st) {                                                     // null when it isn't about a pair of terms
    var b = bracket(st); if (!b) return null;
    if (SUM.test(c) && b.got.length) {
      if (b.got.length < b.a.length * b.b.length) return R('pairleft');
      var sum = { f: [], q: b.got.map(function (x) { var k = Object.keys(x.v)[0]; return [k, x.v[k]]; }) }, M1 = Lines(), n;
      if (b.side === 'e') { n = copy(st, { e: sum }); M1.wide(join(txt('= '), show(sum)), done(n)); return { st: n, lines: M1.a }; }
      var q = Object.assign({}, st.eqs[b.i]), eqs = st.eqs.slice(); q[b.side] = sum; eqs[b.i] = q; M1.put(show(q.l), show(q.r));
      var flat = E(val(sum)); if (flat.q.length < sum.q.length) { q[b.side] = flat; M1.put(show(q.l), show(q.r)); }
      return { st: copy(st, { eqs: eqs }), lines: M1.a };
    }
    c = c.replace(/\b(minus|negative)\s+(?=[\da-z])/g, '-').replace(/(^|\s)(-?\d*[a-z]?) x (?=-?\d*x\b)/g, '$1$2 * ').replace(/^(and|then|now|next|so|do)\s+/, '');
    var claim = c.match(/^(.*?)\s*(?:=|\bis\b|\bequals?\b|\bto get\b|\bgives?\b|\bgiving\b|\bmakes?\b)\s*(.+)$/), want = null; if (claim) { want = parse(claim[2]); if (!want) return null; c = claim[1]; }
    var hits = [], has = function (p, l) { return l.findIndex(function (t) { return eqP(t, p); }); };
    var foil = c.match(/\b(first|outer|outside|inner|inside|last)\b(?!\s+(bracket|1)\b)/);
    if (foil && /^(multipl\w*|times|the|first|outer|outside|inner|inside|last)\b/.test(c) && !/\d|\bby\b/.test(c) && b.a.length === 2 && b.b.length === 2) hits.push({ first: [0, 0], outer: [0, 1], outside: [0, 1], inner: [1, 0], inside: [1, 0], last: [1, 1] }[foil[1]].concat(false));
    else {
      var m = c.replace(/^(multipl\w*|times|\*)\s+(?!by\b)/, '').match(/^(.*?)\s*(?:\b(?:multiplied by|times by|multiply by|times|by|with)\b|\*)\s*(.+)$/) || (/^multipl/.test(c) && c.replace(/^multipl\w*\s+/, '').match(/^(.+?)\s+and\s+(.+)$/)); if (!m) {
        var lone = maths(c) && !/=/.test(c) ? parse(c) : null; if (!lone || Object.keys(lone).length !== 1 || (b.side !== 'e' && isC(lone)) || /^[-+]/.test(c) && b.side !== 'e') return null;
        for (var r0 = 0; r0 < b.a.length; r0++) for (var r1 = 0; r1 < b.b.length; r1++) if (!b.got.some(function (o) { return o.key === r0 + '-' + r1; }) && eqP(times(b.a[r0], b.b[r1]), lone)) { var L1 = Lines(); L1.wide(join(show(E(b.a[r0])), txt(' × '), safe(E(b.b[r1])), txt(' = '), show(E(lone)))); return { st: copy(st, { parts: { g: b.g, got: b.got.concat({ key: r0 + '-' + r1, v: lone }) } }), lines: L1.a }; }
        return null;
      }
      var tidyT = function (x) { return x.replace(/\b(the|it|term|each|of|in)\b/g, ' ').trim(); }, A = tidyT(m[1]), Z = tidyT(m[2]);
      if (!A && st.lastA && b.got.length) A = st.lastA; if (!A) return null;
      var pa = /[a-z]{2,}/.test(A) ? null : parse(A); if (!pa || Object.keys(pa).length !== 1) return null;
      var ia = has(pa, b.a), ib = has(pa, b.b), whole = /\b(bracket|everything|both|all|other|second|first)\b/.test(Z) || (/[()]/.test(Z) && b.fs.some(function (f) { return f !== pa && eqP(f, parse(Z) || {}); }));
      if (whole) { if (ia < 0 && ib < 0) return R('terms'); var left = ia >= 0 && !(ib >= 0 && /\bfirst\b/.test(Z)); (left ? b.b : b.a).forEach(function (_, j) { hits.push(left ? [ia, j, false] : [j, ib, true]); }); }
      else {
        var zs = Z.split(/\s*(?:\band\b|,)\s*(?:by\s+)?/).filter(Boolean).map(function (z) { return /[a-z]{2,}/.test(z) ? null : parse(z); }); if (!zs.length || zs.some(function (z) { return !z; })) return null;
        for (var j = 0; j < zs.length; j++) { var jb = has(zs[j], b.b), ja = has(zs[j], b.a); if (ia >= 0 && jb >= 0) hits.push([ia, jb, false]); else if (ib >= 0 && ja >= 0) hits.push([ja, ib, true]); else return R('terms'); }
      }
      var lastA = A;
    }
    var L = Lines(), got = b.got.slice(), wr = function (p) { return show(E(p)); };
    for (var h = 0; h < hits.length; h++) {
      var x = hits[h], key = x[0] + '-' + x[1], v = times(b.a[x[0]], b.b[x[1]]), l = x[2] ? b.b[x[1]] : b.a[x[0]], r = x[2] ? b.a[x[0]] : b.b[x[1]];
      if (got.some(function (o) { return o.key === key; })) { if (hits.length > 1) continue; return R('twice'); }
      if (want && hits.length === 1 && !eqP(want, v)) return R('product');
      got.push({ key: key, v: v }); L.wide(join(wr(l), txt(' × '), safe(E(r)), txt(' = '), wr(v)));
    }
    if (!L.a.length) return R('twice');
    return { st: copy(st, { parts: { g: b.g, got: got }, lastA: lastA || st.lastA }), lines: L.a };
  }
  // like terms the student picks out: "simplify the 4x - 3x", "4x - 3x = x", "collect the x terms", or just "x" when asked
  function gather(c, st) {
    if (st.kind !== 'expr' || st.e.f.length || st.e.s) return null;
    var q = st.e.q, like = function (k) { return q.filter(function (t) { return t[0] === k; }); }, total = function (ts) { return ts.reduce(function (a, t) { return add(a, t[1]); }, F(0)); };
    var write1 = function (ts, sayIt) {
      var k = ts[0][0], v = total(ts), at = q.indexOf(ts[0]), rest = [], L = Lines(), o = {}; if (v.n) o[k] = v;
      q.forEach(function (t, i) { if (i === at && v.n) rest.push([k, v]); if (ts.indexOf(t) < 0) rest.push(t); });
      var n = copy(st, { e: { f: [], q: rest } }); if (sayIt) L.wide(join(show({ f: [], q: ts }), txt(' = '), show(E(o)))); L.wide(join(txt('= '), show(n.e)), done(n)); return { st: n, lines: L.a };
    };
    var t = c.replace(/^\s*(so|then|now|and|next)\s+/, '').replace(/\b(minus|negative)\s+(?=[\da-z])/g, '-').replace(/\bplus\b/g, '+').replace(/^(?:subtract|take|taking)\s+(?:the\s+)?(.+?)\s+(?:away )?from\s+(?:the\s+)?(.+)$/, '$2 - $1');
    var verb = /^(simplify|collect|combine|gather|add|sum|join|put|do|work out|calculate|group)\b/, has = verb.test(t), bare = t.replace(verb, ' ').replace(/\b(the|like|terms?|together|up|of|with|middle|2|in)\b(?!\s*[a-z]?\s*[-+=])/g, ' ').replace(/\s+/g, ' ').trim();
    if (has) {
      var one = bare.match(/^([a-z])s?$/), twice = q.map(function (x) { return x[0]; }).filter(function (k, i, a) { return a.indexOf(k) !== i; }), key = one ? one[1] : /\bmiddle\b/.test(t) && !bare && twice.length ? twice[0] : null;
      if (key !== null && like(key).length > 1) return write1(like(key), true);
    }
    bare = t.replace(verb, ' ').replace(/\b(the|like|terms?|together|up)\b/g, ' ');
    var claim = bare.match(/^(.*?)\s*(?:=|\bis\b|\bequals?\b|\bto get\b|\bto give\b|\bto make\b|\bto\b|\binto\b|\bgives?\b|\bmakes?\b)\s*(.+)$/), want = null;
    if (claim && claim[1].trim()) { want = parse(claim[2]); if (!want) return null; bare = claim[1]; }
    bare = bare.replace(/\s*\b(?:and|with)\b\s*(?=[-+])/g, ' ').replace(/\s*\b(?:and|with)\b\s*/g, ' + ').trim();
    if (!bare || /[a-z]{2,}|[()=]/.test(bare)) return null;
    var p = loose(bare); if (!p) return null;
    if (p.q.length === 1 && st.pending && st.pending.kind === 'simplify' && !has && !want) {      // only the part that changed was given
      var g = like(p.q[0][0]); if (g.length < 2) return null; return same(total(g), p.q[0][1]) ? write1(g, true) : R('like');
    }
    if (p.q.length < 2 || p.q.some(function (x) { return x[0] !== p.q[0][0]; })) return null;
    var left = like(p.q[0][0]), used = []; if (left.length < 2) return null;
    for (var i = 0; i < p.q.length; i++) { var j = left.findIndex(function (x) { return same(x[1], p.q[i][1]); }); if (j < 0) return R('terms2'); used.push(left[j]); left.splice(j, 1); }
    if (want) { var o = {}, v = total(used); if (v.n) o[used[0][0]] = v; if (!eqP(want, o) && !eqP(want, val(st.e))) return R('equal'); }
    return write1(used, true);
  }
  // the answer to a question the code asked; null when it was something else
  function reply(c, st) {
    var p = st.pending, k = p.kind, L = Lines(), n, s;
    if (k === 'abc') {
      var o = {}; c.replace(/\b([abc])\s*(?:=|is)\s*(-?\s*\d[\d./]*)/g, function (_, v, x) { o[v] = con(parse(x) || {}); });
      n = o.a && o.b && o.c ? [o.a, o.b, o.c] : nums(c); if (!n || n.length !== 3) return /\b[abc]\s*=/.test(c) || (n && n.length < 3) ? R('abcall') : null;
      return formula(st, n);
    }
    if (k === 'values') {
      n = nums(c); if (!n) return null;
      if (!n.every(function (x) { return p.rs.some(function (r) { return same(r, x); }); })) return R('values');
      if (!p.rs.every(function (r) { return n.some(function (x) { return same(r, x); }); })) return R('half');
      s = copy(st, { eqs: alts(p.v, p.rs), join: p.rs.length > 1 ? 'or' : null }); write(L, s, p.rs.map(function (_, i) { return i; })); return { st: s, lines: L.a };
    }
    if (k === 'root') {
      c = c.replace(/±\s*(\d[\d./]*)/, /=/.test(c) ? '±$1' : '$1 and -$1'); n = /=/.test(c) ? null : nums(c); if (!n) return null;
      if (!n.every(function (x) { return same(abs(x), p.r); })) return R('rootwrong');
      if (!n.some(function (x) { return x.n < 0; }) || !n.some(function (x) { return x.n > 0; })) return R('pm');
      s = copy(st, { eqs: [p.r, neg(p.r)].map(function (x) { return { l: E(p.inner), r: E(C(x)) }; }), join: 'or' }); write(L, s, [0, 1]); return { st: s, lines: L.a };
    }
    if (k === 'mult') {
      var t = c.replace(/^(multiply|times|\*)\s*(by\s*)?|^by\s*/, ''); if (!/^\d*\.?\d+%?$/.test(t)) return null;
      return same(con(parse(t)), p.f) ? calc(p.base + ' * ' + t, st) : R('mult');
    }
    if (k === 'fact') return null;
    c = c.replace(/^\s*(into|to|as|it is|it becomes|becomes|=)\s+/, '').replace(/^\s*=/, '').replace(/\bby\b/g, 'and');
    if (/[a-z]{2,}/.test(c.replace(/\b(and|times)\b/g, ' '))) return null;
    if (st.kind === 'expr') return k === 'expand' && /[()]/.test(c) ? R('still') : null;
    var q = st.eqs[p.i], side = k === 'expand' ? (q.l.f.length ? 'l' : 'r') : isZero(q.l) || isC(val(q.l)) ? 'r' : 'l', other = side === 'l' ? 'r' : 'l', parts = c.split('='), body = c;
    if (k === 'expand' && q.l.f.length && q.r.f.length && parts.length < 2) return R('whole');
    if (parts.length === 2) { var a = parse(parts[0]), b = parse(parts[1]), v = val(q[other]); if (b && eqP(b, v)) body = parts[0]; else if (a && eqP(a, v)) body = parts[1]; else return typedEq(c, st); }
    if (k === 'factor' && /\b(and|times)\b|,/.test(body)) body = body.split(/\s*(?:\band\b|\btimes\b|,)\s*/).filter(Boolean).map(function (x) { return /^\(.*\)$/.test(x) ? x : '(' + x + ')'; }).join('');
    body = body.trim(); var P0 = parse(body), g = form(body); if (!P0) return null;
    if (k === 'factor' && (!g || g.q.length || (g.f[0].p.length === 1 && same(abs(g.f[0].k), F(1))))) return R('unfactored');
    if (k === 'square' && (!g || g.f[0].p.length !== 2 || !eqP(g.f[0].p[0], g.f[0].p[1]) || g.q.some(function (u) { return u[0]; }))) return R('square');
    if (k === 'expand' && /[()]/.test(body)) return R('still');
    if (!eqP(P0, val(q[side]))) return k === 'factor' ? { text: 'Those multiply to give ' + show(E(P0)).t + ', not ' + show(E(val(q[side]))).t + '.' } : R('notsame');
    var nq = Object.assign({}, q), eqs = st.eqs.slice(), T = typeset(body); nq[side] = g || E(P0); eqs[p.i] = nq;
    L.put(side === 'l' ? T : show(q.l), side === 'r' ? T : show(q.r)); if (T.t !== show(nq[side]).t) L.put(show(nq.l), show(nq.r));
    return { st: copy(st, { eqs: eqs }), lines: L.a };
  }

  // ---- equations
  var solvedEq = function (q) { var one = function (a, b) { var p = val(a), k = Object.keys(p); return !a.f.length && k.length === 1 && k[0].length === 1 && same(p[k[0]], F(1)) && (b.s || (!b.f.length && isC(val(b)))) ? k[0] : null; }; return (!q.l.s && one(q.l, q.r)) || (!q.r.s && one(q.r, q.l)) || null; };
  var known = function (st) { var o = {}; st.eqs.forEach(function (q) { var v = solvedEq(q); if (v && !q.r.s) o[v] = con(isC(val(q.r)) ? val(q.r) : val(q.l)); }); return o; };
  function done(st) {
    if (st.goal === 'factors') return st.e.f.length === 1 && !st.e.q.some(function (u) { return u[1].n; }) && st.e.f[0].p.every(function (p) { return !factor(p) || (Object.keys(p).length === 1); });
    if (st.kind === 'expr') return !st.e.f.length && eqP(val(st.e), val(E(val(st.e)))) && st.e.q.length === Object.keys(val(st.e)).length;
    if (st.hit) return true;
    if (!st.eqs.length) return false;
    if (st.join === 'and') return st.vars.every(function (v) { return st.eqs.some(function (q) { return solvedEq(q) === v; }); });
    return st.eqs.every(solvedEq);
  }
  var tidy = function (p) { return E(p); };
  function Lines() { var a = []; return { a: a, put: function (l, r, tag, ans) { var p = a[a.length - 1]; if (p && !p.w && p.l.t === l.t && p.r.t === r.t) { p.tag = p.tag || tag; p.ans = p.ans || ans; } else a.push({ l: l, r: r, tag: tag, ans: ans }); }, wide: function (m, ans) { a.push({ w: m, ans: ans }); } }; }
  var copy = function (st, o) { return Object.assign({}, st, o); };
  // the new equations written out, with "or" between alternatives and numbers on simultaneous ones
  function write(L, st, ids) { ids.forEach(function (i, n) { var q = st.eqs[i], s = solvedEq(q); L.put(show(q.l), show(q.r), st.join === 'and' && !s ? '(' + (i + 1) + ')' : st.join === 'or' && n < ids.length - 1 ? 'or' : '', !!s); }); }

  function pick(c, st) {                                                      // which equation is meant
    var n = st.eqs.length; if (n === 1) return [0];
    var m = []; if (/\b(first|1st|top)\b|\(1\)|\bequation 1\b/.test(c)) m.push(0); if (/\b(second|2nd|bottom)\b|\(2\)|\bequation 2\b/.test(c)) m.push(1); if (/\(3\)|\bequation 3\b/.test(c) && n > 2) m.push(2);
    if (m.length) return m;
    if (/\b(both|all|each|every) (of )?(the )?(equations?|them|1)\b/.test(c)) return st.eqs.map(function (_, i) { return i; });
    if (st.join === 'and') return st.cur === undefined ? null : [st.cur];
    var open = st.eqs.map(function (q, i) { return solvedEq(q) ? -1 : i; }).filter(function (i) { return i >= 0; });
    return open.length === 1 ? open : null;
  }
  var unlabel = function (c) { return c.replace(/\(([123])\)(?!\w)|\bequation [123]\b|\b(first|second|1st|2nd|top|bottom)( (1|equation))?\b/g, ' '); };

  function raw(e, op, t) {
    if (op === 'add' || op === 'sub') return join(wrap(e), txt(op === 'add' ? ' + ' : ' − '), safe(E(t)));
    var n = con(t);
    if (op === 'mul') return many(e) && n.n > 0 && n.d === 1 ? join(num(n), par(show(e))) : join(num(n), txt(' × '), safe(e));
    return n.d === 1 ? frac(show(e), num(n)) : join(safe(e), txt(' ÷ '), safe(E(t)));
  }
  function act(e, op, t) {
    var p = val(e), quad = e.f.length && e.f.every(function (g) { return g.p.length > 1; });      // a squared bracket stays as it is while numbers move round it
    if (op === 'add' || op === 'sub') { if (op === 'sub') t = scale(t, F(-1)); if (quad && isC(t)) { var rest = plus(val({ f: [], q: e.q }), t); return { f: e.f, q: E(rest).q }; } return E(plus(p, t)); }
    var k = op === 'mul' ? con(t) : inv(con(t));
    if (quad && !e.q.length) return { f: e.f.map(function (g) { return { k: mul(g.k, k), p: g.p }; }), q: [] };
    return E(scale(p, k));
  }
  function doOp(st, c, what) {
    var ids = pick(c, st); if (!ids) return R('which');
    var L = Lines(), eqs = st.eqs.slice(), bad = false;
    ids.forEach(function (i) {
      var q = eqs[i], op = what.op, t = what.t;
      L.put(raw(q.l, op, t), raw(q.r, op, t));
      var lf = function (e) { return e.f.length && e.f.every(function (g) { return g.p.length === 1; }); };
      if (/add|sub/.test(op) && (lf(q.l) || lf(q.r))) {                       // brackets are opened before anything is taken from what is inside them
        var open = function (e) { return lf(e) ? join(show(E(val(e))), txt(op === 'add' ? ' + ' : ' − '), safe(E(t))) : show(act(e, op, t)); };
        L.put(open(q.l), open(q.r));
      }
      var nq = Object.assign({}, q, { l: act(q.l, op, t), r: act(q.r, op, t) }); if (!small(val(nq.l)) || !small(val(nq.r))) bad = true;
      eqs[i] = nq; var s = copy(st, { eqs: eqs });
      if (ids.length === 1 && st.join === 'or') L.put(show(nq.l), show(nq.r), '', !!solvedEq(nq)); else write(L, s, [i]);
    });
    if (bad) return R('big');
    return { st: copy(st, { eqs: eqs }), lines: L.a };
  }
  function arithmetic(c, st) {
    var m = c.match(new RegExp('\\b(' + VERB + ')\\b|^\\s*([-+*/])')), verb = m && (m[1] || m[2]);
    if (!m && st.last && /\d/.test(c)) { verb = st.last; m = { index: 0, 0: '' }; }                // "… and 3 from the second"
    if (!m) return null;
    if (/^(move|cancel)$/.test(verb)) return R('how');
    var body = unlabel(c), l = /\b(left|lhs)\b/.test(c), r = /\b(right|rhs)\b/.test(c);
    if (l !== r || /\b1 side\b/.test(c)) return R('side');
    var fixed = { halve: ['div', 2], double: ['mul', 2], triple: ['mul', 3] }[verb];
    if (fixed) return doOp(st, c, { op: fixed[0], t: C(F(fixed[1])) });
    var op = /^(sub|minus|tak|remove|deduct|-)/.test(verb) ? 'sub' : /^(add|plus|\+)/.test(verb) ? 'add' : /^(mult|times|\*)/.test(verb) ? 'mul' : /^(div|\/)/.test(verb) ? 'div' : null;
    if (!op) return null;
    var vs = st.vars.join(''), T = '(?<![a-z])(?:\\d+(?:\\.\\d+)?(?:\\s*/\\s*\\d+)?\\s*[' + vs + ']?|[' + vs + '])(?:\\^2)?(?![a-z0-9])', RE = new RegExp('(-\\s*)?' + T + '(?:\\s*[-+]\\s*' + T + ')*');
    var at = body.indexOf(m[0] || '\u0000'), tidyUp = function (s) { return s.replace(/\b(minus|negative)\s+(?=[\da-z])/g, '-').replace(/\bplus\b/g, '+').replace(/\b(both|each|the|sides?|equations?|every|term)\b/g, ' '); };
    var rest = tidyUp(at < 0 ? body : body.slice(at + m[0].length)), o = rest.match(RE), from = rest;
    if (!o && at > 0) { from = tidyUp(body.slice(0, at)); o = from.match(RE); }
    if (!o) return R('amount');
    if (new RegExp('[\\d' + vs + ']').test(from.replace(o[0], ' ').replace(/\ba\b|[a-z]{2,}/g, ' '))) return R('many');
    var t = parse(o[0]); if (!t) return R('zero');
    if (/mul|div/.test(op)) { if (!isC(t)) return R('byx'); if (!con(t).n) return R(op === 'div' ? 'zero' : 'mzero'); }
    var out = doOp(st, c, { op: op, t: t }); if (out.st) out.st.last = verb; return out;
  }
  // two simultaneous equations added or taken away
  function combine(c, st) {
    var take = /\b(subtract\w*|minus|take|taking)\b/.test(c), bare = unlabel(c).replace(/\b2 equations\b/, 'equations');
    if (!(take || /\b(add\w*|plus)\b/.test(c)) || /\d/.test(bare)) return null;
    var both = pick(c, copy(st, { cur: undefined }));
    if (!(both && both.length > 1) && !/\b(them|equations|together)\b/.test(c)) return null;
    var a = 0, b = 1; if (take && /from/.test(c) && c.search(/\bfirst\b|\(1\)|equation 1/) < c.search(/\bfrom\b/) && /\bfirst\b|\(1\)|equation 1/.test(c)) { a = 1; b = 0; }
    var A = st.eqs[a], Z = st.eqs[b], g = function (x, y) { return join(wrap(x), txt(take ? ' − ' : ' + '), safe(y)); }, w = take ? minus : plus, L = Lines();
    L.put(g(A.l, Z.l), g(A.r, Z.r));
    var s = copy(st, { eqs: st.eqs.concat({ l: E(w(val(A.l), val(Z.l))), r: E(w(val(A.r), val(Z.r))) }) }); s.cur = s.eqs.length - 1; write(L, s, [s.cur]);
    return { st: s, lines: L.a };
  }
  function substitute(c, st) {
    var k = known(st), given = c.match(new RegExp('\\b([' + st.vars.join('') + '])\\s*=\\s*(-?\\s*[\\d./]+)')), v = given ? given[1] : st.vars.filter(function (x) { return new RegExp('\\b' + x + '\\b').test(c); })[0] || Object.keys(k)[0];
    if (!v || !k[v]) return R('value');
    if (given) { var gv = parse(given[2]); if (!gv || !same(con(gv), k[v])) return R('follow'); }
    var ids = pick(given ? c.replace(given[0], ' ') : c, copy(st, { cur: undefined })); if (!ids || ids.length !== 1) return R('value');
    var q = st.eqs[ids[0]], L = Lines(), g = function (e) { return join(E(val(e)).q.map(function (t, i) { var s = t[1].n < 0, n = abs(t[1]), one = n.n === 1 && n.d === 1; return join(txt(i ? (s ? ' − ' : ' + ') : s ? '−' : ''), t[0] === v ? join(one ? [] : [num(n)], par(num(k[v]))) : mono(t[0], t[1])); })); };
    L.put(isC(val(q.l)) ? show(q.l) : g(q.l), isC(val(q.r)) ? show(q.r) : g(q.r));
    var s = copy(st, { eqs: st.eqs.concat({ l: E(put(val(q.l), v, k[v])), r: E(put(val(q.r), v, k[v])) }) }); s.cur = s.eqs.length - 1; write(L, s, [s.cur]);
    return { st: s, lines: L.a };
  }

  // ---- quadratics
  var quadOf = function (p) { var v = vars(p); return v.length === 1 && p[v[0] + v[0]] && Object.keys(p).every(function (k) { return k.length < 3; }) ? { v: v[0], a: p[v[0] + v[0]], b: p[v[0]] || F(0), c: con(p) } : null; };
  var isZero = function (e) { return !e.s && !Object.keys(val(e)).length; };
  var alts = function (v, rs) { return rs.map(function (r) { var p = {}; p[v] = F(1); return { l: E(p), r: E(C(r)) }; }); };
  function zeros(st) {
    var i = st.eqs.findIndex(function (q) { return (q.l.f.length === 1 && !q.l.q.length && isZero(q.r)) || (q.r.f.length === 1 && !q.r.q.length && isZero(q.l)); });
    if (i < 0) return R(st.eqs.some(function (q) { return q.l.f.length || q.r.f.length; }) ? 'notzero' : 'how');
    var q = st.eqs[i], ps = (q.l.f.length ? q.l : q.r).f[0].p.filter(function (p, j, a) { return !isC(p) && a.findIndex(function (o) { return eqP(o, p); }) === j; }), s = copy(st, { eqs: ps.map(function (p) { return { l: E(p), r: E({}) }; }), join: ps.length > 1 ? 'or' : null }), L = Lines();
    write(L, s, s.eqs.map(function (_, j) { return j; })); return { st: s, lines: L.a };
  }
  function formula(st, abc) {
    var q = st.eqs[0], side = isZero(q.r) ? q.l : isZero(q.l) ? q.r : null, z = quadOf(minus(val(q.l), val(q.r))); if (!z) return R('noquad'); if (!side) return R('needzero');
    z = quadOf(val(side)); if (!abc) return ask(st, { kind: 'abc' }); if (!same(abc[0], z.a) || !same(abc[1], z.b) || !same(abc[2], z.c)) return R('abc'); var p = function (f) { return f.n < 0 || f.d > 1 ? par(num(f)) : num(f); }, L = Lines(), X = V(z.v), bb = neg(z.b), two = mul(F(2), z.a), d = add(mul(z.b, z.b), mul(F(-4), mul(z.a, z.c)));
    L.put(X, frac(join(z.b.n < 0 ? join(txt('−'), par(num(z.b))) : num(bb), txt(' ± '), sqrt(join(p(z.b), sup(2), txt(' − 4 × '), p(z.a), txt(' × '), p(z.c)))), join(txt('2 × '), p(z.a))));
    if (d.n < 0) { L.put(X, frac(join(num(bb), txt(' ± '), sqrt(num(d))), num(two))); return { st: st, lines: L.a, say: 'negroot' }; }
    L.put(X, frac(join(num(bb), txt(' ± '), sqrt(num(d))), num(two)));
    var a = root(d.n), b = root(d.d), s;
    if (a === null || b === null) { var v = {}; v[z.v] = F(1); s = copy(st, { eqs: [{ l: E(v), r: { f: [], q: [], s: L.a[L.a.length - 1].r } }], join: null }); L.a[L.a.length - 1].ans = true; return { st: s, lines: L.a }; }
    var sq = F(a, b), rs = [mul(add(bb, sq), inv(two)), mul(add(bb, neg(sq)), inv(two))]; if (same(rs[0], rs[1])) rs.pop();
    return { st: copy(st, { pending: { kind: 'values', v: z.v, rs: rs } }), lines: L.a, ask: true };
  }
  function rootBoth(st, c) {
    var ids = pick(c, st); if (!ids || ids.length > 1) return R('which');
    var q = st.eqs[ids[0]], l = q.l, r = q.r; if (isC(val(l))) { l = q.r; r = q.l; } if (!isC(val(r)) || r.s) return R('noroot');
    var inner = null, g = l.f[0], k = keys(val(l)); if (l.f.length === 1 && !l.q.length && g.p.length === 2 && eqP(g.p[0], g.p[1]) && same(g.k, F(1))) inner = g.p[0]; else if (!l.f.length && k.length === 1 && k[0].length === 2 && k[0][0] === k[0][1] && same(val(l)[k[0]], F(1))) { inner = {}; inner[k[0][0]] = F(1); }
    if (!inner) return R('noroot');
    var n = con(val(r)); if (n.n < 0) return R('negroot');
    var L = Lines(), a = root(n.n), b = root(n.d), pos = st.positive, pm = txt(pos || !n.n ? '' : '±'); L.put(sqrt(show(l)), join(pm, sqrt(num(n))));
    if (a === null || b === null) { var m = join(pm, sqrt(num(n))), sd = { f: [], q: [], s: m }; if (Object.keys(inner).length > 1) return R('how'); L.put(show(E(inner)), m, '', true); return { st: copy(st, { eqs: [{ l: E(inner), r: sd }], join: null }), lines: L.a }; }
    var v = F(a, b); if (!pos && a && st.eqs.length === 1) return ask(st, { kind: 'root', r: v, inner: inner });
    var s = copy(st, { eqs: (pos || !a ? [v] : [v, neg(v)]).map(function (x) { return { l: E(inner), r: E(C(x)) }; }) }); s.join = s.eqs.length > 1 ? 'or' : null;
    write(L, s, s.eqs.map(function (_, i) { return i; })); return { st: s, lines: L.a };
  }
  function complete(st) {
    var q = st.eqs[0], i = quadOf(val(q.l)) ? 'l' : 'r', z = quadOf(val(q[i])); if (!z) return R('noquad'); if (!same(z.a, F(1))) return R('how');
    var h = mul(z.b, F(1, 2)), inner = {}; inner[z.v] = F(1); inner = plus(inner, C(h)); var sq = mul(h, h), o = {}, L = Lines();
    var first = join(showForm({ k: F(1), p: [inner, inner] }), txt(' − '), h.n < 0 || h.d > 1 ? par(num(abs(h))) : num(h), sup(2), z.c.n ? join(txt(z.c.n < 0 ? ' − ' : ' + '), num(abs(z.c))) : []);
    L.put(i === 'l' ? first : show(q.l), i === 'r' ? first : show(q.r)); o[i] = B(F(1), [inner, inner], C(add(z.c, neg(sq))));
    var s = copy(st, { eqs: [Object.assign({}, q, o)] }); write(L, s, [0]); return { st: s, lines: L.a };
  }
  function rewrite(st, c, kind) {                                             // expanding, collecting and factorising, on an equation or an expression
    var go = function (e) {
      if (e.s) return null;
      if (kind === 'factor') { var g = factor(val(e)); return g && e.f.length !== 1 ? { f: [g], q: [] } : null; }
      if (kind === 'expand') { if (!e.f.length) return null; var q = []; e.f.forEach(function (g) { var ts = [['', g.k]]; g.p.forEach(function (p) { var n = []; ts.forEach(function (t) { E(p).q.forEach(function (u) { n.push([(t[0] + u[0]).split('').sort().join(''), mul(t[1], u[1])]); }); }); ts = n; }); q = q.concat(ts); }); return { f: [], q: q.concat(e.q) }; }
      var s = E(val(e)); return !e.f.length && s.q.length === e.q.length ? null : e.f.length ? null : s;
    }, none = { factor: 'nofac', expand: 'nob', simplify: 'simple' }[kind], L = Lines();
    if (st.kind === 'expr') { var n = go(st.e); return n ? ask(st, { kind: kind }) : R(kind === 'simplify' && st.e.f.length ? 'nextexp' : none); }
    var ids = pick(c, st) || [0], eqs = st.eqs.slice(), hit = false;
    if (kind !== 'simplify') { var w = ids.filter(function (i) { return go(st.eqs[i].l) || go(st.eqs[i].r); })[0]; return w === undefined ? R(none) : ask(st, { kind: kind, i: w }); }
    ids.forEach(function (i) { var q = eqs[i], l = go(q.l), r = go(q.r); if (!l && !r) return; hit = true; eqs[i] = Object.assign({}, q, { l: l || q.l, r: r || q.r }); write(L, copy(st, { eqs: eqs }), [i]); });
    return hit ? { st: copy(st, { eqs: eqs }), lines: L.a } : R(none);
  }

  // ---- a line of maths typed straight in
  var ratio = function (p, q) { var k = keys(p), j = keys(q); if (!k.length || k.join() !== j.join()) return false; return eqP(scale(p, inv(p[k[0]])), scale(q, inv(q[j[0]]))); };
  // is the typed line already as simple as it would be written?
  var bag = function (m) { return m.t.replace(/[\s+]/g, '').split('').sort().join(''); }, tidyAs = function (q, n) { return bag(q.lt) === bag(show(n.l)) && bag(q.rt) === bag(show(n.r)); };
  function typedEq(c, st) {
    var parts = c.split(/\s*(?:\bor\b|\band\b|,)\s*/).filter(Boolean), eqs = [], L = Lines();
    for (var i = 0; i < parts.length; i++) { var s = parts[i].split('='); if (s.length !== 2) return R('none'); var l = parse(s[0]), r = parse(s[1]); if (!l || !r) return calcEq(parts[i], st) || R('none'); eqs.push({ l: l, r: r, d: minus(l, r), lt: typeset(s[0]), rt: typeset(s[1]), ls: s[0], rs: s[1] }); }
    if (eqs.every(function (q) { return isC(q.l) && isC(q.r); })) return calcEq(parts[0], st);
    if (!st.eqs.length) {
      var f = st.facts.filter(function (x) { return x.eq && ratio(minus(val(x.eq.l), val(x.eq.r)), eqs[0].d); })[0];
      if (!f && st.answer && st.vars.length === 1) { var d = {}; d[st.vars[0]] = F(1); if (ratio(minus(d, C(st.answer)), eqs[0].d)) f = {}; }
      if (!f) return R(st.facts.length ? 'diagram' : 'follow');
    } else {
      var cur = st.eqs, rootOf = function (q) { var d = q.d, v = vars(d); return v.length === 1 && Object.keys(d).every(function (k) { return k.length < 2; }) ? [v[0], mul(neg(con(d)), inv(d[v[0]]))] : null; }, zero = function (q, t) { return !Object.keys(put(minus(val(q.l), val(q.r)), t[0], t[1])).length; };
      var quad = cur.length === 1 && !cur[0].r.s && quadOf(minus(val(cur[0].l), val(cur[0].r)));
      var ok = eqs.every(function (q) { return cur.some(function (o) { return !o.r.s && ratio(minus(val(o.l), val(o.r)), q.d); }); });
      if (!ok && (quad || st.join === 'or')) { var rs = eqs.map(rootOf); if (!rs.every(function (t) { return t && cur.some(function (o) { return zero(o, t); }); })) return R('follow'); var uniq = rs.filter(function (t, j) { return rs.findIndex(function (u) { return same(u[1], t[1]); }) === j; }); var disc = quad && add(mul(quad.b, quad.b), mul(F(-4), mul(quad.a, quad.c))); if (uniq.length < (quad ? (disc.n ? 2 : 1) : cur.length) && !st.positive) return R('half'); ok = true; }
      else if (ok && st.join && eqs.length < cur.length) {                    // one of several was rewritten
        var all = cur.slice(); eqs.forEach(function (q) { var j = cur.findIndex(function (o) { return !o.r.s && ratio(minus(val(o.l), val(o.r)), q.d); }); all[j] = Object.assign({}, cur[j], { l: E(q.l), r: E(q.r) }); L.put(q.lt, q.rt, '', !!solvedEq(all[j]) && tidyAs(q, all[j])); if (!tidyAs(q, all[j])) write(L, copy(st, { eqs: all, join: null }), [j]); });
        return { st: copy(st, { eqs: all }), lines: L.a };
      }
      if (!ok && st.join === 'and' && eqs.length === 1) {                      // any true line about the same x and y
        var d1 = minus(val(cur[0].l), val(cur[0].r)), d2 = minus(val(cur[1].l), val(cur[1].r)), X = st.vars[0], Y = st.vars[1], g = function (p, k) { return p[k] || F(0); }, cross = function (a, b, i, j) { return add(mul(g(a, i), g(b, j)), neg(mul(g(a, j), g(b, i)))); }, det = cross(d1, d2, X, Y);
        if (det.n && Object.keys(eqs[0].d).every(function (k) { return k.length < 2; }) && vars(eqs[0].d).length && !Object.keys(put(put(eqs[0].d, X, mul(cross(d1, d2, Y, ''), inv(det))), Y, mul(neg(cross(d1, d2, X, '')), inv(det)))).length) {
          var nq = { l: E(eqs[0].l), r: E(eqs[0].r) }, ap = copy(st, { eqs: cur.concat(nq) }); ap.cur = ap.eqs.length - 1; L.put(eqs[0].lt, eqs[0].rt, '', !!solvedEq(nq) && eqs[0].lt.t === show(nq.l).t); if (!tidyAs(eqs[0], nq)) write(L, ap, [ap.cur]); return { st: ap, lines: L.a };
        }
      }
      if (!ok) return R('follow');
    }
    var ns = eqs.map(function (q) { return { l: form(q.ls) || E(q.l), r: form(q.rs) || E(q.r) }; }), n = copy(st, { eqs: ns, join: st.join === 'and' ? 'and' : ns.length > 1 ? 'or' : null });
    eqs.forEach(function (q, j) { var a = !!solvedEq(ns[j]); L.put(q.lt, q.rt, n.join === 'or' && j < eqs.length - 1 ? 'or' : '', a && q.lt.t === show(ns[j].l).t); if (!tidyAs(q, ns[j]) && ((q.lt.t !== show(ns[j].l).t && (ns[j].l.f.length || !/[()]/.test(q.ls))) || (q.rt.t !== show(ns[j].r).t && (ns[j].r.f.length || !/[()]/.test(q.rs))))) write(L, n, [j]); });
    return { st: n, lines: L.a };
  }

  // ---- calculations: "10% of 240", "halve it", "add them", "take that from 240"
  var N = '(?:\\(?-?\\s*\\d[\\d./]*%?(?:\\s*(?:\\*\\s*)?of\\s*\\d[\\d.]*)?\\)?|√\\s*\\d+|\\d+\\^\\d)';
  function calcText(c, st) {
    var vs = st.vals, lastV = vs.length ? vs[vs.length - 1] : st.base, lit = function (f) { return f.d === 1 || /^-?[\d.]+$/.test(dec(f).t) ? String(f.n / f.d) : '(' + f.n + '/' + f.d + ')'; };
    c = c.replace(/^\d+%\s+(is|=)\s+(?=.*[a-z])/, '').replace(/\b(then|now|so|please|we|i|ill|you|do|find|work out|calculate|get|the|price|original|new|answer is|pounds|degrees|value|result|numbers|sides?|from both|both sides)\b/g, ' ').replace(/\bsquare root( of)?\b|\broot\b/g, '√').replace(/\s+/g, ' ').trim();
    if (/\b(them|those|these|both|together|2 1s|2)\b/.test(c) && /^(add|sum|plus|total)/.test(c) && !new RegExp(N).test(c.replace(/\b2\b/, ' ')) && vs.length > 1) return lit(vs[vs.length - 2]) + ' + ' + lit(lastV);
    if (/\b(it|that|this|answer|last)\b/.test(c)) { if (!lastV) return null; c = c.replace(/\b(it|that|this|answer|last)\b/g, lit(lastV)); }
    c = c.replace(/\baway\b/g, ' ').replace(/\s+/g, ' ').trim(); var L0 = lastV && lit(lastV), m;
    c = c.replace(/^1\/2 (?=[\d(])/, '1/2 of ');
    var one = function (re) { m = c.match(new RegExp('^' + re + '$')); return m; }, G = '(' + N + ')';
    if (one('√')) return L0 ? '√' + L0 : null;
    if (one('square(?: ' + G + ')?')) return (m[1] || L0) ? (m[1] || L0) + '^2' : null;
    if (one('(halve|double|triple)(?: ' + G + ')?')) return (m[2] || L0) ? (m[2] || L0) + { halve: ' / 2', double: ' * 2', triple: ' * 3' }[m[1]] : null;
    if (one('(increase|decrease|reduced?)(?: ' + G + ')? by (\\d[\\d.]*)%')) { var b = m[2] || (st.base && lit(st.base)), p = parse(m[3]); return b ? b + ' * ' + dec(add(F(1), mul(con(p), F(m[1] === 'increase' ? 1 : -1, 100)))).t : null; }
    if (one('(?:add|adding|plus|sum)(?: of)? ' + G + ' (?:and|to|\\+|with) ' + G)) return m[1] + ' + ' + m[2];
    if (one('(?:add|adding|plus|\\+) ?' + G)) return L0 ? L0 + ' + ' + m[1] : null;
    if (one('(?:subtract|subtracting|take|taking|minus|deduct|remove) ' + G + ' from ' + G)) return m[2] + ' - ' + m[1];
    if (one('(?:subtract|subtracting|take|taking|minus|deduct|remove|-) ?' + G)) return L0 ? L0 + ' - ' + m[1] : null;
    if (one('(?:multiply|multiplying|times) ' + G + ' (?:by|and|with) ' + G)) return m[1] + ' * ' + m[2];
    if (one('(?:multiply|multiplying|times|\\*) ?(?:by )?' + G)) return L0 ? L0 + ' * ' + m[1] : null;
    if (one('(?:divide|dividing) ' + G + ' by ' + G)) return m[1] + ' / ' + m[2];
    if (one('(?:divide|dividing|/) ?(?:by )?' + G)) return L0 ? L0 + ' / ' + m[1] : null;
    c = c.replace(/\bplus\b/g, '+').replace(/\bminus\b/g, '-').replace(/\b(times|multiplied by)\b/g, '*').replace(/\bdivided by\b/g, '/');
    if (/^\d[\d.]*%$/.test(c) && st.base) return c + ' of ' + lit(st.base);
    return /^[-\d\s+*/^().%√]+$|\bof\b/.test(c) && /[-+*/^%√]/.test(c.replace(/^-/, '')) ? c : null;
  }
  function calc(c, st) {
    var s = calcText(c, st); if (!s) return null;
    var p = parse(s.replace(/\*?\s*\bof\b/g, '*')); if (!p || !isC(p)) return /\/\s*0\b/.test(s) ? R('zero') : /√/.test(s) ? R('how') : null;
    var v = con(p), hit = !!st.answer && same(v, st.answer), L = Lines(); L.wide(join(typeset(s), txt(' = '), /^\d+%\s*-\s*\d+%$/.test(s) ? join(dec(mul(v, F(100))), txt('%')) : dec(v)), hit);
    return { st: copy(st, { vals: st.vals.concat(v), hit: hit }), lines: L.a };
  }
  function calcEq(c, st) {
    var s = c.split('='), a = calcText(s[0].trim(), st) || s[0], l = parse(a.replace(/\*?\s*\bof\b/g, '*')), r = parse(s[1]); if (!l || !r || !isC(l) || !isC(r)) return null;
    if (!eqP(l, r)) return R('equal');
    var hit = !!st.answer && same(con(r), st.answer), L = Lines(); L.wide(join(typeset(a), txt(' = '), typeset(s[1])), hit); return { st: copy(st, { vals: st.vals.concat(con(r)), hit: hit }), lines: L.a };
  }

  // ---- which move is it?
  function interpret(c, st) {
    var fact = st.facts.filter(function (f) { return f.re.test(c); })[0], L = Lines();
    var pr = pairs(c, st) || gather(c, st); if (pr) return pr;
    if (st.kind === 'expr' && !st.e.f.length && SUM.test(c)) return rewrite(st, c, 'simplify');
    var two = twoNumbers(c, st); if (two) return two;
    if (!st.eqs.length && st.kind !== 'expr') {
      if (st.sq && (!/=/.test(c) || /\bc\^2/.test(c)) && /\ba\^2/.test(c) && /\bb\^2/.test(c)) return ask(st, { kind: 'fact' });
      if (st.facts.length && !st.sq && /\b180\b/.test(c) && /\b(add\w*|sum|total|equals?|make|angles?|triangle|set|degrees)\b|=/.test(c) && !/\d/.test(c.replace(/\b180\b/, '')) && !/\bx\b/.test(c)) return ask(st, { kind: 'fact' });
      if (/^-?\d[\d.]*$/.test(c)) { var bare = con(parse(c) || {}); if (!same(bare, st.answer)) return R('value2'); var La = Lines(); if (st.base) La.wide(join(txt(''), dec(bare)), true); else La.put(V(st.vars[0]), num(bare), '', true); return { st: copy(st, { hit: true, vals: st.vals.concat(bare) }), lines: La.a }; }
      if (/=/.test(c)) { var ce = calcEq(c, st); if (ce) return ce; }
      // "x + 2x" on its own, before there is an equation
      var sx = c.replace(/^(add|combine|simplify|collect)\s+/, '').split('='), tx = sx[0].replace(/\band\b/g, '+').replace(/\b(up|together|the)\b/g, ' ').trim();
      if (st.facts.length && sx.length < 3 && maths(tx) && /[a-z]/.test(tx) && st.vars.join('') === vars(parse(tx) || {}).join('')) { var le = loose(tx), want = sx[1] === undefined ? null : parse(sx[1]); if (le && le.q.length > 1 && (sx.length < 2 || (want && !isC(want) && le.q.every(function (u) { return u[0]; })))) { if (want && !eqP(want, val(le))) return R('equal'); var Lx = Lines(); Lx.wide(join(show(le), txt(' = '), show(E(val(le))))); return { st: st, lines: Lx.a }; } }
    }
    // one side typed on its own: (x + 2)(x + 4)
    if (st.eqs.length === 1 && !/=/.test(c) && maths(c) && /[a-z]/.test(c) && /[a-z)\d]\s*[-+(]/.test(c) && !/^[-+*/]/.test(c)) { var ps = parse(c), q1 = st.eqs[0]; if (ps && !isC(ps) && !q1.r.s) return eqP(ps, val(q1.l)) ? typedEq(c + ' = ' + plain(val(q1.r)), st) : eqP(ps, val(q1.r)) ? typedEq(plain(val(q1.l)) + ' = ' + c, st) : R('notsame'); }
    var go = c.match(/\b(factor|expand|simplif|complet|multiply out)\w*\b.*?\b(?:into|to get|to give|to|as|giving|gives)\s+(.+)$/);      // "factorise into (x + 2)(x + 4)"
    if (go && !st.told && /[\dx]/.test(go[2])) { var first = interpret(c.slice(0, c.length - go[2].length).replace(/\b(into|to get|to give|to|as|giving|gives)\s*$/, ''), copy(st, { told: true })); if (!first.ask) return first; var st1 = copy(first.st, { told: false }), ans = reply(go[2], st1) || interpret(go[2], copy(st1, { pending: null })); return ans; }
    if (st.eqs.length && /\bformula\b/.test(c) && /\ba\s*=/.test(c)) { var f0 = formula(st); return f0.ask ? reply(c, f0.st) || f0 : f0; }
    c = splitPM(c);
    if (fact && !st.eqs.length && !/=/.test(c)) return ask(st, { kind: 'fact' });
    var pc = !st.eqs.length && c.match(/\b(increase|decrease|reduc)\w*\b(?:\s+(\d[\d.]*))?.*\bby (\d[\d.]*)%$/);
    if (pc && (pc[2] || st.base)) return ask(st, { kind: 'mult', base: pc[2] || dec(st.base).t, f: add(F(1), mul(con(parse(pc[3])), F(pc[1] === 'increase' ? 1 : -1, 100))) });
    if (st.eqs.length && /\b(substitut\w*|sub|put|plug)\b/.test(c)) return substitute(c, st);
    if (/=/.test(c.replace(/^\s*=/, '')) && !/\b(each|bracket|either)\b/.test(c)) return st.kind === 'expr' ? R('none') : typedEq(c.replace(/^(\s*[a-z]{2,}[\s:]+)+/, ''), st);
    if (st.eqs.length) {
      if (/\bformula\b|^(use )?(the )?quadratic( equation)?$/.test(c)) return formula(st);
      if (/\b(complet\w*)\b/.test(c)) { var cs = complete(st); return cs.st ? ask(st, { kind: 'square', i: 0 }) : cs; }
      if (/\b(brackets?|each|either|factors?|both)\b/.test(c) && /(=|\bequals?|\bto|\bis|\bare|\bbe|\bmakes?)\s*0\b/.test(c)) return zeros(st);
      if (/\b(square )?root\b|√/.test(c)) return rootBoth(st, c);
    }
    if (st.eqs.length || st.kind === 'expr') {
      if (/\bfactor/.test(c)) return rewrite(st, c, 'factor');
      if (/\bexpand|\bfoil\b|\bmultipl\w* out|\bopen/.test(c) || (/\bmultipl/.test(c) && /\bbrackets?\b/.test(c) && !/\d/.test(c))) return rewrite(st, c, 'expand');
      if (/\b(simplify|collect|gather|like terms|combine)\b/.test(c)) return rewrite(st, c, 'simplify');
    }
    if (st.kind === 'expr') {
      var p = /[a-z]{2,}/.test(c) ? null : parse(c.replace(/^\s*=/, '')); if (p && !isC(p)) { if (!eqP(p, val(st.e))) return R('notsame'); var t = typeset(c.replace(/^\s*=/, '')), ex = /[()]/.test(c) ? form(c.replace(/^\s*=/, '')) || st.e : loose(c.replace(/^\s*=/, '')) || E(p); var ns = copy(st, { e: ex }); L.wide(join(txt('= '), t), done(ns)); return { st: ns, lines: L.a }; }
      return new RegExp('\\b(' + VERB + ')\\b|^[-+*/]').test(c) ? R('change') : R('none');
    }
    if (st.eqs.length) {
      if (st.join === 'and') { var k = combine(c, st); if (k) return k; }
      if (/^[-\d\s+*/^().%√]+$/.test(c) && !/^[-+*/]/.test(c)) return calc(c, st) || R('none');
      return arithmetic(c, st) || R(/\b(get rid|goes? over|swap|eliminate|solve)\b/.test(c) ? 'how' : 'none');
    }
    return calc(c, st) || R(/\b(get rid|move|eliminate|solve)\b/.test(c) ? 'how' : 'none');
  }
  // ---- everyday wording turned into the wording the rest of the code reads
  var maths = function (s) { return !/[a-z]{2,}/.test(s.replace(/\bof\b/g, ' ')) && /[\da-z]/.test(s); };
  var plain = function (p) { return keys(p).map(function (k) { return '(' + p[k].n + '/' + p[k].d + ')' + (k ? '*' + k.split('').join('*') : ''); }).join(' + ') || '0'; };
  var product = function (st) { return st.eqs.some(function (q) { return (q.l.f.length === 1 && !q.l.q.length && isZero(q.r)) || (q.r.f.length === 1 && !q.r.q.length && isZero(q.l)); }); };
  function norm(c, st) {
    var eqs = st.eqs, v1 = st.vars.length === 1 ? st.vars[0] : '', N1 = '(-?\\s*\\d[\\d./]*)', m, p = st.pending && st.pending.kind;
    c = c.replace(/^((so|then|therefore|thus|now|and|next|id|ill|i|you|we|would|will|lets|please|just|do)\s+)+(?=\S)/, '').replace(/\bsq(uare)? ?rt\b/g, 'square root').trim();
    if (st.base) c = c.replace(/\b(?:the )?(?:original|starting|old|full|first|coat)(?: (?:price|amount|cost|value))?\b|\bthe (?:price|amount|cost)\b(?! (?:is|=))/g, String(st.base.n));
    c = c.replace(/^(?:the |its |my )?(?:new |final |sale )?(?:answer|price|cost|length|value|missing \w+)\s*(?:is|=|equals)\s*(?=-?\d)/, '');
    if (p === 'abc') return c;
    // two answers given together
    if ((m = c.match(/^(?:the |its )?(?:solutions?|answers?|roots?|values?)(?: of [a-z])?\s*(?:are|is|=)\s*(.+)$/)) && v1) c = v1 + ' = ' + m[1];
    if ((m = c.match(/^(.+?)\s*(?:=|\bis\b|\bequals\b|\bare\b)\s*(-?\s*[\d./]+)\s*(?:,|\bor\b|\band\b)\s*(-?\s*[\d./]+)$/)) && maths(m[1]) && /[a-z]/.test(m[1])) return m[1] + ' = ' + m[2] + ' or ' + m[1] + ' = ' + m[3];
    // "3x is 15", "a squared plus b squared equals c squared"
    if ((m = c.match(/^(.+?)\s*\b(?:is equal to|is|equals|equal to|equal|makes|gives)\b\s*(.+)$/))) { var w = function (s) { return s.replace(/\bplus\b/g, '+').replace(/\bminus\b/g, '-').replace(/\btimes\b/g, '*'); }; if (maths(w(m[1])) && maths(w(m[2]))) c = w(m[1]) + ' = ' + w(m[2]); }
    if (/=/.test(c)) c = c.replace(/\b(?:the )?(?:square )?root(?: of)?\s*(?=\d)/g, '√');
    // "... to get x = 4": the line itself is there to check
    if ((m = c.match(/^.*[a-z]{2,}.*\b(?:to get|to give|to make|giving|which gives|so)\s+(.+=.+)$/))) c = m[1];
    if (!eqs.length) c = c.replace(/\s+to (?:get|find|give|make)\s+(?:the )?\d+%$/, '').replace(/\s+(?:to get|to give|to make|giving|is)\s+(-?[\d.]+)$/, ' = $1');
    // brackets
    c = c.replace(/^(?:get rid of|remove|lose|open|undo|clear) (?:up )?(?:the |both )?brackets?\b.*$/, 'expand').replace(/^(?:use |do )?(?:a |the )?(?:double brackets|grid|grid method|box method|foil method)$/, 'expand').replace(/^distribute\b.*$/, 'expand').replace(/(\d) lots of /g, '$1 times ');
    if (bracket(st)) c = c.replace(/^(?:multiply|times) (?:the )?(?:2 |both )?([a-z])s(?: together)?$/, '$1 times $1');
    c = c.replace(/^(?:put|write|turn) (?:it |this |that )?(?:in|into|as) (?:2 |double |a pair of )?brackets$/, 'factorise').replace(/^(?:put|write|rewrite|turn) (?:it |this |that )?(?:in|into|as|to) (?=.*\()/, 'factorise into ');
    if (bracket(st) && (m = c.match(/^(?:multiply|times) (?:everything |all |each term |both terms |the terms |the inside )*(?:in |inside |of )?(?:the )?brackets? by (?:the )?(\S+)$/))) c = 'multiply ' + m[1] + ' by everything in the bracket';
    // a product equal to 0
    if (product(st)) {
      c = c.replace(/^set\s+/, 'set ').replace(/\b(?:set |let |make |put )?([-+()\dx^ ]*x[-+()\dx^ ]*?)\s+(?:equal )?to 0\b/g, '$1 = 0');
      var rest = c.replace(/\b[012]\b/g, ' '), words = /\b(both|each|either|1|them|they|brackets?|factors?|parts?|every|all|things?)\b/.test(c);
      if (!/\d|\bx\b/.test(rest) && ((words && /\b0\b/.test(c)) || /\bsplit\b/.test(c) || (/\bsolve\b/.test(c) && words) || /\b(0|null) (product|factor)/.test(c))) return 'each bracket = 0';
    }
    // "move the 7 over by subtracting it", "collect the xs by subtracting 2x", "eliminate y by adding"
    if ((m = c.match(/^(?!subtract|add|multipl|divid|make)(.*?)\bby (subtracting|adding|taking(?: away)?|multiplying|dividing)\b\s*(.*)$/))) {
      if (st.join === 'and' && /^(|them|the equations.*|equations.*)$/.test(m[3])) c = m[2].split(' ')[0] + ' them';
      else { var got = m[3].replace(/\b(it|that|this)\b/g, '').replace(/^\s*(from|to|on) both sides$/, '').trim(), t0 = m[1].match(/(?:\d[\d.]*[a-z]?|\b[a-z])\b/); c = m[2] + ' ' + (got || (t0 ? t0[0] : '')); }
    }
    c = c.replace(/^(?:lose|get rid of)\s+(?:the\s+)?(\S+) (?:from|off|on) both sides$/, 'subtract $1').replace(/^(?:the )?(\d\S*) (?:off|from) (both|each) sides?$/, 'subtract $1 from both sides');
    c = c.replace(/([\da-z%)])\s+take(?: away)?\s+(?=[\d(a-z])/g, function (a, b) { return /^(to|then|and)$/.test(b) ? a : b + ' - '; }).replace(/^-\s*/, '-');
    c = c.replace(/^(?:share|split|divide)(?: it| that| them| this)?(?: up)? (?:by|into|between|in)(?: to)?\s+(?=\d)/, 'divide by ');
    // percentages off
    if (!eqs.length && st.kind !== 'expr') {
      var lastN = st.vals.length && st.vals[st.vals.length - 1];
      if (st.base && lastN && (m = c.match(/^(?:subtract|minus|take(?: away)?|deduct|-)\s*(?:the |it|that)?\s*(\d[\d.]*)?(?: (?:away|off))?$/)) && (!m[1] || same(con(parse(m[1])), lastN)) && !same(lastN, st.base)) return 'subtract ' + dec(lastN).t + ' from ' + st.base.n;
      if (st.base && (m = c.match(/^(?:add )?(?:the )?(\d[\d.]*%)\s*(?:and|\+|to|plus)\s*(?:the )?(\d[\d.]*%)(?: together)?$/))) return m[1] + ' of ' + st.base.n + ' + ' + m[2] + ' of ' + st.base.n;
      if ((m = c.match(/^(?:take |knock |get )?(?:off )?(\d[\d.]*%) (?:off|reduction|discount|decrease)(?: (?:of )?(\d[\d.]*))?$/) || c.match(/^(?:subtract|minus|take away|take off|take) (\d[\d.]*%)(?: (?:from|off) (\d[\d.]*))?$/))) return 'decrease ' + (m[2] ? m[2] + ' ' : '') + 'by ' + m[1];
      c = c.replace(/^take (\S+) off$/, 'take $1 away').replace(/^take (\S+) (?:off|away from|off of) /, 'take $1 from ').replace(/^(subtract|minus|take(?: away)?) from /, 'subtract it from ').replace(/^(?:the )?total$/, 'add them');
      if (st.sq) {
        if (/^add (?:up )?the squares\b/.test(c)) return st.vals.length > 1 ? 'add them' : st.sq.map(function (n) { return n + '^2'; }).join(' + ');
        c = c.replace(/^square (?:(?:both|the|2|each|shorter|short|other|known) )*(?:sides?|numbers?|lengths?|1s|both)\b/, 'square ' + st.sq.join(' then square ')).replace(/^square (\d+) and (\d+)/, 'square $1 then square $2');
      }
    }
    // two equations at once
    if (st.join === 'and') {
      if (/^(?:add|sum|total|combine)(?: up)?(?: (?:them|the 2|both|the 2 equations|all|together|equations? (?:\(?1\)?|1) (?:and|to|\+) (?:equation )?\(?2\)?))*$/.test(c) || /^(?:equation )?\(?1\)? (?:\+|plus) (?:equation )?\(?2\)?$/.test(c)) return 'add them';
      if ((m = c.match(/^(?:replace|swap|change) ([a-z]) (?:with|for|by) (\S+) in(?:to)? (.+)$/)) || (m = c.match(/^use ([a-z])\s*=\s*(\S+) (?:in|on|with) (.+)$/))) return 'substitute ' + m[1] + ' = ' + m[2] + ' into ' + m[3];
    }
    if (st.join === 'or' && eqs.length === 2 && (m = c.match(/^(subtract|minus|take(?: away)?|add|divide by|-|\+)\s*([\d.]+)\s*(?:and|then|,)\s*(subtract|minus|take(?: away)?|add|divide by|-|\+)?\s*([\d.]+)$/))) return m[1] + ' ' + m[2] + ' from the first and ' + (m[3] || m[1]).replace(/^-$/, 'minus').replace(/^\+$/, 'add') + ' ' + m[4] + ' from the second';
    // the equation named by what is written in it: "subtract 4 from x + 4"
    if (eqs.length && (m = c.match(/^(subtract|take away|take|minus|add|multiply|times|divide)\s+(.+?)\s+(from|to|by)\s+(.+)$/))) {
      var scaleBy = /^(mul|tim|div)/.test(m[1]), where = scaleBy ? m[2] : m[4], much = scaleBy ? m[4] : m[2], bit = where.split(/\s*(?:=|\band\b)\s*/)[0];
      if (maths(bit) && maths(much)) { var bp = parse(bit), at = bp ? eqs.findIndex(function (q) { return !q.r.s && (eqP(val(q.l), bp) || eqP(val(q.r), bp)); }) : -1; if (at >= 0 && !(st.join === 'and' && bp && isC(bp))) return m[1] + (scaleBy ? ' equation ' + (at + 1) + ' by ' + much : ' ' + much + ' from equation ' + (at + 1)).replace(eqs.length === 1 ? / (from )?equation 1/ : /$^/, ''); }
    }
    // just the answer
    if (/^-?\d[\d.]*$/.test(c) && eqs.length === 1 && !p && v1 && !/^-/.test(c)) return v1 + ' = ' + c;
    return c.replace(/\s+/g, ' ').trim();
  }
  // "find two numbers that multiply to 8 and add to 6"
  function twoNumbers(c, st) {
    if (st.eqs.length !== 1 || !/\b(multipl\w*|times|product)\b/.test(c) || !/\b(add\w*|sum)\b/.test(c)) return null;
    var q = st.eqs[0], z = q.r.s || !isZero(q.r) ? null : quadOf(val(q.l)); if (!z || !same(z.a, F(1))) return null;
    var mu = c.match(/\b(?:multipl\w*|times|product)\b[a-z\s]*(-?\d+)/), su = c.match(/\b(?:add\w*|sum)\b[a-z\s]*(-?\d+)/); if (!mu || !su) return null;
    if (Number(mu[1]) !== z.c.n || Number(su[1]) !== z.b.n) return R('pairnums');
    var st1 = copy(st, { pending: { kind: 'factor', i: 0 } }), own = c.match(/^(?:use |its |the numbers are )?(-?\d+) and (-?\d+)\b/);
    return own ? reply(z.v + ' + ' + own[1] + ' and ' + z.v + ' + ' + own[2], st1) : { st: st1, ask: true };
  }
  // one thing typed, which may hold more than one step
  function say(st, typed) {
    var all = norm(clean(typed), st), lines = [], out = function (k) { return { say: k ? SAY[k] : '', lines: lines, st: st }; };
    if (!all) return out('none');
    var pb = bracket(st), cut = function (s) { return s.split(/\s*(?:[,;]|\band then\b|\bthen\b|\band(?=\s+(?:then|sum|add|total|combine|simplify|collect)\b)|\band(?=(?:(?!\bthen\b)[^,;])*(?:\bby\b|\btimes\b|\*)))\s*/).filter(Boolean); };
    var bits = pb && cut(all), byPairs = !!bits && bits.length > 0 && !!pairs(bits[0], st);
    if (st.pending && !byPairs) { var a = reply(all, st); if (a && a.text) return { say: a.text, lines: [], st: st }; if (a && a.say && !a.lines) return out(a.say); if (a) { lines = a.lines; st = a.ask ? a.st : copy(a.st, { pending: null }); return out(a.say); } }
    var parts = byPairs ? bits : gather(all, st) || twoNumbers(all, st) ? [all] : /=/.test(all) && !/\b(substitut|sub|put)/.test(all) ? [all] : all.split(new RegExp('\\s*(?:[,;]|\\band then\\b|\\bthen\\b|\\band(?=\\s+(?:' + VERB + ')\\b)' + (st.join === 'or' ? '|\\band\\b' : '') + ')\\s*')).filter(Boolean);
    st = copy(st, { last: null });
    for (var i = 0; i < parts.length; i++) {
      if (done(st)) break;
      var r = interpret(i || parts.length > 1 ? norm(parts[i], st) : parts[i], st); if (r.text) return { say: r.text, lines: lines, st: st }; if (r.lines) lines = lines.concat(r.lines); if (r.st) st = copy(r.st, { told: false, pending: r.ask ? r.st.pending : null }); if (r.say) return out(r.say); if (r.ask) break;
    }
    return out();
  }

  // ---- the questions
  var P = parse, eq = function (l, r) { return { l: typeof l === 'string' ? E(P(l)) : l, r: typeof r === 'string' ? E(P(r)) : r }; };
  var Q = function (o) { return Object.assign({ kind: 'eq', eqs: [], vals: [], facts: [], vars: ['x'], join: null }, o); };
  var tri = '<svg viewBox="0 0 220 130" role="img" aria-label="TEXT"><path d="PATH" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>REST</svg>';
  var questions = [
    { name: 'Equation', ask: 'Solve the equation', st: Q({ eqs: [eq('3x+7', '22')] }) },
    { name: 'Brackets', ask: 'Solve the equation', st: Q({ eqs: [eq(B(F(5), [P('x-2')]), '2x+11')] }) },
    { name: 'Expand', ask: 'Expand and simplify', st: Q({ kind: 'expr', e: B(F(1), [P('x+4'), P('x-3')]) }) },
    { name: 'Quadratic', ask: 'Solve the equation', st: Q({ eqs: [eq('x^2+6x+8', '0')] }) },
    { name: 'Simultaneous', ask: 'Solve the simultaneous equations', st: Q({ eqs: [eq('3x+2y', '16'), eq('x-y', '2')], join: 'and', vars: ['x', 'y'] }) },
    { name: 'Percentage', ask: 'A £240 coat is reduced by 15%. Work out the new price in pounds.', st: Q({ base: F(240), answer: F(204) }) },
    { name: 'Triangle', ask: 'Work out the length <i>c</i>, in cm.', fig: tri.replace('TEXT', 'Right-angled triangle with shorter sides 5 cm and 12 cm, and longest side c').replace('PATH', 'M30 14V104H202ZM30 92H42V104').replace('REST', '<text x="24" y="64" text-anchor="end">5</text><text x="112" y="124" text-anchor="middle">12</text><text x="124" y="52"><tspan font-style="italic">c</tspan></text>'),
      st: Q({ sq: [5, 12], vars: ['c'], answer: F(13), positive: true, facts: [{ re: /pythag/, raw: ['c^2', '5^2+12^2'], eq: eq('c^2', '169') }] }) },
    { name: 'Angles', ask: 'Work out the value of <i>x</i>.', fig: tri.replace('TEXT', 'Triangle with angles x, 2x and 60 degrees').replace('PATH', 'M20 110H200L128 14Z').replace('REST', '<text x="46" y="103"><tspan font-style="italic">x</tspan></text><text x="158" y="103">60°</text><text x="126" y="50" text-anchor="middle">2<tspan font-style="italic">x</tspan></text>'),
      st: Q({ answer: F(40), facts: [{ re: /^(?=.*\b(angles?|triangle)\b)(?=.*\b180\b|\D*$)/, raw: ['x+2x+60', '180'], eq: eq('3x+60', '180') }] }) },
  ];
  // the lines already on the page before anything is typed
  var start = function (st) { var L = Lines(); if (st.kind === 'expr') L.wide(show(st.e)); else write(L, st, st.eqs.map(function (_, i) { return i; })); return L.a; };
  // any question written as text: 'x^2+5x+6=0', '(x+2)(x+3)=0', or an expression on its own
  var side = function (t) { var m = t.replace(/\s/g, '').match(/^(-?\d*)((?:\([^()]+\))+)$/); return m ? B(F(m[1] === '-' ? -1 : m[1] === '' ? 1 : Number(m[1])), m[2].slice(1, -1).split(')(').map(function (b) { return P(b); })) : E(P(t)); };
  var make = function (t, goal, join) { if (!/=/.test(t)) return Q({ kind: 'expr', e: side(t), goal: goal }); return Q({ join: join || null, eqs: t.split(/\s+or\s+/).map(function (q) { var h = q.split('='); return eq(side(h[0]), side(h[1])); }) }); };
  return { say: say, done: done, question: question, start: start, questions: questions, make: make };
})();
if (typeof module !== 'undefined') module.exports = Engine;
