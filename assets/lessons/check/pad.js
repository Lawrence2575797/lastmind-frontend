/* Where maths is worked: one input box, and a workspace above it. Used by the lesson checks (check.js) and the starting test (startflow.js).
   LMPad.maths(said): what was said, as a line of maths: 'x squared plus three x equals ten' → 'x^2 + 3x = 10'. Returns { t, lines, send }: lines are whole lines said
   before it ('… so x = 4'), to be written down first; send: they ended with "next line".
   LMPad.html(line): that line drawn for the maths box (powers, fractions, roots).
   LMPad.mic(o): listens (the browser's own speech recognition, no AI service) until stopped. o.text(final), o.heard(so far), o.state(on, why). Returns { stop } or null.
   LMPad.canHear(): whether this browser can listen at all.
   LMPad.notes(wp, list, makeEditor, changed): tap anywhere on the workspace wp to write there with the maths keyboard. list: [{ x (% of width), y (px), h (html) }],
   kept by the caller. These are the student's own notes and are never marked. */
(function (root) {
  // ---------- what was said, as maths
  var ONES = { zero: 0, nought: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  var TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  var BIG = { hundred: 100, thousand: 1000, million: 1e6 };
  var PARTS = { half: 2, halves: 2, third: 3, thirds: 3, quarter: 4, quarters: 4, fourth: 4, fourths: 4, fifth: 5, fifths: 5, sixth: 6, sixths: 6, seventh: 7, sevenths: 7, eighth: 8, eighths: 8, ninth: 9, ninths: 9, tenth: 10, tenths: 10, hundredth: 100, hundredths: 100 };
  var ORD = { second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };

  // 'three hundred and twelve' → '312', 'two point five' → '2.5'; other words are left as they are
  function numbers(words) {
    var out = [], i = 0;
    while (i < words.length) {
      var w = words[i];
      if (!(w in ONES || w in TENS)) { out.push(w); i++; continue; }
      if (!ONES[w] && w in ONES) { out.push('0'); i++; continue; }                 // zero is a number on its own: 0.05 is said 'zero point zero five'
      var total = 0, cur = 0, j = i, any = false;
      while (j < words.length) {
        var x = words[j];
        if (x in ONES) { if (any && cur % 10 && !(cur % 100 === 0)) break; cur += ONES[x]; any = true; j++; continue; }
        if (x in TENS) { if (any && cur % 100) break; cur += TENS[x]; any = true; j++; continue; }
        if (x in BIG && any) { if (BIG[x] === 100) cur *= 100; else { total += cur * BIG[x]; cur = 0; } j++; continue; }
        if (x === 'and' && any && words[j + 1] && (words[j + 1] in ONES || words[j + 1] in TENS) && (total || cur >= 100)) { j++; continue; }
        break;
      }
      out.push(String(total + cur)); i = j;
    }
    return out;
  }

  // ctx: { nums: the numbers in the question and the working so far }, used to put right what speech recognition runs together
  // what was said, as maths, and what was said that is not maths: that is a comment on the line ('# halving both sides'), shown beside it and never marked
  function maths(said, ctx) {
    var m = mathsOnly(said, ctx);
    if (m.said || !m.words && m.t) return m;
    m.note = talk(said, ctx); if (!m.note) return m;
    // what is left of the maths once the words are taken out, when it is only scraps ('of a ='), is not written
    var core = String(m.t).replace(/^[\s=×÷+\/−-]+|[\s=×÷+\/−-]+$/g, '').replace(/\bof\b/g, '').trim();
    if (!/\d/.test(core) && !/[a-z0-9)]\s*=\s*[a-z0-9(]/.test(core)) { m.t = ''; m.lines = (m.lines || []).filter(function (l) { return /\d|=/.test(l); }); }
    return m;
  }
  // the parts said in words: each clause that is not plain maths, as it was said ('because it is even', 'I'm halving both sides')
  function talk(said, ctx) {
    var t = String(said || '').replace(/\b(next|new)[ -]?line\b|\b(enter|write it|send it)\s*$/gi, ' ').replace(/\b(um+|uh+|er+m?|erm|hmm+)\b/gi, ' ');
    var parts = t.split(/[,;]|\.(?=\s|$)|\s(?=(?:because|since|as|so that|which means|that means|then)\b)/i).map(function (c) { return c.trim(); }).filter(Boolean);
    var keep = parts.filter(function (c) { var r = mathsOnly(c, ctx); return !(r.t && !r.words) && /[a-z]{3,}/i.test(c); });
    var n = keep.join(', ').replace(/\s+/g, ' ').replace(/^(so|and|then|ok(ay)?|right)\s+/i, '').trim();
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : '';
  }
  function mathsOnly(said, ctx) {
    var t = ' ' + String(said || '').toLowerCase().replace(/[’']/g, '').replace(/²/g, ' squared ').replace(/³/g, ' cubed ').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/[,?!]/g, ' ').replace(/\.(?=\s|$)/g, ' ') + ' ', send = false;
    // the last words can be "next line": write it
    t = t.replace(/\b(next|new)[ -]?line\b/g, '$1 line').replace(/\s(next line|new line|enter|write it|send it)\s*$/, function () { send = true; return ' '; }).replace(/\b(next|new) line\b/g, ' ¶ ');
    t = t.replace(/(^|[^a-z0-9.])([a-z])([23])(?![\d.])/g, function (m, p, v, n) { return p + v + (n === '2' ? ' squared' : ' cubed'); });   // 'x2' is how x squared is often heard
    t = mended(t).replace(/([a-z])-([a-z])/g, '$1 $2').replace(/\*/g, ' × ').replace(/(\d)\s+x\s+(?=\d)/g, '$1 × ');
    // a working described in words ('write 18 over 72 then multiply it by 100 giving 25') is written as that maths: 18/72 × 100 = 25.
    // Nothing is worked out: only what was said is written, and only maths: words left over are never written on the line
    var keep = /^(mm|cm|km|kg|mg|µm|sin|cos|tan|of)$/, left = [];
    var told = tidy(convert(described(t), false), ctx);
    // a short run of letters next to maths is letters multiplied ('y = kx', 'ab = 6'); any other word is talk, and is not written
    var bits = told.split(/(\b[a-z]{2,}\b)/), sym = /[=×÷+\/−\-()^\d<>≤≥]/;
    for (var bi = 1; bi < bits.length; bi += 2) {
      var w = bits[bi], before = bits[bi - 1].replace(/\s+$/, ''), after = (bits[bi + 1] || '').replace(/^\s+/, '');
      if (keep.test(w)) continue;
      if (w.length <= 3 && !STOP.test(w) && (sym.test(before.slice(-1)) || sym.test(after.charAt(0)))) continue;
      left.push(w); bits[bi] = ' ';
    }
    told = bits.join('').replace(/\s+/g, ' ');
    // something to do to the line above ('divide both sides by 4') with no maths of its own: the words are written, so the line it makes can be worked out
    if (!/=/.test(told) && /\bboth sides\b|\b(expand|factori[sz]e|collect|rearrange|substitute|complete the square)\b/.test(t)) return { t: convert(t.replace(/¶/g, ' '), true), lines: [], words: true, said: true, send: send };
    // letters said apart are written together (k x → kx), and a new statement ('… = 17.5 y = …', '= 2.5 k = …') starts a new line
    for (var jn = 0; jn < 3; jn++) told = told.replace(/(^|[^a-z])([a-z])\s+(?=[a-z]\b(?!\s*=))/g, '$1$2');
    told = told.split(/\s*¶\s*/).map(function (ln) {
      var i0 = ln.indexOf('='); if (i0 < 0) return ln;
      var lhs = ln.slice(0, i0).replace(/sin|cos|tan|mm|cm|km|kg|mg/g, '').match(/[a-z]/g) || [];
      // '… × 7 y = 17.5' or '… = 12 x = 4': the letter on the left starts again, so a new line begins there
      return ln.slice(0, i0 + 1) + ln.slice(i0 + 1).replace(/(\d)\s*([a-z]{1,3})(\s*=)/g, function (m, d, v, eq) { return v.split('').every(function (c) { return lhs.indexOf(c) >= 0; }) ? d + ' ¶ ' + v + eq : m; }).replace(/([\d)a-z])\s+([a-z]{1,3})(\s*=)/g, function (m, d, v, eq, at, all) { return /(sin|cos|tan)$/.test(all.slice(0, at + 1)) ? m : d + ' ¶ ' + v + eq; });
    }).join(' ¶ ');
    // the first piece keeps a sign it starts with ('which equals 25' carries on the line being written: = 25); the caller takes it off (bare) on an empty line
    told = told.split(/\s*¶\s*/).map(chain).join(' ¶ ');
    var ls = told.split(/\s*¶\s*/).map(function (x, i) { x = x.replace(/\s*[=×÷+\/−]\s*$/, '').trim(); return i ? bare(x) : x; }).filter(function (x) { return /\d|(^|[^a-z])[a-z]([^a-z]|$)/.test(x); });
    return { t: ls.pop() || '', lines: ls, words: left.length > 0, send: send };
  }
  var STOP = /^(is|to|it|so|an|as|at|be|by|do|go|if|in|me|my|no|on|or|up|us|we|am|the|and|but|for|you|are|can|now|our|out|get|got|has|had|was|let|put|say|see|use|two|one|six|ten|try|add|all|any|how|its|new|not|off|own|too|way|why|yes|now|then|that|this|than|with|from|gives|equal|will|just|okay|ok|um|uh|er|hmm|times|over|plus|minus)$/;
  var bare = function (t) { return String(t || '').replace(/^\s*[=×÷+\/]\s*/, ''); };
  // a run of equals signs is one working only while it keeps to the same letters ('k = 10/4 = 2.5', '2(x + 3) = 2x + 6');
  // when the letters change ('y = k/x = k/4 = 10', 'k = 40 = 40/x') a new statement has started, and it goes on a new line
  function chain(ln) {
    var ps = ln.split(/\s*=\s*/); if (ps.length < 3) return ln;
    var abc = function (x) { return (x.replace(/sin|cos|tan|mm|cm|km|kg|mg/g, '').match(/[a-z]/g) || []).sort().filter(function (c, i, a) { return a.indexOf(c) === i; }).join(''); };
    var out = [ps[0], ps[1]], lines = [];
    for (var i = 2; i < ps.length; i++) {
      var a = abc(ps[i - 1]), b = abc(ps[i]);
      if (b && a !== b && out.length > 1) { lines.push(out.join(' = ')); out = [ps[i]]; } else out.push(ps[i]);
    }
    lines.push(out.join(' = '));
    return lines.join(' ¶ ');
  }
  // what was said, with the slips of speaking taken out: "to 90, uh, to 1/4" keeps "to 1/4"; "um", "sorry", "I mean" go
  function mended(t) {
    var stop = '(?:uh+|um+|er+m?|erm|sorry|i mean|no wait|wait|actually|hang on|no)';
    for (var k = 0; k < 4; k++) t = t.replace(new RegExp('\\b(to|equals|is|gives|giving|times|over|plus|minus|by|and)\\b(?:\\s+\\S+){1,5}?\\s+' + stop + '\\s+\\1\\b', 'g'), '$1');
    return t.replace(new RegExp('\\b' + stop + '\\b', 'g'), ' ').replace(/\b(\w+) \1\b/g, '$1');
  }
  // after converting: two values said one after another (18/72, 2/8, 1/4) are equal steps; a number that is two of the question's numbers run together
  // (1872 for "18 over 72") is put back as the fraction they were said as
  function tidy(t, ctx) {
    var nums = (ctx && ctx.nums || []).map(String);
    if (nums.length) t = t.replace(/(^|[^\d.\/])(\d{3,})(?![\d.\/])/g, function (m, p, n) {
      if (nums.indexOf(n) >= 0) return m;
      for (var i = 1; i < n.length; i++) { var a = n.slice(0, i), b = n.slice(i); if (b[0] !== '0' && nums.indexOf(a) >= 0 && nums.indexOf(b) >= 0) return p + a + '/' + b; }
      return m;
    });
    return t.replace(/(\d[\d.]*\/\d[\d.]*)\s+(?=\(?\d[\d.]*\/\d)/g, '$1 = ').replace(/(\d[\d.]*\/\d[\d.]*)\s+(?=\d[\d.]*(?![\d\/.]))/g, '$1 = ');
  }
  // of what speech recognition offers, the one that reads most like the working: maths left with no words, numbers from the question
  function best(alts, ctx) {
    var nums = (ctx && ctx.nums || []).map(String), score = function (a) {
      var m = mathsOnly(a, ctx); if (!m.t) return 99;
      var own = (m.t.match(/\d+(\.\d+)?/g) || []).filter(function (n) { return nums.indexOf(n) < 0 && !/^(0|1|2|3|4|5|10|100)$/.test(n); }).length;
      return (m.words ? 3 : 0) + own;
    };
    return alts.slice().sort(function (a, b) { return score(a) - score(b); })[0] || '';
  }
  // the steps of a working, said as things done, turned into the maths they write
  function described(t) {
    var R = [
      [/\b(so|therefore|which means|that means|meaning)\b/g, ' ¶ '],
      [/\b((thats|that is|which is|is|and)\s+)?(my|the)\s+(final\s+)?answer(\s+is)?\b|\bthats it\b/g, ' '],
      [/\b(i would|id|i will|ill|i|we|you|so|first(ly)?|now|okay|ok|um+|uh+|er+m?|and then|then|and|next|after that|lastly|finally)\b/g, ' '],
      [/\bsimplify\b(.+?)\b(to|into|as)\b/g, ' $1 equals '], [/\b(multiply|times)\s+(?!(it|that|this|by)\b)(.+?)\s+by\b/g, ' $3 times '], [/\bdivide\s+(?!(it|that|this|by)\b)(.+?)\s+by\b/g, ' $2 divided by '],
      [/\b(write( down)?|put|start with|take(?! away)|work out|calculate|do)\b/g, ' '],
      [/\bsimplify( (the|that|this) fraction| it| that| this)?( down)?( to| into| as| which is| giving| gives)?\b/g, ' = '],
      [/\b(multiply|times)( (it|that|this|everything|the (fraction|answer|top|result)))?( by)?\b/g, ' times '], [/\bdivide( (it|that|this|the (fraction|answer|result)))?( by)?\b/g, ' divided by '],
      [/\b(add|plus)( on)?\b/g, ' plus '], [/\b(subtract|take away)\b/g, ' minus '], [/\bsquare (it|that|this)\b/g, ' squared '],
      [/\b(giving( you| us)?|which gives( you| us)?|that gives( you| us)?|gives( you| us)?|to get|you get|we get|makes|which (is|makes)|that (is|makes)|which equals|is(?! (less|greater|more|not|equal)))\b/g, ' equals '],
      [/\b(it|that|this|the fraction|the answer|the result)\b/g, ' ']
    ];
    R.forEach(function (r) { t = t.replace(r[0], r[1]); });
    return ' ' + t + ' ';
  }
  function convert(t, doing) {
    var rep = [
      [/\bplus or minus\b/g, ' ± ', 1], [/\b(is )?less than or equal to\b/g, ' ≤ ', 1], [/\b(is )?(greater|more) than or equal to\b/g, ' ≥ ', 1], [/\b(is )?less than\b/g, ' < ', 1], [/\b(is )?(greater|more) than\b/g, ' > ', 1],
      [/\b(is )?equal to\b|\bequals?\b/g, ' = ', 1], [/\b(close|closed|end) (brackets?|parenthesis)\b/g, ' ) ', 1], [/\bopen (brackets?|parenthesis)\b/g, ' ( ', 1],
      [/\ball over\b/g, ' ⟋ ', 1], [/\bsquare root of\b|\bsquare root\b|\broot of\b/g, ' √ ', 1], [/\bsquared\b/g, ' ^ 2 '], [/\bcubed\b/g, ' ^ 3 '],
      [/\b(to the power of|to the power|raised to the power of|raised to the|raised to|to the)\b/g, ' ^ '], [/\bmultiplied by\b|\btimes\b/g, ' × ', 1], [/\bdivided by\b/g, ' / ', 1],
      [/\bover\b/g, ' / ', 1], [/\bplus\b/g, ' + ', 1], [/\bminus\b/g, ' − ', 1], [/\bnegative\b/g, ' ⁻ '], [/\bper ?cent\b/g, ' % '], [/\bdegrees?\b/g, ' ° '], [/\bpi\b|\bpie\b/g, ' π '],
      [/\bex\b/g, ' x '], [/\bwhy\b/g, ' y '], [/\bzed\b/g, ' z '], [/\bpounds?\b/g, ' £ ', 1],
      [/\bcubic centimet(re|er)s?\b/g, ' cm^3 '], [/\bmicro ?met(re|er)s?\b|\bmicrons?\b/g, ' µm '], [/\bmillimet(re|er)s?\b/g, ' mm '], [/\bcentimet(re|er)s?\b/g, ' cm '], [/\bkilomet(re|er)s?\b/g, ' km '], [/\bkilograms?\b/g, ' kg '], [/\bmilligrams?\b/g, ' mg ']
    ];
    rep.forEach(function (r) { if (!(doing && r[2])) t = t.replace(r[0], r[1]); });
    var w = numbers(t.trim().split(/\s+/).filter(Boolean));
    // fractions said in words: a half, three quarters, two fifths
    for (var i = 0; i < w.length; i++) {
      if (!(w[i] in PARTS) || !i) continue;
      if (/^\d+$/.test(w[i - 1])) { w.splice(i - 1, 2, w[i - 1] + '/' + PARTS[w[i]]); i--; } else if (w[i - 1] === 'a') { w.splice(i - 1, 2, '1/' + PARTS[w[i]]); i--; }
    }
    // the power of a number said as an order: to the fourth
    for (i = 1; i < w.length; i++) if (w[i - 1] === '^' && w[i] in ORD) w[i] = String(ORD[w[i]]);
    t = ' ' + w.join(' ') + ' ';
    t = t.replace(/(\d)\s+point\s+((?:\d\s*)+)/g, function (m, a, b) { return a + '.' + b.replace(/\s+/g, '') + ' '; }).replace(/\bpoint\s+((?:\d\s*)+)/g, function (m, b) { return '0.' + b.replace(/\s+/g, '') + ' '; });
    t = t.replace(/\s+/g, ' ').trim();
    // negative three squared is (−3)², as it is said
    t = t.replace(/⁻\s*(\d+(?:\.\d+)?|[a-z])\s*\^/g, '(−$1)^').replace(/⁻\s*/g, '−');
    // powers and roots sit on what is next to them
    t = t.replace(/\s*\^\s*/g, '^').replace(/√\s*(\d+(?:\.\d+)?[a-zπ]?|[a-zπ])/g, '√($1)');
    // all over: what came before (back to an = sign) is the top, what comes next is the bottom
    t = t.split(/\s*=\s*/).map(function (side) {
      var k = side.indexOf('⟋'); if (k < 0) return side;
      var top = side.slice(0, k).trim(), rest = side.slice(k + 1).trim(), m = rest.match(/^(\([^()]*\)|[^\s]+)(.*)$/);
      if (!m) return side.replace('⟋', '/');
      return '(' + top + ')/(' + m[1].replace(/^\((.*)\)$/, '$1') + ')' + m[2];
    }).join(' = ');
    // fractions said with 'over' are written close up: 3/4, x/2
    t = t.replace(/\s*\/\s*/g, '/');
    // 3 x → 3x, 2 ( → 2(, ) ( → )(; a letter on its own next to a number is part of the term
    t = t.replace(/(\d)\s+([a-zπ])(?![a-z])/g, '$1$2').replace(/([\da-z)])\s+\((?=[^)]*\))/g, function (m, a) { return /[a-z]{2}/.test(a) ? m : a + '('; }).replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
    t = t.replace(/(^|[^\w/.)])(\d+\/\d+)(?=[a-zπ(√])/g, '$1($2)');            // three quarters x: the fraction is drawn, then the x
    t = t.replace(/\s*%/g, '%').replace(/\s*°/g, '°').replace(/£\s*/g, '£').replace(/(^|[=(±×÷+−<>≤≥]\s?)−\s+(?=[\da-z(√π])/g, '$1−');
    return t.replace(/(=\s*)+=/g, '=').replace(/\s+/g, ' ').trim();
  }

  // ---------- a line of maths as the maths box draws it: powers raised, fractions one over the other, roots with their bar
  var escH = function (x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  function atoms(s) {
    var out = [], i = 0;
    while (i < s.length) {
      var c = s[i];
      if (c === '(') { var d = 0, j = i; for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')' && !--d) break; } out.push({ k: 'g', s: s.slice(i + 1, j) }); i = j + 1; continue; }
      if (c === '√') { out.push({ k: 'r' }); i++; continue; }
      var m = s.slice(i).match(/^[\w.π]+/); if (m) { out.push({ k: 'w', s: m[0] }); i += m[0].length; continue; }
      out.push({ k: 'o', s: c }); i++;
    }
    return out;
  }
  function html(s) {
    var it = [], root = false;
    atoms(String(s || '')).forEach(function (a) {
      var x = a.k === 'g' ? { h: /^[\w.π^]+\/[\w.π^]+$/.test(a.s) ? html(a.s) : '(' + html(a.s) + ')', bare: html(a.s) } : a.k === 'w' ? { h: escH(a.s), bare: escH(a.s) } : a.k === 'r' ? null : { op: a.s };
      if (a.k === 'r') { root = true; return; }
      if (root && !x.op) { var r = '<span class="root"><span class="root-symbol">√</span><span class="root-radicand">' + x.bare + '</span></span>'; x = { h: r, bare: r }; root = false; }
      it.push(x);
    });
    var fold = function (op, f) { for (var i = 1; i < it.length - 1; i++) if (it[i].op === op && !it[i - 1].op && !it[i + 1].op) { var y = f(it[i - 1], it[i + 1]); it.splice(i - 1, 3, { h: y, bare: y }); i--; } };
    fold('^', function (a, b) { return a.h + '<sup>' + b.bare + '</sup>'; });
    fold('/', function (a, b) { return '<span class="frac"><span class="frac-num">' + a.bare + '</span><span class="frac-den">' + b.bare + '</span></span>'; });
    return it.map(function (x) { return x.op ? escH(x.op) : x.h; }).join('');
  }

  // ---------- listening
  var Rec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  var live = null;
  function canHear() { return !!Rec; }
  function mic(o) {
    if (!Rec) return null;
    if (live) live.stop();
    var r = new Rec(), me = { stop: function () { me.off = true; flush(); try { r.stop(); } catch (e) {} } }, why = '';
    r.lang = 'en-GB'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 3;
    // some browsers never mark what was said as finished: anything left unfinished for a moment is written as it is
    var used = -1, hold = '', holdAt = -1, holdAll = '', timer = 0, ends = false, said = {};
    var safe = function (f, v) { try { return f(v); } catch (err) { if (window.console) console.error('speech', err); } };
    var flush = function () { clearTimeout(timer); timer = 0; if (!hold) return; var t = hold; hold = ''; said[holdAt] = holdAll; if (o.heard) safe(o.heard, ''); safe(o.text, t); };
    r.onresult = function (e) {
      var fin = '', mid = '', top = -1;
      for (var i = Math.max(e.resultIndex, used + 1); i < e.results.length; i++) {
        var x = e.results[i], alts = [];
        for (var j = 0; j < x.length; j++) if (x[j] && x[j].transcript) alts.push(x[j].transcript);
        if (!alts.length) continue;
        // part of this result was already written after a pause: only what came after it is new
        var whole = alts[0];
        if (said[i] !== undefined) { if (whole.indexOf(said[i]) !== 0) continue; alts = [whole.slice(said[i].length)]; if (!alts[0].trim()) { if (x.isFinal) used = i; continue; } }
        if (x.isFinal) { var pk = o.pick ? safe(o.pick, alts) : ''; fin += ' ' + (pk || alts[0]); used = i; ends = true; } else { mid += ' ' + alts[0]; top = i; holdAll = whole; }
      }
      fin = fin.trim(); mid = mid.trim(); clearTimeout(timer); timer = 0; hold = '';
      if (fin) safe(o.text, fin);
      if (o.heard) safe(o.heard, mid);
      if (mid) { hold = mid; holdAt = top; if (!ends) timer = setTimeout(flush, 1800); }
    };
    r.onnomatch = function () { if (o.miss) o.miss(); };
    r.onerror = function (e) { if (e.error === 'no-speech' && o.miss) o.miss(); why = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Allow the microphone for this site to say your working.' : e.error === 'no-speech' ? '' : e.error === 'audio-capture' ? 'No microphone was found.' : ''; };
    // the browser stops listening after a pause: carry on until they press stop
    r.onend = function () { flush(); used = -1; said = {}; if (!me.off && !why) { try { r.start(); return; } catch (e) {} } if (live === me) live = null; if (o.heard) o.heard(''); o.state(false, why); };
    try { r.start(); } catch (e) { return null; }
    live = me; o.state(true, ''); return me;
  }

  // ---------- writing anywhere on the workspace
  function notes(wp, list, makeEditor, changed) {
    var layer = wp.querySelector('.wp-notes'); if (!layer || !makeEditor) return;
    var tall = function () { var b = 0; layer.querySelectorAll('.wp-note').forEach(function (n) { b = Math.max(b, n.offsetTop + n.offsetHeight); }); wp.style.minHeight = b ? b + 40 + 'px' : ''; };
    function put(n, focus) {
      var box = document.createElement('div'); box.className = 'wp-note'; box.style.left = n.x + '%'; box.style.top = n.y + 'px';
      var ed = makeEditor(' ', { hideShortcutHint: true, answer: true }), e = ed.container.querySelector('.math-shortcut-editor');
      e.spellcheck = false; e.setAttribute('autocapitalize', 'off'); e.setAttribute('autocorrect', 'off'); e.setAttribute('aria-label', 'Your own working');
      box.appendChild(ed.container); layer.appendChild(box);
      if (n.h) ed.setHtml(n.h);
      ed.onChange(function () { n.h = ed.getHtml(); tall(); if (changed) changed(); });
      // phone keyboards send no key press for these, only the text: treat it as the key
      var within = false;
      box.addEventListener('beforeinput', function (ev) { if (within || !ev.cancelable || ev.isComposing || ev.inputType !== 'insertText' || !/^[\/^~]$/.test(ev.data || '')) return; ev.preventDefault(); ev.stopPropagation(); if (e.dispatchEvent(new KeyboardEvent('keydown', { key: ev.data, bubbles: true, cancelable: true }))) { within = true; document.execCommand('insertText', false, ev.data); within = false; } }, true);
      e.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') e.blur(); });
      e.addEventListener('blur', function () { setTimeout(function () { if (box.contains(document.activeElement)) return; if (!String(e.textContent || '').replace(/[\u200b\s]/g, '') && !e.querySelector('.frac, sup, .root')) { box.remove(); var k = list.indexOf(n); if (k >= 0) list.splice(k, 1); tall(); if (changed) changed(); } }, 0); });
      if (focus) setTimeout(function () { e.focus(); }, 0);
      return box;
    }
    list.forEach(function (n) { put(n); });
    requestAnimationFrame(tall);
    wp.addEventListener('click', function (ev) {
      if (ev.target.closest('.wp-note, button, a, input, textarea, .wp-line, .wl, .said, .wp-dock, .sf-in, [contenteditable]')) return;
      // the page may be drawn smaller than it is (the test paper is scaled to fit): measure in its own size
      var r = wp.getBoundingClientRect(), k = wp.offsetHeight ? r.height / wp.offsetHeight : 1, x = Math.max(0, Math.min(82, (ev.clientX - r.left - 6) / r.width * 100)), y = Math.max(0, (ev.clientY - r.top) / k - 18);
      var n = { x: Math.round(x * 10) / 10, y: Math.round(y), h: '' }; list.push(n); put(n, true); tall();
    });
  }

  var api = { maths: maths, chain: chain, bare: bare, fresh: function (prev, next) { return /=/.test(prev || '') && /=/.test(next || '') && !/^\s*[=×÷+\/−\-*^)]/.test(next) && !/[=×÷+\/−\-(]\s*$/.test(prev); }, best: best, html: html, mic: mic, canHear: canHear, notes: notes, stop: function () { if (live) live.stop(); } };
  root.LMPad = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
