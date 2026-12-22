/* Set-ups for the line-by-line questions: the method laid out with gaps (rules in check/check.js, frameHtml). [v] is a gap, {v} a gap with its own sign. */
(window.LM_FRAMES = window.LM_FRAMES || {})['proof'] = {
  'PF-3c': ['4 + 1 = [5]'],
  'PF-5c': ['6n + 9 = [3](2n {+3})'],
  'PF-6a': { m: [['(n + 3)^2 = n^2 {+6n} {+9}', '(n - 3)^2 = n^2 {-6n} {+9}', 'take one from the other :: [12]n'], ['difference of two squares :: (n + 3)^2 - (n - 3)^2 = ((n + 3) + (n - 3))((n + 3) - (n - 3))', '= [2n] × [6]', '= [12]n']] },
  'PF-6b': { m: [['(n + 1)^2 = n^2 {+2n} {+1}', 'take away n^2 :: [2]n {+1}'], ['difference of two squares :: (n + 1)^2 - n^2 = ((n + 1) + n)((n + 1) - n)', '= ([2n] {+1}) × [1]', '= [2]n {+1}']] },
  'RV-pf.identity': { m: [['(n + 4)^2 = n^2 {+8n} {+16}', '(n - 4)^2 = n^2 {-8n} {+16}', 'take one from the other :: [16]n'], ['difference of two squares :: (n + 4)^2 - (n - 4)^2 = ((n + 4) + (n - 4))((n + 4) - (n - 4))', '= [2n] × [8]', '= [16]n']] }
};
