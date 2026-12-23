/* Set-ups for the line-by-line questions: the method laid out with gaps (rules in check/check.js, frameHtml). [v] is a gap, {v} a gap with its own sign. */
(window.LM_FRAMES = window.LM_FRAMES || {})['growth-decay'] = {
  'GD-1a': { m: [['multiplier :: 1 + [0.04] = [1.04]', '2000 × [1.04]^[3] ≈ [2249.73]'], ['year 1 :: 2000 × 1.04 = [2080]', 'year 2 :: [2080] × 1.04 = [2163.2]', 'year 3 :: [2163.2] × 1.04 ≈ [2249.73]']] },
  'GD-1c': ['the amount after year 1 :: [2080]'],
  'GD-1b': ['multiplier :: 1 + [0.02] = [1.02]', '5000 × [1.02]^[5] ≈ [5520]'],
  'RV-gd.compound': ['multiplier :: 1 + [0.02] = [1.02]', '3000 × [1.02]^[4] ≈ [3247]'],
  'GD-2a': ['months in 2 years :: 2 × 12 = [24]'],
  'GD-2b': ['quarters in 3 years :: 3 × 4 = [12]'],
  'RV-gd.periods': ['months in 3 years :: 3 × 12 = [36]'],
  'GD-3a': { m: [['multiplier :: 1 - [0.15] = [0.85]', '18000 × [0.85]^[3] ≈ [11054]'], ['year 1 :: 18000 × 0.85 = [15300]', 'year 2 :: [15300] × 0.85 = [13005]', 'year 3 :: [13005] × 0.85 ≈ [11054]']] },
  'RV-gd.decay': { m: [['multiplier :: 1 - [0.2] = [0.8]', '12000 × [0.8]^[2] = [7680]'], ['year 1 :: 12000 × 0.8 = [9600]', 'year 2 :: [9600] × 0.8 = [7680]']] },
  'GD-4a': ['multiplier :: 1 - [0.15] = [0.85]', 'at the start :: 11054.25 ÷ [0.85]^[3] = [18000]'],
  'GD-4b': { m: [['multiplier :: 1 + [0.1] = [1.1]', 'at the start :: 363 ÷ [1.1]^[2] = [300]'], ['after 1 year :: 363 ÷ 1.1 = [330]', 'at the start :: [330] ÷ 1.1 = [300]']] },
  'RV-gd.back': { m: [['multiplier :: 1 + [0.1] = [1.1]', 'at the start :: 1210 ÷ [1.1]^[2] = [1000]'], ['after 1 year :: 1210 ÷ 1.1 = [1100]', 'at the start :: [1100] ÷ 1.1 = [1000]']] },
  'GD-5a': ['try a number of years :: 500 × 1.08^[9] ≈ [999]', 'one more year :: 500 × 1.08^[10] ≈ [1079]', 'years :: [10]'],
  'GD-5c': ['500 × 1.08^9 ≈ [999]'],
  'GD-5b': ['try a number of years :: 1000 × 0.8^[3] = [512]', 'one more year :: 1000 × 0.8^[4] = [409.6]', 'years :: [4]'],
  'RV-gd.when': ['try a number of days :: 400 × 0.9^[13] ≈ [101.7]', 'one more day :: 400 × 0.9^[14] ≈ [91.5]', 'days :: [14]']
};
