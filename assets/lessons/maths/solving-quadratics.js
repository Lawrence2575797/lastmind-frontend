/* Lesson: Solving quadratics by factorising (Edexcel GCSE Higher, A18). Built by scripts/build-lessons.js. */
(function (root) {
  var G = 'green', B = 'navy', M = 'muted';
  var LESSON = {
    id: 'solving-quadratics',
    subject: 'maths',
    title: 'Solving quadratics by factorising',
    spec: ['A18'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'Why factorising solves it' },
      { id: 'a-1', type: 'p', lines: ['If two numbers multiply to give $0$, at least one of them is $0$',
        '>so if $(x - 2)(x + 5) = 0$',
        '>>either $x - 2 = 0$, giving $x = 2$',
        '>>or $x + 5 = 0$, giving $x = -5$',
        'This only works when one side is <b>zero</b>',
        '>$(x - 2)(x + 5) = 6$ tells you nothing about either bracket on its own'] },
      { id: 'a-fig', type: 'fig', plot: {
        x: [-6.5, 3.5], y: [-14, 6], w: 470, h: 380, stepY: 4, gridY: 2,
        curves: [{ fn: function (x) { return (x - 2) * (x + 5); }, color: G, label: 'y = (x − 2)(x + 5)', labelAt: -6.1, labelSide: 'right' }],
        dots: [{ at: [2, 0], color: B }, { at: [-5, 0], color: B }],
      }, callouts: [
        { at: [2, 0], lines: ['$x = 2$ makes the first bracket $0$'] },
        { at: [-5, 0], lines: ['$x = -5$ makes the second bracket $0$', '>these are the <b>roots</b>: where the graph crosses the $x$-axis'] },
      ], alt: 'The graph of y = (x − 2)(x + 5), crossing the x-axis at −5 and 2.' },

      { id: 'b-h', type: 'h', text: 'The method' },
      { id: 'b-1', type: 'p', lines: ['Rearrange so one side is $0$, factorise, then set each factor to $0$'] },
      { id: 'b-ex1', type: 'box', kind: 'example', title: 'Rearranging first', lines: ['Solve $x^2 = 4x + 21$',
        '>$$\\begin{aligned} x^2 - 4x - 21 &= 0 \\\\ (x - 7)(x + 3) &= 0 \\end{aligned}$$',
        '>>$x = 7$ or $x = -3$'] },
      { id: 'b-ex2', type: 'box', kind: 'example', title: 'Do not divide by x', lines: ['Solve $x^2 = 5x$',
        '>dividing both sides by $x$ gives $x = 5$, but loses a solution',
        '>>' + '$$\\begin{aligned} x^2 - 5x &= 0 \\\\ x(x - 5) &= 0 \\end{aligned}$$',
        '>>$x = 0$ or $x = 5$',
        'Dividing by $x$ is only allowed if you know $x \\neq 0$'] },
      { id: 'b-ex3', type: 'box', kind: 'example', title: 'When a is not 1', lines: ['Solve $2x^2 + 5x - 12 = 0$',
        '>$a \\times c = -24$; two numbers that multiply to $-24$ and add to $5$: $8$ and $-3$',
        '>>' + '$$\\begin{aligned} 2x^2 + 8x - 3x - 12 &= 0 \\\\ 2x(x + 4) - 3(x + 4) &= 0 \\\\ (2x - 3)(x + 4) &= 0 \\end{aligned}$$',
        '>>$x = \\tfrac{3}{2}$ or $x = -4$'] },
      { id: 'b-2', type: 'p', lines: ['Difference of two squares: $x^2 - 49 = 0$ gives $(x + 7)(x - 7) = 0$, so $x = \\pm 7$'] },

      { id: 'c-h', type: 'h', text: 'Quadratics in context' },
      { id: 'c-ex1', type: 'box', kind: 'example', title: 'An area problem', lines: ['A rectangle has length $(x + 4)$ cm and width $x$ cm. Its area is $45$ cm$^2$. Find its dimensions.',
        '>$$\\begin{aligned} x(x + 4) &= 45 \\\\ x^2 + 4x - 45 &= 0 \\\\ (x + 9)(x - 5) &= 0 \\end{aligned}$$',
        '>>$x = 5$ or $x = -9$; a length cannot be negative, so $x = 5$',
        '>>the rectangle is $9$ cm by $5$ cm',
        'Always check which solutions make sense, and say why you reject one'] },
      { id: 'k-box', type: 'box', kind: 'key', title: 'The method', ordered: true, lines: ['Rearrange so one side is $0$',
        'Factorise (common factor first)',
        'Set each factor equal to $0$ and solve',
        'In context, reject solutions that make no sense, giving a reason'] },
    ],
    questions: [
      { id: 'q1', marks: 3, tex: 'Solve $x^2 + 2x - 35 = 0$.' },
      { id: 'q2', marks: 3, tex: 'Solve $x^2 = 8x - 15$.' },
      { id: 'q3', marks: 2, tex: 'Solve $3x^2 = 12x$.' },
      { id: 'q4', marks: 3, tex: 'Solve $3x^2 - 10x - 8 = 0$.' },
      { id: 'q5', marks: 4, tex: 'A right-angled triangle has sides $x$, $(x + 7)$ and hypotenuse $(x + 8)$ cm. Find $x$.' },
      { id: 'q6', marks: 3, tex: 'The product of two consecutive positive odd numbers is $195$. Find the numbers.' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
