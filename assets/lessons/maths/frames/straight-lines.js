/* Set-ups for the line-by-line questions: the method laid out with gaps (rules in check/check.js, frameHtml). [v] is a gap, {v} a gap with its own sign. */
(window.LM_FRAMES = window.LM_FRAMES || {})['straight-lines'] = {
  'SL-1a': ['the gradient :: m = [-2]', 'the y-intercept :: c = [5]', 'm, c :: [-2], [5]'],
  'SL-1b': ['the gradient :: [4]'],
  'RV-sl.read': ['the gradient :: m = [3]', 'the y-intercept :: c = [-7]', 'm, c :: [3], [-7]'],
  'SL-2a': { m: [['gradient :: ([11] - [2])/([4] - [1]) = [9]/[3]', '= [3]'], ['up :: 11 - 2 = [9]', 'across :: 4 - 1 = [3]', 'gradient :: [9] ÷ [3] = [3]']] },
  'SL-2b': { m: [['gradient :: ([-1] - [7])/([3] - ([-1])) = [-8]/[4]', '= [-2]'], ['up :: -1 - 7 = [-8]', 'across :: 3 - (-1) = [4]', 'gradient :: [-8] ÷ [4] = [-2]']] },
  'RV-sl.grad': { m: [['gradient :: ([0] - [9])/([5] - [2]) = [-9]/[3]', '= [-3]'], ['up :: 0 - 9 = [-9]', 'across :: 5 - 2 = [3]', 'gradient :: [-9] ÷ [3] = [-3]']] },
  'SL-3a': ['y = [3]x {+4}', 'the gradient :: [3]'],
  'SL-3b': ['y = [-3]x {+7}', 'the gradient :: [-3]'],
  'RV-sl.form': ['y = [4]x {-2}', 'the gradient :: [4]'],
  'SL-4a': { m: [['the gradient :: (-1 - 7)/(3 - (-1)) = [-2]', '7 = [-2] × (-1) + c', 'c = [5]', 'y = [-2]x {+5}'], ['the gradient :: (-1 - 7)/(3 - (-1)) = [-2]', 'y - 7 = [-2](x + 1)', 'y = [-2]x {+5}']] },
  'SL-4c': ['5 = [8] + c', 'c = [-3]'],
  'SL-4b': { m: [['5 = 4 × 2 + c', 'c = [-3]', 'y = [4]x {-3}'], ['y - 5 = 4(x - 2)', 'y = [4]x {-3}']] },
  'RV-sl.equation': { m: [['the gradient :: (10 - 4)/(2 - 0) = [3]', 'c = [4]', 'y = [3]x {+4}'], ['the gradient :: (10 - 4)/(2 - 0) = [3]', 'y - 4 = [3](x - 0)', 'y = [3]x {+4}']] },
  'SL-5a': { m: [['the gradient of y = 3x + 1 :: [3]', 'the perpendicular gradient :: -1 ÷ [3] = [-1/3]'], ['flip 3 and change its sign :: [-1/3]']] },
  'SL-5c': ['-1 ÷ 3 = [-1/3]'],
  'SL-5b': { m: [['-1 ÷ (-2/5) = [5/2]'], ['flip -2/5 and change its sign :: [5/2]']] },
  'RV-sl.perp': { m: [['-1 ÷ (-4) = [1/4]'], ['flip -4 and change its sign :: [1/4]']] },
  'SL-6a': { m: [['x :: (1 + 7) ÷ 2 = [4]', 'y :: (2 + 10) ÷ 2 = [6]', 'the midpoint :: [4], [6]'], ['x :: 1 + (7 - 1) ÷ 2 = [4]', 'y :: 2 + (10 - 2) ÷ 2 = [6]', 'the midpoint :: [4], [6]']] },
  'SL-6c': ['(1 + 7) ÷ 2 = [4]'],
  'SL-6b': { m: [['x :: (-3 + 5) ÷ 2 = [1]', 'y :: (5 + (-1)) ÷ 2 = [2]', 'the midpoint :: [1], [2]'], ['x :: -3 + (5 - (-3)) ÷ 2 = [1]', 'y :: 5 + (-1 - 5) ÷ 2 = [2]', 'the midpoint :: [1], [2]']] },
  'RV-sl.mid': { m: [['x :: (-2 + 6) ÷ 2 = [2]', 'y :: (5 + (-1)) ÷ 2 = [2]', 'the midpoint :: [2], [2]'], ['x :: -2 + (6 - (-2)) ÷ 2 = [2]', 'y :: 5 + (-1 - 5) ÷ 2 = [2]', 'the midpoint :: [2], [2]']] }
};
