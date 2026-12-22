/* Set-ups for the line-by-line questions: the method laid out with gaps (rules in check/check.js, frameHtml). [v] is a gap, {v} a gap with its own sign. */
(window.LM_FRAMES = window.LM_FRAMES || {})['functions'] = {
  'FN-1a': ['f(x + 4) = 3(x + 4) - 2', '= [3x] {+12} {-2}', '= [3x] {+10}'],
  'FN-1b': ['f(2x) = (2x)^2 + 1', '= [4]x^2 {+1}'],
  'RV-fn.sub': ['f(x - 3) = 2(x - 3) + 5', '= [2x] {-6} {+5}', '= [2x] {-1}'],
  'FN-2a': { m: [['g(3) = [9]', 'f([9]) = 2 × [9] + 1 = [19]'], ['fg(x) = [2]x^2 {+1}', 'fg(3) = 2 × 3^2 + 1 = [19]']] },
  'FN-3c': ['= [2]x^2 {+1}'],
  'FN-2b': { m: [['f(2) = [-3]', 'g([-3]) = 3 × ([-3]) = [-9]'], ['gf(x) = [3](x - 5)', 'gf(2) = 3 × (2 - 5) = [-9]']] },
  'RV-fn.comp': { m: [['f(2) = [6]', 'g([6]) = 3 × [6] = [18]'], ['gf(x) = [3](x + 4)', 'gf(2) = 3 × (2 + 4) = [18]']] },
  'FN-3a': ['fg(x) = f(x^2)', '= [2]x^2 {+1}'],
  'FN-3b': ['gf(x) = g(x + 3)', '= 2(x + 3)', '= [2x] {+6}'],
  'RV-fn.order': ['gf(x) = g(x + 4)', '= 3(x + 4)', '= [3x] {+12}'],
  'FN-4a': { m: [['x = (2y + 1)/5', '[5x] = 2y + 1', '[5x] {-1} = 2y', 'y = ([5x] {-1})/2'], ['undo the steps :: f^(-1)(x) = ([5x] {-1})/2']] },
  'FN-4b': { m: [['x = 4y - 3', 'x {+3} = [4]y', 'y = (x {+3})/[4]'], ['undo the steps :: f^(-1)(x) = (x {+3})/[4]']] },
  'RV-fn.inverse': { m: [['x = 3y - 4', 'x {+4} = [3]y', 'y = (x {+4})/[3]'], ['undo the steps :: f^(-1)(x) = (x {+4})/[3]']] }
};
