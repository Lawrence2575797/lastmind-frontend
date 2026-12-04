/* Lesson: Employment and unemployment (AQA A-level Economics 7136, 3.2.3.2). Built by scripts/build-lessons.js. */
(function (root) {
  var G = 'green', B = 'navy', R = 'red', M = 'muted', K = 'ink';
  function tx(at, s, c, pos, small) { return { t: 'text', at: at, text: s, color: c || K, pos: pos || 'e', small: !!small }; }
  function pax(x0, y, x) { return [{ t: 'seg', a: [x0, 1], b: [x0, 7.8], arrow: true, color: K, w: 1.6 }, { t: 'seg', a: [x0, 1], b: [x0 + 8.4, 1], arrow: true, color: K, w: 1.6 }, tx([x0, 7.8], y, K, 'e', true), tx([x0 + 8.4, 1], x, K, 'sw', true)]; }
  function ln(l, c, lab, pos, dash) { var o = [{ t: 'seg', a: l[0], b: l[1], color: c, w: 2.4, dash: !!dash }]; if (lab) o.push(tx(l[1], lab, c, pos || 'e', true)); return o; }
  function meet(l, m) { var x1 = l[0][0], y1 = l[0][1], x2 = l[1][0], y2 = l[1][1], x3 = m[0][0], y3 = m[0][1], x4 = m[1][0], y4 = m[1][1]; var d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4); var t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d; return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)]; }
  function vdrop(p, lab) { return [{ t: 'seg', a: [p[0], 1], b: p, color: M, w: 1.2, dash: true }, { t: 'dot', at: p, color: K }, tx([p[0], 1], lab, K, 's', true)]; }
  function hdrop(p, x0, lab) { return [{ t: 'seg', a: [x0, p[1]], b: p, color: M, w: 1.2, dash: true }, tx([x0, p[1]], lab, K, 'w', true)]; }
  // Panel 1: real-wage unemployment
  var a = 1.2, ADL = [[a + 0.6, 7.0], [a + 7.4, 1.6]], ASL = [[a + 0.6, 1.6], [a + 7.4, 7.0]], W1 = [[a, 5.6], [a + 7, 5.6]];
  var e1 = meet(ADL, ASL), qd = meet(ADL, W1), qs = meet(ASL, W1);
  // Panel 2: demand-deficient unemployment
  var b = 11.2, LRAS = [[b + 5.4, 1], [b + 5.4, 7.4]], SRAS = [[b + 0.6, 1.8], [b + 7.4, 6.8]];
  var AD1 = [[b + 2.2, 7.57], [b + 8.2, 3.37]], AD2 = [[b + 0.2, 7.57], [b + 6.2, 3.37]];
  var f1 = meet(AD1, SRAS), f2 = meet(AD2, SRAS);
  var unFig = { w: 720, h: 330, view: [0, 21, 0, 8.6], items: [].concat(
    pax(a, 'Real wage', 'Workers'), tx([a + 4.6, 8.35], 'Real-wage unemployment', K, 'c', true),
    ln(ADL, B, 'ADL', 'e'), ln(ASL, G, 'ASL', 'e'),
    { t: 'seg', a: W1[0], b: W1[1], color: R, w: 2 }, tx([a, 5.6], 'W1', R, 'w', true),
    hdrop(e1, a, 'We'), vdrop(e1, 'Qe'), vdrop(qd, 'Qd'), vdrop(qs, 'Qs'),
    { t: 'seg', a: [qd[0], 6.1], b: [qs[0], 6.1], color: R, w: 1.4 }, tx([(qd[0] + qs[0]) / 2, 6.1], 'unemployment', R, 'n', true),
    pax(b, 'Price level', 'Real output'), tx([b + 4.6, 8.35], 'Demand-deficient unemployment', K, 'c', true),
    { t: 'seg', a: LRAS[0], b: LRAS[1], color: G, w: 2.4 }, tx(LRAS[1], 'LRAS', G, 'n', true),
    ln(SRAS, R, 'SRAS', 'n'), ln(AD1, B, 'AD1', 'e'), ln(AD2, B, 'AD2', 's'),
    { t: 'dot', at: f1, color: K }, vdrop(f2, 'Y2'), tx([b + 5.4, 1], 'Yfe', K, 's', true),
    { t: 'seg', a: [f2[0] + 0.1, 1.5], b: [b + 5.3, 1.5], color: R, w: 1.4, arrow: true }, tx([f2[0] + 0.2, 1.5], 'output gap', R, 'n', true)) };

  var LESSON = {
    id: 'unemployment',
    subject: 'economics',
    title: 'Employment and unemployment',
    spec: ['3.2.3.2'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'What you need first' },
      { id: 'a-1', type: 'p', lines: ['Labour demand is derived from the demand for the goods workers produce',
        'Output gaps: actual output below potential means spare capacity',
        'Real wage = money wage adjusted for the price level'] },

      { id: 'b-h', type: 'h', text: 'Who counts as unemployed' },
      { id: 'b-1', type: 'p', lines: ['The population aged 16+ divides into three groups',
        '><b>employed</b>: did at least one hour of paid work in the reference week',
        '><b>unemployed</b>: without a job, have actively looked for work in the last four weeks and are available to start within two weeks',
        '><b>economically inactive</b>: neither (students, retired, long-term sick, looking after family, discouraged workers)',
        'The <b>labour force</b> (economically active) = employed + unemployed',
        'Two UK measures',
        '><b>Labour Force Survey (ILO measure)</b>: a quarterly household survey using the definition above; internationally comparable',
        '>>but it is a sample, so it has sampling error; response rates fell sharply in 2023–2024, making it less reliable',
        '><b>Claimant count</b>: people claiming unemployment-related benefits',
        '>>cheap and monthly, but affected by benefit rules: under Universal Credit some people in low-paid work must also search for more work and are counted',
        '>>it misses unemployed people who are not entitled or choose not to claim'] },
      { id: 'b-eq', type: 'eq', tex: '\\text{unemployment rate} = \\dfrac{\\text{unemployed}}{\\text{labour force}} \\times 100 \\qquad \\text{activity rate} = \\dfrac{\\text{labour force}}{\\text{population of working age}} \\times 100' },
      { id: 'b-ex', type: 'box', kind: 'example', title: 'Worked example: labour market statistics', lines: ['Population aged 16+: 54.0m; employed 33.0m; unemployed 1.5m',
        '>labour force = 33.0 + 1.5 = <b>34.5m</b>',
        '>unemployment rate = 1.5 ÷ 34.5 × 100 = <b>4.35%</b> (not 1.5 ÷ 54: the denominator is the labour force)',
        '>economically inactive = 54.0 − 34.5 = <b>19.5m</b>; activity rate = 34.5 ÷ 54.0 = <b>63.9%</b> of those aged 16+',
        'Flows: unemployment is a stock that changes with flows',
        '>if 400,000 people become unemployed in a quarter and 380,000 leave unemployment (into jobs or inactivity), the stock rises by 20,000 to 1.52m',
        'A trap: unemployment can fall because people give up looking (move to inactivity), not because they found jobs: check employment and inactivity too'] },

      { id: 'c-h', type: 'h', text: 'Types of unemployment' },
      { id: 'c-1', type: 'p', lines: ['<b>Frictional</b>: people between jobs, searching for a suitable one',
        '>always present in a dynamic economy; reduced by better job-matching information',
        '>a generous benefit system may lengthen search time; but longer search can also give better matches',
        '<b>Seasonal</b>: jobs that exist only at certain times of year (tourism, farming, Christmas retail)',
        '<b>Structural</b>: a mismatch between the skills or location of workers and the jobs available, caused by long-term changes in the economy',
        '>decline of industries: coal, steel and shipbuilding in the 1980s; high-street retail more recently',
        '><b>technological</b> unemployment: jobs replaced by automation or AI',
        '><b>regional</b>: jobs grow in one area while they disappear in another; housing costs make it hard to move (geographical immobility)',
        '>occupational immobility: retraining takes time and money',
        '<b>Cyclical (demand-deficient)</b>: caused by a lack of aggregate demand in a downturn or recession',
        '>firms need fewer workers to produce less output (labour is a derived demand)',
        '>affects most sectors at once',
        '<b>Real-wage (classical)</b>: real wages held above the market-clearing level',
        '>by minimum wages, trade union bargaining, or money wages that do not fall when prices fall (downward wage stickiness)',
        '>at W1 more people want to work (Qs) than firms want to hire (Qd)'] },
      { id: 'c-fig', type: 'fig', geo: unFig, alt: 'Two panels. Left: labour market with downward-sloping labour demand ADL and upward-sloping labour supply ASL meeting at We, Qe. A real wage W1 above We gives labour demanded Qd less than labour supplied Qs; the gap is unemployment. Right: AD/AS diagram with vertical LRAS at Yfe. AD shifts left from AD1 to AD2 along SRAS, so output falls to Y2, leaving a negative output gap and demand-deficient unemployment.' },
      { id: 'c-2', type: 'p', lines: ['<b>Voluntary</b> unemployment: workers who choose not to accept jobs at the going wage (frictional and some real-wage)',
        '<b>Involuntary</b> unemployment: workers willing to work at the going wage who cannot find a job (cyclical)',
        'The <b>natural rate of unemployment (NRU)</b>: the unemployment that remains when the labour market is in equilibrium: frictional + structural (+ seasonal)',
        '>it exists even when there is no cyclical unemployment',
        '>it is reduced by supply-side policies, not by raising AD'] },

      { id: 'd-h', type: 'h', text: 'Consequences of unemployment' },
      { id: 'd-1', type: 'p', lines: ['<b>For individuals</b>: lost income, debt, poorer mental and physical health, loss of skills and confidence',
        '>long-term unemployed people find it increasingly hard to get work: <b>hysteresis</b>',
        '<b>For firms</b>: lower demand and sales (unemployed people spend less); but a larger pool of applicants and less wage pressure',
        '<b>For the government</b>: higher benefit spending and lower income tax and VAT revenue, so higher borrowing; higher spending on health and policing',
        '<b>For the economy</b>: lost output that can never be recovered (the economy is inside its PPF); lower potential output if hysteresis occurs',
        '<b>For society</b>: links with crime, family breakdown, regional decline and inequality',
        'Some unemployment can be useful: frictional search can improve matches between workers and jobs'] },

      { id: 'e-h', type: 'h', text: 'Policies match the cause' },
      { id: 'e-1', type: 'p', lines: ['Cyclical: raise AD (lower interest rates, higher government spending, tax cuts)',
        'Frictional: better job-centre matching, information, advice; reform benefits to strengthen search incentives',
        'Structural: training and education, regional policy, help with moving, apprenticeships',
        'Real-wage: greater wage flexibility; but cutting minimum wages raises poverty and may cut demand',
        'Raising AD to reduce structural unemployment mostly causes inflation, not jobs, once the cyclical part is gone'] },

      { id: 'k-def', type: 'box', kind: 'definition', title: 'Key terms', lines: ['<b>Unemployed (ILO)</b>: without work, actively seeking it in the past four weeks and available to start within two weeks',
        '<b>Labour force</b>: employed + unemployed',
        '<b>Economically inactive</b>: not in work and not seeking or available for work',
        '<b>Frictional / seasonal / structural / cyclical / real-wage unemployment</b>: unemployment caused by job search / seasons / mismatch / lack of AD / real wages above equilibrium',
        '<b>Natural rate of unemployment</b>: unemployment remaining when the labour market clears (frictional plus structural)',
        '<b>Hysteresis</b>: when a period of high unemployment raises the natural rate'] },
      { id: 'k-exam', type: 'box', kind: 'exam', title: 'Exam technique', lines: ['Use the labour force, not the population, as the denominator',
        'Identify the type of unemployment before choosing a policy; a policy that cures one type may not touch another',
        'Diagrams: labour market for real-wage unemployment; AD/AS with a negative output gap for cyclical',
        'Evaluate with data reliability (LFS response rates, claimant count rules) and hidden unemployment (inactivity, underemployment)'] },
    ],
    questions: [
      { id: 'q1', marks: 1, tex: 'Workers made redundant in coal mining who lack the skills for jobs in the software industry are an example of:<br>A: frictional unemployment<br>B: seasonal unemployment<br>C: structural unemployment<br>D: cyclical unemployment' },
      { id: 'q2', marks: 2, tex: 'An economy has 28m people employed and 1.4m unemployed. Calculate the unemployment rate. Show your working.' },
      { id: 'q3', marks: 2, tex: 'Explain one reason why the claimant count may differ from the Labour Force Survey measure of unemployment.' },
      { id: 'q4', marks: 4, tex: 'With the help of a diagram, explain how a national minimum wage set above the equilibrium wage could cause unemployment.' },
      { id: 'q5', marks: 4, tex: 'In one quarter, 350,000 people become unemployed and 410,000 leave unemployment, of whom 150,000 become economically inactive. The stock of unemployment at the start was 1.6m. Calculate the stock at the end of the quarter and explain why the fall may overstate the improvement in the labour market.' },
      { id: 'q6', marks: 9, tex: 'Explain the difference between cyclical and structural unemployment and why they need different policies.' },
      { id: 'q7', marks: 15, tex: 'Discuss the costs of unemployment to individuals and to the wider economy.' },
      { id: 'q8', marks: 25, tex: 'Evaluate the view that the best way to reduce unemployment is to increase aggregate demand.' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
