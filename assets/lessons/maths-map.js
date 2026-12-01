/* The GCSE Higher maths knowledge map (Edexcel 1MA1). Two kinds of node:
   - lesson: a title from the specification, shown in the lesson list;
   - idea: a smaller prerequisite, taught inside a lesson's method (its `home` is the lesson that owns it).
   `needs` lists the nodes that must be understood first. The lesson list is ordered so that every lesson comes after the lessons it needs.
   The same file is read by the backend (scripts/build-lessons.js) so the tutor works from the same map. */
(function (root) {
  var MAP = {
    subject: 'maths',
    level: 'GCSE Higher',
    nodes: [
      // ---- lessons, in teaching order
      { id: 'notation', kind: 'lesson', title: 'Algebraic notation and substitution', spec: ['A1', 'A2'], needs: [] },
      { id: 'expanding', kind: 'lesson', title: 'Expanding brackets', spec: ['A4'], needs: ['notation'] },
      { id: 'factorising', kind: 'lesson', title: 'Factorising', spec: ['A4'], needs: ['expanding'] },
      { id: 'linear-equations', kind: 'lesson', title: 'Solving linear equations', spec: ['A17'], needs: ['notation'] },
      { id: 'rearranging', kind: 'lesson', title: 'Rearranging formulae', spec: ['A5'], needs: ['linear-equations'] },
      { id: 'functions', kind: 'lesson', title: 'Functions', spec: ['A7'], needs: ['notation'] },
      { id: 'straight-lines', kind: 'lesson', title: 'Straight-line graphs', spec: ['A8', 'A9', 'A10'], needs: ['functions', 'linear-equations'] },
      { id: 'surds', kind: 'lesson', title: 'Square roots and surds', spec: ['N7', 'N8'], needs: ['notation'] },
      { id: 'quadratic-graphs', kind: 'lesson', title: 'Quadratic graphs', spec: ['A11', 'A12'], needs: ['straight-lines', 'expanding'] },
      { id: 'solving-quadratics', kind: 'lesson', title: 'Solving quadratics by factorising', spec: ['A18'], needs: ['factorising', 'quadratic-graphs'] },
      { id: 'completing-the-square', kind: 'lesson', title: 'Completing the square', spec: ['A11', 'A18'], needs: ['solving-quadratics', 'rearranging', 'surds'] },
      { id: 'quadratic-formula', kind: 'lesson', title: 'The quadratic formula', spec: ['A18'], needs: ['completing-the-square'] },
      { id: 'graph-transformations', kind: 'lesson', title: 'Transformations of graphs', spec: ['A13'], needs: ['quadratic-graphs', 'functions'] },
      { id: 'quadratic-inequalities', kind: 'lesson', title: 'Quadratic inequalities', spec: ['A22'], needs: ['solving-quadratics'] },
      { id: 'simultaneous-quadratic', kind: 'lesson', title: 'Linear and quadratic simultaneous equations', spec: ['A19'], needs: ['solving-quadratics', 'straight-lines'] },

      // ---- ideas: the prerequisites the completing-the-square method rests on
      { id: 'variable', kind: 'idea', home: 'notation', title: 'A variable is a letter standing for a value that can change', needs: [] },
      { id: 'input-output', kind: 'idea', home: 'functions', title: 'A function turns each input into an output by a fixed rule', needs: ['variable'] },
      { id: 'function-notation', kind: 'idea', home: 'functions', title: 'f(x) means the output of f when the input is x', needs: ['input-output'] },
      { id: 'graph-of-function', kind: 'idea', home: 'functions', title: 'The graph of y = f(x): inputs across, outputs up', needs: ['function-notation'] },
      { id: 'gradient', kind: 'idea', home: 'straight-lines', title: 'Gradient: the change in y for each change of 1 in x', needs: ['graph-of-function'] },
      { id: 'y-intercept', kind: 'idea', home: 'straight-lines', title: 'The y-intercept is the output when x = 0', needs: ['graph-of-function'] },
      { id: 'y-mx-c', kind: 'idea', home: 'straight-lines', title: 'A linear function is y = mx + c', needs: ['gradient', 'y-intercept'] },
      { id: 'expand-double', kind: 'idea', home: 'expanding', title: 'Expanding a product of two brackets', needs: ['variable'] },
      { id: 'perfect-square', kind: 'idea', home: 'expanding', title: '(x + p)² = x² + 2px + p²', needs: ['expand-double'] },
      { id: 'common-factor', kind: 'idea', home: 'factorising', title: 'Taking out a common factor', needs: ['expand-double'] },
      { id: 'factorise-quadratic', kind: 'idea', home: 'factorising', title: 'Factorising x² + bx + c into two brackets', needs: ['expand-double'] },
      { id: 'inverse-operations', kind: 'idea', home: 'linear-equations', title: 'Doing the same to both sides keeps an equation true', needs: ['variable'] },
      { id: 'plus-minus-root', kind: 'idea', home: 'surds', title: 'If X² = k (k > 0) then X = ±√k', needs: ['inverse-operations'] },
      { id: 'surd-form', kind: 'idea', home: 'surds', title: 'Leaving an answer exactly, as a surd', needs: ['plus-minus-root'] },
      { id: 'quadratic-form', kind: 'idea', home: 'quadratic-graphs', title: 'A quadratic is ax² + bx + c with a ≠ 0, a product of two linear expressions', needs: ['expand-double', 'y-mx-c'] },
      { id: 'parabola-shape', kind: 'idea', home: 'quadratic-graphs', title: 'a > 0 gives a U shape, a < 0 gives an ∩ shape', needs: ['quadratic-form'] },
      { id: 'symmetry', kind: 'idea', home: 'quadratic-graphs', title: 'Two different inputs give the same output, symmetrically about a vertical line', needs: ['parabola-shape'] },
      { id: 'turning-point', kind: 'idea', home: 'quadratic-graphs', title: 'The turning point: the minimum or maximum, reached by one input only', needs: ['symmetry'] },
      { id: 'changing-gradient', kind: 'idea', home: 'quadratic-graphs', title: 'The gradient of a quadratic changes, and is zero at the turning point', needs: ['gradient', 'turning-point'] },
      { id: 'roots', kind: 'idea', home: 'solving-quadratics', title: 'Roots: the inputs that give an output of 0, where the graph meets the x-axis', needs: ['quadratic-form'] },
      { id: 'zero-product', kind: 'idea', home: 'solving-quadratics', title: 'If a product is 0, one of its factors is 0', needs: ['factorise-quadratic', 'roots'] },
      { id: 'translation', kind: 'idea', home: 'graph-transformations', title: 'y = (x + p)² + q is y = x² translated by the vector (−p, q)', needs: ['graph-of-function'] },
      { id: 'cts-half-b', kind: 'idea', home: 'completing-the-square', title: 'The number in the bracket is half the coefficient of x', needs: ['perfect-square'] },
      { id: 'cts-adjust', kind: 'idea', home: 'completing-the-square', title: 'Subtract the square of that number, then add back the constant', needs: ['cts-half-b'] },
      { id: 'cts-a-not-1', kind: 'idea', home: 'completing-the-square', title: 'When a ≠ 1, take a out of the x² and x terms first, and multiply the adjustment by a', needs: ['cts-adjust', 'common-factor'] },
      { id: 'solve-by-cts', kind: 'idea', home: 'completing-the-square', title: 'Solving a quadratic by completing the square', needs: ['cts-adjust', 'roots', 'inverse-operations', 'plus-minus-root', 'surd-form'] },
      { id: 'no-real-roots', kind: 'idea', home: 'completing-the-square', title: 'If (x + p)² equals a negative number there are no real roots', needs: ['solve-by-cts'] },
      { id: 'tp-from-cts', kind: 'idea', home: 'completing-the-square', title: 'Reading the turning point (−p, q) from (x + p)² + q', needs: ['cts-adjust', 'turning-point', 'translation'] },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = MAP;
  else { root.LM_MAPS = root.LM_MAPS || {}; root.LM_MAPS.maths = MAP; }
})(this);
