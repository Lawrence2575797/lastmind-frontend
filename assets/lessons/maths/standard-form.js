/* Lesson: Standard form (Edexcel GCSE Higher, N9). Built by scripts/build-lessons.js. */
(function (root) {
  var G = 'green', B = 'navy', M = 'muted';
  var LESSON = {
    id: 'standard-form',
    subject: 'maths',
    title: 'Standard form',
    spec: ['N9'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'Why standard form' },
      { id: 'a-1', type: 'p', lines: ['Very large and very small numbers are hard to read with all their zeros',
        '>the mass of the Earth is about $5\\,970\\,000\\,000\\,000\\,000\\,000\\,000\\,000$ kg',
        '>>in standard form: $5.97 \\times 10^{24}$ kg',
        'Standard form is $A \\times 10^n$',
        '>$1 \\le A < 10$: exactly one non-zero digit before the decimal point',
        '>$n$ is a whole number (positive, zero or negative)'] },
      { id: 'a-recap', type: 'box', kind: 'recap', title: 'Powers of ten', lines: ['$10^3 = 1000$, $10^1 = 10$, $10^0 = 1$',
        '$10^{-1} = \\dfrac{1}{10} = 0.1$, $10^{-3} = \\dfrac{1}{1000} = 0.001$',
        '>a negative index means a reciprocal, not a negative number'] },

      { id: 'b-h', type: 'h', text: 'Converting' },
      { id: 'b-1', type: 'p', lines: ['Large numbers: move the decimal point left until one digit is in front',
        '>$$43\\,000 = 4.3 \\times 10^4$$',
        '>>the point moved $4$ places, so the power is $4$',
        'Small numbers: move the point right; the power is negative',
        '>$$0.000\\,62 = 6.2 \\times 10^{-4}$$',
        '>>the point moved $4$ places, and the number is less than $1$'] },
      { id: 'b-2', type: 'p', lines: ['A quick check: positive power means a number $\\ge 10$, negative power means a number $< 1$'] },
      { id: 'b-3', type: 'p', lines: ['A number not quite in standard form needs adjusting',
        '>$$\\begin{aligned} 34 \\times 10^5 &= 3.4 \\times 10 \\times 10^5 \\\\ &= 3.4 \\times 10^6 \\end{aligned}$$',
        '>$$\\begin{aligned} 0.7 \\times 10^{-2} &= 7 \\times 10^{-1} \\times 10^{-2} \\\\ &= 7 \\times 10^{-3} \\end{aligned}$$'] },

      { id: 'c-h', type: 'h', text: 'Multiplying and dividing' },
      { id: 'c-1', type: 'p', lines: ['Deal with the numbers and the powers of ten separately',
        '>the index laws handle the powers of ten'] },
      { id: 'c-ex1', type: 'box', kind: 'example', title: 'Multiplying', lines: ['$(4 \\times 10^5) \\times (6 \\times 10^3)$',
        '>$$\\begin{aligned} &= (4 \\times 6) \\times 10^{5+3} \\\\ &= 24 \\times 10^8 \\\\ &= 2.4 \\times 10^9 \\end{aligned}$$',
        '>>$24$ is not between $1$ and $10$, so adjust at the end'] },
      { id: 'c-ex2', type: 'box', kind: 'example', title: 'Dividing', lines: ['$(3 \\times 10^{4}) \\div (5 \\times 10^{-2})$',
        '>$$\\begin{aligned} &= (3 \\div 5) \\times 10^{4 - (-2)} \\\\ &= 0.6 \\times 10^{6} \\\\ &= 6 \\times 10^{5} \\end{aligned}$$'] },

      { id: 'd-h', type: 'h', text: 'Adding and subtracting' },
      { id: 'd-1', type: 'p', lines: ['The index laws do <b>not</b> apply to adding',
        '>write the numbers out, or make the powers the same first',
        '>$$\\begin{aligned} 3.2 \\times 10^5 + 4 \\times 10^4 &= 320\\,000 + 40\\,000 \\\\ &= 360\\,000 \\\\ &= 3.6 \\times 10^5 \\end{aligned}$$'] },
      { id: 'd-ex1', type: 'box', kind: 'example', title: 'In context', lines: ['Light travels at $3 \\times 10^8$ m/s. The Sun is $1.5 \\times 10^{11}$ m away. How long does its light take to reach us?',
        '>time $=$ distance $\\div$ speed',
        '>>' + '$$\\frac{1.5 \\times 10^{11}}{3 \\times 10^8} = 0.5 \\times 10^3 = 500 \\text{ s}$$',
        '>>about $8$ minutes $20$ seconds'] },
      { id: 'k-box', type: 'box', kind: 'key', title: 'The method', ordered: true, lines: ['$A \\times 10^n$ with $1 \\le A < 10$',
        'Multiply or divide: numbers together, powers together, then adjust $A$',
        'Add or subtract: same power first (or write out in full)',
        'On a calculator, use the $\\times 10^x$ key, and copy the answer into proper notation'] },
    ],
    questions: [
      { id: 'q1', marks: 2, tex: 'Write (a) $72\\,500\\,000$ and (b) $0.000\\,038$ in standard form.' },
      { id: 'q2', marks: 1, tex: 'Write $4.06 \\times 10^{-3}$ as an ordinary number.' },
      { id: 'q3', marks: 2, tex: 'Work out $(6 \\times 10^7) \\times (9 \\times 10^{-3})$. Give your answer in standard form.' },
      { id: 'q4', marks: 2, tex: 'Work out $\\dfrac{2.4 \\times 10^5}{8 \\times 10^{-2}}$. Give your answer in standard form.' },
      { id: 'q5', marks: 2, tex: 'Work out $5.2 \\times 10^6 - 4 \\times 10^5$. Give your answer in standard form.' },
      { id: 'q6', marks: 3, tex: 'A grain of sand has a mass of $6.5 \\times 10^{-4}$ g. How many grains of sand are in a $2$ kg bag? Give your answer in standard form to $3$ significant figures.' },
      { id: 'q7', marks: 2, tex: '$x = 3 \\times 10^{n}$, where $n$ is an integer. Find, in standard form in terms of $n$, the value of $x^2$.' },
      { id: 'q8', marks: 3, tex: 'Put these in order, smallest first: $4.2 \\times 10^{-3}$, $0.04$, $42 \\times 10^{-4}$, $3.9 \\times 10^{-2}$.' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
