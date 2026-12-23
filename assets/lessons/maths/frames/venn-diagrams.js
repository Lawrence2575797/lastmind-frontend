/* Set-ups for the line-by-line questions: the method laid out with gaps (rules in check/check.js, frameHtml). [v] is a gap, {v} a gap with its own sign. */
(window.LM_FRAMES = window.LM_FRAMES || {})['venn-diagrams'] = {
  'VN-1a': ['in both A and B :: [4, 8]'],
  'VN-1b': ['in ξ but not in A :: [4, 5, 6]'],
  'RV-vn.notation': ['A ∪ B :: [1, 3, 5, 6, 7, 9]', 'how many :: [6]'],
  'VN-2a': ['football only :: 18 - 5 = [13]'],
  'VN-2b': { m: [['football only :: 18 - 5 = [13]', 'tennis only :: 12 - 5 = [7]', 'neither :: 30 - [13] - [7] - 5 = [5]'], ['in at least one :: 18 + 12 - 5 = [25]', 'neither :: 30 - [25] = [5]']] },
  'RV-vn.fill': { m: [['art only :: 15 - 4 = [11]', 'music only :: 11 - 4 = [7]', 'neither :: 28 - [11] - [7] - 4 = [6]'], ['in at least one :: 15 + 11 - 4 = [22]', 'neither :: 28 - [22] = [6]']] },
  'VN-3a': { m: [['P(A ∪ B) = [0.5] + [0.4] - [0.15]', '= [0.75]'], ['A only :: 0.5 - 0.15 = [0.35]', 'B only :: 0.4 - 0.15 = [0.25]', 'P(A ∪ B) = [0.35] + [0.25] + 0.15 = [0.75]']] },
  'VN-3b': { m: [['n(A ∪ B) = [20] + [15] - [6]', '= [29]'], ['A only :: 20 - 6 = [14]', 'B only :: 15 - 6 = [9]', 'n(A ∪ B) = [14] + [9] + 6 = [29]']] },
  'RV-vn.union': { m: [['P(A ∪ B) = [0.6] + [0.3] - [0.1]', '= [0.8]'], ['A only :: 0.6 - 0.1 = [0.5]', 'B only :: 0.3 - 0.1 = [0.2]', 'P(A ∪ B) = [0.5] + [0.2] + 0.1 = [0.8]']] },
  'VN-4a': ['people altogether :: 7 + 3 + 6 + 4 = [20]', 'in B :: 3 + 6 = [9]', 'P(B) = [9]/[20]'],
  'VN-4c': ['7 + 3 + 6 + 4 = [20]'],
  'VN-4b': { m: [['not in A :: 6 + 4 = [10]', 'P(not A) = [10]/[20]'], ['total in A :: 7 + 3 = [10]', 'P(not A) = 1 - [10]/[20] = [10]/[20]']] },
  'RV-vn.prob': ['total in A :: 12 + 8 = [20]', 'P(A) = [20]/[40]'],
  'VN-5a': ['in B :: 3 + 6 = [9]', 'in A and B :: [3]', 'P = [3]/[9]'],
  'VN-5c': ['3 + 6 = [9]'],
  'VN-5b': ['tennis players :: [12]', 'tennis and football :: [5]', 'P = [5]/[12]'],
  'RV-vn.given': ['total in A :: 12 + 8 = [20]', 'in A and B :: [8]', 'P = [8]/[20]']
};
