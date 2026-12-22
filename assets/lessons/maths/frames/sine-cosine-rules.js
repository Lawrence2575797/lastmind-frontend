/* Set-ups for the line-by-line questions: the method laid out with gaps (rules in check/check.js, frameHtml). [v] is a gap, {v} a gap with its own sign. */
(window.LM_FRAMES = window.LM_FRAMES || {})['sine-cosine-rules'] = {
  'SC-2a': { m: [['b/[sin65] = [10]/[sin40]', 'b = [10] × [sin65] ÷ [sin40]', 'b ≈ [14.1]'], ['sin65/b = sin40/[10]', 'b = [10] × sin65 ÷ sin40 ≈ [14.1]']] },
  'SC-2b': { m: [['q/[sin70] = [8]/[sin50]', 'q = [8] × [sin70] ÷ [sin50]', 'q ≈ [9.8]'], ['sin70/q = sin50/[8]', 'q = [8] × sin70 ÷ sin50 ≈ [9.8]']] },
  'RV-sc.sine': { m: [['b/[sin70] = [8]/[sin35]', 'b = [8] × [sin70] ÷ [sin35]', 'b ≈ [13.1]'], ['sin70/b = sin35/[8]', 'b = [8] × sin70 ÷ sin35 ≈ [13.1]']] },
  'SC-3a': ['sinB = [12] × sin30 ÷ [7]', 'sinB ≈ [0.857]', 'the first angle :: B ≈ [59]', 'the second :: 180 - [59] = [121]', 'B = [59], [121]'],
  'RV-sc.ambig': ['sinB = [12] × sin40 ÷ [9]', 'sinB ≈ [0.857]', 'the first angle :: B ≈ [59]', 'the second :: 180 - [59] = [121]', 'B = [59], [121]'],
  'SC-4a': ['a^2 = [6]^2 + [8]^2 - 2 × [6] × [8] × [cos50]', 'a^2 ≈ [38.29]', 'a ≈ [6.2]'],
  'SC-4c': ['36 + 64 - [48] = [52]'],
  'RV-sc.cos': ['a^2 = [5]^2 + [9]^2 - 2 × [5] × [9] × [cos60]', 'a^2 = [61]', 'a ≈ [7.8]'],
  'SC-5a': { m: [['the largest angle is opposite :: [9]', 'cosC = (5^2 + 7^2 - [9]^2)/(2 × 5 × 7)', '= [-7]/[70]', 'C ≈ [95.7]'], ['9^2 = 5^2 + 7^2 - 2 × 5 × 7 × cosC', '[81] = [74] - [70]cosC', 'cosC = [-7]/[70]', 'C ≈ [95.7]']] },
  'SC-5c': ['25 + 49 - 81 = [-7]'],
  'RV-sc.cosangle': { m: [['the largest angle is opposite :: [11]', 'cosC = (6^2 + 8^2 - [11]^2)/(2 × 6 × 8)', '= [-21]/[96]', 'C ≈ [102.6]'], ['11^2 = 6^2 + 8^2 - 2 × 6 × 8 × cosC', '[121] = [100] - [96]cosC', 'cosC = [-21]/[96]', 'C ≈ [102.6]']] },
  'SC-6a': { m: [['area = 1/2 × [8] × [11] × [sin40]', '≈ [28.3]'], ['the height :: 11 × sin40 ≈ [7.07]', 'area :: 1/2 × 8 × [7.07] ≈ [28.3]']] },
  'SC-6b': { m: [['area = 1/2 × [6] × [10] × [sin30]', '= [15]'], ['the height :: 10 × sin30 = [5]', 'area :: 1/2 × 6 × [5] = [15]']] },
  'RV-sc.area': { m: [['area = 1/2 × [6] × [9] × [sin50]', '≈ [20.7]'], ['the height :: 9 × sin50 ≈ [6.89]', 'area :: 1/2 × 6 × [6.89] ≈ [20.7]']] },
  'SC-7a': ['the sector :: 60/360 × π × 6^2 ≈ [18.85]', 'the triangle :: 1/2 × 6 × 6 × sin60 ≈ [15.59]', 'the segment :: [18.85] - [15.59] = [3.26]'],
  'SC-7c': ['18.85 - 15.59 = [3.26]'],
  'RV-sc.segment': ['the sector :: 90/360 × π × 8^2 ≈ [50.27]', 'the triangle :: 1/2 × 8 × 8 = [32]', 'the segment :: [50.27] - [32] = [18.27]']
};
