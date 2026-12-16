/* Lesson: Recurring decimals (Edexcel GCSE Higher, N10). Built by scripts/build-lessons.js. */
(function (root) {
  var LESSON = {
    id: 'recurring-decimals',
    subject: 'maths',
    title: 'Recurring decimals',
    spec: ['N10'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'Terminating and recurring' },
      { id: 'a-1', type: 'p', lines: ['A fraction becomes a decimal by dividing the top by the bottom',
        '>$\\dfrac{3}{8} = 0.375$: the division ends, so it <b>terminates</b>',
        '>$\\dfrac{2}{3} = 0.666\\dots$: the same digit repeats for ever, so it <b>recurs</b>'] },
      { id: 'a-2', type: 'p', lines: ['Dots show the repeating part',
        '>$0.\\dot{6} = 0.666\\dots$',
        '>$0.\\dot{1}\\dot{8} = 0.181818\\dots$: dots on the first and last digits of the block',
        '>$0.2\\dot{4}\\dot{5} = 0.2454545\\dots$: the $2$ does not repeat'] },
      { id: 'a-3', type: 'p', lines: ['Which fractions terminate?',
        '>in its simplest form, a fraction terminates exactly when its denominator has no prime factors other than $2$ and $5$',
        '>>because $10 = 2 \\times 5$, and a terminating decimal is a number of tenths, hundredths, thousandths…',
        '>>$\\dfrac{7}{40}$ terminates ($40 = 2^3 \\times 5$); $\\dfrac{7}{30}$ recurs ($30$ has a factor $3$)'] },

      { id: 'b-h', type: 'h', text: 'Recurring decimal to fraction' },
      { id: 'b-1', type: 'p', lines: ['Call the decimal $x$, so that you can write equations about it',
        '>multiply $x$ by $10$ for each digit in the repeating block: the part that repeats looks the same as before'] },
      { id: 'n1a-p1', type: 'p', lines: ['Now there are two numbers with the <b>same repeating tail</b>',
        '>subtract one from the other, and the tail disappears',
        '>what is left is a linear equation to solve'] },
      { id: 'b-ex1', type: 'box', kind: 'example', title: 'One repeating digit', lines: ['Write $0.\\dot{7}$ as a fraction',
        '>$$\\begin{aligned} x &= 0.777\\dots \\\\ 10x &= 7.777\\dots \\\\ 10x - x &= 7 \\\\ 9x &= 7 \\\\ x &= \\tfrac{7}{9} \\end{aligned}$$',
        'The tails are identical, so subtracting leaves a whole number'] },
      { id: 'b-ex2', type: 'box', kind: 'example', title: 'A two-digit block', lines: ['Write $0.\\dot{3}\\dot{6}$ as a fraction in its simplest form',
        '>the block has $2$ digits, so multiply by $100$',
        '>>$$\\begin{aligned} x &= 0.363636\\dots \\\\ 100x &= 36.363636\\dots \\\\ 99x &= 36 \\\\ x &= \\tfrac{36}{99} = \\tfrac{4}{11} \\end{aligned}$$'] },
      { id: 'b-ex3', type: 'box', kind: 'example', title: 'A digit before the repeat', lines: ['Write $0.4\\dot{1}$ as a fraction',
        '>move the point so the repeat starts straight after it, then once more',
        '>>$$\\begin{aligned} x &= 0.4111\\dots \\\\ 10x &= 4.111\\dots \\\\ 100x &= 41.111\\dots \\\\ 100x - 10x &= 37 \\\\ 90x &= 37 \\\\ x &= \\tfrac{37}{90} \\end{aligned}$$',
        'Choose two multiples whose decimals match exactly after the point'] },
      { id: 'b-2', type: 'p', lines: ['Show every line in an exam: the method is worth marks, and “show that” questions need it all',
        '>a “prove” question needs the subtraction written out, not just the answer'] },

      { id: 'c-h', type: 'h', text: 'Fraction to recurring decimal' },
      { id: 'c-1', type: 'p', lines: ['Use short division, carrying remainders',
        '>for $\\dfrac{5}{11}$: $50 \\div 11 = 4$ r $6$, $60 \\div 11 = 5$ r $5$, then $50$ again…',
        '>>a remainder repeats, so the digits repeat: $0.\\dot{4}\\dot{5}$'] },
      { id: 'k-box', type: 'box', kind: 'key', title: 'The method', ordered: true, lines: ['Let $x$ = the decimal',
        'Multiply by $10$, $100$, … so two versions have the same tail',
        'Subtract to remove the tail',
        'Solve for $x$ and simplify the fraction'] },
    ],
    questions: [],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
