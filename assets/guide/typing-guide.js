/* LastMind: the guide to typing maths with the keyboard shortcuts. Every example is what the editor really does: one keyboard, with the maths
   shortcuts applying wherever the writing around the cursor is maths (after a number, a variable, a maths sign, or inside a power, fraction or root). */
(function () {
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  // the pieces of a key sequence: a key to press, text to type, and "then"
  var K = function (k) { return '<kbd>' + esc(k) + '</kbd>'; };
  var T = function (t) { return '<span class="tg-t">' + esc(t) + '</span>'; };
  var D = function (t) { return '<span class="tg-d">' + esc(t) + '</span>'; };   // words of instruction, not typed
  var P = ' + ';
  var THEN = '<span class="tg-then">then</span>';
  var seq = function () { return Array.prototype.slice.call(arguments).join(' '); };
  var tex = function (s) {
    try { return window.katex ? window.katex.renderToString(s, { throwOnError: false }) : esc(s); } catch (e) { return esc(s); }
  };

  var SECTIONS = [
    { id: 'how', title: 'How it works', intro: [
      'There is one keyboard for everything. You never switch between writing and maths.',
      'For powers, fractions, roots and times signs, LastMind looks at what is just before the cursor. Straight after a number, a variable such as <b>x</b>, a maths sign such as <b>=</b>, or inside a power, fraction or root, they turn into maths. After an ordinary word they stay as typed, so <b>and/or</b> stays as you typed it, but <b>3/4</b> becomes a fraction.',
      '<kbd>Shift</kbd> with a letter is always maths: a Greek letter, or one of the symbols below. For an ordinary capital letter, use <kbd>Caps Lock</kbd>.',
    ] },
    { id: 'new', title: 'New shortcuts', intro: ['Added recently. Each one is also in its own section below.'], rows: [
      [seq(T('x'), K('Caps Lock'), D('on,'), K('Shift') + P + K('A'), K('Ctrl') + P + K('0')), 'x \\to \\infty', 'Caps Lock + Shift + A is the arrow for “tends to”. Ctrl + 0 is infinity.'],
      [seq(T('='), K('Caps Lock'), D('on,'), K('Shift') + P + K('P')), '= \\prod_{\\square}^{\\square}', 'Caps Lock + Shift + P is capital pi, for a product.'],
      [seq(T('C'), K('Ctrl') + P + K('/'), T('r')), '\\underset{r}{C}', 'Ctrl + / puts a small box under the letter or number before the cursor.'],
      [seq(T('x'), K('Ctrl') + P + K('.')), '\\dot{x}', 'Ctrl + . puts a dot over the letter before the cursor.'],
      [seq(T('x'), K('/'), T('2 y'), K('→'), T(' + 1')), '\\frac{x}{2\\,y} + 1', 'Spaces stay in the bottom of a fraction. Only the right arrow takes you out.'],
      [seq(T('f(x) ='), K('{'), K('{')), 'f(x) = \\begin{cases} \\square & \\square \\\\ \\square & \\square \\end{cases}', 'Two curly brackets start a piecewise function. Tab moves along; Enter in the last condition adds a case.'],
      [seq(T('u'), K('_'), T('n'), K('Enter')), 'u_{n}', 'Enter inside a power, subscript or heading starts the new line at the ordinary size.'],
    ] },
    { id: 'powers', title: 'Powers and subscripts', intro: ['A power starts with ^ and a subscript with _, straight after a letter, number or bracket. Whatever you type next goes up or down, until you press Space or the right arrow. Enter also leaves it and starts a new line at the ordinary size.'], rows: [
      [seq(T('x'), K('^'), T('2')), 'x^{2}', 'The 2 is typed small and raised.'],
      [seq(T('x'), K('^'), T('2'), K('Space'), T('+ 1')), 'x^{2} + 1', 'Space takes you back down to full size, so you can carry on.'],
      [seq(T('e'), K('^'), T('2x'), K('→'), T('+ 3')), 'e^{2x} + 3', 'Everything up to the arrow stays in the power, so powers can be whole expressions.'],
      [seq(T('a'), K('_'), T('1')), 'a_{1}', 'A subscript, for sequences or the first term.'],
      [seq(T('u'), K('_'), T('n+1'), K('Space'), T('= 2u'), K('_'), T('n')), 'u_{n+1} = 2u_{n}', 'A recurrence relation, in one line.'],
    ] },
    { id: 'fractions', title: 'Fractions', intro: ['A slash after a number, a bracket or a short variable builds a real fraction. The cursor drops into the bottom box. Spaces can go in the bottom like anywhere else; the right arrow takes you out of it.'], rows: [
      [seq(T('3'), K('/'), T('4')), '\\frac{3}{4}', 'The number before the slash becomes the top.'],
      [seq(T('(x+1)'), K('/'), T('2')), '\\frac{x+1}{2}', 'After a closing bracket, everything inside the brackets goes on top, and the brackets disappear.'],
      [seq(T('x'), K('/'), T('3'), K('→'), T(' + 1')), '\\frac{x}{3} + 1', 'The right arrow leaves the bottom box.'],
      [seq(T('1'), K('/'), T('x'), K('^'), T('2')), '\\frac{1}{x^{2}}', 'Powers, roots and other shortcuts work inside a fraction too.'],
      [seq(D('and'), K('/'), T('or')), '\\text{and/or}', 'After a word it is just a slash.'],
    ] },
    { id: 'roots', title: 'Square roots and other roots', intro: ['The tilde key ~ starts a root after a number or a maths sign. Its top line grows over whatever you type. Press the right arrow or Tab to come out.'], rows: [
      [seq(T('x ='), K('~'), T('5')), 'x = \\sqrt{5}', 'A square root after an equals sign.'],
      [seq(T('2'), K('~'), T('3')), '2\\sqrt{3}', 'After a number, for surds.'],
      [seq(T('= '), K('~'), T('b'), K('^'), T('2'), K('Space'), T('− 4ac'), K('→')), '= \\sqrt{b^{2} - 4ac}', 'The line covers everything until you press the arrow.'],
      [seq(T('='), K('Caps Lock'), D('on,'), K('~'), T('3'), K('Space'), T('27')), '= \\sqrt[3]{27}', 'With Caps Lock on, the root has a small box for its index (here a cube root). Type the index, press Space, then type what goes under the root.'],
    ] },
    { id: 'signs', title: 'Signs and symbols', intro: ['Some signs are made from two keys typed one after the other.'], rows: [
      [seq(T('x'), K('Ctrl') + P + K('8'), T('3')), 'x \\times 3', 'Ctrl + 8 types a times sign. Shift + 8 types an ordinary star, *.'],
      [seq(T('x'), K('<'), K('=')), 'x \\le', 'Less than or equal to.'],
      [seq(T('x'), K('>'), K('=')), 'x \\ge', 'Greater than or equal to.'],
      [seq(T('a'), K('!'), K('=')), 'a \\ne', 'Not equal to.'],
      [seq(T('a'), K('='), K('=')), 'a \\equiv', 'The identity sign, for “is identically equal to”.'],
      [seq(T('π'), K('~'), K('~'), T('3.14')), '\\pi \\approx 3.14', 'Two tildes in a row: approximately equal to.'],
      [seq(K('Ctrl') + P + K('-'), D('after x')), '\\bar{x}', 'A bar over the letter or word before the cursor, such as the mean x̄. Press it again straight after to take the bar off.'],
      [seq(T('c'), K('Space'), K('Shift') + P + K('E')), 'c \\in', 'Shift + E is “belongs to the set of”.'],
      [seq(T('x'), K('Caps Lock'), D('on,'), K('Shift') + P + K('A'), K('Ctrl') + P + K('0')), 'x \\to \\infty', 'With Caps Lock on, Shift + A is the arrow for “tends to”. Ctrl + 0 types infinity (Ctrl + N does too in a browser that allows it; Chrome and Edge keep Ctrl + N for a new window).'],
      [seq(T('C'), K('Ctrl') + P + K('/'), T('r')), '\\underset{r}{C}', 'Ctrl + / puts a small box under the letter or number before the cursor, with no fraction line, as in nCr. Type in it, then Space or the right arrow to carry on.'],
    ] },
    { id: 'greek', title: 'Greek letters', intro: ['Shift and a letter always gives the Greek letter, anywhere in a box. With Caps Lock on, Shift and a letter gives the capital Greek letter; without Shift, Caps Lock gives ordinary capitals.'], rows: [
      [seq(T('2'), K('Shift') + P + K('P'), T('r')), '2\\pi r', 'Shift + P is π.'],
      [seq(T('sin'), K('Shift') + P + K('T')), '\\sin\\theta', 'Shift + T is θ.'],
      [seq(T('x ='), K('Shift') + P + K('A')), 'x = \\alpha', 'After a maths sign and a space.'],
      [seq(K('Caps Lock'), D('on,'), T('2'), K('Shift') + P + K('D')), '2\\Delta', 'With Caps Lock, the capital: Δ for a change.'],
      [seq(T('='), K('Caps Lock'), D('on,'), K('Shift') + P + K('S')), '= \\sum_{\\square}^{\\square}', 'Capital sigma with boxes above and below for the limits of a sum.'],
      [seq(T('='), K('Caps Lock'), D('on,'), K('Shift') + P + K('P')), '= \\prod_{\\square}^{\\square}', 'Capital pi, with the same boxes, for a product.'],
    ], extra: '<p><b>The letters:</b> ' + [['A', 'α'], ['B', 'β'], ['Y', 'γ'], ['D', 'δ'], ['T', 'θ'], ['L', 'λ'], ['U', 'μ'], ['P', 'π'], ['S', 'σ'], ['X', 'χ'], ['W', 'ω']].map(function (p) { return K(p[0]) + ' ' + p[1]; }).join(' &nbsp; ') + '</p>' },
    { id: 'functions', title: 'Functions and calculus', intro: ['Function notation, derivatives and integrals each have their own shortcut.'], rows: [
      [seq(T('='), K('Shift') + P + K('F')), '= f(x)', 'Shift + F types f(x) in maths.'],
      [seq(T('F'), K('('), D('at the start of a line')), 'f(x)', 'A capital F and an opening bracket at the start of a line also gives f(x).'],
      [seq(T('='), K('Shift') + P + K('F'), K("'")), "= f'(x)", "An apostrophe straight after f(x) gives the derivative; press it again for f''(x)."],
      [seq(T('='), K('Shift') + P + K('I')), '= \\int', 'Shift + I is the integral sign.'],
      [seq(T('='), K('Shift') + P + K('I'), K('d'), T('2'), K('↓'), T('0'), K('Space')), '= \\int_{0}^{2}', 'Press d straight after the integral sign for limit boxes. Type the top, press ↓ or Tab for the bottom, then Space to carry on.'],
      [seq(T('∫ 2x dx = [x'), K('^'), T('2'), K('Space'), K(']')), '\\int 2x\\,dx = \\left[x^{2}\\right]_{\\square}^{\\square}', 'On a line with an integral sign, closing a square bracket adds limit boxes to it, for evaluating between limits. Square brackets anywhere else stay as they are.'],
      [seq(K('Ctrl') + P + K('D')), '\\partial', 'The partial derivative sign.'],
      [seq(T('x'), K('Ctrl') + P + K('.')), '\\dot{x}', 'A dot over the letter before the cursor: Newton’s notation for a rate of change with time.'],
      [seq(T('x'), K('Ctrl') + P + K('.'), K('Ctrl') + P + K('.')), '\\ddot{x}', 'Press it again for two dots, and a third time to take them off.'],
    ] },
    { id: 'matrices', title: 'Matrices and piecewise functions', intro: ['Shift + M starts a matrix. Type its size, then fill the cells. Two curly brackets {{ start a piecewise function.'], rows: [
      [seq(T('A ='), K('Shift') + P + K('M'), T('(2*2)'), K('Enter')), 'A = \\begin{pmatrix} \\square & \\square \\\\ \\square & \\square \\end{pmatrix}', 'Type the size as rows*columns inside the brackets, then press ) or Enter.'],
      [seq(K('Tab'), D('or the arrows')), '\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}', 'Move from cell to cell.'],
      [seq(K('→'), D('from the last cell,'), K('^'), T('−1')), '\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}^{-1}', 'Leave the matrix, then add a power such as the inverse.'],
      [seq(T('f(x) ='), K('{'), K('{'), T('2x'), K('Tab'), T('x > 0'), K('Tab'), T('0'), K('Tab'), T('x ≤ 0')), 'f(x) = \\begin{cases} 2x & x > 0 \\\\ 0 & x \\le 0 \\end{cases}', 'Two curly brackets start a piecewise function: the expression on the left, its condition on the right. Tab moves between them.'],
      [seq(K('Enter'), D('in the last condition')), '\\begin{cases} \\square & \\square \\\\ \\square & \\square \\\\ \\square & \\square \\end{cases}', 'Adds another case. Press Enter again on the empty case to take it away and carry on after the bracket.'],
    ] },
    { id: 'layout', title: 'Laying out working', intro: ['Working reads best one step per line, with the equals signs lined up down the page.'], rows: [
      [seq(K('Enter'), THEN, K('Space'), T('= 2x + 6')), '\\begin{aligned} 3(x+2) &= 3x + 6 \\\\ &= 2x + 6 \\end{aligned}', 'A Space at the very start of a new line lines it up under the right-hand side of the equals sign on the line above.'],
      [seq(K('('), D('and'), K(')')), '(x + 3)(x - 2)', 'Brackets are drawn as maths brackets.'],
    ] },
  ];

  function rowsHtml(rows) {
    return '<div class="tg-rows" role="table"><div class="tg-row tg-head" role="row"><span role="columnheader">You type</span><span role="columnheader">You get</span><span role="columnheader">What it does</span></div>'
      + rows.map(function (r) { return '<div class="tg-row" role="row"><div class="tg-keys" role="cell">' + r[0] + '</div><div class="tg-got" role="cell">' + tex(r[1]) + '</div><div class="tg-why" role="cell">' + r[2] + '</div></div>'; }).join('') + '</div>';
  }

  function render(host, o) {
    host.innerHTML = '<section class="tg" aria-labelledby="tgTitle">'
      + '<div class="tg-hero"><h1 class="lib-title" id="tgTitle">Typing maths</h1><p class="tg-lead">Write maths as fast as you write words. Every shortcut below works in every box on LastMind: lessons, practice, your notes and the chat.</p></div>'
      + '<nav class="tg-nav" aria-label="Sections">' + SECTIONS.map(function (s) { return '<a href="#tg-' + s.id + '">' + esc(s.title) + '</a>'; }).join('') + '</nav>'
      + '<div class="tg-try"><h2>Try it here</h2><p>Type any example from this page into this box to see it work.</p><div class="tg-try-box"></div></div>'
      + SECTIONS.map(function (s) {
        return '<article class="tg-card" id="tg-' + s.id + '"><h2>' + esc(s.title) + '</h2>' + s.intro.map(function (p) { return '<p>' + p + '</p>'; }).join('') + (s.rows ? rowsHtml(s.rows) : '') + (s.extra || '') + '</article>';
      }).join('')
      + '<p class="tg-tip">Nothing here needs a menu or a button. If a slash, star or tilde types ordinary text when you wanted maths, put a number, variable or maths sign just before it.</p>'
      + '</section>';
    if (o && o.makeEditor) {
      var ed = o.makeEditor('Try x^2, 3/4, x = ~5, 2 Shift+P r …', { hideShortcutHint: true });
      host.querySelector('.tg-try-box').appendChild(ed.container);
    }
    // the section links scroll within the page rather than changing the address
    host.querySelector('.tg-nav').addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (!a) return;
      e.preventDefault();
      var t = host.querySelector(a.getAttribute('href')); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  window.LMTypingGuide = { render: render };
})();
