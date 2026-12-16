/* Lesson: Simultaneous equations (Edexcel GCSE Higher, A19, A21). Built by scripts/build-lessons.js. */
(function (root) {
  var LESSON = {
    id: 'simultaneous-linear',
    subject: 'maths',
    title: 'Simultaneous equations',
    spec: ['A19', 'A21'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'What they are' },
      { id: 'a-1', type: 'p', lines: ['Two equations with two unknowns, both true <b>at the same time</b>',
        '>$x + y = 10$ on its own has endless solutions: $(1, 9)$, $(4, 6)$, $(7.5, 2.5)$…',
        '>adding a second equation, $x - y = 2$, pins down one pair: $x = 6$, $y = 4$'] },
      { id: 'a-fig', type: 'fig', plot: { x: [-1, 11], y: [-3, 11], w: 440, h: 440, curves: [{ fn: function (x) { return 10 - x; }, color: 'green', label: 'x + y = 10', labelAt: 1, labelSide: 'right' }, { fn: function (x) { return x - 2; }, color: 'navy', label: 'x − y = 2', labelAt: 10, labelSide: 'left' }], dots: [{ at: [6, 4], color: 'muted' }] }, callouts: [{ at: [6, 4], lines: ['Each equation is a straight line', '>the solution is where they cross: $(6, 4)$'] }], alt: 'The lines x + y = 10 and x − y = 2 crossing at (6, 4).' },

      { id: 'b-h', type: 'h', text: 'Elimination' },
      { id: 'b-1', type: 'p', lines: ['Add or subtract the equations to remove one unknown',
        '>make the coefficients of one letter the same size first, by multiplying an equation'] },
      { id: 'b-ex1', type: 'box', kind: 'example', title: 'Multiplying both equations', lines: ['Solve $3x + 2y = 16$ and $2x - 3y = 2$',
        '>make the $y$s match: multiply the first by $3$ and the second by $2$',
        '>>$$\\begin{aligned} 9x + 6y &= 48 \\\\ 4x - 6y &= 4 \\end{aligned}$$',
        '>the signs are different, so <b>add</b>: $13x = 52$, $x = 4$',
        '>substitute into the first: $12 + 2y = 16$, so $y = 2$',
        'Check in the other equation: $2(4) - 3(2) = 2$ ✓'] },
      { id: 'b-2', type: 'p', lines: ['Same signs: subtract. Different signs: add',
        '>the aim is always to make one letter vanish'] },

      { id: 'c-h', type: 'h', text: 'Substitution' },
      { id: 'c-1', type: 'p', lines: ['If one equation already gives a letter on its own, substitute it into the other',
        '>$y = 2x - 1$ and $3x + 2y = 19$',
        '>>$$\\begin{aligned} 3x + 2(2x - 1) &= 19 \\\\ 7x - 2 &= 19 \\\\ x &= 3 \\end{aligned}$$',
        '>>$y = 2(3) - 1 = 5$'] },

      { id: 'd-h', type: 'h', text: 'Writing your own equations' },
      { id: 'd-ex1', type: 'box', kind: 'example', title: 'From a context', lines: ['$3$ adult tickets and $2$ child tickets cost £$46$. $1$ adult and $4$ child tickets cost £$32$. Find the price of each.',
        '>let $a$ = adult price, $c$ = child price',
        '>>$3a + 2c = 46$ and $a + 4c = 32$',
        '>multiply the second by $3$: $3a + 12c = 96$; subtract the first: $10c = 50$',
        '>>$c = £5$, $a = £12$',
        'Define your letters, and answer in the words of the question'] },

      { id: 'n1b-h', type: 'h', text: 'What the graphs say' },
      { id: 'n1b-p1', type: 'p', lines: ['Two lines cross at one point unless they have the same gradient',
        '>rearrange each equation into $y = mx + c$ to see its gradient',
        '>$2y + 3x = 8$: subtract $3x$, then divide by $2$',
        '>>$y = -\\tfrac{3}{2}x + 4$, with gradient $-\\tfrac{3}{2}$ and $y$-intercept $4$',
        'Same gradient, different intercept: the lines are parallel',
        '>they never meet, so there is <b>no solution</b>',
        'To solve from a graph, draw both lines and read off where they cross',
        '>check the pair in both equations, because a reading is only an estimate'] },
      { id: 'k-box', type: 'box', kind: 'key', title: 'The method', ordered: true, lines: ['Line up the equations',
        'Match the coefficients of one letter (multiply if needed)',
        'Same signs subtract, different signs add',
        'Solve, then substitute back for the other letter',
        'Check in the equation you did not substitute into'] },
    ],
    questions: [],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
