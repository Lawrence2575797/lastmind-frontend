/* Lesson: Compound growth and decay (Edexcel GCSE Higher, R16). Built by scripts/build-lessons.js. */
(function (root) {
  var LESSON = {
    id: 'growth-decay',
    subject: 'maths',
    title: 'Compound growth and decay',
    spec: ['R16'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'Repeated percentage change' },
      { id: 'a-1', type: 'p', lines: ['To change an amount by a percentage, use a multiplier',
        '>$5\\%$ up is $\\times 1.05$; $12\\%$ down is $\\times 0.88$',
        'When the same percentage change happens again and again, multiply by it each time',
        '>after $3$ years at $5\\%$: $\\times 1.05 \\times 1.05 \\times 1.05$, which is $\\times 1.05^3$',
        '>so in general',
        '>>$$\\text{amount} = \\text{start} \\times \\text{multiplier}^{\\text{number of times}}$$'] },
      { id: 'a-fig', type: 'fig', plot: { x: [0, 10], y: [0, 2000], w: 460, h: 340, stepY: 500, gridY: 250, stepX: 2, xLabel: 'years', yLabel: '£', curves: [{ fn: function (t) { return 1000 * Math.pow(1.07, t); }, color: 'green', label: 'compound 7%', labelAt: 9.6, labelSide: 'left' }, { fn: function (t) { return 1000 + 70 * t; }, color: 'navy', dash: true, label: 'simple 7%', labelAt: 9.6, labelSide: 'left' }] }, callouts: [{ at: [9, 1838], lines: ['Compound: interest is earned on interest', '>the curve gets steeper'] }, { at: [5, 1350], lines: ['Simple: the same £$70$ each year', '>a straight line'] }], alt: 'Over 10 years, £1000 at 7% compound interest curves up to about £1967, while simple interest rises in a straight line to £1700.' },

      { id: 'b-h', type: 'h', text: 'Growth' },
      { id: 'b-ex1', type: 'box', kind: 'example', title: 'Compound interest', lines: ['£$1000$ is invested at $7\\%$ compound interest for $10$ years',
        '>$$1000 \\times 1.07^{10} = £1967.15$$',
        '>the interest earned is £$967.15$'] },
      { id: 'b-1', type: 'p', lines: ['Rates per period: “$3\\%$ per month for $2$ years” is $24$ periods',
        '>$\\times 1.03^{24}$'] },

      { id: 'c-h', type: 'h', text: 'Decay' },
      { id: 'c-ex1', type: 'box', kind: 'example', title: 'Depreciation', lines: ['A car worth £$18\\,000$ loses $15\\%$ of its value each year. Find its value after $3$ years.',
        '>$$18\\,000 \\times 0.85^3 = £11\\,054.25$$'] },
      { id: 'c-1', type: 'p', lines: ['Working backwards: if after $3$ years of $15\\%$ decay it is worth £$11\\,054.25$',
        '>$$\\text{start} = \\frac{11\\,054.25}{0.85^3} = £18\\,000$$'] },
      { id: 'c-ex2', type: 'box', kind: 'example', title: 'How long until…?', lines: ['A population of $500$ grows by $8\\%$ a year. After how many years will it first exceed $1000$?',
        '>try values: $500 \\times 1.08^9 = 999.5$, $500 \\times 1.08^{10} = 1079.5$',
        '>>after $10$ years',
        'Show the values either side of the target: that is the method mark'] },
      { id: 'c-2', type: 'p', lines: ['Finding the rate: if £$2000$ becomes £$2205$ after $2$ years',
        '>multiplier $= \\sqrt{\\dfrac{2205}{2000}} = \\sqrt{1.1025} = 1.05$',
        '>>so the rate is $5\\%$ per year'] },
      { id: 'k-box', type: 'box', kind: 'key', title: 'The method', lines: ['Write the multiplier for one period',
        'Amount $=$ start $\\times$ multiplier to the power of the number of periods',
        'Going back to the start: divide by that power instead',
        '“How many periods”: try values, and show the one before and the one after',
        'Finding the rate: divide final by start, then take the root'] },
    ],
    questions: [],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
