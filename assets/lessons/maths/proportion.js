/* Lesson: Direct and inverse proportion (Edexcel GCSE Higher, R10, R13). Built by scripts/build-lessons.js. */
(function (root) {
  var LESSON = {
    id: 'proportion',
    subject: 'maths',
    title: 'Direct and inverse proportion',
    spec: ['R10', 'R13'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'Direct proportion' },
      { id: 'a-1', type: 'p', lines: ['$y$ is <b>directly proportional</b> to $x$ if doubling $x$ doubles $y$, tripling $x$ triples $y$, and so on',
        '>written $y \\propto x$',
        '>>the ratio between them never changes, so $y = kx$, where $k$ is a constant',
        '>its graph is a straight line through the origin'] },
      { id: 'a-fig', type: 'fig', plots: [{ x: [0, 5], y: [0, 10], w: 260, h: 240, noTicks: true, curves: [{ fn: function (x) { return 2 * x; }, color: 'green' }], labels: [{ at: [1.2, 9], text: 'y ∝ x', color: 'green', pos: 'e' }] }, { x: [0, 5], y: [0, 10], w: 260, h: 240, noTicks: true, curves: [{ fn: function (x) { return x < 0.2 ? NaN : 2 / x; }, color: 'navy' }], labels: [{ at: [2.6, 9], text: 'y ∝ 1/x', color: 'navy', pos: 'e' }] }], alt: 'Left: a straight line through the origin, y proportional to x. Right: a curve that falls and levels off, y inversely proportional to x.' },
      { id: 'a-2', type: 'p', lines: ['Other direct proportions: $y \\propto x^2$ means $y = kx^2$; $y \\propto \\sqrt{x}$ means $y = k\\sqrt{x}$'] },

      { id: 'b-h', type: 'h', text: 'Inverse proportion' },
      { id: 'b-1', type: 'p', lines: ['$y$ is <b>inversely proportional</b> to $x$ if doubling $x$ halves $y$',
        '>written $y \\propto \\dfrac{1}{x}$',
        '>>so $y = \\dfrac{k}{x}$, equivalently $xy = k$',
        '>e.g. more workers, less time: $4$ people take $6$ days, so $8$ people take $3$ days'] },
      { id: 'b-2', type: 'p', lines: ['Also $y \\propto \\dfrac{1}{x^2}$ means $y = \\dfrac{k}{x^2}$',
        '>like light intensity: twice as far away is a quarter as bright'] },

      { id: 'c-h', type: 'h', text: 'The method' },
      { id: 'c-1', type: 'p', lines: ['Write the equation with $k$',
        'Use the given pair of values to find $k$',
        'Write the full formula, then use it'] },
      { id: 'c-ex1', type: 'box', kind: 'example', title: 'Direct, with a square', lines: ['$d$ is directly proportional to $t^2$. When $t = 3$, $d = 45$. Find $d$ when $t = 5$.',
        '>$d = kt^2$',
        '>$45 = k \\times 9$, so $k = 5$',
        '>>$d = 5t^2$',
        '>$t = 5$: $d = 5 \\times 25 = 125$'] },
      { id: 'c-ex2', type: 'box', kind: 'example', title: 'Inverse, with a square root', lines: ['$y$ is inversely proportional to $\\sqrt{x}$. When $x = 16$, $y = 3$. Find $x$ when $y = 6$.',
        '>$y = \\dfrac{k}{\\sqrt{x}}$',
        '>$3 = \\dfrac{k}{4}$, so $k = 12$',
        '>$6 = \\dfrac{12}{\\sqrt{x}}$, so $\\sqrt{x} = 2$ and $x = 4$'] },
      { id: 'c-2', type: 'p', lines: ['Scaling without finding $k$',
        '>$y \\propto x^3$ and $x$ is doubled: $y$ is multiplied by $2^3 = 8$',
        '>$y \\propto \\dfrac{1}{x^2}$ and $x$ is multiplied by $3$: $y$ is divided by $3^2 = 9$'] },

      { id: 'x1b-h', type: 'h', text: 'Ratios as equations' },
      { id: 'x1b-p1', type: 'p', lines: ['A ratio between two variables is a direct proportion',
        '>$y : x = 3 : 5$ means $\\dfrac{y}{x} = \\dfrac{3}{5}$, so $y = \\tfrac{3}{5}x$'] },
      { id: 'x1b-ex1', type: 'box', kind: 'example', title: 'An equation from a ratio', lines: ['The ratio $(x + 6) : 4x$ is $1 : 2$. Find $x$.',
        '>write both ratios as fractions, then clear the denominators',
        '>>$$\\begin{aligned} \\frac{x + 6}{4x} &= \\frac{1}{2} \\\\ 2(x + 6) &= 4x \\\\ 2x + 12 &= 4x \\\\ 12 &= 2x \\\\ x &= 6 \\end{aligned}$$',
        '>check: $12 : 24 = 1 : 2$ ✓'] },
      { id: 'k-box', type: 'box', kind: 'key', title: 'The method', ordered: true, lines: ['“proportional to” means $= k \\times$',
        '“inversely proportional to” means $= k \\div$',
        'Find $k$ from the given values',
        'Write the formula, then substitute'] },
    ],
    questions: [],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
