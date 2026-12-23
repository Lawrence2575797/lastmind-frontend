/* Set-ups for the line-by-line questions: the method laid out with gaps (rules in check/check.js, frameHtml). [v] is a gap, {v} a gap with its own sign. */
(window.LM_FRAMES = window.LM_FRAMES || {})['transformations'] = {
  'TF-1a': ['x :: 2 + 3 = [5]', 'y :: 5 + (-4) = [1]', 'the image :: [5], [1]'],
  'TF-1b': ['across :: 4 - 1 = [3]', 'up :: 3 - (-2) = [5]', 'the vector :: [3], [5]'],
  'RV-tf.translate': ['x :: -1 + 5 = [4]', 'y :: 4 + (-6) = [-2]', 'the image :: [4], [-2]'],
  'TF-2a': { m: [['distance from x = 1 :: 3 - 1 = [2]', 'the image x :: 1 - [2] = [-1]', 'the image :: [-1], [1]'], ['the image x :: 2 × 1 - 3 = [-1]', 'the image :: [-1], [1]']] },
  'TF-2b': ['swap x and y :: [5], [2]'],
  'RV-tf.reflect': { m: [['distance from y = 4 :: 4 - 2 = [2]', 'the image y :: 4 + [2] = [6]', 'the image :: [5], [6]'], ['the image y :: 2 × 4 - 2 = [6]', 'the image :: [5], [6]']] },
  'TF-3a': ['the image :: [1], [-3]'],
  'TF-3b': ['the image :: [-2], [-4]'],
  'RV-tf.rotate': ['the image :: [-3], [2]'],
  'TF-4a': { m: [['from the centre :: across [2], up [1]', 'times the scale factor :: across [4], up [2]', 'the image :: [5], [3]'], ['x :: 1 + 2 × (3 - 1) = [5]', 'y :: 1 + 2 × (2 - 1) = [3]', 'the image :: [5], [3]']] },
  'TF-4c': ['3 - 1 = [2]'],
  'TF-4b': ['4 × 3 = [12]'],
  'RV-tf.enlarge': { m: [['from the centre :: across [2], up [2]', 'times the scale factor :: across [6], up [6]', 'the image :: [8], [7]'], ['x :: 2 + 3 × (4 - 2) = [8]', 'y :: 1 + 3 × (3 - 1) = [7]', 'the image :: [8], [7]']] },
  'TF-5a': { m: [['from the centre :: across [1], up [2]', 'times -2 :: across [-2], up [-4]', 'the image :: [-1], [-3]'], ['x :: 1 - 2 × (2 - 1) = [-1]', 'y :: 1 - 2 × (3 - 1) = [-3]', 'the image :: [-1], [-3]']] },
  'RV-tf.negative': { m: [['from the centre :: across [2], up [1]', 'times -1 :: across [-2], up [-1]', 'the image :: [-1], [0]'], ['x :: 1 - (3 - 1) = [-1]', 'y :: 1 - (2 - 1) = [0]', 'the image :: [-1], [0]']] }
};
