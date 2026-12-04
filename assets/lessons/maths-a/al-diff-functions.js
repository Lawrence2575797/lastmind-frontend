/* Lesson: Differentiating exponentials, logarithms and trigonometric functions (Edexcel A level 9MA0, P7.3). Built by scripts/build-lessons.js. */
(function (root) {
  var G = 'green', B = 'navy', M = 'muted', R = 'red';
  var LESSON = {
    id: 'al-diff-functions',
    subject: 'maths-a',
    title: 'Differentiating exponentials, logarithms and trigonometric functions',
    spec: ['P7.3'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'The standard results' },
      { id: 'a-1', type: 'p', lines: ['Each comes from earlier work (first principles, the meaning of $e$, inverse functions)',
        '>$\\dfrac{d}{dx}e^{kx} = ke^{kx}$',
        '>$\\dfrac{d}{dx}a^{kx} = ka^{kx}\\ln a$, because $a^{kx} = e^{kx\\ln a}$',
        '>$\\dfrac{d}{dx}\\ln x = \\dfrac{1}{x}$ (for $x > 0$)',
        '>$\\dfrac{d}{dx}\\sin kx = k\\cos kx$',
        '>$\\dfrac{d}{dx}\\cos kx = -k\\sin kx$',
        '>$\\dfrac{d}{dx}\\tan kx = k\\sec^2 kx$',
        'Trig results need $x$ in radians'] },

      { id: 'b-h', type: 'h', text: 'Why ln x has derivative 1/x' },
      { id: 'b-1', type: 'p', lines: ['If $y = \\ln x$ then $x = e^y$',
        '>$\\dfrac{dx}{dy} = e^y = x$',
        '>$\\dfrac{dy}{dx} = \\dfrac{1}{dx/dy} = \\dfrac{1}{x}$',
        'Consequence: $\\ln(5x) = \\ln 5 + \\ln x$, so its derivative is also $\\dfrac{1}{x}$: the constant $\\ln 5$ vanishes'] },
      { id: 'b-fig', type: 'fig', plot: { x: [-0.2, 5], y: [-2.5, 2.2], w: 380, h: 260, stepX: 1, gridX: 0.5, stepY: 1, gridY: 0.5, curves: [{ fn: function (x) { return x <= 0.02 ? NaN : Math.log(x); }, color: G }, { fn: function (x) { return x / 2 + Math.log(2) - 1; }, color: B }], dots: [{ at: [2, Math.log(2)], label: '(2, ln 2)', pos: 'nw' }], labels: [{ at: [4.4, 1.0], text: 'gradient ½', color: B, pos: 'c' }] }, alt: 'y = ln x with its tangent at (2, ln 2), which has gradient 1/2.' },

      { id: 'c-h', type: 'h', text: 'Using them' },
      { id: 'c-ex', type: 'box', kind: 'example', title: 'Stationary point with ln', lines: ['$y = x - 2\\ln x$, $x > 0$',
        '>$\\dfrac{dy}{dx} = 1 - \\dfrac{2}{x} = 0$ at $x = 2$',
        '>$\\dfrac{d^2y}{dx^2} = \\dfrac{2}{x^2} > 0$: minimum at $(2, 2 - 2\\ln 2)$'] },
      { id: 'c-ex2', type: 'box', kind: 'example', title: 'Trig stationary points', lines: ['$y = \\sin x + \\cos x$, $0 \\leq x < 2\\pi$',
        '>$\\cos x - \\sin x = 0$, $\\tan x = 1$: $x = \\dfrac{\\pi}{4}$ or $\\dfrac{5\\pi}{4}$',
        '>$y = \\sqrt{2}$ (maximum) and $-\\sqrt{2}$ (minimum)'] },
      { id: 'k-box', type: 'box', kind: 'key', title: 'Watch for', lines: ['$\\dfrac{d}{dx}\\cos x$ has a minus sign',
        '$\\dfrac{d}{dx}2^x = 2^x\\ln 2$, not $x2^{x-1}$',
        'Simplify $\\ln$ terms with the log laws before differentiating'] },
    ],
    questions: [
      { id: 'q1', marks: 4, tex: 'Differentiate with respect to $x$: (a) $e^{3x}$ (b) $\\sin 4x$ (c) $\\cos\\tfrac{x}{2}$ (d) $\\ln 5x$.' },
      { id: 'q2', marks: 2, tex: 'Find the gradient of $y = 2^x$ at $x = 3$, giving an exact answer.' },
      { id: 'q3', marks: 4, tex: 'Find the coordinates of the stationary point of $y = x - 2\\ln x$, $x > 0$, and show it is a minimum.' },
      { id: 'q4', marks: 4, tex: 'Find the stationary points of $y = \\sin x + \\cos x$ for $0 \\leq x < 2\\pi$, and state their nature.' },
      { id: 'q5', marks: 3, tex: 'Find the equation of the tangent to $y = e^{2x}$ at the point where $x = 0$.' },
      { id: 'q6', marks: 2, tex: 'Differentiate $\\tan 3x$ with respect to $x$.' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
