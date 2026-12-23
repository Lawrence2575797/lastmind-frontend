/* Working, one line at a time, for any question with a typed answer. No AI.
   LMLines.next(q, lines, typed, K) says what to do with what was typed. K is the marking (core.js). It returns one of:
     { done: the answer to mark, line }   the answer has been reached
     { line: { t, said, ok, v } }         a line to write down; ok when it has been checked, not just written
     { wrong: 1, mis, why }               it doesn't follow
     { say: '…' }                         nothing to write yet
   A line is maths (8/12+3/12) or an instruction (common denominator 12, divide 40 by 5). Instructions are carried out on the line above. */
(function (root) {
  var VERB = /\b(add|adding|plus|subtract|subtracting|minus|take|taking|multiply|multiplying|times|divide|dividing|halve|double|square|root|expand|factori[sz]e|simplify|cancel|collect|substitute|put|flip|turn|invert|reciprocal|convert|change|make|write|find|work|common|denominators?|improper|tops?|bottoms?|numerators?|split|rearrange|move|reduce|round|use|rationali[sz]e|formula|complete|common|collect|of|over|by)\b/i;
  var FUNC = /\b(arc)?(sin|cos|tan)|sqrt|\bpi\b|\b(or|and)\b/gi;
  var UNITS = /([\d)π])\s*(?:cm|mm|km|kg|mph|m\/s|km\/h|g\/cm)(?:\s*(?:\^\(?-?\d\)?|[²³]))?/gi;
  var last = function (a) { return a[a.length - 1]; };
  var norm = function (s) { return String(s).replace(/[−–]/g, '-').replace(/\s+/g, ' ').replace(/^\s*(?:=|so\b|therefore\b|∴)\s*/i, '').trim(); };
  var squash = function (s) { return norm(s).replace(/\s+/g, '').replace(/\*/g, '×').toLowerCase(); };

  // the value of some maths, with letters given in v; NaN when it can't be worked out
  function value(K, s, v) {
    var t = norm(s).replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/[£$°]/g, '').replace(UNITS, '$1').replace(/(\d+(?:\.\d+)?)\s*%/g, '($1/100)').replace(/\bof\b/g, '×'), i, m, num = '(?:\\([^()]*\\)|\\d*\\.?\\d+(?:/\\d*\\.?\\d+)?)';
    t = t.replace(/(\d+)\s+(\d+\/\d+)/g, '($1+$2)').replace(/÷\s*(\d+\/\d+)/g, '÷($1)');
    var trig = new RegExp('(sin|cos|tan)\\s*(\\^\\(-1\\)|\\^-1|⁻¹)?\\s*(' + num + ')', 'i');
    for (i = 0; i < 6 && (m = t.match(trig)); i++) {
      var f = m[1].toLowerCase(), x = K.evalExpr(m[3], v || {}); if (!isFinite(x)) return NaN;
      var r = m[2] ? Math['a' + f](x) * 180 / Math.PI : Math[f](x * Math.PI / 180); if (!isFinite(r)) return NaN;
      t = t.replace(m[0], '(' + r.toFixed(12) + ')');
    }
    return K.evalExpr(t, v || {});
  }
  var same = function (a, b) { return Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b)); };
  // equal, or one side is the other rounded to the decimal places it shows
  function close(a, b, A, B, approx) {
    if (same(a, b)) return true;
    return [[A, a, b], [B, b, a]].some(function (p) { var m = norm(p[0]).match(/^-?[£]?\d*\.(\d+)\s*\D*$/); return m && Math.abs(p[1] - p[2]) <= 0.5001 * Math.pow(10, -m[1].length); }) || (approx && Math.abs(a - b) <= 0.03 * Math.max(1, Math.abs(a), Math.abs(b)));
  }
  var lettersIn = function (s) { var a = norm(s).replace(FUNC, '').replace(UNITS, '$1').match(/[a-zA-Z]/g) || []; return a.filter(function (c, i) { return a.indexOf(c) === i; }); };
  var sample = function (letters, r) { var v = {}; letters.forEach(function (c) { v[c] = 1.23 + 0.29 * (c.charCodeAt(0) % 11) + 0.41 * r; }); return v; };
  var ops = function (s) { return (norm(s).replace(/^-/, '').match(/[+\-×÷*/^√]/g) || []).length; };

  // what the question starts from, and what each line has to stay true to
  var memo = {};
  function setup(q, K) {
    var key = q.q + '|' + q.a; if (memo[key]) return memo[key];
    var s = { src: '', calc: false, eq: false, at: null, u: '' }, m, t = q.q, first = (t.match(/`([^`]+)`/) || [])[1] || '', many = Array.isArray(q.a) ? q.a.length : 1;
    var starts = /^(Work out|Simplify|Expand|Factorise|Rationalise|Write|Find the value of)\b[^`]*`/.test(t) && !/=/.test(first);
    if (starts && many === 1) {
      var w = t.match(/\bwhen `([a-z])=([^`]+)`/), v = {}; if (w) v[w[1]] = value(K, w[2]);
      if (q.k === 'expr') { if (K.equiv(first, q.a)) { s.src = first; s.calc = true; } }
      else if (lettersIn(first).every(function (c) { return c in v; })) { var x = value(K, first, v); if (isFinite(x) && (same(x, q.a[0]) || (q.tol && Math.abs(x - q.a[0]) <= q.tol * 1.01))) { s.calc = true; s.target = x; s.given = v; if (!w) s.src = first; } }
    }
    if ((m = t.match(/\bsolve `([^`]+=[^`]+)`(?! and)/i))) { s.eq = true; s.src = m[1]; s.u = (lettersIn(m[1])[0] || ''); }
    else if ((m = t.match(/^Make `([a-z])` the subject of `([^`]+)`/))) { s.eq = true; s.src = m[2]; s.u = m[1]; }
    else if ((m = t.match(/(?:what is|what are|find|work out) `([a-z])`/i))) s.u = m[1];
    if (q.k === 'num' && many === 2 && (m = t.match(/`([a-z]), ([a-z])`/)) && /=/.test(t)) { s.pair = {}; s.pair[m[1]] = q.a[0]; s.pair[m[2]] = q.a[1]; }
    if (s.eq && lettersIn(s.src).length > 1 && q.k === 'num') { s.eq = false; s.src = ''; s.u = ''; }
    if (s.eq && holds(q, s, s.src, K) !== true) { s.eq = false; s.src = ''; }
    return (memo[key] = s);
  }
  // is an equation true for the answer? true, false, or null when that can't be told
  function holds(q, s, line, K) {
    var parts = norm(line).split(/\s+or\s+|\s*,\s*/), seen = false;
    for (var i = 0; i < parts.length; i++) {
      var h = parts[i].split(/=|≈/); if (h.length < 2) return null;
      var L = lettersIn(parts[i]), sets = [];
      if (s.pair) { if (!L.every(function (c) { return c in s.pair; })) return null; sets = [s.pair]; }
      else if (q.k === 'expr') { for (var r = 0; r < 3; r++) { var v = sample(L.concat(lettersIn(q.a)), r); v[s.u] = value(K, q.a, v); sets.push(v); } }
      else if (!s.u || L.some(function (c) { return c !== s.u; })) return null;
      else sets = q.a.map(function (a) { var o = {}; o[s.u] = a; return o; });
      var ok = sets.map(function (v) { var n = h.map(function (x) { return value(K, x, v); }); if (!n.every(isFinite)) return null; return n.every(function (x, k) { return !k || close(n[0], x, h[0], h[k], !!q.tol); }); });
      if (ok.indexOf(null) >= 0) return null;
      seen = true;
      // a line with every solution in it must be true for all of them; x = 3 on its own only for one
      var lone = new RegExp('^\\s*' + (s.u || '#') + '\\s*=[^a-zA-Z]*$').test(parts[i]);
      if (q.k === 'expr' || s.pair ? ok.indexOf(false) >= 0 : lone || parts.length > 1 ? ok.indexOf(true) < 0 : ok.indexOf(false) >= 0) return false;
    }
    return seen ? true : null;
  }

  // ---------- instructions
  var N = '(-?£?\\d*\\.?\\d+(?:/\\d+)?|-?\\d+ \\d+/\\d+)%?';
  function fractions(t) {                                          // 3 1/4-1 2/3 as its pieces, or null
    var re = /\s*([+\-×÷*])?\s*(?:(\d+)\s+)?(\d+)(?:\/(\d+))?/y, out = [], m; t = norm(t); re.lastIndex = 0;
    while (re.lastIndex < t.length && (m = re.exec(t))) { if (out.length && !m[1]) return null; out.push({ o: m[1] || '', w: m[2] ? +m[2] : 0, n: +m[3], d: m[4] ? +m[4] : 1, f: !!m[4] }); }
    return m && out.length && out.some(function (f) { return f.f; }) ? out : null;
  }
  var put = function (fs, one) { return fs.map(function (f, i) { return (i ? f.o.replace('*', '×') : f.o === '-' ? '-' : '') + one(f, i); }).join(''); };
  var plain = function (f) { return (f.w ? f.w + ' ' : '') + f.n + (f.f ? '/' + f.d : ''); };
  function act(said, cur, prev, s, q, K) {
    var t = norm(said).toLowerCase().replace(/\bzero\b/g, '0').replace(/(\d),(\d{3})\b/g, '$1$2'), fs = cur && fractions(cur), m, k;
    var bn = t.match(/\d+/);
    if (fs) {
      if (/denominator|\bover \d+|common/.test(t) && !/add|subtract/.test(t)) {
        if (!bn) return { say: 'Good idea. What number should they both go over?' };
        k = +bn[0]; if (fs.some(function (f) { return f.w || f.o === '×' || f.o === '÷' || f.o === '*'; })) return { ask: 1 };
        if (fs.some(function (f) { return k % f.d; })) return { say: 'Do both of the denominators go into ' + k + '? Check, then try another number.' };
        return { t: put(fs, function (f) { return f.n * k / f.d + '/' + k; }) };
      }
      if (/improper|top.?heavy/.test(t)) return fs.some(function (f) { return f.w; }) ? { t: put(fs, function (f) { return f.w ? '(' + f.w + '×' + f.d + '+' + f.n + ')/' + f.d : plain(f); }) } : { say: 'There are no mixed numbers in that line. What comes next?' };
      if (/flip|upside|invert|reciprocal|turn .*over|keep.*change/.test(t) && fs.length === 2) {
        if (fs[1].o !== '÷') return { say: 'Flipping is for dividing by a fraction. What is happening in this line?' };
        k = /first/.test(t) ? 0 : 1; return { t: put(fs, function (f, i) { var g = i === k ? f.d + (f.n === 1 ? '' : '/' + f.n) : plain(f); return g; }).replace('÷', '×') };
      }
      if (/(multiply|times).*(tops?|numerators?)|across/.test(t) && fs.length === 2 && /[×*]/.test(fs[1].o) && !/ by \d/.test(t)) return { t: '(' + fs[0].n + '×' + fs[1].n + ')/(' + fs[0].d + '×' + fs[1].d + ')' };
      if (/(add|subtract|take|minus|combine)/.test(t) && fs.length === 2 && /[+-]/.test(fs[1].o) && !/\d/.test(t)) return fs[0].d === fs[1].d && !fs[0].w && !fs[1].w ? { t: '(' + fs[0].n + fs[1].o + fs[1].n + ')/' + fs[0].d } : { say: 'Are the pieces the same size yet? Look at the two denominators.' };
      if (fs.length === 1 && fs[0].f && !fs[0].w && bn && /(divide|cancel|simplify|reduce|multiply|times)/.test(t)) {
        k = +bn[0]; if (!k) return { say: 'That wouldn’t work with 0.' }; if (/multiply|times/.test(t)) return { t: fs[0].n * k + '/' + fs[0].d * k };
        return fs[0].n % k || fs[0].d % k ? { say: 'Does ' + k + ' go into both the top and the bottom?' } : { t: fs[0].n / k + '/' + fs[0].d / k };
      }
      if (/simplify|cancel|lowest terms|reduce/.test(t)) return { say: 'Good idea. What number goes into both the top and the bottom?' };
    }
    // an equation or some algebra: the same engine as the longer workings
    if (cur && (s.eq || (q.k === 'expr' && /[a-z]/i.test(cur))) && K.Engine) {
      try {
        var st = K.Engine.make(norm(cur).replace(/²/g, '^2'), null), r = K.Engine.say(st, said), z = r.lines[r.lines.length - 1];
        if (z) return { t: z.w ? z.w.t : z.l.t + '=' + z.r.t };
        if (s.eq && r.say && !/couldn’t be read/.test(r.say)) return { say: r.say };
      } catch (e) { /* not something it reads */ }
      return VERB.test(t) ? { ask: 1 } : null;
    }
    // a calculation in words, written out but not worked out
    var n = function (x) { return x.replace('£', ''); };
    if ((m = t.match(new RegExp('(?:multiply|times)\\s+' + N + '\\s+(?:by|and|with)\\s+' + N)))) return { t: n(m[1]) + '×' + n(m[2]) };
    if ((m = t.match(new RegExp('divide\\s+' + N + '\\s+by\\s+' + N)))) return { t: n(m[1]) + '÷' + (/\//.test(m[2]) ? '(' + n(m[2]) + ')' : n(m[2])) };
    if ((m = t.match(new RegExp('(?:subtract|take|minus)\\s+' + N + '\\s+(?:away\\s+)?from\\s+' + N)))) return { t: n(m[2]) + '-' + n(m[1]) };
    if ((m = t.match(new RegExp('add\\s+' + N + '\\s+(?:and|to|onto)\\s+' + N)))) return { t: n(m[1]) + '+' + n(m[2]) };
    if ((m = t.match(new RegExp('^(?:find |work out |do |calculate )?' + N + '\\s*(times|multiplied by|divided by|minus|take away|subtract|plus|add)\\s*' + N + '$')))) return { t: n(m[1]) + ({ t: '×', m: '×', d: '÷', p: '+', a: '+' }[/^(minus|take|sub)/.test(m[2]) ? '-' : m[2][0]] || '-') + n(m[3]) };
    if ((m = t.match(/(?:find |work out |take )?(\d+)%\s*of\s*£?(\d*\.?\d+)/))) return { t: m[1] + '/100×' + m[2] };
    if ((m = t.match(/(?:find |work out |take )?(\d+)\/(\d+)\s*of\s*£?(\d*\.?\d+)/))) return { t: m[1] + '/' + m[2] + '×' + m[3] };
    if ((m = t.match(/(?:square root|root)(?: of)?\s+(\d*\.?\d+)/))) return { t: '√' + m[1] };
    if ((m = t.match(/(?:^|\b)square\s+(\d*\.?\d+)/))) return { t: m[1] + '^2' };
    if ((m = t.match(/(?:halve|half of|half)\s+(\d*\.?\d+)/))) return { t: m[1] + '÷2' };
    if ((m = t.match(/double\s+(\d*\.?\d+)/))) return { t: m[1] + '×2' };
    // the same, on what the line above came to
    if ((m = t.match(new RegExp('^(?:now |then |and )?(multiply|times|divide|add|plus|subtract|minus|take away|take)(?: it| that| this| the answer)?(?: by)?\\s+' + N + '$')))) {
      if (!prev) return { say: 'Which number are you starting from?' };
      var b = norm(prev.t); if (/=/.test(b)) b = norm(last(b.split('='))); if (!isFinite(value(K, b))) return { ask: 1 };
      var o = { m: '×', t: '×', d: '÷', a: '+', p: '+', s: '-' }[m[1][0]]; if (/^(minus|take)/.test(m[1])) o = '-';
      return { t: (ops(b) ? '(' + b + ')' : b) + o + n(m[2]) };
    }
    if (prev && /^(now |then |and )?(square root|root|take the (square )?root)( it| that)?$/.test(t)) return { t: '√(' + norm(last(norm(prev.t).split('='))) + ')' };
    return VERB.test(t) ? { ask: 1 } : null;
  }

  // ---------- setting a step out with gaps to fill: □ is a value, ⊞ a term with its sign
  function split(t) {                                              // top-level terms, each with its sign
    var out = [], d = 0, w = ''; t = norm(t).replace(/\s+/g, '');
    for (var i = 0; i < t.length; i++) { var c = t[i]; if (c === '(') d++; if (c === ')') d--; if (!d && i && (c === '+' || c === '-') && !/[×÷*/^(]/.test(t[i - 1])) { out.push(w); w = ''; } w += c; }
    return out.concat(w);
  }
  var poly = function (K, t) { try { return K.Engine.make(norm(t).replace(/²/g, '^2').replace(/³/g, '^3'), null).e.q.map(function (p) { return { k: p[0], n: p[1].n, d: p[1].d }; }); } catch (e) { return null; } };
  var hcf = function (a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; };
  var power = function (k) { return k.replace(/([a-z])\1+/g, function (m, c) { return c + '^' + m.length; }); };
  function factorised(K, t) {
    if (/[()√]/.test(t)) return null;
    var p = poly(K, t); if (!p || p.length < 2 || p.some(function (x) { return x.d !== 1; })) return null;
    var g = p.reduce(function (a, x) { return hcf(a, x.n); }, 0), com = p[0].k.split('').some(function (c) { return p.every(function (x) { return x.k.indexOf(c) >= 0; }); });
    if (g > 1 || com) return '□(□' + p.slice(1).map(function () { return '⊞'; }).join('') + ')';
    var v = (p[0].k.match(/^([a-z])\1$/) || [])[1]; if (!v || p.some(function (x) { return x.k && x.k !== v && x.k !== v + v; })) return null;
    var f = function (k) { return (p.filter(function (x) { return x.k === k; })[0] || { n: 0 }).n; }, a = f(v + v), D = f(v) * f(v) - 4 * a * f(''), r = Math.round(Math.sqrt(Math.max(D, 0)));
    if (D < 0 || r * r !== D) return '';                           // no whole-number brackets
    return a === 1 ? '(' + v + '⊞)(' + v + '⊞)' : '(□' + v + '⊞)(□' + v + '⊞)';
  }
  function expanded(t) {
    var any = false, out = split(t).map(function (x, i) {
      var gs = x.match(/\([^()]*\)(\^2|²)?/g); if (!gs || /[/√]/.test(x)) return x;
      var n = gs.reduce(function (a, g) { var k = split(g.replace(/^\(|\)(\^2|²)?$/g, '')).length; return a * (/(\^2|²)$/.test(g) ? k * k : k); }, 1);
      if (n < 2 || n > 9) return x; any = true; return (i ? '⊞' : '□') + new Array(n).join('⊞');
    });
    return any ? out.join('') : null;
  }
  function collected(K, t) {
    if (/[()√/]/.test(t) || split(t).length < 2) return null; var p = poly(K, t); if (!p || !p.length || split(t).length <= p.length) return null;
    return p.map(function (x, i) { return (i ? '⊞' : '□') + power(x.k); }).join('');
  }
  function gaps(said, cur, s, q, K) {
    var t = norm(said).toLowerCase(), m, f, sides, i, done = false, fs = cur && fractions(cur), n = (t.match(/\d+/) || [])[0];
    if (/substitut|\bput\b|replace|plug/.test(t) && s.given && !s.src) { f = (q.q.match(/`([^`]+)`/) || [])[1]; if (f && Object.keys(s.given).length) return { form: f.replace(/([a-z])/g, function (c) { return c in s.given ? '(□)' : c; }) }; }
    if (!cur) return null;
    if (fs) {
      if (/denominator|\bover \d+|common/.test(t) && !/add|subtract/.test(t) && fs.length > 1 && !fs.some(function (x) { return x.w || /[×÷*]/.test(x.o); })) {
        if (n && fs.some(function (x) { return n % x.d; })) return null;
        return { form: put(fs, function () { return '□/' + (n || '□'); }) };
      }
      if (/improper|top.?heavy/.test(t) && fs.some(function (x) { return x.w; })) return { form: put(fs, function (x) { return x.w ? '□/' + x.d : plain(x); }) };
      if (/flip|upside|invert|reciprocal|turn .*over|keep.*change/.test(t) && fs.length === 2 && fs[1].o === '÷' && !/first/.test(t)) return { form: (fs[0].w ? '(' + plain(fs[0]) + ')' : plain(fs[0])) + '×□/□' };
      if (/(multiply|times).*(tops?|numerators?)|across|multiply (them|it)?$/.test(t) && fs.length === 2 && /[×*]/.test(fs[1].o)) return { form: '□/□' };
      if (/(add|subtract|take|minus|combine)/.test(t) && fs.length === 2 && /[+-]/.test(fs[1].o) && !n && fs[0].d === fs[1].d && !fs[0].w && !fs[1].w) return { form: '□/' + fs[0].d };
      if (fs.length === 1 && fs[0].f && !fs[0].w && /divide|cancel|simplify|reduce|lowest|multiply|times/.test(t) && !(n && /divide|cancel|reduce|simplify/.test(t) && (!+n || fs[0].n % n || fs[0].d % n))) return { form: '□/□' };
      return null;
    }
    if (/^√\d+$/.test(norm(cur)) && /simplify|split|factor|square|break/.test(t)) return { form: '√□×√□' };
    if (/rationali[sz]e|top and (the )?bottom/.test(t) && (m = norm(cur).match(/^([^/]+)\/([^/]+)$/))) return { form: '(' + m[1] + '×□)/(' + m[2] + '×□)' };
    var top = norm(cur).match(/^\(([^()]+)\)\/(\(([^()]+)\)|[^()/]+)$/);
    if (top && /factori[sz]/.test(t)) {
      var A = factorised(K, top[1]), B = top[3] && factorised(K, top[3]), low = /bottom|denominator/.test(t), high = /top|numerator/.test(t);
      if (A && !low) return { form: '(' + A + ')/' + (B && !high ? '(' + B + ')' : top[2]) }; if (B && !high) return { form: '(' + top[1] + ')/(' + B + ')' }; return null;
    }
    sides = norm(cur).split('=');
    if (/formula/.test(t) && sides.length === 2 && norm(sides[1]) === '0') {
      var p = poly(K, sides[0]), v = p && p[0] && (p[0].k.match(/^([a-z])\1$/) || [])[1]; if (!v) return null;
      var c = function (k) { var z = p.filter(function (x) { return x.k === k; })[0]; return z ? z.n / z.d : 0; }, a = c(v + v), b = c(v), k0 = c('');
      return { form: v + '=(-□±√(□^2-4×□×□))/(2×□)', want: [b, b, a, k0, a] };
    }
    if (/complet.*square/.test(t) && (m = poly(K, sides[0])) && m[0] && /^([a-z])\1$/.test(m[0].k)) return { form: (m[0].n === m[0].d ? '' : '□') + '(' + m[0].k[0] + '⊞)^2⊞' + (sides[1] ? '=' + sides[1] : '') };
    if (/factori[sz]|brackets?$/.test(t) && !/expand|multiply|open|out/.test(t)) {
      if (sides.length === 2 && q.k === 'expr') {                  // ax-cx=d-b
        i = factorised(K, sides[0]) ? 0 : factorised(K, sides[1]) ? 1 : -1; if (i < 0) return null; sides[i] = factorised(K, sides[i]); return { form: sides.join('=') };
      }
      if (sides.length === 2 && norm(sides[1]) !== '0' && norm(sides[0]) !== '0') return s.u && q.k === 'num' ? { say: 'What does one side need to be before factorising helps?' } : null;
      i = sides.length === 2 && norm(sides[0]) === '0' ? 1 : 0; f = factorised(K, sides[i]);
      if (f === '') return { say: 'This one doesn’t go into whole-number brackets. What else could you use?' }; if (!f) return null;
      sides[i] = f; return { form: sides.join('=') };
    }
    if (/expand|multiply (it |them )?out|open|brackets/.test(t)) { sides = sides.map(function (x) { var e = expanded(x); if (e) done = true; return e || x; }); if (done) return { form: sides.join('=') }; }
    if (/collect|simplify|like terms|combine|gather/.test(t)) { sides = sides.map(function (x) { var e = collected(K, x); if (e) done = true; return e || x; }); if (done) return { form: sides.join('=') }; }
    return null;
  }
  // the gaps filled in, as one line
  function fill(form, vals) {
    var i = 0; return form.replace(/[□⊞]/g, function (g, at) {
      var v = norm(vals[i++] || ''), before = form[at - 1] || '', after = form[at + 1] || '';
      if (g === '⊞') return /^[-+]/.test(v) ? v : '+' + v;
      if (before === '(' && after === ')') return v;
      if (/,/.test(v) && !/[(\[]/.test(before)) return v;
      return /.[-+]/.test(v) || (/^-/.test(v) && (/[×÷/+\-^√]/.test(before) || after === '^')) || (/[/×÷*+]/.test(v) && /[/×÷√]/.test(before + after)) ? '(' + v + ')' : v;
    }).replace(/(^|[^\d.])1(?=[a-z])/g, '$1');
  }

  // "0.25 × 100 = 25%": a side that is just a percentage is that number of per cent, so the side worked out to 25 equals it
  var asPct = function (a, b, A, B) { var P = /^\s*(-?\d*\.?\d+)\s*%\s*$/; var m = P.exec(B); if (m && !/%/.test(A) && same(a, +m[1])) return true; m = P.exec(A); return !!(m && !/%/.test(B) && same(b, +m[1])); };
  // "1% = 3.5" in "Find 4% of £350": the % stands for that share of the amount in the question, so it is a line of working, not an equation of plain numbers
  function percentOf(q, h, n) {
    if (h.length !== 2 || !/^\d*\.?\d+\s*%$/.test(h[0]) || /%/.test(h[1]) || !n[0]) return false;
    var base = n[1] / n[0], amounts = String(q.q).replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/\d*\.?\d+\s*%/g, ' ').match(/\d*\.?\d+/g) || [];
    return amounts.some(function (a) { return same(+a, base); });
  }

  // 0.4 × 350 in "Find 4% of £350": an amount from the question multiplied or divided by the percentage with its decimal point in the wrong place.
  // Only when the other number is one of the question's own amounts: 0.4 × 35 (0.4 lots of 10%) is right. Returns the percentage and the decimal, or null
  function misplaced(q, raw) {
    if (q.k !== 'num') return null;
    var t = String(q.q).replace(/(\d),(\d{3})(?!\d)/g, '$1$2'), ps = (t.match(/\d*\.?\d+(?=\s*%)/g) || []).map(Number); if (!ps.length) return null;
    var own = (t.replace(/\d*\.?\d+\s*%/g, ' ').match(/\d*\.?\d+/g) || []).map(Number), has = function (a, x) { return a.some(function (y) { return same(x, y); }); };
    var fine = own.concat.apply(own, ps.map(function (p) { return [p / 100, 1 + p / 100, 1 - p / 100]; })), sides = norm(raw).replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/[£\s()]/g, '').split(/=|≈/), found = null;
    sides.forEach(function (side) {
      if (!/^[\d.×*÷^]+$/.test(side)) return;
      var f = side.split(/[×*÷]/).map(function (x) { return x.replace(/\^.*$/, ''); }); if (f.length < 2 || !f.some(function (x) { return has(own, +x); })) return;
      f.forEach(function (x) {
        if (found || !/\./.test(x) || has(fine, +x)) return;
        ps.forEach(function (p) { if (same(+x, p / 1000) || (p < 10 && (same(+x, p / 10) || same(+x, 1 + p / 10) || same(+x, 1 - p / 10)))) found = found || { p: p, d: x }; });
      });
    });
    return found;
  }

  // ---------- what to do with what was typed
  // o.gaps: an instruction may come back as { form } to fill in; o.form and o.vals: what was filled in
  function next(q, lines, typed, K, o) {
    o = o || {};
    var raw = norm(typed), s = setup(q, K), prev = last(lines), checked = lines.filter(function (l) { return l.ok; }), cur = checked.length ? last(checked).t : s.src, said = '';
    if (!raw) return { say: 'Write the next line first.' };
    var g = K.grade(q, raw); if (g.ok) return { done: raw, line: { t: raw, ok: 1 } };
    var words = raw.replace(FUNC, ' ').replace(UNITS, '$1').match(/[a-zA-Z]{2,}/g) || [], wordy = words.length && (VERB.test(raw) || words.some(function (w) { return w.length > 3; }));
    if (o.form && o.form.want) {
      var okay = o.form.want.every(function (w, i) { return same(value(K, o.vals[i]), w); });
      return okay ? { line: { t: raw, said: o.form.said, ok: 1 } } : { wrong: 1, mis: null, why: 'Filled in the formula as “' + raw + '”', t: raw };
    }
    if (o.form) { said = o.form.said; wordy = false; }
    if (wordy && !/=/.test(raw) && o.gaps) { var gp = gaps(typed, cur, s, q, K); if (gp) { if (gp.form) gp.said = norm(typed); return gp; } }
    if (wordy && !/=/.test(raw)) {
      var a = act(typed, cur, prev, s, q, K);
      if (!a) return { say: 'That couldn’t be read. Write the next line, or say what to do, such as “divide 12 by 4”.' };
      if (a.say) return { say: a.say };
      if (a.ask) return { say: 'Good idea. Write the line that gives you.' };
      if (o.gaps && !lettersIn(a.t).length && ops(a.t) && !/=/.test(a.t) && !fractions(cur || '')) return { form: norm(a.t) + '=□', said: raw };
      said = raw; raw = norm(a.t); g = K.grade(q, raw); if (g.ok) return { done: raw, line: { t: raw, said: said, ok: 1 } };
    }
    var line = function (ok, v) { return { line: { t: raw, said: said, ok: ok ? 1 : 0, v: v } }; }, no = function (mis, why) { return { wrong: 1, mis: mis || null, why: why, t: raw }; };
    var known = function (x) { if (!isFinite(x) || q.k !== 'num') return null; var r = K.grade(q, String(+x.toFixed(9))); return r.mis ? r : null; };
    if (cur && squash(raw) === squash(cur) || prev && squash(raw) === squash(prev.t)) return { say: 'That’s the line you’re on. What comes next?' };

    var slip = q.k === 'expr' && g.why && !/fits no known error/.test(g.why) && !K.equiv(raw.replace(/^[a-z]\s*=/i, ''), q.a);   // a mistake this question expects
    if (slip) return no(g.mis, g.why);

    var mp = misplaced(q, raw);
    var mv = mp ? value(K, raw.split(/=|≈/)[0]) : NaN, mk = known(mv);           // 1%, 10% and 50% of an amount are ways in, so those only count when the question lists the mistake
    if (mp && !(q.a.length === 1 && same(mv, q.a[0])) && (mk || !/^(0?\.0?1|0?\.5)0*$/.test(mp.d))) return no(mk && mk.mis, mk ? mk.why : 'Used ' + mp.d + ' for ' + mp.p + '%');

    if (/=|≈/.test(raw)) {
      var h = raw.split(/=|≈/).map(norm).filter(Boolean), end = last(h), L = lettersIn(raw), n;
      var ge = K.grade(q, end);
      if (!L.length) {
        n = h.map(function (x) { return value(K, x); });
        if (h.length < 2 || !n.every(isFinite)) return /\d/.test(raw) ? (ge.ok ? { done: end, line: { t: raw, said: said, ok: 1 } } : line(0)) : { say: 'That couldn’t be read. Check how it is written.' };
        if (!n.every(function (x, i) { return !i || close(n[i - 1], x, h[i - 1], h[i], /≈/.test(raw)) || asPct(n[i - 1], x, h[i - 1], h[i]); }) && !percentOf(q, h, n)) return no(ge.mis, 'The two sides of “' + raw + '” are not equal');
        return ge.ok ? { done: end, line: { t: raw, said: said, ok: 1 } } : (function () { var r = line(s.calc ? same(n[0], s.target) : 0, last(n)), k = !s.calc && !ops(end) && known(last(n)); if (k) { r.mis = k.mis; r.tell = 'That’s worked out. Is it what the question is asking for?'; } return r; })();
      }
      if (q.k === 'expr' && !s.eq) {                               // 3(2x-5)=6x-15
        var id = h.length > 1 && h.every(function (x) { return K.equiv(x, h[0]); });
        if (id) return ge.ok ? { done: end, line: { t: raw, ok: 1 } } : line(s.calc && K.equiv(end, q.a), 0);
        if (ge.ok) return { done: end, line: { t: raw, ok: 1 } };
        return s.calc && h.length > 1 && K.equiv(h[0], q.a) ? no(ge.mis, 'The two sides of “' + raw + '” are not equal') : line(0);
      }
      var tr = holds(q, s, raw, K);
      if (tr === false) return no(ge.mis || g.mis, '“' + raw + '” does not follow');
      if (tr === true) {
        if (q.k === 'num' && !s.pair && q.a.length > 1 && s.u) {   // one solution at a time
          var got = lines.concat([{ t: raw }]).map(function (l) { var m = norm(l.t).match(new RegExp('^' + s.u + '\\s*=\\s*(-?[\\d./]+)$')); return m && m[1]; }).filter(Boolean);
          if (got.length) { if (K.grade(q, got.join(', ')).ok) return { done: got.join(', '), line: { t: raw, said: said, ok: 1 } }; var o1 = line(0); o1.tell = 'That’s one of them. Is there another?'; return o1; }
        }
        return line(1);
      }
      if (ge.ok && !lettersIn(end).length) return { done: end, line: { t: raw, said: said, ok: 1 } };
      var ev = value(K, end); return !lettersIn(end).length && !ops(end) && known(ev) && !lines.length ? no(known(ev).mis, known(ev).why) : line(0, ev);
    }

    if (q.k === 'expr') {
      var pr = sample(lettersIn(raw), 1), rd = value(K, raw, pr);
      if (!isFinite(rd)) return { say: 'That couldn’t be read. Use letters, numbers, + − × ÷, ^ for powers and brackets.' };
      return K.equiv(raw, q.a) ? line(1) : !s.calc && !s.eq && ops(raw) && !g.mis ? line(0) : no(g.mis, g.why);
    }
    var list = K.nums(raw);
    if (list && list.length > 2 && q.a.length === 1) return line(0);          // listing multiples, or values in order
    // 45/5 on the way to a whole number or an amount is a division to do, as 45÷5 is; where the answer is itself a fraction, it is an answer
    var division = /^\d*\.?\d+\/\d*\.?\d+$/.test(raw) && !(q.w && raw in q.w) && !/fraction|probabilit|gradient|simplest|mixed number/i.test(q.q) && q.a.every(function (a) { return same(a, Math.round(a)) || (Math.abs(a) > 1 && same(a * 100, Math.round(a * 100)) && !/`[^`]*\d\/\d[^`]*`/.test(q.q)); });
    var v = value(K, raw), op = ops(raw) > 0 && (division || !/^-?\d+( \d+)?\/\d+$/.test(raw));
    if (lettersIn(raw).length) return isFinite(value(K, raw, sample(lettersIn(raw), 1))) && /\d|[+\-×÷]/.test(raw) ? line(0) : { say: 'That couldn’t be read. Write the next line, or say what to do.' };
    if (!isFinite(v)) return g.unread ? { say: /\d/.test(raw) ? 'That couldn’t be read. Check how it is written.' : 'That couldn’t be read. Write the next line, or say what to do.' } : no(g.mis, g.why);
    var right = s.calc ? same(v, s.target) : q.a.length === 1 && same(v, q.a[0]);
    if (right) return line(1, v);                                             // the right size, not finished yet
    var kn = g.mis ? g : known(v), ask = function (r) { if (kn) { r.tell = 'That’s worked out. Is it what the question is asking for?'; r.mis = kn.mis; } return r; };
    if (prev && isFinite(prev.v) && !op && close(prev.v, v, '', raw)) { raw = '= ' + raw; return ask(line(0, v)); }
    if (op) { if (kn && !s.calc) return line(0, v); if (kn) return no(kn.mis, kn.why); if (s.calc && ((/\//.test(raw) && !division) || ops(raw) >= ops(cur || '')) && squash(cur).indexOf(squash(raw)) < 0) return no(null, 'Wrote “' + raw + '”, which is not equal to the line above'); return line(0, v); }
    return no(g.mis, g.why || 'Wrote ' + raw);
  }

  root.LMLines = { fill: fill, gaps: gaps, next: next, setup: setup, value: value };
  if (typeof module !== 'undefined') module.exports = root.LMLines;
})(typeof window !== 'undefined' ? window : globalThis);
