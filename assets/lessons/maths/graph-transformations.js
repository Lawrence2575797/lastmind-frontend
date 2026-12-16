/* Lesson: Transformations of graphs (Edexcel GCSE Higher, A13). Built by scripts/build-lessons.js. */
(function (root) {
  var f = function (x) { return (x - 1) * (x - 1) - 2; };
  var LESSON = {
    id: 'graph-transformations',
    subject: 'maths',
    title: 'Transformations of graphs',
    spec: ['A13'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'Changing the output: outside the function' },
      { id: 'a-1', type: 'p', lines: ['Start with any graph $y = f(x)$',
        '>changes made <b>outside</b> the bracket act on the output $y$, and do what you expect'] },
      { id: 'a-fig', type: 'fig', plot: { x: [-2, 4], y: [-4, 6], w: 440, h: 400, curves: [{ fn: function (x) { return (x - 1) * (x - 1) - 2; }, color: 'muted', dash: true, label: 'y = f(x)', labelAt: 3.3, labelSide: 'left' }, { fn: function (x) { return f(x) + 3; }, color: 'green', label: 'y = f(x) + 3', labelAt: -1.4, labelSide: 'right' }], lines: [{ from: [1, -2], to: [1, 0.9], color: 'navy', arrow: true, width: 2 }], dots: [{ at: [1, -2], color: 'muted' }, { at: [1, 1], color: 'green' }] }, callouts: [{ at: [1, -0.5], lines: ['$f(x) + a$: every point moves <b>up</b> $a$', '>a translation by $\\begin{pmatrix} 0 \\\\ a \\end{pmatrix}$'] }], alt: 'The dashed graph of y = f(x) and the same shape moved up 3, y = f(x) + 3; the minimum moves from (1, −2) to (1, 1).' },
      { id: 'a-2', type: 'p', lines: ['$-f(x)$: every $y$ changes sign',
        '>a <b>reflection in the $x$-axis</b>'] },

      { id: 'b-h', type: 'h', text: 'Changing the input: inside the function' },
      { id: 'b-1', type: 'p', lines: ['Changes made <b>inside</b> the bracket act on $x$, and do the <b>opposite</b> of what you might expect',
        '>$f(x + a)$ moves the graph <b>left</b> $a$',
        '>>to put the same number into $f$ as before, $x$ must be $a$ smaller'] },
      { id: 'b-fig', type: 'fig', plot: { x: [-4, 4], y: [-3, 6], w: 440, h: 380, curves: [{ fn: function (x) { return (x - 1) * (x - 1) - 2; }, color: 'muted', dash: true, label: 'y = f(x)', labelAt: 3.3, labelSide: 'left' }, { fn: function (x) { return f(x + 3); }, color: 'green', label: 'y = f(x + 3)', labelAt: -3.6, labelSide: 'right' }], lines: [{ from: [1, -2], to: [-1.9, -2], color: 'navy', arrow: true, width: 2 }], dots: [{ at: [1, -2], color: 'muted' }, { at: [-2, -2], color: 'green' }] }, callouts: [{ at: [-0.5, -2], lines: ['$f(x + 3)$ moves <b>left</b> $3$', '>a translation by $\\begin{pmatrix} -3 \\\\ 0 \\end{pmatrix}$'] }], alt: 'The dashed graph of y = f(x) and y = f(x + 3), the same shape moved 3 to the left; the minimum moves from (1, −2) to (−2, −2).' },
      { id: 'b-2', type: 'p', lines: ['$f(-x)$: every $x$ changes sign',
        '>a <b>reflection in the $y$-axis</b>'] },

      { id: 'c-h', type: 'h', text: 'Tracking a point' },
      { id: 'c-1', type: 'p', lines: ['The easiest way to check: follow one point',
        '>if $f(x)$ has a turning point at $(1, -2)$',
        '>>$f(x) + 3$: $(1, 1)$',
        '>>$f(x - 2)$: $(3, -2)$',
        '>>$-f(x)$: $(1, 2)$',
        '>>$f(-x)$: $(-1, -2)$'] },
      { id: 'c-ex1', type: 'box', kind: 'example', title: 'Trig graphs', lines: ['$y = \\sin(x + 90°)$ is $y = \\sin x$ moved $90°$ left',
        '>that is exactly $y = \\cos x$',
        '$y = \\cos x + 2$ moves the wave up $2$: it now runs between $1$ and $3$'] },
      { id: 'c-ex2', type: 'box', kind: 'example', title: 'A quadratic with a bracket', lines: ['$y = (x + 3)^2 - 7$ is $y = x^2$ moved',
        '>$+3$ inside: left $3$; $-7$ outside: down $7$',
        '>>translation by $\\begin{pmatrix} -3 \\\\ -7 \\end{pmatrix}$',
        '>the turning point of $y = x^2$ is $(0, 0)$, so the new one is $(-3, -7)$'] },
      { id: 'k-box', type: 'box', kind: 'key', title: 'The rules', ordered: true, lines: ['$f(x) + a$: up $a$ — translation $\\begin{pmatrix} 0 \\\\ a \\end{pmatrix}$',
        '$f(x + a)$: left $a$ — translation $\\begin{pmatrix} -a \\\\ 0 \\end{pmatrix}$',
        '$-f(x)$: reflect in the $x$-axis',
        '$f(-x)$: reflect in the $y$-axis',
        'Outside acts on $y$ as expected; inside acts on $x$ the opposite way'] },
    ],
    questions: [],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
