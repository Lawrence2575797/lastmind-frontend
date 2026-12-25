/* Where maths is worked: one input box, and a workspace above it. Used by the lesson checks (check.js) and the starting test (startflow.js).
   LMPad.maths(said): what was said, as a line of maths: 'x squared plus three x equals ten' → 'x^2 + 3x = 10'. Returns { t, lines, send }: lines are whole lines said
   before it ('… so x = 4'), to be written down first; send: they ended with "next line".
   LMPad.steps, LMPad.hear: a whole working said out loud, as lines with their comments ('three pens cost 3x' → 3x  # Cost of 3 pens). See above steps().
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
    var t = breaks(said).replace(/\b(next|new)[ -]?line\b|\b(enter|write it|send it)\s*$/gi, ' ').replace(/\b(um+|uh+|er+m?|erm|hmm+)\b/gi, ' ');
    var parts = t.split(/[,;]|\.(?=\s|$)|\s(?=(?:because|since|as|so that|which means|that means|then)\b)/i).map(function (c) { return c.trim(); }).filter(Boolean);
    var keep = parts.filter(function (c) { var r = mathsOnly(c, ctx); return !(r.t && !r.words) && /[a-z]{3,}/i.test(c); });
    var n = keep.join(', ').replace(/\s+/g, ' ').replace(/^(so|and|then|ok(ay)?|right)\s+/i, '').trim();
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : '';
  }
  function mathsOnly(said, ctx, ready) {   // ready: its lines and its 'by' have been seen to
    var t = ' ' + breaks(said).toLowerCase().replace(/[’']/g, '').replace(/²/g, ' squared ').replace(/³/g, ' cubed ').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/[,?!]/g, ' ').replace(/\.(?=\s|$)/g, ' ') + ' ', send = false;
    // the last words can be "next line": write it
    t = t.replace(/\b(next|new)[ -]?line\b/g, '$1 line').replace(/\s(next line|new line|enter|write it|send it)\s*$/, function () { send = true; return ' '; }).replace(/\b(next|new) line\b/g, ' ¶ ');
    t = t.replace(/(^|[^a-z0-9.])([a-z])([23])(?![\d.])/g, function (m, p, v, n) { return p + v + (n === '2' ? ' squared' : ' cubed'); });   // 'x2' is how x squared is often heard
    t = mended(closed(t)).replace(/([a-z])-([a-z])/g, '$1 $2').replace(/\*/g, ' × ').replace(/(\d)\s+x\s+(?=\d)/g, '$1 × ');
    if (!ready) t = newLines(byTimes(letters(t)));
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
    // '3x − x = 2x = 8' is one line: the 2x really is the left side
    var same = function (ln, v) { var ps = ln.split('='); return v.length === 1 && [1.7, 2.3].every(function (n) { return near(worth(ps[0], n), worth(ps[1], n)); }); };
    told = told.split(/\s*¶\s*/).map(function (ln) {
      var i0 = ln.indexOf('='); if (i0 < 0) return ln;
      var lhs = ln.slice(0, i0).replace(/sin|cos|tan|mm|cm|km|kg|mg/g, '').match(/[a-z]/g) || [];
      // '… × 7 y = 17.5' or '… = 12 x = 4': the letter on the left starts again, so a new line begins there
      return ln.slice(0, i0 + 1) + ln.slice(i0 + 1).replace(/(\d)\s*([a-z]{1,3})(\s*=)/g, function (m, d, v, eq) { return v.split('').every(function (c) { return lhs.indexOf(c) >= 0; }) && !same(ln, v) ? d + ' ¶ ' + v + eq : m; }).replace(/([\d)a-z])\s+([a-z]{1,3})(\s*=)/g, function (m, d, v, eq, at, all) { return /(sin|cos|tan)$/.test(all.slice(0, at + 1)) ? m : d + ' ¶ ' + v + eq; });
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
      // '3 × 5 = 15 + 2 = 17': the 15 was the answer, and the next line starts from it
      var st = !a && !b && i < ps.length && out.length > 1 && ps[i - 1].match(/^(\d+(?:\.\d+)?)\s*[+−×\/]/);
      if (st && near(worth(out[out.length - 2]), Number(st[1])) && !near(worth(ps[i - 1]), Number(st[1]))) { out[out.length - 1] = st[1]; lines.push(out.join(' = ')); out = [ps[i - 1], ps[i]]; continue; }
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
  var closed = function (t) { return t.replace(/\b(close|closed|end) (brackets?|parenthesis)\b/g, ' ) ').replace(/\bopen (brackets?|parenthesis)\b/g, ' ( '); };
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
  // every way 'new line' is said or heard (some phones write the line break itself)
  var breaks = function (t) { return String(t || '').replace(/\s*[\r\n\u2028\u2029]+\s*/g, ' new line ').replace(/\b(?:(?:and|then|now|go|move|on|onto|down|start|to|a|the)\s+)*(?:new|next|knew|nu)[ -]?(?:line|lines|lime|row|paragraph)\b|\b(?:line break|(?:press|hit) enter)\b/gi, ' new line '); };
  var EQS = /^(equals?|=|is|gives?|giving|makes?)$/, OPS = /^(plus|minus|times|over|divided|multiplied|\+|−|-|×|÷|\/)$/, THEN = /^(then|next|now|so|therefore|hence|finally)$/;
  var numeral = function (w) { return /^[\d.]*\d$/.test(w) || w in ONES || w in TENS || w in BIG; };
  var amount = function (w) { return numeral(w) || /^\d[\d.]*([a-z]|%|°|(mm|cm|km|kg|mg|m|g|s))$/.test(w) || /^(mm|cm|km|kg|mg|m|centimet(re|er)s?|millimet(re|er)s?|met(re|er)s?|squared|cubed|percent|%|pi|π|\))$/.test(w) || /^[a-z]$/.test(w); };
  // '3 by 5', '3 cm by 5 cm' and '3 lots of 5' are 3 × 5; 'divided by', 'increase 80 by 20', 'both sides by 4' keep their by
  function byTimes(t) {
    t = t.replace(/\badd\s+(\S+)\s+(?:and|to)\s+(\S+)/g, function (m, a, b) { return amount(a) && amount(b) && a !== 'a' && b !== 'a' ? a + ' plus ' + b : m; });
    var w = t.replace(/(\d)x(?=\d)/g, '$1 times ').replace(/\blots? of\b/g, 'lotsof').trim().split(/\s+/), held = false;
    w.forEach(function (x, i) {
      if (/^(divid|multipl|increas|decreas|reduc|enlarg|rais|scal|go(es|ing)?$|went$|up$|down$|sides?$|everything$|through$|chang|simplif|cancel)/.test(x)) held = true;
      else if (EQS.test(x) || /^[|¶]$/.test(x)) held = false;
      var a = w[i - 1] || '', b = w[i + 1] || '';
      if (x === 'lotsof') { w[i] = amount(a) && (amount(b) || b === '(') ? 'times' : 'lots of'; return; }
      if (!/^(by|buy|bye)$/.test(x)) return;
      if (/^(times|multiplied|divided)$/.test(a)) return;
      if (!held && amount(a) && (amount(b) || /^(\(|half|root|square|negative|minus|\d.*)$/.test(b))) w[i] = 'times'; else held = false;
    });
    return ' ' + w.join(' ') + ' ';
  }
  // 'm a' and 'i r' in a formula are letters, not the words 'a' and 'I'
  var letters = function (t) { return t.replace(/(\s(?:equals|=|is)\s+)([a-z])\s+a(?=\s*(?:$|[|¶]|\s(?:[a-z]\s+)?(?:equals|=|is|so|then|next)\s))/g, '$1$2a').replace(/(\s(?:equals|=|is|over)\s+)i\s+([rtv])(?=\s)/g, '$1i$2'); };
  // Statements said one after another with no pause and no 'new line' ('2x plus 3 equals 11 2x equals 8 x equals 4'): two values side by side with nothing between them,
  // once the line has its equals sign and another is on its way, is where the next line begins.
  function newLines(t) {
    var w = t.trim().split(/\s+/), out = [], eq = false, d = 0, from = 0, i;
    var ahead = function (k) { for (; k < w.length; k++) { if (EQS.test(w[k])) return true; if (!(amount(w[k]) || OPS.test(w[k]) || w[k] in PARTS || /^[(]$|\d|^(by|the|to|power|of|root|square|brackets?|point|negative|all)$/.test(w[k]))) return false; } return false; };
    for (i = 0; i < w.length; i++) {
      var x = w[i], p = out.length - 1, linked = '';
      if (/^[|¶]$|^§/.test(x)) { out.push(x); eq = false; d = 0; from = out.length; continue; }
      if (EQS.test(x)) { out.push(x); eq = true; d = 0; continue; }
      while (p >= from && (THEN.test(out[p]) || /^(and|or)$/.test(out[p]))) { linked = THEN.test(out[p]) ? 'then' : linked || 'and'; p--; }
      var a = p >= from ? out[p] : '', nx = w[i + 1] || '', cut = false;
      if (eq && !d && a && (amount(a) || a in PARTS)) {
        var side = out.slice(from, p + 1), k = side.length - 1; while (k >= 0 && !EQS.test(side[k])) k--;
        var k0 = side.findIndex(function (z) { return EQS.test(z); }), left = side.slice(0, k0).join(' ').replace(/\b[a-z]{2,}\b/g, ' '), rhs = side.slice(k + 1), one = rhs.length === 1 && numeral(a);
        var letter = /^[a-z]$/.test(x), goes = ahead(i + 1), spelt = rhs.indexOf('point') >= 0 && rhs.slice(rhs.indexOf('point') + 1).every(numeral);
        if (numeral(x) || /^\d[\d.]*[a-z]$|^\d[\d.]*(%|°)$/.test(x)) {
          // 'twenty five' and '3 hundred and 5' are one number, '0 point 0 5' has its digits said apart, and 'x 2' is a power misheard
          var two = !numeral(a) || !numeral(x) || numbers([a].concat(linked === 'and' ? ['and'] : [], [x])).length > 1;
          if (x in BIG) two = false;
          cut = two && !(spelt && numeral(x) && !goes) && !(/^[a-z]$/.test(a) && !goes) && (goes || numeral(a) && OPS.test(nx) && numeral(x) && !linked);
        } else if (letter && !(x === 'a' && !EQS.test(nx) && !OPS.test(nx))) {
          if (EQS.test(nx)) cut = numeral(a) || !!linked || left.indexOf(x) >= 0;               // '… = m a f = …' starts again at the f of 'f = m a', not at the a
          else cut = goes && (!!linked || a === '0' || a === 'zero' || one && left.indexOf(x) >= 0 && (OPS.test(nx) || /^(squared|cubed)$/.test(nx)));
        } else if (x === '(') cut = goes && (a === '0' || a === 'zero' || linked === 'then');
      }
      // 'speed equals distance over time speed equals …': the same word starts again
      if (!cut && eq && !d && /^[a-z]{3,}$/.test(x) && x === out[from] && EQS.test(nx)) cut = true;
      if (x === '(') d++; else if (x === ')') d = Math.max(0, d - 1);
      if (cut) { out.splice(p + 1); out.push('¶'); from = out.length; eq = false; d = x === '(' ? 1 : 0; }
      out.push(x);
    }
    return ' ' + out.join(' ') + ' ';
  }
  // the value of a sum with no letters left in it, or NaN: only used to see where one line ends and the next begins ('3 × 5 = 15 + 2 = 17')
  function worth(s, x) {
    s = String(s).replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/(\d|\))\s*(?=[a-z(])/g, '$1*').replace(/[a-z]/g, x === undefined ? '?' : '(' + x + ')').replace(/\^/g, '**').trim();
    if (!s || !/^[\d.\s()*\/+\-]+$/.test(s) || /\/\s*\/|\/\s*\*|\*{3}|\d\s+\d/.test(s)) return NaN;
    try { var v = Function('return (' + s + ')')(); return typeof v === 'number' ? v : NaN; } catch (e) { return NaN; }
  }
  var near = function (a, b) { return Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a)); };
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
  // brackets said without 'open' or 'close': 'two brackets x plus five gives' is 2(x + 5) =. One left open is closed where the side ends
  function bracketed(t) {
    if (!/\bbrackets?\b|[()]/.test(t)) return t;
    var w = t.replace(/([()=])/g, ' $1 ').trim().split(/\s+/), out = [], d = 0, ends = /^(=|¶|≤|≥|<|>)$/;
    w.forEach(function (x, i) {
      var nx = w[i + 1] || '', op = /^([+−×÷\/^=⟋)]|squared|cubed|¶|)$/;
      if (/^brackets?$/.test(x)) { if (!d) { out.push('('); d++; } else if (op.test(nx)) { out.push(')'); d--; } else out.push(')', '('); return; }
      if (x === '(') d++; else if (x === ')') { if (!d) return; d--; }
      if (ends.test(x)) { while (d) { out.push(')'); d--; } }
      out.push(x);
    });
    while (d) { out.push(')'); d--; }
    return ' ' + out.join(' ') + ' ';
  }
  function convert(t, doing) {
    var rep = [
      [/\bplus\s+or\s+minus\b/g, ' ± ', 1], [/\b(is )?less than or equal to\b/g, ' ≤ ', 1], [/\b(is )?(greater|more) than or equal to\b/g, ' ≥ ', 1], [/\b(is )?less than\b/g, ' < ', 1], [/\b(is )?(greater|more) than\b/g, ' > ', 1],
      [/\b(is )?equal to\b|\bequals?\b/g, ' = ', 1], [/\b(close|closed|end) (brackets?|parenthesis)\b/g, ' ) ', 1], [/\bopen (brackets?|parenthesis)\b/g, ' ( ', 1],
      [/\ball over\b/g, ' ⟋ ', 1], [/\bsquare root of\b|\bsquare root\b|\broot of\b|\broot\b(?=\s*[\da-z(])/g, ' √ ', 1], [/\bsquared\b/g, ' ^ 2 '], [/\bcubed\b/g, ' ^ 3 '],
      [/\b(to the power of|to the power|raised to the power of|raised to the|raised to|to the)\b/g, ' ^ '], [/\bmultiplied by\b|\btimes\b/g, ' × ', 1], [/\bdivided by\b/g, ' / ', 1],
      [/\bover\b/g, ' / ', 1], [/\bplus\b/g, ' + ', 1], [/\bminus\b/g, ' − ', 1], [/\bnegative\b/g, ' ⁻ '], [/\bper ?cent\b/g, ' % '], [/\bdegrees?\b/g, ' ° '], [/\bpi\b|\bpie\b/g, ' π '],
      [/\bex\b/g, ' x '], [/\bwhy\b/g, ' y '], [/\bzed\b/g, ' z '], [/\bpounds?\b/g, ' £ ', 1],
      [/\bcubic centimet(re|er)s?\b/g, ' cm^3 '], [/\bmicro ?met(re|er)s?\b|\bmicrons?\b/g, ' µm '], [/\bmillimet(re|er)s?\b/g, ' mm '], [/\bcentimet(re|er)s?\b/g, ' cm '], [/\bkilomet(re|er)s?\b/g, ' km '], [/\bkilograms?\b/g, ' kg '], [/\bmilligrams?\b/g, ' mg ']
    ];
    rep.forEach(function (r) { if (!(doing && r[2])) t = t.replace(r[0], r[1]); });
    t = bracketed(t); var w = numbers(t.trim().split(/\s+/).filter(Boolean));
    // fractions said in words: a half, three quarters, two fifths
    for (var i = 0; i < w.length; i++) {
      if (!(w[i] in PARTS)) continue;
      if (w[i] === 'half' && !(i && (w[i - 1] === 'a' || /^\d+$/.test(w[i - 1])))) { w[i] = '1/2'; continue; } if (!i) continue;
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

  // ---------- working said out loud, as lines with their comments
  /* 'three pens cost 3x and two rulers cost two brackets x plus five' → 3x  # Cost of 3 pens, then 2(x + 5)  # Cost of 2 rulers.
     Words before some maths describe it and start a new line; 'because …', 'which is the …' belong to the line before. Nothing is worked out and no maths is added.
     steps(said, ctx) → { items: [{ t, c, fresh, raw }], send }: the last item is the line still being said (t is '' when only its comment has been). '|' in said is a pause. */
  var GER = { expand: 'expanding', factorise: 'factorising', factorize: 'factorising', factorizing: 'factorising', sum: 'summing', collect: 'collecting', substitute: 'substituting', sub: 'substituting', subbing: 'substituting', cancel: 'cancelling', canceling: 'cancelling', rearrange: 'rearranging', round: 'rounding', convert: 'converting', solve: 'solving', use: 'using', find: 'finding', halve: 'halving', double: 'doubling' };
  var ACT = /^(expanding|factorising|summing|collecting|substituting|cancelling|rearranging|rounding|converting|solving|using|finding|halving|doubling|simplifying|adding|subtracting|taking|multiplying|dividing|squaring|rooting|combining|changing|finding|working|putting|splitting|completing)$/;
  var BASE = { adding: 'add', subtracting: 'subtract', multiplying: 'multiply', dividing: 'divide' }, SUM = /^(adding|summing|collecting|combining|putting)\b/i;
  var SIGN = /^([=+\-−×÷*\/^√%°π£()<>≤≥±]+|plus|minus|times|over|equals?|divided|multiplied|squared|cubed|power|raised|negative|root|square|brackets?|parenthesis|open|close|closed|percent|point|degrees?|pi|pie)$/;
  var UNIT = /^(pence|pennies|pounds?|cm|mm|km|kg|mg|m|centimet(re|er)s?|millimet(re|er)s?|kilomet(re|er)s?|met(re|er)s?|grams?|kilograms?|hours?|hrs?|minutes?|mins?|litres?|sin|cos|tan)$/;
  var SMALL = /^(and|then|so|therefore|now|next|the|a|an|my|it|this|that|thats|is|are|be|gives?|giving|get|to|of|by|into|from|as|which|means|we|you|i|id|ill|im|makes?|write|put|down|do|work|out|take|away|calculate|multiply|divide|add|subtract|simplify|answer|result|fraction|first|firstly|finally|lastly|final|after|let|where|or|on|start|with|us|in)$/;
  var LINK = /^(is|are|equals?|=|gives?|giving|makes?|get|be)$/, NUM = /^\d+(\.\d+)?$/;
  var isNum = function (w) { return NUM.test(w) || w in ONES || w in TENS || w in BIG; };
  var FORMULA = /^(ma|mg|mgh|ir|iv|vi|vt|qv|mx|kx|ax|bx|xy|ab|bc|ac|lw|bh)$/;                                // letters multiplied, never words: f = ma, v = ir, y = mx + c
  function kind(w, nx) {
    if (w === '|' || w === '¶') return w; if (/^§/.test(w)) return 'N';
    if (w === 'all' && /^(over|squared)$/.test(nx) || /^(less|greater|more)$/.test(w) && /^(than|or)$/.test(nx) || w === 'than') return 'M';
    if (w === 'power' && !/^(of|\d.*|[b-hj-z])$/.test(nx || '') && !((nx || '') in ONES)) return 'W';          // power in watts, not a power of a number
    if (isNum(w) || SIGN.test(w) || UNIT.test(w) || FORMULA.test(w) || w in PARTS || /\d/.test(w) || /[=+×÷\/^√()]/.test(w) || /^[b-hj-zπ]$/.test(w) || /^(ex|zed)$/.test(w)) return 'M';
    if (w === 'a' && (SIGN.test(nx || '') || (nx || '') in PARTS)) return 'M';
    return SMALL.test(w) ? 'S' : 'W';
  }
  // what is said about a line, as a short comment
  function comment(words, m) {
    var t = numbers(words.filter(function (w) { return w !== '|'; }).map(function (w) { return w === 'one' ? 'ONE' : w; })).join(' ').replace(/ONE/g, 'one');
    t = t.replace(/^((and|so|then|now|next|therefore|okay|for|if|the|we|have|that|this|which|is|are|there|thats|im|i|its|was|being|well|with|get|to|by|firstly|finally|lastly|first(?= (?:we|i|im|\w+ing)\b))\s+)+(?=\S)/, function (x) { return /\bfor the $/.test(x) ? 'for the ' : /\bby $/.test(x) && !/ing\b/.test(t.slice(x.length).split(' ')[0]) ? 'by ' : ''; });
    t = t.replace(/(\s+(is|are|be|takes?|gets|has|will|would|and|so|then|the|a|which|that|gives?|equals?|to|we|i|get))+$/, '').replace(/(\d)\s+([a-z])(?![a-z])/g, '$1$2').replace(/\s+plus\s+/g, ' + ').replace(/\s+minus\s+/g, ' − ').replace(/\s+equals\s+/g, ' = ').replace(/\s+times\s+/g, ' × ').replace(/\s+(divided by|over)\s+/g, ' ÷ ');
    var k = t.match(/^(.*?)\s*\b(?:would |will |all |each )?costs?$/); if (k && !/^cost\b/.test(t)) t = !k[1] ? 'cost' : /^(the )?(total|whole|overall|new|old|final)$/.test(k[1]) ? k[1] + ' cost' : 'cost of ' + k[1];
    // adding up terms with letters in them is collecting like terms
    if (SUM.test(t) && /[a-z]/.test(String(m || '').replace(/sin|cos|tan|[ckm]?m\b|kg|mg/g, '')) && /[+−\-]/.test(m)) t = 'collecting like terms';
    t = t.replace(/^(summing|adding)( (those|these|them|both|the))?( two| 2| three| 3)?( together| up)?$/, 'adding them together').trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
  }
  function steps(said, ctx) {
    var t = ' ' + breaks(said).toLowerCase().replace(/[’']/g, '').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/[,;?!:]|\.(?=\s|$)/g, ' | ').replace(/²/g, ' squared ').replace(/³/g, ' cubed ').replace(/([a-z])-([a-z])/g, '$1 $2').replace(/([=+×÷*()])/g, ' $1 ').replace(/\s[-−–](?=\s)/g, ' minus ') + ' ', send = false, notes = [];
    t = t.replace(/\b(next|new)[ -]?line\b/g, ' ¶ ').replace(/\s(enter|write it|send it)[\s|]*$/, ' ¶ ').replace(/\b(okay|ok|you know|i (think|reckon|guess|mean i think)( that)?|i (may|might|would|will|can|could) say|(id|ill|lets) (say|see)|basically|obviously|alright|well|please)\b/g, ' ').replace(/\btheres\b|\bthere (are|is|were)\b/g, ' ').replace(/\bits\b/g, 'is');
    t = t.replace(/\b(and |so )*(thats|that is|which is) (my|the) (final )?answer\b|\b(so |and )*(my|the) (final )?answer is\b|\bthats it\b/g, ' ');
    t = mended(closed(t).replace(/\s+/g, ' ')).replace(/\b(to|too) (?=brackets?\b)/g, 'two ').replace(/\bfor (?=brackets?\b)/g, 'four ').replace(/\s+/g, ' ');
    t = t.replace(/\b[a-z]+\b/g, function (w) { return GER.hasOwnProperty(w) && w !== 'double' ? GER[w] : w; }).replace(/\bfactorizing\b/g, 'factorising');
    var keep = function (w, back) { notes.push({ w: w.trim().split(/\s+/), back: back }); return ' §' + (notes.length - 1) + ' '; };
    // done to both sides: '(I'm) dividing both sides by 2', 'subtract 5 from both sides'
    t = t.replace(/\b(?:(?:im|by|we|i) )?(add|adding|subtract|subtracting|take|taking|minus|minusing|multiply|multiplying|times|timesing|divide|dividing|halving|doubling|square rooting|square|squaring|rooting)((?: (?!(?:=|equals|gives|§\d+|¶)(?: |$))\S+){0,5}?) (both sides|each side|everything|through)(?: by (negative |minus )?(\S+))?(?= )/g, function (m, v, mid, sides, neg, n) {
      var V = { add: 'adding', subtract: 'subtracting', take: 'taking', minus: 'subtracting', minusing: 'subtracting', multiply: 'multiplying', times: 'multiplying', timesing: 'multiplying', divide: 'dividing', square: 'squaring' }[v] || v;
      return keep(V + mid + ' ' + sides + (n ? ' by ' + (neg ? '−' : '') + n : ''));
    });
    // 'dividing by 2 gives x = 4': the result is a new line
    t = t.replace(/\b(dividing|multiplying) by (\S+) (?:gives|giving|makes|gets|so|we get|you get|to get) (?=(?:\S+ ){1,3}(?:=|equals|is) )/g, function (m, v, n) { return keep(v + ' by ' + n); });
    t = t.replace(/\bsubstituting ((?:(?!¶)\S+ ){1,8}?)(?:gives|giving|we get|you get|to get) /g, function (m, a) { return keep('substituting ' + a.replace(/\b(\S+) (?:equals|=|is) (\S+)/g, '$1 = $2')); });
    // 'substituting x equals 2 and y equals 9' on its own, and 'when x is 3 …', say what the next line uses
    t = t.replace(/\bsubstituting (\S+ (?:equals|=|is) \S+(?: and \S+ (?:equals|=|is) \S+)*|\S+ (?:for|in for|into) \S+) (?=[|¶]|$)/g, function (m, a) { return keep('substituting ' + a.replace(/ (?:equals|=|is) /g, ' = ')); });
    t = t.replace(/\b(when|if) ([a-z]) (?:equals|=|is) (minus |negative )?(\S+) /g, function (m, a, v, neg, n) { return keep(a + ' ' + v + ' = ' + (neg ? '−' : '') + n); });
    t = t.replace(/\b(?:because|since|seeing as) ((?:(?!so |then |therefore |which means |that means |[|¶§])\S+ )+)/g, function (m, a) { return keep(a, true); });
    // a pause in the middle of a sum ('3 by' … '5', '2x equals' … '8') is not the end of anything
    t = t.replace(/\|\s*(?=(by|buy)\s)/g, ' ').replace(/(\s(?:by|buy|equals|=|times|plus|minus|over|\+|×|÷))(?:\s*\|)+(?=\s*\S)/g, '$1 ').replace(/\s+/g, ' ');
    t = newLines(byTimes(letters(t)));
    var w = t.trim().split(/\s+/).filter(Boolean), ks = w.map(function (x, i) { return kind(x, w[i + 1]); });
    var on = function (i) { while (w[i] === '|') i++; return i; }, noun = function (i) { i = on(i); return ks[i] === 'W' && !ACT.test(w[i]) && !/^(for|because|costs?|at|each|please)$/.test(w[i]); };
    var EQ = /^(equals?|=|is|gives?|giving|makes?)$/, owned = function (i) { return LINK.test(w[i - 1] || '') || OPER.test(w[i - 1] || ''); }, edge = function (i) { return i >= w.length || /^([|¶]|so|and|then|which|therefore)$/.test(w[i]); };
    var OPER = /^(plus|minus|times|over|equals?|=|\+|×|÷|\/|by|divided|multiplied|negative|power)$/, open_ = function () { var d = 0; cur.raw.forEach(function (z, n) { if (z === '(' || !d && /^brackets?$/.test(z)) d++; else if (z === ')' || d && /^brackets?$/.test(z) && SIGN.test(cur.raw[n + 1] || '=')) d--; }); return d > 0; };
    var items = [], cur = { raw: [], c: [], b: [], fresh: false }, some = function () { return cur.raw.some(function (x) { return kind(x) === 'M'; }); };
    var end = function (fresh) { if (some()) { items.push(cur); cur = { raw: [], c: [], b: [], fresh: fresh }; } else { cur.raw = []; cur.fresh = cur.fresh || fresh; } };
    for (var i = 0; i < w.length;) {
      if (w[i] === '¶') { if (on(i + 1) >= w.length) send = true; end(true); i++; continue; }
      if (ks[i] === 'N') { var nt = notes[Number(w[i].slice(1))]; if (!(nt.back && some())) end(true); if (nt.back && some()) cur.b.push(nt.w); else cur.c.push(nt.w); i++; if (LINK.test(w[on(i)] || '') && !nt.back) i = on(i) + 1; continue; }
      // after a pause, a number straight after a finished value begins a new line: '… is 24' … '24 minus 15 is 9'
      if (w[i] === '|') { var la = cur.raw[cur.raw.length - 1] || '', nn = w[on(i)] || ''; if ((/^\d/.test(nn) || nn in ONES || nn in TENS) && !(la in TENS) && /^(\d.*|[b-hj-z]|squared|cubed|\))$|^\w*(teen|one|two|three|four|five|six|seven|eight|nine|ten)$/.test(la) && !open_()) end(true); }
      // after a pause, a whole new statement begins a new line; 'times 100 is 85' after '… = 0.85' starts from the 0.85, so no line says two different things are equal
      if (w[i] === '|' && cur.raw.some(function (z) { return EQ.test(z); }) && !open_()) {
        var a0 = on(i), z0 = a0; while (z0 < w.length && !/^[|¶]$/.test(w[z0]) && ks[z0] !== 'N' && ks[z0] !== 'W') z0++;
        var says = w.slice(a0 + 1, z0).some(function (z) { return EQ.test(z) || z === 'get'; }), lt = cur.raw.filter(function (z) { return z !== '|'; }), lv = lt[lt.length - 1];
        while (/^(so|and|then|now|therefore)$/.test(w[a0] || '')) a0++;
        if (says && !EQ.test(w[a0]) && !/^(which|giving|gives|that|to|get)$/.test(w[a0])) {
          if (/^(plus|minus|times|over|divided|multiplied|multiply|divide|add|subtract|\+|×|÷|\/)$/.test(w[a0])) { if (/^\d+(\.\d+)?$/.test(lv) && EQ.test(lt[lt.length - 2] || '')) { end(true); cur.raw.push(lv); i = a0; } }
          else end(true);
        }
      }
      // the unit after an answer ('= 3 parts', 'is 180 seconds') is not written
      if (ks[i] === 'W' && i > 1 && isNum(w[i - 1]) && owned(i - 1) && edge(i + 1) && noun(i)) { i++; continue; }
      // '3 minutes is 180': the first is what the 180 stands for
      if (isNum(w[i]) && UNIT.test(w[i + 1] || '') && LINK.test(w[i + 2] || '') && isNum(w[i + 3] || '') && !owned(i)) { end(true); cur.c.push([w[i], w[i + 1]]); i += 3; continue; }
      var many_ = isNum(w[i]) && !(owned(i) && (w[i + 1] === '|' || edge(i + 2))) && noun(i + 1) && !OPER.test(cur.raw.filter(function (z) { return z !== '|'; }).pop() || '');                              // '3 pens': the number belongs to the words
      if (ks[i] !== 'W' && !many_) { cur.raw.push(w[i]); i++; continue; }
      // a run of words: how far it goes, and whether maths follows it
      var act = ACT.test(w[i]), j = i + 1, run = [w[i]];
      if (act && ks[on(j)] === 'M' && !(isNum(w[on(j)]) && noun(on(j) + 1))) {
        // 'expanding 2(x + 5) gives …': the verb is the comment, the rest is the maths
        end(true); cur.c.push([w[i]]); i = on(j);
        if (BASE[w[j - 1]] || w[j - 1] === 'summing') {
          var stop = i; while (stop < w.length && !/^(gives?|giving|makes?|equals?|=|is|are|get|¶)$/.test(w[stop]) && ks[stop] !== 'N') stop++;
          var part = w.slice(i, stop), v = w[j - 1], cut;
          if (v === 'adding' || v === 'summing') { part = part.map(function (x) { return /^(and|to)$/.test(x) ? 'plus' : x; }); cur.raw = part; i = stop; }
          else if (v === 'subtracting' && (cut = part.indexOf('from')) > 0) { cur.raw = part.slice(cut + 1).concat('minus', part.slice(0, cut)); i = stop; }
          else if (v !== 'subtracting') cur.raw.push(BASE[v]);
        }
        continue;
      }
      while (j < w.length) {
        var x = w[j], k = ks[j];
        if (x === '¶' || k === 'N') break;
        if (k === '|') { j++; continue; }
        if (k === 'W') { if (ACT.test(x)) break; run.push(x); j++; continue; }
        // 'energy equals power times time' is said in words all through
        if (/^(equals?|=|times|over|plus|minus)$/.test(x) && w[j + 1] !== '|' && noun(j + 1)) { run.push(x === '=' || x === 'equal' ? 'equals' : x); j++; continue; }
        if (x === 'divided' && w[j + 1] === 'by' && noun(j + 2)) { run.push('divided by'); j += 2; continue; }
        if (LINK.test(x)) { var q = on(j + 1); while (/^(to|equal)$/.test(w[q] || '')) q++; if (q >= w.length || ks[q] === 'M' && !(isNum(w[q]) && w[q + 1] !== '|' && noun(q + 1) && !edge(q + 2))) break; if (k === 'S') { run.push(x); j++; continue; } break; }
        if (k === 'S') { run.push(x); j++; continue; }
        if (isNum(x) && (noun(j + 1) || /^(those|these|them|both)$/.test(run[run.length - 1])) || run[run.length - 1] === 'at' && k === 'M' || UNIT.test(x) && run.length > 1 && w[j - 1] === run[run.length - 1] && run[run.length - 2] === 'at') { run.push(x); j++; continue; }
        break;
      }
      var nx = on(j), link = LINK.test(w[nx] || ''), at = link ? on(nx + 1) : nx; while (link && /^(to|equal)$/.test(w[at] || '')) at++;
      var more = at < w.length && ks[at] === 'M', prev = cur.raw.filter(function (z) { return z !== '|'; }), lastM = prev[prev.length - 1] || '';
      // words in the middle of a sum ('2x plus the number 10') are left out
      if (!act && some() && more && !link && !/^costs?$/.test(run[run.length - 1]) && (/^(plus|minus|times|over|equals?|=|\+|×|÷|\/|by|gives?|is)$/.test(prev.filter(function (z) { return !/^(the|a|to|of)$/.test(z); }).pop() || '') || /^(plus|minus|times|over|\+|×|÷|\/|squared|divided)$/.test(w[at]))) { i = j; continue; }
      // small words just before the run are part of it ('the total cost', 'a pen costs')
      var lead = []; while (cur.raw.length && /^(the|a|an|my|and|so|then|now|first|that|thats|this|which|is|are|i|we|im|by|from|to|of|in)$/.test(cur.raw[cur.raw.length - 1])) lead.unshift(cur.raw.pop());
      var after = /^(for|being|at)$/.test(run[0]) || lead.some(function (z) { return /^(is|thats|which|by)$/.test(z); });
      var back = some() && !(more && (link || !after)) && !(act && !after) && (after || !/\d/.test(numbers(run).join(' ')) && !/^costs?$/.test(run[run.length - 1]) && !link);
      if (!back) end(true);
      (back ? cur.b : cur.c).push(lead.filter(function (z) { return !/^(and|so|then|now)$/.test(z); }).concat(run)); i = link && !back ? nx + 1 : j;
      if (link && !back) while (/^(to|equal)$/.test(w[on(i)] || '')) i = on(i) + 1;
    }
    items.push(cur);
    var out = [];
    items.forEach(function (it) {
      var raw = it.raw.filter(function (x, n) { return x !== '|' && !(x === 'a' && !((it.raw[n + 1] || '') in PARTS) && !SIGN.test(it.raw[n + 1] || '') && !SIGN.test(it.raw[n - 1] || '')); }).join(' ');
      var r = it.raw.length && raw ? mathsOnly(raw, ctx, true) : { t: '', lines: [] }, ls = (r.lines || []).concat(r.t ? [r.t] : []), tell = function (a, l) { return a.map(function (x) { return comment(x, l); }).filter(function (x, n, all) { return x && all.indexOf(x) === n; }).join('; '); }, c = tell(it.c, ls[0]), b = tell(it.b, ls[ls.length - 1]);   // b: said after the maths, so it goes with the last line of it
      if (!ls.length) { c = [c, b].filter(Boolean).join('; '); if (c || !out.length) out.push({ t: '', c: c, fresh: it.fresh }); }
      else ls.forEach(function (l, n) { out.push({ t: it.fresh || n ? bare(l) : l, c: [n ? '' : c, n === ls.length - 1 ? b : ''].filter(Boolean).join('; '), fresh: it.fresh || !!n }); });
      // what is needed to hear this line again with what is said next
      out[out.length - 1].raw = it;
    });
    // a comment with no maths yet belongs to the line said after it
    for (var o = out.length - 2; o >= 0; o--) if (!out[o].t) { out[o + 1].c = [out[o].c, out[o + 1].c].filter(Boolean).join('; '); out.splice(o, 1); }
    return { items: out, send: send, words: w };
  }
  /* One piece of speech after another, for a page with one box to write in. st: { } kept by the page for as long as the box is; typed: what is in the box now.
     → { done: [lines finished, { t, c }], cur: { t, c } the line in the box now, send, none }. The line being said is heard again with each new piece, so 'two rulers cost' … 'two brackets x' …
     'plus five' still makes one line. The page tells st.t what its box reads once the line is in it. dry: only show it, nothing is kept. */
  function hear(st, said, typed, ctx, dry) {
    var same = (typed || '') === (st.t || ''), before = same && st.said ? st.said + ' | ' : '', r = steps(before + said, ctx), it = r.items, pre = before ? '' : typed || '', keepC = before ? '' : st.c || '';
    var none = !it.some(function (x) { return x.t || x.c; });
    if (pre) {                                                             // something was typed: carry it on, or finish it first
      var f = it[0], nw = f.fresh || /=/.test(pre) && /=/.test(f.t) && !/^\s*[=×÷+\/−\-*^)]/.test(f.t) && !/[=×÷+\/−\-(]\s*$/.test(pre);
      if (nw) it.unshift({ t: pre, c: keepC }); else { var js = chain(f.t ? pre + ' ' + f.t : pre).split(/\s*¶\s*/); f.t = js.shift(); f.c = [keepC, f.c].filter(Boolean).join('; '); js.forEach(function (x, n) { it.splice(1 + n, 0, { t: x, c: '' }); }); }
    }
    if (keepC && !pre && !none) it[0].c = [keepC, it[0].c].filter(Boolean).join('; ');
    if (none && !pre) it = [{ t: '', c: '' }];
    if (r.send && it[it.length - 1].t) it.push({ t: '', c: '' });
    var cur = it.pop(), done = it.filter(function (x) { return x.t || x.c; }).map(function (x) { return { t: bare(x.t), c: x.c }; });
    if (cur.t && !(pre && !done.length)) cur.t = bare(cur.t);
    if (!dry) {
      // only what was said since the line in the box began is kept
      st.c = cur.c; st.said = pre && cur.t.indexOf(pre) === 0 ? '' : !cur.t && !cur.c ? '' : done.length ? tail(before + said, cur, ctx) : before + said;
    }
    return { done: done, cur: { t: cur.t, c: cur.c }, send: r.send, none: none && !r.send };
  }
  // lines as they are being said, above the box: drawn faintly until the sentence ends
  function ghost(el, lines) {
    el.innerHTML = lines.map(function (l) { return '<div class="wp-ghost"><span>' + html(l.t) + '</span>' + (l.c ? '<span class="wl-c"><span><b aria-hidden="true">#</b> ' + escH(l.c) + '</span></span>' : '') + '</div>'; }).join('');
  }
  // the shortest ending of what was said that still makes the line being written
  function tail(said, cur, ctx) {
    var w = said.trim().split(/\s+/);
    for (var i = w.length - 1; i >= 0; i--) { var s = w.slice(i).join(' '), r = steps(s, ctx).items; if (r.length === 1 && bare(r[0].t) === cur.t && r[0].c === cur.c) return s; }
    return '';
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
        for (var j = 0; j < x.length; j++) if (x[j] && x[j].transcript) alts.push(breaks(x[j].transcript));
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

  var api = { maths: maths, steps: steps, hear: hear, ghost: ghost, chain: chain, bare: bare, fresh: function (prev, next) { return /=/.test(prev || '') && /=/.test(next || '') && !/^\s*[=×÷+\/−\-*^)]/.test(next) && !/[=×÷+\/−\-(]\s*$/.test(prev); }, best: best, html: html, mic: mic, canHear: canHear, notes: notes, stop: function () { if (live) live.stop(); } };
  root.LMPad = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
