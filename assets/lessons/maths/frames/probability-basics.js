/* Set-ups for the line-by-line questions: the method laid out with gaps (rules in check/check.js, frameHtml). [v] is a gap, {v} a gap with its own sign. */
(window.LM_FRAMES = window.LM_FRAMES || {})['probability-basics'] = {
  'PB-1a': ['counters altogether :: 3 + 5 = [8]', 'P(red) = [3]/[8]'],
  'PB-1c': ['3 + 5 = [8]'],
  'PB-1b': { m: [['the numbers greater than 4 :: [5, 6]', 'P = [2]/[6]'], ['P(5) + P(6) = 1/6 + 1/6', '= [2]/[6]']] },
  'RV-pb.equal': ['counters altogether :: 4 + 6 + 5 = [15]', 'P(yellow) = [6]/[15] = [2]/[5]'],
  'PB-2a': ['1 - 0.35 = [0.65]'],
  'PB-2c': ['they add up to :: [1]'],
  'PB-2b': ['1 - 3/7 = [4]/[7]'],
  'RV-pb.not': ['1 - 0.12 = [0.88]'],
  'PB-3a': { m: [['C and D together :: 1 - 0.2 - 0.35 = [0.45]', 'x + 2x = [0.45]', 'x = [0.15]', 'P(D) = 2 × [0.15] = [0.3]'], ['C and D together :: 1 - 0.2 - 0.35 = [0.45]', 'D is two thirds of that :: 2/3 × [0.45] = [0.3]']] },
  'PB-3c': ['3x = 0.45', 'x = [0.15]'],
  'PB-3b': ['1 - 0.6 = [0.4]'],
  'RV-pb.missing': { m: [['x = 1 - 0.3 - 0.45', '= [0.25]'], ['red and blue :: 0.3 + 0.45 = [0.75]', 'x = 1 - [0.75] = [0.25]']] },
  'PB-4a': { m: [['[1]/[6] × [1]/[6] = [1]/[36]'], ['outcomes :: 6 × 6 = [36]', 'P = [1]/[36]']] },
  'PB-4c': ['6 × 6 = [36]'],
  'PB-4b': { m: [['[1]/[2] × [1]/[6] = [1]/[12]'], ['outcomes :: 2 × 6 = [12]', 'P = [1]/[12]']] },
  'RV-pb.indep': { m: [['[1]/[2] × [1]/[6] = [1]/[12]'], ['outcomes :: 2 × 6 = [12]', 'P = [1]/[12]']] },
  'PB-5a': { m: [['relative frequency :: 50/200 = [0.25]', 'expected :: [0.25] × 1000 = [250]'], ['how many times as many rolls :: 1000 ÷ 200 = [5]', 'expected :: 50 × [5] = [250]']] },
  'PB-5c': ['50/200 = [0.25]'],
  'PB-5b': ['0.85 × 60 = [51]'],
  'RV-pb.relfreq': ['36/120 = [0.3]']
};
