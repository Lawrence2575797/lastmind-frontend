/* Lesson: Completing the square (Edexcel GCSE Higher, A11 and A18).
   Notes blocks: h (heading), p (lines), eq (display maths), fig (diagram), box (recap / example / key point, with lines).
   `lines`: one point per line; a leading > per level makes it a sub-point (drawn with an arrow); a line that is $$...$$ is a line of working.
   Maths is TeX between $...$ (inline) and in eq blocks. `covers` names the knowledge-map ideas a block teaches.
   Diagrams are plot specs drawn by lesson.js. This file is also read by the backend (scripts/build-lessons.js), which ignores the plots. */
(function (root) {
  var G = 'green', B = 'navy', M = 'muted';
  var LESSON = {
    id: 'completing-the-square',
    subject: 'maths',
    title: 'Completing the square',
    spec: ['A11', 'A18'],
    blocks: [
      { id: 'f-h', type: 'h', text: 'Functions' },
      { id: 'f-1', type: 'p', covers: ['input-output', 'variable'], lines: ['A <b>function</b> takes an <b>input</b> and turns it into an <b>output</b>, by a fixed rule', '>you could think of the input as flour, and the output as the bread the recipe produces', '>both the input and the output are <b>variables</b>', '>>their values can change', '>>change the input, and the function’s rule decides what the output becomes'] },
      { id: 'f-fig', type: 'fig', covers: ['input-output'], machine: { input: '3', rule: 'double it, then add 1', output: '7' }, alt: 'A function machine: the input 3 goes into the rule "double it, then add 1" and the output 7 comes out.' },
      { id: 'f-2', type: 'p', covers: ['function-notation'], lines: ['A function is named with a letter, and its input is written in brackets', '>$f(x)$ is read “f of $x$”', '>>it means <i>the output of $f$ when the input is $x$</i>', 'For example, take $f(x) = 2x + 1$', '>put in $3$:', '>>$$f(3) = 2 \\times 3 + 1 = 7$$', '>put in $-2$:', '>>$$f(-2) = 2 \\times (-2) + 1 = -3$$'] },
      { id: 'f-3', type: 'p', covers: ['graph-of-function'], lines: ['On a graph', '>the input goes along the horizontal axis', '>the output goes up the vertical axis', '>>so we usually call the output $y$, and write $y = f(x)$', '>every point $(x, y)$ on the graph is one input paired with its output'] },

      { id: 'l-h', type: 'h', text: 'Linear functions' },
      { id: 'l-fig', type: 'fig', covers: ['gradient', 'y-intercept'], plot: {
        x: [-2, 3], y: [-3, 7], w: 520, h: 380,
        curves: [{ fn: function (x) { return 2 * x + 1; }, color: G, label: 'y = 2x + 1', labelAt: 2.6, labelSide: 'left' }],
        lines: [{ from: [1, 3], to: [2, 3], color: B, width: 2 }, { from: [2, 3], to: [2, 5], color: B, width: 2 }],
        dots: [{ at: [0, 1], color: G, label: 'y-intercept (0, 1)', pos: 'se' }],
        labels: [{ at: [1.5, 3], text: '1 across', color: B, pos: 's' }, { at: [2, 4], text: '2 up', color: B, pos: 'e' }],
      }, alt: 'The straight line y = 2x + 1. It crosses the y-axis at (0, 1). A step of 1 across from x = 1 to x = 2 goes 2 up, from y = 3 to y = 5.' },
      { id: 'l-1', type: 'p', covers: ['y-intercept'], lines: ['Start where the input is $0$', '>the output there is where the graph crosses the $y$-axis', '>>this is the <b>$y$-intercept</b>, called $c$', '>>on this graph, $c = 1$'] },
      { id: 'l-2', type: 'p', covers: ['gradient'], lines: ['Now move $1$ to the right', '>the change in $y$ for a change of $1$ in $x$ is the <b>gradient</b>, called $m$', '>in general:'] },
      { id: 'l-eq1', type: 'eq', covers: ['gradient'], tex: 'm = \\frac{\\text{change in } y}{\\text{change in } x}' },
      { id: 'l-3', type: 'p', covers: ['gradient', 'y-mx-c'], lines: ['So the gradient is a ratio', '>here, every step of $1$ across goes $2$ up, so $m = 2$', 'For a straight line, the gradient is the same everywhere', '>that is what makes it straight'] },
      { id: 'l-4', type: 'p', covers: ['y-mx-c'], lines: ['To find the output for any input $x$', '>start at the value when $x = 0$, which is $c$', '>add $m$ for every one of the $x$ steps you have taken', '>>$$y = c + m \\times x$$', '>>this is usually written:'] },
      { id: 'l-eq2', type: 'eq', covers: ['y-mx-c'], tex: 'y = mx + c' },
      { id: 'l-5', type: 'p', covers: ['y-mx-c'], lines: ['A linear function turns each input into exactly one output', '>and, as long as $m \\neq 0$, no two inputs share an output'] },

      { id: 'q-h', type: 'h', text: 'Quadratic functions' },
      { id: 'q-1', type: 'p', covers: ['quadratic-form', 'expand-double'], lines: ['Multiply two linear expressions together and you get a <b>quadratic</b>', '>the highest power of $x$ is now $2$', '>>which is why a quadratic is called a higher-order function than a linear one'] },
      { id: 'q-recap', type: 'box', kind: 'recap', title: 'Expanding two brackets', covers: ['expand-double'], lines: ['Multiply each term in the first bracket by each term in the second', '>$$(x + 1)(x - 3) = x^2 - 3x + x - 3$$', 'Then collect like terms', '>$$= x^2 - 2x - 3$$'] },
      { id: 'q-2', type: 'p', covers: ['quadratic-form'], lines: ['Every quadratic can be written in the form'] },
      { id: 'q-eq1', type: 'eq', covers: ['quadratic-form'], tex: 'y = ax^2 + bx + c, \\qquad a \\neq 0' },
      { id: 'q-3', type: 'p', covers: ['quadratic-form'], lines: ['$a$ is the <b>coefficient</b> of $x^2$', '$b$ is the coefficient of $x$', '$c$ is the constant term'] },
      { id: 'q-fig1', type: 'fig', covers: ['symmetry', 'turning-point'], plot: {
        x: [-2.5, 4.5], y: [-5, 6], w: 560, h: 400,
        curves: [{ fn: function (x) { return x * x - 2 * x - 3; }, color: G, label: 'y = x² − 2x − 3', labelAt: 3.9, labelSide: 'left' }],
        lines: [{ from: [-2.5, -3], to: [4.5, -3], color: B, dash: true }, { from: [1, -5], to: [1, 6], color: M, dash: true }],
        dots: [{ at: [0, -3], color: B }, { at: [2, -3], color: B }, { at: [1, -4], color: G, label: 'turning point (1, −4)', pos: 'se' }],
        labels: [{ at: [-2.5, -3], text: 'x = 0 and x = 2', color: B, pos: 'e', dy: 14 }, { at: [-2.5, -3], text: 'both give y = −3', color: B, pos: 'e', dy: 31 }, { at: [1, 5.4], text: 'line of symmetry x = 1', color: M, pos: 'e' }],
      }, alt: 'The U-shaped graph of y = x² − 2x − 3. A dashed horizontal line at y = −3 meets the curve at x = 0 and x = 2. A dashed vertical line x = 1 is the line of symmetry, through the turning point (1, −4).' },
      { id: 'q-4', type: 'p', covers: ['symmetry'], lines: ['A quadratic can give the <b>same output for two different inputs</b>', '>here, $x = 0$ and $x = 2$ both give $y = -3$', '>those two inputs always sit the same distance either side of a vertical <b>line of symmetry</b>'] },
      { id: 'q-5', type: 'p', covers: ['turning-point'], lines: ['The one exception is the <b>turning point</b>', '>it is on the line of symmetry, where the graph changes direction', '>its output is reached by only one input', 'For $y = x^2 - 2x - 3$, the turning point is $(1, -4)$', '>it is the lowest point of the curve: a <b>minimum</b>'] },
      { id: 'q-fig2', type: 'fig', covers: ['parabola-shape'], plots: [
        { x: [-3, 3], y: [-1.5, 8], w: 300, h: 280, noTicks: true, curves: [{ fn: function (x) { return x * x; }, color: G }], dots: [{ at: [0, 0], color: G, label: 'minimum', pos: 'se', dx: 2 }], labels: [{ at: [0, 7.4], text: 'a > 0', color: G, pos: 'e', dx: 12 }] },
        { x: [-3, 3], y: [-8, 1.5], w: 300, h: 280, noTicks: true, curves: [{ fn: function (x) { return -x * x; }, color: B }], dots: [{ at: [0, 0], color: B, label: 'maximum', pos: 'ne', dx: 2, dy: -4 }], labels: [{ at: [0, -7.4], text: 'a < 0', color: B, pos: 'e', dx: 12 }] },
      ], alt: 'Two parabolas side by side: y = x², a U shape with a minimum, labelled a > 0; and y = −x², an upside-down U with a maximum, labelled a < 0.' },
      { id: 'q-6', type: 'p', covers: ['parabola-shape'], lines: ['The sign of $a$ decides the shape', '>$a > 0$: a U shape, with a minimum', '>$a < 0$: an ∩ shape, with a maximum'] },
      { id: 'q-fig3', type: 'fig', covers: ['changing-gradient'], plot: {
        x: [-3, 3], y: [-1, 10], w: 520, h: 380,
        curves: [{ fn: function (x) { return x * x + 1; }, color: G, label: 'y = x² + 1', labelAt: 2.7, labelSide: 'left' }],
        tangents: [{ x: -2, len: 2.6, color: B, label: 'steep, going down', pos: 'w', dx: -6 }, { x: 0, len: 2.4, color: B, label: 'gradient 0', pos: 'n', dy: -6 }, { x: 1.4, len: 2.6, color: B, label: 'steep, going up', pos: 'e', dx: 6 }],
      }, alt: 'The curve y = x² + 1 with straight lines touching it at x = −2 (steep, going down), x = 0 (flat: gradient 0, at the turning point) and x = 1.4 (steep, going up).' },
      { id: 'q-7', type: 'p', covers: ['changing-gradient'], lines: ['The gradient of a quadratic is <b>not constant</b>', '>far from the turning point, the curve is steep', '>close to it, the curve flattens', '>at the turning point itself, the gradient is $0$', '>>that is exactly where the curve stops going down and starts going up', 'You will not need to calculate this gradient at GCSE', '>if you want to see how, ask LastMind'] },

      { id: 'r-h', type: 'h', text: 'Roots' },
      { id: 'r-1', type: 'p', covers: ['roots'], lines: ['Solving a quadratic means finding the inputs that make the output $0$', '>$$ax^2 + bx + c = 0$$', '>these inputs are the <b>roots</b> (or solutions)', 'On the graph, the roots are where the curve meets the $x$-axis', '>because that is where $y = 0$'] },
      { id: 'r-2', type: 'p', covers: ['zero-product', 'factorise-quadratic'], lines: ['Sometimes factorising finds them', '>$$x^2 - 2x - 3 = (x + 1)(x - 3) = 0$$', '>a product can only be $0$ if one of its factors is $0$', '>>$x + 1 = 0$, so $x = -1$', '>>$x - 3 = 0$, so $x = 3$', 'Check the first graph: it crosses the $x$-axis at exactly these two points'] },
      { id: 'r-3', type: 'p', covers: ['roots'], lines: ['Most quadratics do not factorise with whole numbers', '>$x^2 + 6x + 2$ is one of them', '<b>Completing the square</b> works for every quadratic', '>and it also tells you where the turning point is'] },

      { id: 'c-h', type: 'h', text: 'Completing the square' },
      { id: 'c-1', type: 'p', covers: ['perfect-square'], lines: ['Start with a squared bracket, and expand it:'] },
      { id: 'c-eq1', type: 'eq', covers: ['perfect-square'], tex: '\\begin{aligned} (x + 3)^2 &= (x + 3)(x + 3) \\\\ &= x^2 + 3x + 3x + 9 \\\\ &= x^2 + 6x + 9 \\end{aligned}' },
      { id: 'c-2', type: 'p', covers: ['cts-half-b', 'perfect-square'], lines: ['The $x$ term comes out as $6x$ because the $3$ in the bracket is counted twice', '>so the coefficient of $x$ is double the number in the bracket', '>>so the <b>number in the bracket is half the coefficient of $x$</b>', 'In general:'] },
      { id: 'c-eq2', type: 'eq', covers: ['perfect-square'], tex: '(x + p)^2 = x^2 + 2px + p^2' },
      { id: 'c-fig', type: 'fig', covers: ['cts-half-b', 'perfect-square'], square: { b: 6, half: 3 }, alt: 'An area picture of x² + 6x: a square of side x, with the 6x split into two strips of 3 by x placed on two sides. A 3 by 3 corner, area 9, is missing; adding it would complete a square of side x + 3.' },
      { id: 'c-3', type: 'p', covers: ['cts-half-b'], lines: ['The picture shows where the name comes from', '>split $6x$ into two strips of $3 \\times x$', '>put them on two sides of the $x \\times x$ square', '>>the shape is a square of side $x + 3$, with one corner missing', '>>that corner is $3 \\times 3 = 9$'] },
      { id: 'c-4', type: 'p', covers: ['cts-adjust'], lines: ['Now take $x^2 + 6x + 2$', '>half of $6$ is $3$, so the square we want is $(x + 3)^2$', '>but $(x + 3)^2$ means $x^2 + 6x + 9$', '>>it has $9$ where we need $2$', '>>so take the $9$ away again, and add the $2$ back:'] },
      { id: 'c-eq3', type: 'eq', covers: ['cts-adjust'], tex: '\\begin{aligned} x^2 + 6x + 2 &= (x + 3)^2 - 9 + 2 \\\\ &= (x + 3)^2 - 7 \\end{aligned}' },
      { id: 'c-5', type: 'p', covers: ['cts-adjust'], lines: ['Nothing has changed except the way the quadratic is written', '>expand $(x + 3)^2 - 7$ and you get $x^2 + 6x + 2$ back', 'The general pattern is:'] },
      { id: 'c-eq4', type: 'eq', covers: ['cts-adjust'], tex: 'x^2 + bx + c = \\left(x + \\tfrac{b}{2}\\right)^2 - \\left(\\tfrac{b}{2}\\right)^2 + c' },
      { id: 'c-ex1', type: 'box', kind: 'example', title: 'A negative coefficient of x', covers: ['cts-adjust'], lines: ['Write $x^2 - 10x + 7$ in the form $(x + p)^2 + q$', '>half of $-10$ is $-5$', '>>$$\\begin{aligned} x^2 - 10x + 7 &= (x - 5)^2 - 25 + 7 \\\\ &= (x - 5)^2 - 18 \\end{aligned}$$', 'The sign in the bracket follows the sign of $b$', 'The number taken away, $25$, is always positive', '>because it is a square'] },
      { id: 'c-ex2', type: 'box', kind: 'example', title: 'An odd coefficient of x', covers: ['cts-adjust'], lines: ['Write $x^2 + 5x - 3$ in the form $(x + p)^2 + q$', '>half of $5$ is $\\tfrac{5}{2}$', '>>$$\\begin{aligned} x^2 + 5x - 3 &= \\left(x + \\tfrac{5}{2}\\right)^2 - \\tfrac{25}{4} - 3 \\\\ &= \\left(x + \\tfrac{5}{2}\\right)^2 - \\tfrac{37}{4} \\end{aligned}$$', 'Keep fractions exact', '>decimals hide errors'] },
      { id: 'c-6', type: 'p', covers: ['cts-a-not-1', 'common-factor'], lines: ['When the coefficient of $x^2$ is not $1$', '>take it out as a <b>common factor</b> of the $x^2$ and $x$ terms first', '>complete the square inside the bracket', '>multiply back out', '>>the amount you take away is multiplied by $a$ too'] },
      { id: 'c-ex3', type: 'box', kind: 'example', title: 'When a is not 1', covers: ['cts-a-not-1'], lines: ['Write $2x^2 + 12x + 5$ in the form $a(x + p)^2 + q$', '>$$\\begin{aligned} 2x^2 + 12x + 5 &= 2(x^2 + 6x) + 5 \\\\ &= 2\\left[(x + 3)^2 - 9\\right] + 5 \\\\ &= 2(x + 3)^2 - 18 + 5 \\\\ &= 2(x + 3)^2 - 13 \\end{aligned}$$', 'The $-9$ became $-18$', '>because it was inside the bracket being multiplied by $2$', 'Check by expanding:', '>$$2(x^2 + 6x + 9) - 13 = 2x^2 + 12x + 5$$'] },

      { id: 's-h', type: 'h', text: 'Solving by completing the square' },
      { id: 's-1', type: 'p', covers: ['solve-by-cts', 'inverse-operations', 'plus-minus-root'], lines: ['Once a quadratic is a completed square, the only $x$ left is inside the bracket', '>so it can be solved by undoing one step at a time', '>>doing the same to both sides each time'] },
      { id: 's-eq1', type: 'eq', covers: ['solve-by-cts'], tex: '\\begin{aligned} x^2 + 6x + 2 &= 0 \\\\ (x + 3)^2 - 7 &= 0 \\\\ (x + 3)^2 &= 7 \\\\ x + 3 &= \\pm\\sqrt{7} \\\\ x &= -3 \\pm \\sqrt{7} \\end{aligned}' },
      { id: 's-2', type: 'p', covers: ['plus-minus-root'], lines: ['The $\\pm$ matters', '>both $\\sqrt{7}$ and $-\\sqrt{7}$ square to $7$', '>>so both are possible values of $x + 3$', '>>and a quadratic can have two roots'] },
      { id: 's-3', type: 'p', covers: ['surd-form'], lines: ['Leave the answer as a <b>surd</b>: $x = -3 \\pm \\sqrt{7}$', '>unless the question asks for decimals', '>>then $x = -0.354$ or $x = -5.65$ (to 3 significant figures)'] },
      { id: 's-fig', type: 'fig', covers: ['solve-by-cts', 'symmetry'], plot: {
        x: [-7.5, 1.5], y: [-8.8, 4.5], w: 560, h: 400,
        curves: [{ fn: function (x) { return (x + 3) * (x + 3) - 7; }, color: G, label: 'y = (x + 3)² − 7', labelAt: -6.25, labelSide: 'right' }],
        lines: [{ from: [-3, -8], to: [-3, 4], color: M, dash: true }],
        dots: [{ at: [-3 + Math.sqrt(7), 0], color: B, label: '−3 + √7', pos: 'nw' }, { at: [-3 - Math.sqrt(7), 0], color: B, label: '−3 − √7', pos: 'ne' }, { at: [-3, -7], color: G, label: '(−3, −7)', pos: 's' }],
      }, alt: 'The graph of y = (x + 3)² − 7, crossing the x-axis at −3 − √7 and −3 + √7, symmetric about the dashed line x = −3, with its minimum at (−3, −7).' },
      { id: 's-4', type: 'p', covers: ['solve-by-cts', 'symmetry'], lines: ['The two roots sit $\\sqrt{7}$ either side of $x = -3$', '>that is the line of symmetry', '>>the method and the graph agree'] },
      { id: 's-5', type: 'p', covers: ['no-real-roots'], lines: ['If completing the square leads to $(x + p)^2$ equal to a <b>negative</b> number', '>there are <b>no real roots</b>', '>>no number squares to a negative', '>>the graph never reaches the $x$-axis'] },

      { id: 't-h', type: 'h', text: 'Turning points' },
      { id: 't-1', type: 'p', covers: ['turning-point'], lines: ['The simplest quadratic is $y = x^2$', '>a square is never negative', '>>so the smallest output is $0$, at $x = 0$', '>>its turning point is the minimum $(0, 0)$'] },
      { id: 't-2', type: 'p', covers: ['tp-from-cts'], lines: ['In the same way, $(x + p)^2$ is never negative', '>it is $0$ only when $x = -p$', '>>so $y = (x + p)^2 + q$ has its smallest value, $q$, at $x = -p$:'] },
      { id: 't-eq1', type: 'eq', covers: ['tp-from-cts'], tex: 'y = (x + p)^2 + q \\quad\\text{has turning point}\\quad (-p,\\ q)' },
      { id: 't-fig', type: 'fig', covers: ['translation', 'tp-from-cts'], plot: {
        x: [-3, 5], y: [-4.8, 6], w: 560, h: 400,
        curves: [{ fn: function (x) { return x * x; }, color: M, dash: true, label: 'y = x²', labelAt: -2.3, labelSide: 'right' }, { fn: function (x) { return (x - 2) * (x - 2) - 3; }, color: G, label: 'y = (x − 2)² − 3', labelAt: 4.55, labelSide: 'left' }],
        lines: [{ from: [0, 0], to: [2, -3], color: B, arrow: true, width: 2 }],
        dots: [{ at: [0, 0], color: M }, { at: [2, -3], color: G, label: '(2, −3)', pos: 's' }],
        labels: [{ at: [1, -1.5], text: '2 right, 3 down', color: B, pos: 'ne' }],
      }, alt: 'The dashed graph of y = x² and the graph of y = (x − 2)² − 3, which is the same shape moved 2 right and 3 down, so its minimum moves from (0, 0) to (2, −3).' },
      { id: 't-3', type: 'p', covers: ['translation'], lines: ['This is the graph of $y = x^2$, moved', '>the turning point goes from $(0, 0)$ to $(-p, q)$', '>that movement is a <b>translation</b> by the vector $\\begin{pmatrix} -p \\\\ q \\end{pmatrix}$', 'The number inside the bracket moves the graph across', '>the opposite way to its sign', 'The number outside the bracket moves it up or down', '>the same way as its sign'] },
      { id: 't-ex1', type: 'box', kind: 'example', title: 'Reading off a minimum', covers: ['tp-from-cts'], lines: ['$$y = x^2 + 6x + 2 = (x + 3)^2 - 7$$', 'So the turning point is $(-3, -7)$', '>it is a minimum, because $a = 1 > 0$', '>the line of symmetry is $x = -3$'] },
      { id: 't-4', type: 'p', covers: ['tp-from-cts', 'parabola-shape', 'cts-a-not-1'], lines: ['For $y = a(x + p)^2 + q$, the turning point is still $(-p, q)$', '>multiplying by $a$ does not change where the bracket is $0$', '>if $a > 0$ it is a minimum', '>if $a < 0$ it is a maximum'] },
      { id: 't-ex2', type: 'box', kind: 'example', title: 'Finding a maximum', covers: ['tp-from-cts', 'cts-a-not-1'], lines: ['Find the turning point of $y = -x^2 + 4x + 1$', '>$$\\begin{aligned} -x^2 + 4x + 1 &= -(x^2 - 4x) + 1 \\\\ &= -\\left[(x - 2)^2 - 4\\right] + 1 \\\\ &= -(x - 2)^2 + 5 \\end{aligned}$$', 'The turning point is $(2, 5)$', '>it is a maximum, because the squared bracket is subtracted', '>>$y$ can never be more than $5$'] },

      { id: 'k-box', type: 'box', kind: 'key', title: 'The method', covers: ['cts-half-b', 'cts-adjust', 'cts-a-not-1', 'tp-from-cts'], ordered: true, lines: ['If $a \\neq 1$, take $a$ out of the $x^2$ and $x$ terms', 'Halve the coefficient of $x$', '>that is the number in the bracket', 'Subtract the square of that number', '>multiplied by $a$ if you took $a$ out', '>keep the constant', 'Check by expanding', 'To solve: make the bracket the subject, then square root both sides with $\\pm$', 'The turning point of $a(x + p)^2 + q$ is $(-p, q)$', '>a minimum if $a > 0$, a maximum if $a < 0$'] },
    ],
    questions: [
      { id: 'q1', marks: 2, tex: 'Write $x^2 + 8x + 5$ in the form $(x + p)^2 + q$, where $p$ and $q$ are integers.' },
      { id: 'q2', marks: 2, tex: 'Write $x^2 - 6x + 1$ in the form $(x + a)^2 + b$.' },
      { id: 'q3', marks: 2, tex: 'Write $x^2 + 3x - 1$ in the form $(x + p)^2 + q$.' },
      { id: 'q4', marks: 3, tex: 'Write $2x^2 + 8x - 3$ in the form $a(x + b)^2 + c$, where $a$, $b$ and $c$ are integers.' },
      { id: 'q5', marks: 3, tex: 'Solve $x^2 + 4x - 7 = 0$ by completing the square. Give your answers in the form $p \\pm \\sqrt{q}$.' },
      { id: 'q6', marks: 3, tex: 'The curve $y = x^2 - 10x + 30$ has one turning point. Find the coordinates of the turning point.' },
      { id: 'q7', marks: 2, tex: 'Show that $x^2 - 6x + 11 > 0$ for all values of $x$.' },
      { id: 'q8', marks: 4, tex: '(a) Write $3x^2 - 12x + 7$ in the form $a(x - b)^2 + c$.<br>(b) Hence write down the coordinates of the turning point of the curve $y = 3x^2 - 12x + 7$.' },
      { id: 'q9', marks: 3, tex: 'Write $-x^2 + 6x - 4$ in the form $-(x + p)^2 + q$. Hence state the coordinates of the maximum point of $y = -x^2 + 6x - 4$.' },
      { id: 'q10', marks: 4, tex: 'Solve $2x^2 - 8x + 3 = 0$ by completing the square. Give your answers correct to 3 significant figures.' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
