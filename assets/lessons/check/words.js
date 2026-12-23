/* Marks a written answer against its mark points, by rule (no AI). LMWords.mark(q, text) -> { score, of, got: [point index], lost: [{ i, mis, why }], why, mis }
   A question: { k: 'text', q, marks, pts: [point], of?, good: [model answers], bad?: [[answer, score]] }
   A point:   { m: what the mark is for (shown only once it is earned), any: [form], not?: [[form, ...], mis, why, flags?], mis?: misconception when it is missing }
     flags: 'always' the trap loses the point even beside the right words; 'say' its why is shown (a wording slip, not a wrong fact that would give the answer)
   A form is the words that must all be in ONE sentence of the answer, in this order:
     'partially permeable membrane'       every word, in order, anywhere in one sentence (words may come between)
     'release|transfer energy'            | gives other words that do the same job
     'tail & swim|move'                    both, in either order, in one sentence (a feature with its job)
     'surface area => diffusion'          cause and effect: "surface area ... so/causes ... diffusion" or "diffusion ... because ... surface area"; said the other way round it is backwards
   Precision:
     - a word only counts if it is not cancelled by a "not", "no" or "n't" just before it
     - a 'not' form loses that point when the point is not earned anyway; with 'always' as its fourth item it loses it even beside the right words
       ("energy is made" next to "energy is released" contradicts it)
     - a spelling slip is allowed in a long word, but never one that makes it another word this marker knows (mitosis/meiosis, glucagon/glycogen)
     - words are only matched whole (after plurals and -ing/-ed are taken off), so "membrane" never matches "membranes of the nucleus" in another sentence */
