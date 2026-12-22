/* Set-ups for the line-by-line questions: the method laid out with gaps (rules in check/check.js, frameHtml). [v] is a gap, {v} a gap with its own sign. */
(window.LM_FRAMES = window.LM_FRAMES || {})['simultaneous-linear'] = {
  'SM-1c': ['6 - 4 = [2]'],
  'SM-2a': { m: [['take one from the other :: [2x] = [6]', 'x = [3]', 'y = 5 - [3] = [2]', 'x, y :: [3], [2]'], ['y = [5] {-x}', '3x + ([5] {-x}) = 11', '[2x] {+5} = 11', 'x = [3]', 'y = 5 - [3] = [2]', 'x, y :: [3], [2]']] },
  'SM-2b': ['add them :: [6x] = [18]', 'x = [3]', '2 × [3] + 3y = 12', 'y = [2]', 'x, y :: [3], [2]'],
  'RV-sm.elim': { m: [['take one from the other :: x = [5]', 'y = 8 - [5] = [3]', 'x, y :: [5], [3]'], ['y = [8] {-x}', '2x + ([8] {-x}) = 13', 'x {+8} = 13', 'x = [5]', 'y = 8 - [5] = [3]', 'x, y :: [5], [3]']] },
  'SM-3a': ['the first × 3 :: [9x] {+6y} = [48]', 'the second × 2 :: [4x] {-6y} = [4]', 'add them :: [13x] = [52]', 'x = [4]', 'y = [2]', 'x, y :: [4], [2]'],
  'SM-3b': ['the second × 2 :: [6x] {+2y} = [18]', 'take the first away :: [5x] = [10]', 'x = [2]', 'y = [3]', 'x, y :: [2], [3]'],
  'RV-sm.match': ['the first × 2 :: [4x] {+6y} = [26]', 'the second × 3 :: [15x] {-6y} = [12]', 'add them :: [19x] = [38]', 'x = [2]', 'y = [3]', 'x, y :: [2], [3]'],
  'SM-4a': ['3x + 2(2x - 1) = 19', '[7x] {-2} = 19', 'x = [3]', 'y = 2 × [3] - 1 = [5]', 'x, y :: [3], [5]'],
  'SM-4c': ['2(2x - 1) = [4x] {-2}'],
  'SM-4b': ['2(3y + 2) - y = 9', '[5y] {+4} = 9', 'y = [1]', 'x = 3 × [1] + 2 = [5]', 'x, y :: [5], [1]'],
  'RV-sm.subst': ['2x + (x + 3) = 15', '[3x] {+3} = 15', 'x = [4]', 'y = [4] + 3 = [7]', 'x, y :: [4], [7]'],
  'SM-5a': ['2a + 3c = 31', 'a + 2c = 18', 'the second × 2 :: [2a] {+4c} = [36]', 'take one from the other :: c = [5]', 'a = 18 - 2 × [5] = [8]', 'a, c :: [8], [5]'],
  'SM-5b': ['a + b = 20', 'a - b = 6', 'add them :: [2a] = [26]', 'a = [13]', 'b = [7]', 'a, b :: [13], [7]'],
  'RV-sm.words': ['3p + 2r = 7', '2p + r = 4.5', 'the second × 2 :: [4p] {+2r} = [9]', 'take one from the other :: p = [2]']
};
