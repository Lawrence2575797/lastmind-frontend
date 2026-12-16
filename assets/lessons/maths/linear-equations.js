/* Lesson: Solving linear equations (Edexcel GCSE Higher, A17). Built by scripts/build-lessons.js. */
(function (root) {
  var LESSON = {
    id: 'linear-equations',
    subject: 'maths',
    title: 'Solving linear equations',
    spec: ['A17'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'What solving means' },
      { id: 'a-1', type: 'p', lines: ['An <b>equation</b> says that two expressions are equal',
        '><b>solving</b> it means finding the value of the unknown that makes it true',
        'Solving uses the same moves as rearranging a formula',
        '>do the same to both sides, until the unknown is on its own',
        '>the only difference is that the other side is now a number',
        'In a <b>linear</b> equation the unknown is not squared, cubed or inside a root',
        '>so there is usually exactly one solution'] },

      { id: 'b-h', type: 'h', text: 'Undoing, step by step' },
      { id: 'b-1', type: 'p', lines: ['Undo the operations in reverse order',
        '>$$\\begin{aligned} 5x - 7 &= 18 \\\\ 5x &= 25 \\quad (\\text{add } 7) \\\\ x &= 5 \\quad (\\text{divide by } 5) \\end{aligned}$$'] },
      { id: 'n2a-p1', type: 'p', lines: ['Check by substituting your answer back',
        '>$5 \\times 5 - 7 = 18$ ✓',
        '>>this works for every equation, and costs a few seconds'] },
      { id: 'b-2', type: 'p', lines: ['Unknowns on both sides: collect them on the side with more',
        '>$$\\begin{aligned} 7x + 4 &= 3x + 20 \\\\ 4x + 4 &= 20 \\quad (\\text{subtract } 3x) \\\\ 4x &= 16 \\\\ x &= 4 \\end{aligned}$$'] },
      { id: 'b-3', type: 'p', lines: ['Brackets: expand first',
        '>$$\\begin{aligned} 3(2x - 1) &= 2(x + 5) \\\\ 6x - 3 &= 2x + 10 \\\\ 4x &= 13 \\\\ x &= \\tfrac{13}{4} \\end{aligned}$$',
        '>>leave it as a fraction unless asked for a decimal'] },

      { id: 'c-h', type: 'h', text: 'Fractions in equations' },
      { id: 'c-1', type: 'p', lines: ['Multiply both sides by the denominator, and the fraction goes',
        '>$$\\begin{aligned} \\frac{x + 5}{3} &= 4 \\\\ x + 5 &= 12 \\\\ x &= 7 \\end{aligned}$$',
        'With several fractions, multiply by the smallest number that every denominator divides into',
        '>every term is multiplied, including any that are not fractions'] },
      { id: 'c-ex1', type: 'box', kind: 'example', title: 'Two fractions', lines: ['Solve $\\dfrac{x + 2}{3} + \\dfrac{x - 1}{4} = 4$',
        '>multiply every term by $12$',
        '>>$$\\begin{aligned} 4(x + 2) + 3(x - 1) &= 48 \\\\ 4x + 8 + 3x - 3 &= 48 \\\\ 7x + 5 &= 48 \\\\ x &= \\tfrac{43}{7} \\end{aligned}$$',
        'Put brackets round each numerator when you multiply',
        '>the whole of $x - 1$ is multiplied by $3$'] },
      { id: 'c-ex2', type: 'box', kind: 'example', title: 'Setting up an equation', lines: ['A rectangle is $3$ cm longer than it is wide. Its perimeter is $38$ cm. Find its width.',
        '>let the width be $w$; the length is $w + 3$',
        '>>$$\\begin{aligned} 2w + 2(w + 3) &= 38 \\\\ 4w + 6 &= 38 \\\\ w &= 8 \\text{ cm} \\end{aligned}$$',
        'Say what your letter stands for, and answer the question asked'] },

      { id: 'n4b-h', type: 'h', text: 'Unknowns in a power' },
      { id: 'n4b-p1', type: 'p', lines: ['When the unknown is an index, write both sides as powers of the same base',
        '>then the indices must be equal, and that is a linear equation',
        '>$$\\begin{aligned} 8^x &= 32 \\\\ (2^3)^x &= 2^5 \\\\ 2^{3x} &= 2^5 \\\\ 3x &= 5 \\\\ x &= \\tfrac{5}{3} \\end{aligned}$$'] },
      { id: 'k-box', type: 'box', kind: 'key', title: 'The method', ordered: true, lines: ['Clear fractions: multiply every term by a number all the denominators divide into',
        'Expand brackets',
        'Collect the unknown on one side and the numbers on the other',
        'Divide by the number in front of the unknown',
        'Check by substituting back'] },
    ],
    questions: [],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