(function (root) {
  var KNOWN = {};                                          // every word in every form seen: a slip never becomes one of these
  var SEED = 'mitosis meiosis glucose glucagon glycogen glycerol insulin ovary ovule urea urine uterus ureter urethra osmosis diffusion xylem phloem stoma stomata villus villi artery arteries aorta atrium atria ventricle vein veins neuron nerve hormone enzyme amylase lipase protease plasma platelet capillary chlorophyll chloroplast chromosome chromatid allele genotype phenotype dominant recessive homozygous heterozygous antibody antigen antitoxin antibiotic antiseptic virus viral bacteria bacterium fungus fungi protist mutation evolution adaptation species gamete zygote embryo fetus oestrogen estrogen progesterone testosterone thyroxine adrenaline auxin gibberellin ethene';
  var SPELL = { colour: 'color', fibre: 'fiber', haemoglobin: 'hemoglobin', oesophagus: 'esophagus', anaemia: 'anemia', sulphur: 'sulfur', organisation: 'organization', specialised: 'specialized', specialise: 'specialize', fertilisation: 'fertilization', sterilise: 'sterilize', centre: 'center', metre: 'meter', litre: 'liter', foetus: 'fetus', oestrogen: 'estrogen', glycogen: 'glycogen', faster: 'fast', quicker: 'quick', larger: 'large', bigger: 'big', higher: 'high', lower: 'low', greater: 'great', smaller: 'small', thinner: 'thin', shorter: 'short', longer: 'long', slower: 'slow', thicker: 'thick', more: 'more' };
  var NEG = /^(not|no|never|cannot|cant|dont|doesnt|isnt|arent|wont|wasnt|werent|without|nor)$/;
  var SO = /\b(so|therefore|thus|hence|causes?|causing|caused|leads? to|leading to|results? in|resulting in|which means|this means|meaning|makes?|making|allows?|allowing|so that|increases?|increasing|decreases?|decreasing|gives?|giving)\b/;
  var BECAUSE = /\b(because|as|since|due to|caused by|as a result of|owing to|thanks to)\b/;

  function stem(w) {
    w = SPELL[w] || w;
    if (w.length > 3) w = w.replace(/(ies)$/, 'y').replace(/(sses)$/, 'ss').replace(/([^su])s$/, '$1');
    if (w.length > 5) w = w.replace(/(ing|ed)$/, '').replace(/e$/, '');
    return w;
  }
  function tokens(t) {
    return String(t).toLowerCase().replace(/\bp\.\s?d\b\.?/g, 'pd').replace(/[’']/g, '').replace(/[µμ]m/g, ' micrometre ').replace(/(\d),(\d)/g, '$1$2').replace(/[^a-z0-9.%\-\s]/g, ' ').replace(/-/g, ' ').split(/\s+/).filter(Boolean).map(function (w) { return w.replace(/^\.+|\.+$/g, ''); }).filter(Boolean);
  }
  function sentences(t) { return String(t).replace(/\bp\.\s?d\.?(?=[\s,;:)]|$)/gi, 'pd').replace(/\b(e)\.g\.|\b(i)\.e\./gi, '$1$2').split(/[.;!?\n]+(?=\s|$)|\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function dist(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    var d = [], i, j; for (i = 0; i <= a.length; i++) { d[i] = [i]; for (j = 1; j <= b.length; j++) d[i][j] = i ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : j; }
    return d[a.length][b.length];
  }
  // does the student's word w (stemmed) stand for the form's word f (stemmed)?
  function same(w, f) {
    if (w === f) return true;
    if (f.length < 6 || w.length < 6 || KNOWN[w]) return false;         // short words and real words must be exact
    return dist(w, f) <= 1;
  }
  // a form, read once: a list of slots, each a list of alternatives, each alternative a list of stemmed words
  function parse(form) {
    var sides = String(form).split('=>');
    var read = function (s) { return s.trim().split(/\s+/).map(function (slot) { return slot.split('|').map(function (alt) { var ws = tokens(alt.replace(/_/g, ' ')).map(stem); ws.forEach(function (x) { KNOWN[x] = 1; }); return ws; }); }); };
    if (sides.length < 2 && /&/.test(form)) return { all: String(form).split('&').map(read) };
    return sides.length > 1 ? { cause: read(sides[0]), effect: read(sides[1]) } : { plain: read(sides[0]) };
  }
  // where in the words ws the slots are found in order, from index start: [first index, last index] or null. Tries every place each slot could be,
  // so "without light they cannot photosynthesise" still finds 'cannot photosynthesise'. A word is cancelled by a not/no just before it, unless the form itself says not.
  // a not/no in the few words before, unless an and/but/or comes between ("no starch, and protein")
  var JOIN = /^(and|but|or|so|because|while|whereas|then|also)$/;
  function negated(ws, from, i) { for (var k = i - 1; k >= from; k--) { if (JOIN.test(ws[k])) return false; if (NEG.test(ws[k])) return true; } return false; }
  var isNeg = function (alt) { return alt.some(function (x) { return NEG.test(x); }); };
  function find(ws, slots, start, s, negOk) {
    s = s || 0; start = start || 0;
    if (s === slots.length) return [start, start - 1];
    for (var i = start; i < ws.length; i++) {
      for (var a = 0; a < slots[s].length; a++) {
        var alt = slots[s][a], k;
        for (k = 0; k < alt.length; k++) if (!ws[i + k] || !same(ws[i + k], alt[k])) break;
        if (k < alt.length) continue;
        if (!negOk && !isNeg(alt) && negated(ws, Math.max(start, i - 3), i)) continue;
        var rest = find(ws, slots, i + alt.length, s + 1, isNeg(alt));
        if (rest) return [i, s + 1 === slots.length ? i + alt.length - 1 : rest[1]];
      }
    }
    return null;
  }
  // in which direction a sentence links two found pieces: 1 cause then effect, -1 the other way round, 0 no link word between them
  function link(rt, a, b) {
    var lo = a[1] < b[0] ? a : b, hi = lo === a ? b : a, mid = rt.slice(lo[1] + 1, hi[0]).join(' ');   // the link words as written, not stemmed
    if (SO.test(mid)) return lo === a ? 1 : -1;
    if (BECAUSE.test(mid)) return lo === a ? -1 : 1;
    return lo === a ? 1 : 0;                                    // "large surface area for fast diffusion": in order, so it reads as cause then effect
  }
  // does the answer have this form? 1 yes, -1 said backwards, 0 no
  function has(sents, form) {
    var p = form._p || (form._p = parse(form.f || form)), best = 0;
    sents.forEach(function (raw) {
      var rt = tokens(raw), ws = rt.map(stem);
      if (p.plain) { if (find(ws, p.plain)) best = 1; return; }
      if (p.all) { if (p.all.every(function (x) { return find(ws, x); })) best = 1; return; }
      var c = find(ws, p.cause), e = find(ws, p.effect);
      if (!c || !e) return;
      var d = link(rt, c, e);
      if (d === 1) best = 1; else if (d === -1 && best === 0) best = -1;
    });
    return best;
  }
  SEED.split(' ').forEach(function (w) { KNOWN[stem(w)] = 1; });
  var cache = {};
  function forms(list) { return (list || []).map(function (f) { return cache[f] || (cache[f] = { f: f }); }); }

  function mark(q, text) {
    var sents = sentences(text), got = [], lost = [];
    (q.pts || []).forEach(function (pt, i) {
      var ok = false, back = false;
      forms(pt.any).forEach(function (f) { var h = has(sents, f); if (h === 1) ok = true; else if (h === -1) back = true; });
      var flags = pt.not ? String(pt.not[3] || '') : '', wrong = pt.not && (!ok || /always/.test(flags)) && forms(pt.not[0]).some(function (f) { return has(sents, f) === 1; });
      if (wrong) lost.push({ i: i, mis: pt.not[1] || pt.mis || null, why: pt.not[2] || 'Not the right wording', precise: /say/.test(flags) });   // say: a wording slip, so its correction can be shown without giving the answer away
      else if (ok) got.push(i);
      else lost.push({ i: i, mis: pt.mis || null, why: back ? 'The cause and effect are the wrong way round' : 'Missing: ' + (pt.m || 'a mark point'), back: back });
    });
    var of = q.marks || (q.pts || []).length, score = Math.min(of, got.length);
    var first = lost.filter(function (l) { return l.mis; })[0] || lost[0];
    return { score: score, of: of, got: got, lost: lost, mis: score >= of ? null : first ? first.mis : null, why: score >= of ? '' : first ? first.why : '' };
  }
  var api = { mark: mark, tokens: tokens, stem: stem };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LMWords = api;
})(typeof window !== 'undefined' ? window : globalThis);
