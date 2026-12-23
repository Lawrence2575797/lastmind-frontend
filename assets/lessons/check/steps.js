/* Says which step of a set-up the student means. They type what to do next in their own words ("work out the change", "12000 - 9000",
   "divide by the original then times 100"); each step's words come from its label and from the maths in it (with the gap values taken out,
   so nothing in them gives an answer away). A set-up is a list of lines, or { m: [lines, lines] } when a question has more than one method. */
(function (root) {
  // words that mean the same thing in a step; the first word of each list is the idea's name
  var IDEAS = [
    ['sub', 'subtract', 'minus', 'take', 'takeaway', 'difference', 'differ', 'change', 'decrease', 'increase', 'loss', 'lose', 'lost', 'profit', 'gain', 'less', 'fewer', 'reduce', 'reduction', 'deduct', 'left', 'remain', 'remaining', '-', '−'],
    ['add', 'add', 'plus', 'sum', 'total', 'altogether', 'together', 'combine', 'combined', '+'],
    ['mul', 'multiply', 'multiplied', 'times', 'product', 'lot', 'triple', 'treble', 'multiplier', 'scale', '×', '*'],
    ['div', 'divide', 'divided', 'division', 'share', 'shared', 'split', 'over', 'per', 'quotient', 'half', 'halve', 'each', 'into', '÷', '/'],
    ['back', 'back', 'before', 'previous', 'zeroth', 'backwards'],
    ['prime', 'prime', 'primes', 'tree', 'decompose', 'decomposition'],
    ['pct', 'percent', 'percentage', '%', 'cent'],
    ['sq', 'square', 'squared', 'pythagoras', 'pythag', 'hypotenuse', '²'],
    ['root', 'root', 'sqrt', 'squareroot', '√'],
    ['cube', 'cube', 'cubed', 'cuberoot', '∛', '³'],
    ['trig', 'sin', 'cos', 'tan', 'sine', 'cosine', 'tangent', 'soh', 'cah', 'toa', 'sohcahtoa', 'trig', 'trigonometry'],
    ['inv', 'inverse', 'arcsin', 'arccos', 'arctan', 'shift'],
    ['solve', 'solve', 'move', 'equation', 'balance', 'both', 'side', 'sides', 'eliminate', 'simultaneous', 'equal', 'equals', 'set'],
    ['rearr', 'rearrange', 'subject', 'isolate', 'make'],
    ['rise', 'rise', 'up', 'vertical', 'height'],
    ['run', 'run', 'across', 'horizontal'],
    ['cts', 'cts'],
    ['prob', 'probability', 'prob', 'chance', 'likelihood'],
    ['disc', 'discriminant', 'disc'],
    ['formula', 'formula'],
    ['dbl', 'double', 'twice', 'doubling', 'doubled'],
    ['surd', 'surd', 'surds'],
    ['sym', 'sym', 'symmetry', 'vertex'],
    ['brk', 'expand', 'factorise', 'factorize', 'factor', 'factorising', 'bracket', 'brackets', 'foil'],
    ['frac', 'denominator', 'numerator', 'common', 'lcm', 'equivalent', 'fraction', 'cancel', 'simplify', 'flip', 'reciprocal', 'third', 'thirds', 'quarter', 'quarters', 'fifth', 'fifths', 'sixth', 'sixths', 'seventh', 'sevenths', 'eighth', 'eighths', 'ninth', 'ninths', 'tenth', 'tenths'],
    ['const', 'k', 'constant', 'proportionality'],
    ['pi', 'pi', 'π', 'circle', 'circumference', 'radius', 'diameter'],
    ['pow', 'power', 'index', 'indices', 'exponent', '^'],
    ['order', 'order', 'arrange', 'sort', 'smallest', 'biggest', 'largest', 'list'],
    ['mean', 'mean', 'average'],
    ['mid', 'midpoint', 'middle', 'median'],
    ['grad', 'gradient', 'slope', 'steep', 'steepness'],
    ['ratio', 'ratio', 'part', 'parts', ':'],
    ['subst', 'substitute', 'sub', 'plug', 'put', 'replace', 'swap'],
    ['answer', 'answer', 'final', 'round', 'rounded', 'rounding', 'approximate', 'approx', 'decimal', 'dp', 'sf', 'significant', 'nearest', 'estimate'],
    ['dots', 'dots'],
    ['col', 'column', 'long', 'grid', 'written', 'bus', 'stop', 'carry'],
    ['improper', 'improper', 'top-heavy', 'heavy', 'mixed', 'whole'],
    ['collect', 'collect', 'like', 'terms', 'simplify', 'tidy', 'gather', 'group', 'evaluate', 'value']
  ];
  var STOP = ' the a an to of i we you it then next first now do does find work out calculate get and so that this is are be by with what step for my on at in its it’s let lets let’s use using just them up which ';
  function stem(w) { return w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '').replace(/iz$/, 'is').replace(/e$/, '') : w; }
  var MAP = {}; IDEAS.forEach(function (l) { l.slice(1).forEach(function (w) { MAP[w] = MAP[stem(w)] = l[0]; }); });
  ['multiplication', 'addition', 'subtraction', 'division'].forEach(function (w, i) { MAP[w] = MAP[stem(w)] = ['mul', 'add', 'sub', 'div'][i]; });
  function words(t) {
    var s = ' ' + String(t).toLowerCase().replace(/square root/g, 'squareroot').replace(/cube root/g, 'cuberoot').replace(/take away/g, 'takeaway').replace(/per ?cent/g, 'percent').replace(/top heavy/g, 'top-heavy').replace(/\bto the (power )?/g, ' power ').replace(/\btake (it |them |a factor |the factor )?(out|outside)\b/g, ' factorise ').replace(/\bdifference of (the )?(two )?squares\b/g, ' dots ').replace(/\b(change|difference|increase|distance) in y\b|\by (change|difference)\b/g, ' rise ').replace(/\b(change|difference|increase|distance) in x\b|\bx (change|difference)\b/g, ' run ').replace(/\bcomplet(e|ing) the square\b/g, ' cts ').replace(/\b(how far|distance|going|goes|go|moves?|moving|units?|squares?) up\b|^\s*((find|work out|now|then|next)\s+)?up\b/g, ' rise ').replace(/\bstrips?\b/g, 'trapezium').replace(/\b(first|1st|second|2nd|third|3rd|fourth|4th|last) (trapezi\w*|one|part|section|bit|area|shape|interval|piece)\b/g, function (x, o, n) { return ' ' + ({ '1st': 'first', '2nd': 'second', '3rd': 'third', '4th': 'fourth' }[o] || o) + 'one ' + (n === 'one' ? '' : n) + ' '; }).replace(/\b(in )?(both|a and b|a ∩ b|a n b|the intersection|intersection|the overlap|overlap)\b(?! sides?)/g, ' inboth ').replace(/\b(in|inside|not in|outside) (set )?a\b/g, ' $1 seta ').replace(/\b(first|1st|left) bracket\b/g, ' brkone ').replace(/\b(second|2nd|right) bracket\b/g, ' brktwo ').replace(/\b\d+ ?(sf|s\.f\.|dp|d\.p\.|significant figures?|sig figs?|decimal places?)\b/g, ' $1 ').replace(/\bmove\b(.*?)\b(over|across|to the other side)\b/g, 'move$1').replace(/\b(minus|negative) ?b over 2 ?a\b|-b ?\/ ?2 ?a/g, ' sym ').replace(/\bb ?(\^ ?2|squared) ?(-|minus) ?4 ?a ?c\b/g, ' disc ')
      .replace(/(\d)([a-z])/g, '$1 $2').replace(/[−–]/g, '−').replace(/([%²³√∛π×÷+−*/^:]|-(?!heavy))/g, ' $1 ').replace(/[^\w%²³√∛π×÷+−*/^:.\- ]+/g, ' ') + ' ';
    var out = [];
    var ws = s.split(/\s+/);
    ws.forEach(function (w, i) { w = w.replace(/^\.+|\.+$/g, ''); if (!w || STOP.indexOf(' ' + w + ' ') >= 0) return; out.push(w === 'x' && (/^[\d.]+$/.test(ws[i - 1] || '') || /^(by|[\d.]+)$/.test(ws[i + 1] || '') || ws[i - 1] === 'times') ? '×' : w); });
    return out;
  }
  // a student's words: the ideas in them, the words themselves and any numbers
  function bag(t) {
    var b = {}; words(t).forEach(function (w) { var s = stem(w), i = MAP[w] || MAP[s]; if (/^[\d.]+$/.test(w)) { b['n:' + Number(w)] = 1; return; } b['w:' + s] = 1; if (i) b['i:' + i] = 1; });
    return b;
  }
  // the operations a piece of maths shows (gaps already blanked to □)
  function ops(t) {
    var o = {}, x = String(t);
    if (/[\d\w)□²] *[-−] *[\d\w(√□]/.test(x)) o.sub = 1;
    if (/\+/.test(x)) o.add = 1;
    if (/×|\d\s*\(|\)\s*\(/.test(x)) o.mul = 1;
    if (/÷|\//.test(x)) o.div = 1;
    if (/\^ *\(?2\b|²/.test(x)) o.sq = 1;
    if (/\^ *\(?3\b|³/.test(x)) o.cube = 1;
    if (/√/.test(x)) o.root = 1;
    if (/\^ *\(?-?(?![23]\b)[\d.]/.test(x)) o.pow = 1;
    if (/∛/.test(x)) o.cube = 1;
    if (o.sq || o.cube) o.pow = 1;                                   // a square or cube is a power too ("do the power first")
    if (/π/.test(x)) o.pi = 1;
    if (/sin|cos|tan/.test(x)) o.trig = 1;
    if (/\^\(?-1\)?/.test(x)) o.inv = 1;
    if (/×\s*100\b|%/.test(x)) o.pct = 1;
    if (/\)\s*\(|\d\s*\([^)]*[a-z]|[a-z]\s*\(/.test(x) && /[a-z]/.test(x)) o.brk = 1;
    if (/(^|[^\d/])\d+ \d+\/\d+/.test(x)) o.improper = 1;
    if (/[=<>≤≥]/.test(x) && /(^|[^a-z])[a-z](?![a-z])/.test(x.replace(/sin|cos|tan/g, ''))) o.solve = 1;
    if (/:/.test(x)) o.ratio = 1;
    if (/[\d\]□]\s*\/\s*[\d\[□]/.test(x) && /×/.test(x)) o.frac = 1;                 // a fraction of something ('7/4 × 28')
    if (/(^|[^a-z])k([^a-z]|$)|(^|[^a-z])k[a-z]/.test(x)) o.const = 1;
    if (/:.*=.*:/.test(x)) o.mul = 1;
    if (/\)\s*\^\s*\d/.test(x) && /[a-z]/.test(x)) o.brk = 1;
    if (/\(\s*[a-z]\s*[+\-−]\s*[\d.]+\s*\)\s*\^\s*2\s*[+\-−]\s*[\d.]/.test(x)) o.cts = 1;   // '(x + 3)^2 - 7'
    if (/b\s*\^\s*2\s*[-−]\s*4\s*ac/.test(x)) o.disc = 1;
    if (/(^|[^\d.])2\s*×|×\s*2(?![\d.])/.test(x)) { o.dbl = 1; o.mul = 1; }
    if (/√\s*\(?\s*[\d□]+\s*\)?\s*=\s*[\d□]+\s*√/.test(x)) o.surd = 1;      // '√20 = 2√5'
    if (/[a-z]\s*=\s*\(.*√/.test(x)) o.formula = 1;                       // 'x = (4 + 2√5)/2'
    if (/^\s*[a-z](\s*\^\s*2)?\s*=[^=]*[a-z]/.test(x.replace(/sin|cos|tan|√/g, ''))) o.rearr = 1;   // a letter on its own on the left, letters on the right                // a bracket squared ('(n + 3)^2')
    if (/^\s*\d+\s*=\s*(\d+(\^\d+)?\s*×\s*)+\d+(\^\d+)?\s*$/.test(x.replace(/[□\s]+/g, function (m) { return /□/.test(m) ? '2' : ' '; }))) o.prime = 1;   // '24 = 2 × 2 × 2 × 3'
    if (/÷.*=.*÷/.test(x)) { o.mul = 1; o.solve = 1; }                  // both numbers scaled ('6 ÷ 0.2 = 60 ÷ 2')                                   // a ratio scaled to another ('2 : 3 = 8 : 12')
    return o;
  }
  var blank = function (t) { return String(t).replace(/\[[^\]]*\]|\{[^}]*\}/g, ' □ '); };
  var full = function (t) { return String(t).replace(/\[([^\]]*)\]|\{([^}]*)\}/g, function (m, a, b) { return ' ' + (a !== undefined ? a : b) + ' '; }); };
  var gapWords = function (t) { var w = []; String(t).replace(/\[([^\]]*)\]|\{([^}]*)\}/g, function (m, a, b) { w.push(a !== undefined ? a : b); }); return w.join(' ').replace(/[\d.]+/g, ' '); };
  function isGrid(t) { return /^#[+\-−×÷]\|/.test(String(t).split(' :: ').pop()); }
  // what each step (one line) is about. A line that carries on the one above ('= …') is about what it did to it: the operations that went away.
  function stepBag(lines, i, last) {
    var b = {}, put = function (k, w) { if (!(b[k] >= w)) b[k] = w; }, t = lines[i], m = t.split(' :: '), lab = m.length > 1 ? m[0] : '', body = m.length > 1 ? m.slice(1).join(' :: ') : t;
    var lb = bag(lab), li = Object.keys(lb).filter(function (k) { return k[0] === 'i'; }).length; for (var k in lb) put(k, k[0] === 'i' ? Math.max(0.5, 1 / li) : 1);
    var g = /^#([+\-−×÷])\|([^|]+)\|([^|]+)$/.exec(body);
    if (g) { put('i:col', 1); put('i:' + ({ '+': 'add', '-': 'sub', '−': 'sub', '×': 'mul', '÷': 'div' })[g[1]], 1); put('n:' + Number(g[2]), 0.5); put('n:' + Number(g[3]), 0.5); }
    else {
      var me = ops(full(body)), prevBody = i > 0 ? lines[i - 1].split(' :: ').pop() : '', before = i > 0 && !isGrid(lines[i - 1]) ? ops(full(prevBody)) : {};
      var lv = function (t) { var x = /^\s*([a-z])\s*=/.exec(full(t)); return x && x[1]; }, sameVar = !lv(body) || !lv(prevBody) || lv(body) === lv(prevBody);
      var carry = i > 0 && !lab && (/^\s*[=≈]/.test(body) || (me.solve && before.solve && sameVar)), INV = { add: 'sub', sub: 'add', mul: 'div', div: 'mul', sq: 'root', root: 'sq' };
      if (carry) {
        var gone = 0;
        for (var o in before) if (!me[o] && o !== 'solve' && o !== 'improper') { put('i:' + o, 1); if (me.solve && INV[o]) put('i:' + INV[o], 1); gone++; }
        if (before.div && me.div && (before.add || before.sub) && (me.add || me.sub)) { put('i:frac', 1); gone++; }
        if (me.solve && /\d[a-z]/.test(full(prevBody)) && /(^|[^\d.\w])[a-z]\s*(=|<|≤|>|≥)/.test(full(body))) { put('i:div', 1); gone++; }
        if (me.solve) put('i:solve', 0.75);
        var nb = bag(full(prevBody)), nn = bag(full(body)); for (k in nb) if (k[0] === 'n' && !nn[k]) put(k, 0.5);
        put('i:collect', 0.75);
        for (o in me) put('i:' + o, gone ? 0.25 : 0.75);
        if (me.brk && before.brk) put('i:brk', 1);              // factorising again ('= 3x(2x + 3)' after '3(2x^2 + 3x)')
      } else { var lets = (full(body).replace(/sin|cos|tan/g, '').match(/[a-z]/gi) || []).filter(function (c, j, a) { return a.indexOf(c) === j; });
        if (i === 0 && lets.length <= 1 && (full(body).match(/\d+/g) || []).length >= 2 && !/[a-z]\s*\^/i.test(full(body))) put('i:subst', 0.75);   // values put into a formula   // a first line of numbers: the values put in
        var fixed = !/\[|\{/.test(body); for (o in me) put('i:' + o, fixed && o !== 'solve' ? 0.5 : 1); if (fixed && me.solve) put('i:solve', 1); }
      var bw = bag(blank(body).replace(/□/g, ' ')); for (k in bw) if (k[0] !== 'i') put(k, k[0] === 'n' ? 0.5 : 0.75);
    }
    if (!g && i > 0) { var seen = {}; lines.slice(0, i).forEach(function (l) { l.replace(/\[([^\]]*)\]/g, function (x, v) { seen[v.trim()] = 1; }); });
      var reuse = false; body.replace(/\[([^\]]*)\]/g, function (x, v) { if (seen[v.trim()] && /^-?[\d.]+$/.test(v.trim())) reuse = true; });
      if (reuse && ops(full(body)).solve) put('i:subst', 1); }
    if (b['i:prime']) { put('w:factor', 1); put('i:brk', 1); }          // a prime factor line is about factors too
    if (i > 0) {
      var sq = function (t) { return full(t).replace(/\s+/g, ''); }, me2 = sq(body), lv0 = /^\s*([a-z])\s*=/.exec(full(body));
      lines.slice(0, i).forEach(function (l) { var bb = l.split(' :: ').pop(), mm = /^\s*([a-z])\s*=(.+)$/.exec(full(bb));
        if (mm && /[a-z]/.test(mm[2]) && me2.indexOf('(' + mm[2].replace(/\s+/g, '') + ')') >= 0) put('i:subst', 1);
        if (mm && lv0 && mm[1] !== lv0[1] && !/[a-z]/.test(mm[2]) && /^\s*[a-z]\s*=\s*[\[\d(-]/.test(body)) put('i:subst', 0.75); });
    }
    if (i > 0) { var lv1 = /^\s*([a-z])\s*=/.exec(full(body)), pb = lines[i - 1].split(' :: ').pop(); if (lv1 && !new RegExp('^\\s*' + lv1[1] + '\\s*=').test(full(pb)) && new RegExp('(^|[^a-z])' + lv1[1] + '([^a-z]|$)').test(full(pb).replace(/sin|cos|tan/g, ''))) put('i:rearr', 1); }   // the letter of the line above made the subject
    if (/^\s*(up|across|rise|run)\b/.test(lab)) put(/^\s*(up|rise)/.test(lab) ? 'i:rise' : 'i:run', 1);
    if (/(^|[^a-z])P\s*[(=]/.test(body)) put('i:prob', 1);                // a probability line
    if (last) put('i:answer', 1);
    return b;
  }
  function score(said, b) { var s = 0; for (var k in said) if (b[k]) s += b[k]; return s; }
  // the methods of a set-up, each as its steps (one line each)
  function plan(f) {
    var ms = Array.isArray(f) ? [f] : (f && f.m) || [];
    return ms.map(function (lines) { return { lines: lines, steps: lines.map(function (t, i) { var m = t.split(' :: '); var lb = m.length > 1 ? bag(m[0]) : {}; String(m[m.length - 1]).replace(/(^|[^a-z])([a-z]{1,2})\(/g, function (x, p, f) { lb['w:' + f] = 1; });
      return { lines: [i], nums: bag(full(t.split(' :: ').pop())), bag: stepBag(lines, i, i === lines.length - 1), lab: lb, grid: isGrid(t) }; }) }; });
  }
  // do their words name what a step does? An idea of the step (divide, share, square…), or a word of its name ('one part') said as something to
  // find. A number they share with it, or its being next, is never enough on its own.
  var ACT = /\b(find|finds|work|calculate|get|do|figure|what'?s|what is|how many|need|use|collect|simplify|combine|group|round|write|list|put|order|count|convert|read|identify|look)\b/i;
  function names(said, s, part) {
    var io = 0, lw = false, k; for (k in said) { if (k[0] === 'i' && k !== 'i:answer' && (k !== 'i:collect' || (s.bag[k] >= 0.75 && /collect|simplif|like terms|tidy|group/i.test(part))) && s.bag[k]) io += s.bag[k]; if (k[0] === 'w' && s.lab[k]) lw = true; }
    var allLab = Object.keys(s.lab).some(function (j) { return j[0] === 'w'; }) && Object.keys(s.lab).every(function (j) { return j[0] !== 'w' || said[j]; });   // every word of its name said
    var ord = Object.keys(said).some(function (j) { return /^w:(first|second|third|fourth|last)on/.test(j) && s.lab[j]; });   // 'the second one': which of several alike
    return io >= 0.5 || (lw && (ACT.test(part) || allLab || ord));
  }
  // words that say what something means rather than what to work out ('for every 4 red there are 7 blue'): kept as a line of their working
  var DOING = ['add', 'sub', 'mul', 'div', 'sq', 'root', 'cube', 'pow', 'trig', 'inv', 'solve', 'brk', 'subst', 'col', 'improper'];
  var TELL = /\b(there (are|is)|there's|means|for every|because|since|is the same as|that's|thats|which is|so that|i know|i think|this is|it is|it's|about|question)\b/i;
  function telling(part, said) {
    if (TELL.test(part)) return true;
    return !DOING.some(function (d) { return said['i:' + d]; });
  }
  // which steps their words open. open: the step numbers already open in method m (m null: none open yet). Several steps at once, joined by 'then'.
  function pick(text, P, m, open) {
    if (!P || !P.length) return { m: m, steps: [] };
    var before = (open || []).slice(), already = false, note = false;
    var parts = String(text).split(/\bthen\b|;|,\s*and\b|\bafter that\b/i).filter(function (x) { return x.trim(); }), out = [], mm = m, opened = (open || []).slice();
    parts.forEach(function (part) {
      var said = bag(part), best = null, bestOld = 0;
      var fallback = function () {
        var meth = P[mm == null ? 0 : mm], ni = -1; meth.steps.forEach(function (s, si) { if (ni < 0 && opened.indexOf(si) < 0) ni = si; });
        if (ni < 0) return false;
        if (ni > 0 && /\b(again|repeat|same again|once more)\b/i.test(part)) { mm = mm == null ? 0 : mm; opened.push(ni); out.push(ni); return true; }
        var isLast = ni === meth.steps.length - 1, carry = /^\s*[=≈]/.test(meth.lines[ni].split(' :: ').pop());
        if (((isLast || carry) && /work|calculat|evaluat|simplif|answer|tidy|comput|do it/i.test(part)) || (isLast && /\b(write|state|give|answer|final|both|together|combine|join|put)\b/i.test(part))) { mm = mm == null ? 0 : mm; opened.push(ni); out.push(ni); return true; }
        return false;
      };
      if (!Object.keys(said).length || (Object.keys(said).length === 1 && said['i:collect']) || /\b(again|repeat)\b/i.test(part)) { if (fallback() || !/\b(again|repeat)\b/i.test(part)) return; }
      if (TELL.test(part) && !/\b(so|then|next|now)\b.*\b(add|subtract|take|minus|times|multiply|divide|share|square|root|expand|factorise|solve|substitute|cube)/i.test(part)) { note = true; return; }
      P.forEach(function (meth, mi) {
        // another method is still open to them while every line they have opened is the same in it ('parts altogether' starts two ways)
        if (mm != null && mi !== mm && !opened.every(function (si) { return meth.lines[si] === P[mm].lines[si]; })) return;
        var nextOpen = -1; meth.steps.forEach(function (s, si) { if (nextOpen < 0 && opened.indexOf(si) < 0) nextOpen = si; });
        meth.steps.forEach(function (s, si) {
          var sc = score(said, s.bag);
          if (opened.indexOf(si) >= 0) { var io = 0; for (var k in said) if (k[0] === 'i' && s.bag[k]) io += s.bag[k]; if (before.indexOf(si) >= 0 && io >= 0.5 && io > bestOld) bestOld = io; return; }
          if (sc < 0.5 || !names(said, s, part)) return; var raw = sc;
          var odd = 0; for (var nk in said) if (nk[0] === 'n' && !s.bag[nk] && !s.nums[nk]) odd++;   // numbers they said that aren't in this step
          sc -= odd * 0.75; sc += si === nextOpen && !odd ? (mm == null ? 1.5 : 0.5) : 0; sc -= si * 0.01 + mi * 0.001;
          if (!best || sc > best.sc) best = { sc: sc, raw: raw, m: mi, s: si };
        });
      });
      if (best && bestOld > best.raw + 0.25) { if (!fallback()) already = true; return; }
      if (best) { mm = best.m; opened.push(best.s); out.push(best.s); } else if (!fallback()) { if (bestOld) already = true; else if (telling(part, said)) note = true; }
    });
    return { m: mm, steps: out, already: already && !out.length, note: note && !out.length && !already };
  }
  // the next step in order, for "Show me the next step"
  function next(P, m, open) { var meth = P[m == null ? 0 : m], i; for (i = 0; i < meth.steps.length; i++) if ((open || []).indexOf(i) < 0) return { m: m == null ? 0 : m, steps: [i] }; return { m: m, steps: [] }; }
  var api = { plan: plan, pick: pick, next: next, bag: bag, score: score };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LMSteps = api;
})(typeof window !== 'undefined' ? window : this);
