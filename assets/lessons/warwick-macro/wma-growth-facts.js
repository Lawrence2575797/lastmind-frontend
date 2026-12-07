/* Lesson: The facts of growth (Warwick EC108 Macroeconomics 1). Built by scripts/build-lessons.js. */
(function (root) {
  var LESSON = {
    id: 'wma-growth-facts',
    subject: 'warwick-macro',
    title: 'The facts of growth',
    spec: ['EC108'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'What you need first' },
      { id: 'a-1', type: 'p', lines: ['Real GDP per person and PPP (GDP lesson)',
        'Compound growth: $Y_t = Y_0(1 + g)^t$; logarithms: $\\ln(1 + g) \\approx g$ for small $g$',
        'Production functions and returns to scale (production and returns lessons in micro)'] },

      { id: 'b-h', type: 'h', text: 'Why growth matters more than anything else' },
      { id: 'b-1', type: 'p', lines: ['Small differences in growth rates compound into huge differences in living standards',
        '<b>Rule of 70</b>: something growing at $g\\%$ a year doubles in about $\\dfrac{70}{g}$ years',
        '>2%: doubles every 35 years; 7%: every 10 years',
        'Over 100 years: at 1%, income rises 2.7-fold; at 2%, 7.2-fold; at 3%, 19-fold',
        'Lucas (1988): "Once one starts to think about [growth], it is hard to think about anything else"'] },
      { id: 'b-fig', type: 'fig', plot: { w: 440, h: 300, x: [0, 100], y: [0, 800], stepX: 20, stepY: 100, xLabel: 'years', yLabel: 'income (start = 100)', curves: [{ fn: function (t) { return 100 * Math.pow(1.01, t); }, color: 'navy' }, { fn: function (t) { return 100 * Math.pow(1.02, t); }, color: 'green' }], labels: [{ at: [98, 724], text: '2% a year: 724', color: 'green', pos: 'w' }, { at: [98, 270], text: '1% a year: 270', color: 'navy', pos: 'nw' }] }, alt: 'Income starting at 100 reaches 270 after a century at 1% a year growth, and 724 at 2% a year.' },

      { id: 'c-h', type: 'h', text: 'The long view' },
      { id: 'c-1', type: 'p', lines: ['For most of history, average incomes barely grew: perhaps 0.05% a year before 1700 (Maddison Project estimates); population growth absorbed productivity gains (the Malthusian world: see EC104)',
        'From around 1800, starting in Britain, sustained growth of 1–2% a year per person: the <b>Industrial Revolution</b>',
        'UK real GDP per person has risen roughly fifteen-fold since 1820',
        'Since 1950 among rich countries: rapid growth in Europe and Japan as they caught up with the US (1950–1973 "golden age"), then slower growth'] },

      { id: 'd-h', type: 'h', text: 'Across countries: divergence and convergence' },
      { id: 'd-1', type: 'p', lines: ['Over two centuries, the gap between richest and poorest countries widened enormously: "divergence, big time" (Pritchett, 1997)',
        'But since 1950 some caught up fast',
        '>South Korea: in 1960 roughly as poor as Ghana; today GDP per person (PPP) is around eight times Ghana’s',
        '>China: growth near 10% a year 1980–2010, lifting hundreds of millions out of extreme poverty',
        'Others did not: much of sub-Saharan Africa grew little from 1970 to 2000',
        '<b>Convergence</b> appears among countries with similar institutions (OECD members, US states, regions of Europe): <b>conditional convergence</b>',
        'Among all countries there is no general tendency for the poor to grow faster'] },

      { id: 'e-h', type: 'h', text: 'Stylised facts of rich-country growth (Kaldor, 1961)' },
      { id: 'e-1', type: 'p', lines: ['Output per worker grows at a roughly steady rate over long periods',
        'Capital per worker grows too, at a similar rate, so the capital–output ratio is roughly constant',
        'The real return on capital shows no long-run trend',
        'The shares of income going to labour and capital are roughly constant (about two-thirds and one-third)',
        '>recent work suggests the labour share has fallen somewhat in many countries since the 1980s'] },

      { id: 'f-h', type: 'h', text: 'Where does growth come from? Growth accounting' },
      { id: 'f-1', type: 'p', lines: ['Aggregate production function: $Y = A\\,F(K, N)$; with Cobb–Douglas $Y = A K^{\\alpha} N^{1 - \\alpha}$',
        'Take logs and changes: $g_Y = g_A + \\alpha g_K + (1 - \\alpha) g_N$',
        '>output growth = productivity (<b>total factor productivity</b>, TFP) growth + weighted input growth',
        '>$\\alpha$ = capital’s income share (about one-third)',
        'TFP is measured as the residual: whatever growth inputs do not explain (Solow, 1957, found it explained most US growth per worker)'] },
      { id: 'f-ex', type: 'box', kind: 'example', title: 'A growth-accounting sum', lines: ['Output grows 3%, capital 4%, labour 1%, $\\alpha = \\tfrac{1}{3}$',
        'TFP growth $= 3 - \\tfrac{1}{3} \\times 4 - \\tfrac{2}{3} \\times 1 = 3 - 1.33 - 0.67 = 1\\%$',
        'Per worker: $g_Y - g_N = 2\\%$, of which $\\tfrac{1}{3}(4 - 1) = 1$ point is capital deepening and 1 point is TFP',
        'East Asian "miracles": Young (1995) found much of Singapore’s and South Korea’s growth came from rising inputs (investment, education, participation) rather than TFP, which implies it would slow as inputs stopped rising'] },

      { id: 'g-h', type: 'h', text: 'The UK productivity puzzle' },
      { id: 'g-1', type: 'p', lines: ['UK output per hour grew about 2% a year from 1970 to 2007, and only about 0.5% a year since 2008',
        'Had the pre-2008 trend continued, output per hour would be roughly 20–25% higher today',
        'Explanations debated: weak business investment, slower technology diffusion, the end of a finance boom, misallocation of capital and labour, Brexit uncertainty',
        'Most rich countries slowed too, but the UK slowed more'] },

      { id: 'h-box', type: 'box', kind: 'key', title: 'Summary', lines: ['Rule of 70; small growth differences compound to large level differences',
        'Sustained growth only since about 1800',
        'Divergence over two centuries; conditional convergence among similar economies',
        'Kaldor facts: steady growth, stable K/Y, stable shares',
        'Growth accounting: $g_Y = g_A + \\alpha g_K + (1 - \\alpha)g_N$; TFP as residual'] },
      { id: 'h-exam', type: 'box', kind: 'exam', title: 'In the exam', lines: ['Show the growth-accounting decomposition with numbers',
        'Distinguish level effects from growth-rate effects'] },
    ],
    questions: [
      { id: 'q1', marks: 4, tex: 'Using the rule of 70, how long does it take income to double at 1.5% and at 5% a year? By what factor does income rise in 40 years at each rate (use $(1+g)^{40}$)?' },
      { id: 'q2', marks: 6, tex: 'An economy’s output grows 2.5% a year, its capital stock 3%, and hours worked 0.5%. With $\\alpha = 0.3$, calculate TFP growth and the contributions to growth of output per hour.' },
      { id: 'q3', marks: 8, tex: 'In 1960 Ghana and South Korea had similar GDP per person. Suppose Korea’s grew at 5.5% a year and Ghana’s at 1.5% for 60 years. Find the ratio of their incomes at the end. Discuss what growth accounting suggests about the sources of Korea’s growth and whether such rapid growth could continue.' },
      { id: 'q4', marks: 10, tex: 'Evaluate possible explanations of the UK’s productivity slowdown since 2008.' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
