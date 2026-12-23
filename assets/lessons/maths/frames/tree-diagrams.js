/* Set-ups for the line-by-line questions: the method laid out with gaps (rules in check/check.js, frameHtml). [v] is a gap, {v} a gap with its own sign. */
(window.LM_FRAMES = window.LM_FRAMES || {})['tree-diagrams'] = {
  'TR-1a': ['1 - 0.3 = [0.7]'],
  'TR-1c': ['they add up to :: [1]'],
  'RV-tr.branch': ['1 - 0.65 = [0.35]'],
  'TR-2a': { m: [['late, then not late :: 0.3 × [0.7] = [0.21]', 'not late, then late :: [0.7] × 0.3 = [0.21]', 'either way :: [0.21] + [0.21] = [0.42]'], ['late, then not late :: 0.3 × [0.7] = [0.21]', 'two orders :: 2 × [0.21] = [0.42]']] },
  'TR-2b': { m: [['a head, then a tail :: [0.5] × [0.5] = [0.25]', 'a tail, then a head :: [0.5] × [0.5] = [0.25]', 'either way :: [0.25] + [0.25] = [0.5]'], ['a head, then a tail :: [0.5] × [0.5] = [0.25]', 'two orders :: 2 × [0.25] = [0.5]']] },
  'RV-tr.or': { m: [['rain, then none :: 0.4 × [0.6] = [0.24]', 'none, then rain :: [0.6] × 0.4 = [0.24]', 'either way :: [0.24] + [0.24] = [0.48]'], ['rain, then none :: 0.4 × [0.6] = [0.24]', 'two orders :: 2 × [0.24] = [0.48]']] },
  'TR-3a': { m: [['the first is red :: [4]/[10]', 'then the second is red :: [3]/[9]', 'both :: [4]/[10] × [3]/[9] = [12]/[90]'], ['red pairs :: 4 × 3 = [12]', 'all pairs :: 10 × 9 = [90]', 'P = [12]/[90]']] },
  'TR-3c': ['10 - 1 = [9]'],
  'TR-3b': { m: [['[3]/[8] × [2]/[7] = [6]/[56]'], ['faulty pairs :: 3 × 2 = [6]', 'all pairs :: 8 × 7 = [56]', 'P = [6]/[56]']] },
  'RV-tr.without': { m: [['[7]/[10] × [6]/[9] = [42]/[90]'], ['blue pairs :: 7 × 6 = [42]', 'all pairs :: 10 × 9 = [90]', 'P = [42]/[90]']] },
  'TR-4a': { m: [['not late on either day :: [0.7] × [0.7] = [0.49]', 'late at least once :: 1 - [0.49] = [0.51]'], ['late both days :: 0.3 × 0.3 = [0.09]', 'late on exactly one :: 2 × 0.3 × 0.7 = [0.42]', 'at least once :: [0.09] + [0.42] = [0.51]']] },
  'TR-4c': ['0.7 × 0.7 = [0.49]'],
  'TR-4b': ['no six in three rolls :: ([5]/[6])^3 = [125]/[216]', 'at least one six :: 1 - [125]/[216] = [91]/[216]'],
  'RV-tr.atleast': { m: [['no rain on either day :: [0.6] × [0.6] = [0.36]', 'rain at least once :: 1 - [0.36] = [0.64]'], ['rain both days :: 0.4 × 0.4 = [0.16]', 'rain on exactly one :: 2 × 0.4 × 0.6 = [0.48]', 'at least once :: [0.16] + [0.48] = [0.64]']] },
  'TR-5a': ['6/n × 5/(n - 1) = 1/3', 'n(n - 1) = [90]', 'n = [10]'],
  'TR-5b': ['3/n × 2/(n - 1) = 1/15', 'n(n - 1) = [90]', 'n = [10]'],
  'RV-tr.cond': ['4/n × 3/(n - 1) = 2/15', 'n(n - 1) = [90]', 'n = [10]']
};
