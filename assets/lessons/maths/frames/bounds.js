/* Set-ups for the line-by-line questions: the method laid out with gaps (rules in check/check.js, frameHtml). [v] is a gap, {v} a gap with its own sign. */
(window.LM_FRAMES = window.LM_FRAMES || {})['bounds'] = {
  'BD-1a': ['the digit after the 2nd decimal place :: [7]', '3.847 ≈ [3.85]'],
  'BD-1b': ['the digit after the 2nd decimal place :: [5]', '12.0951 ≈ [12.10]'],
  'RV-bd.dp': ['the digit after the 2nd decimal place :: [4]', '5.0749 ≈ [5.07]'],
  'BD-2a': ['the first significant figure :: [4]', 'the digit after the 2nd significant figure :: [7]', '0.004072 ≈ [0.0041]'],
  'BD-2b': ['the digit after the 2nd significant figure :: [6]', '48650 ≈ [49000]'],
  'RV-bd.sf': ['the digit after the 2nd significant figure :: [5]', '0.03586 ≈ [0.036]'],
  'BD-3a': { m: [['48.2 × 3.11 ÷ 0.52 ≈ [50] × [3] ÷ [0.5]', '= [150] ÷ [0.5]', '= [300]'], ['48.2 × 3.11 ÷ 0.52 ≈ [50] × [3] ÷ [0.5]', '[50] ÷ [0.5] = [100]', '[100] × [3] = [300]']] },
  'BD-3c': ['50 ÷ 0.5 = [500] ÷ [5]', '= [100]'],
  'BD-3b': { m: [['612 ÷ 0.189 ≈ [600] ÷ [0.2]', '= [6000] ÷ [2]', '= [3000]'], ['612 ÷ 0.189 ≈ [600] ÷ [0.2]', '1 ÷ [0.2] = [5]', '[600] × [5] = [3000]']] },
  'RV-bd.est': { m: [['(29.6 × 4.1) ÷ 0.39 ≈ ([30] × [4]) ÷ [0.4]', '= [120] ÷ [0.4]', '= [300]'], ['(29.6 × 4.1) ÷ 0.39 ≈ ([30] × [4]) ÷ [0.4]', '[30] ÷ [0.4] = [75]', '[75] × [4] = [300]']] },
  'BD-4c': ['half of 0.1 :: [0.05]', 'smallest :: 7.4 - [0.05] = [7.35]'],
  'BD-4b': ['half of 100 :: [50]', 'lower bound :: 600 - [50] = [550]'],
  'BD-5b': ['truncated to 1 decimal place :: [5.9]']
};
