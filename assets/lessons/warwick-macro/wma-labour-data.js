/* Lesson: Employment, unemployment and labour market flows (Warwick EC108 Macroeconomics 1). Built by scripts/build-lessons.js. */
(function (root) {
  var LESSON = {
    id: 'wma-labour-data',
    subject: 'warwick-macro',
    title: 'Employment, unemployment and labour market flows',
    spec: ['EC108'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'What you need first' },
      { id: 'a-1', type: 'p', lines: ['Stocks and flows (GDP lesson): the number unemployed is a stock; people finding or losing jobs each month are flows',
        'Rates and percentages; solving a linear equation for a steady state'] },

      { id: 'b-h', type: 'h', text: 'Who counts as unemployed?' },
      { id: 'b-1', type: 'p', lines: ['The UK uses the International Labour Organization (ILO) definitions, measured by the <b>Labour Force Survey</b> (LFS) of households',
        '><b>employed</b>: did at least one hour of paid work in the reference week, or has a job they are temporarily away from',
        '><b>unemployed</b>: without a job, have looked for work in the last four weeks, and can start within two weeks',
        '><b>economically inactive</b>: neither, e.g. students, retirees, carers, long-term sick, discouraged workers',
        'Labour force $L = E + U$',
        '>unemployment rate $u = \\dfrac{U}{L}$',
        '>participation (activity) rate $= \\dfrac{L}{\\text{working-age population}}$',
        '>employment rate $= \\dfrac{E}{\\text{population}}$ (the UK headline uses ages 16–64)'] },
      { id: 'b-ex', type: 'box', kind: 'example', title: 'Roughly the UK in 2025 (ages 16 and over)', lines: ['Population 16+: 55.0m; employed 33.9m; unemployed 1.6m',
        'Labour force $= 35.5$m; inactive $= 55.0 - 35.5 = 19.5$m',
        'Unemployment rate $= 1.6 / 35.5 = 4.5\\%$',
        'Participation rate $= 35.5 / 55.0 = 64.5\\%$',
        'Many of the inactive are over 65; among 16–64s about 21% are inactive, of whom around 2.8m are long-term sick, a number that rose sharply after 2019'] },
      { id: 'b-2', type: 'p', lines: ['The <b>claimant count</b> (people claiming unemployment-related benefits) is a second, administrative measure; it rose with the move to Universal Credit, which includes some low-paid workers, so it is now a weaker guide',
        'The LFS has had problems: response rates fell below 20% after 2020, and in late 2023 the ONS suspended and then flagged its estimates as less reliable while a new survey was developed: even basic labour data can be uncertain'] },

      { id: 'c-h', type: 'h', text: 'What the unemployment rate misses' },
      { id: 'c-1', type: 'p', lines: ['<b>Discouraged workers</b>: want a job but have stopped looking, so count as inactive; in a slump, unemployment can understate the damage',
        '<b>Underemployment</b>: part-time workers who want more hours, and workers in jobs below their skills',
        '<b>Hidden by participation</b>: a fall in unemployment is good news only if it is people getting jobs, not people giving up',
        'So economists also watch the employment rate, inactivity, hours worked, and vacancies (UK vacancies peaked at about 1.3m in 2022, then fell back below 800,000)'] },

      { id: 'd-h', type: 'h', text: 'Flows: a labour market in constant motion' },
      { id: 'd-1', type: 'p', lines: ['Behind a stable unemployment rate are huge flows: each quarter, hundreds of thousands of UK workers lose or leave jobs and others find them',
        '>flows between all three states: employment, unemployment, inactivity'] },
      { id: 'd-fig', type: 'fig', plot: { w: 460, h: 300, x: [0, 10], y: [0, 7], bare: true, noTicks: true, rects: [{ x0: 0.3, x1: 3.1, y0: 4.6, y1: 5.8, fill: 'greenSoft', color: 'green' }, { x0: 6.9, x1: 9.7, y0: 4.6, y1: 5.8, fill: 'redSoft', color: 'red' }, { x0: 3.6, x1: 6.4, y0: 0.6, y1: 1.8, fill: 'navySoft', color: 'navy' }], lines: [{ from: [3.1, 5.5], to: [6.9, 5.5], color: 'red', arrow: true }, { from: [6.9, 4.9], to: [3.1, 4.9], color: 'green', arrow: true }, { from: [1.7, 4.6], to: [3.9, 1.8], color: 'muted', arrow: true }, { from: [4.4, 1.8], to: [2.2, 4.6], color: 'muted', arrow: true }, { from: [8.3, 4.6], to: [6.1, 1.8], color: 'muted', arrow: true }, { from: [5.6, 1.8], to: [7.8, 4.6], color: 'muted', arrow: true }], labels: [{ at: [1.7, 5.2], text: 'Employed', color: 'ink', pos: 'c' }, { at: [8.3, 5.2], text: 'Unemployed', color: 'ink', pos: 'c' }, { at: [5, 1.2], text: 'Inactive', color: 'ink', pos: 'c' }, { at: [5, 5.5], text: 'separations (rate s)', color: 'red', pos: 'n' }, { at: [5, 4.9], text: 'job finding (rate f)', color: 'green', pos: 's' }] }, alt: 'Three boxes: employed, unemployed and inactive, with arrows in both directions between each pair. Employed to unemployed is separations at rate s; unemployed to employed is job finding at rate f.' },
      { id: 'd-2', type: 'p', lines: ['Simplify to two states, with no inactivity: each month a fraction $s$ of the employed lose their jobs, and a fraction $f$ of the unemployed find one',
        'The stock of unemployed stops changing when inflows equal outflows: $sE = fU$',
        'With $E = L - U$: $s(L - U) = fU$, so the <b>steady-state</b> rate is'] },
      { id: 'd-eq', type: 'eq', tex: 'u^* = \\dfrac{U}{L} = \\dfrac{s}{s + f}' },
      { id: 'd-3', type: 'p', lines: ['Example: $s = 1\\%$ a month, $f = 20\\%$ a month: $u^* = \\dfrac{0.01}{0.21} \\approx 4.8\\%$',
        '>average spell of unemployment $= 1 / f = 5$ months',
        'If the job-finding rate falls to 15% in a recession: $u^* = 0.01 / 0.16 = 6.25\\%$; spells average 6.7 months',
        'Evidence: in the UK and US, most of the rise in unemployment in recessions comes from <b>lower job finding</b> rather than more job loss (Shimer, 2012), though layoffs spike at the start',
        'Countries differ: the US has high $s$ and high $f$ (short spells, lots of churn); much of continental Europe has low $s$ and low $f$ (secure jobs, long spells)'] },

      { id: 'e-h', type: 'h', text: 'Types of unemployment' },
      { id: 'e-1', type: 'p', lines: ['<b>Frictional</b>: time spent searching and matching, even when jobs exist (graduates in their first months)',
        '<b>Structural</b>: mismatch between workers’ skills or locations and the jobs available (former coal and steel areas in the 1980s)',
        '<b>Cyclical</b>: from too little demand in a downturn',
        'The rate the economy settles at without cyclical unemployment is the <b>natural rate</b>: a later lesson derives it from wage and price setting',
        'The <b>Beveridge curve</b>: vacancies against unemployment; moving along it reflects the cycle; an outward shift means matching has got worse (the UK and US in 2021–22 had record vacancies with modest unemployment)'] },

      { id: 'f-box', type: 'box', kind: 'key', title: 'Summary', lines: ['ILO: employed, unemployed (searching, available), inactive; $u = U/(E + U)$',
        'Participation and inactivity matter as much as unemployment',
        'Flows: separations $s$ and job finding $f$; steady state $u^* = s/(s + f)$; spell length $1/f$',
        'Frictional, structural and cyclical unemployment; Beveridge curve'] },
      { id: 'f-exam', type: 'box', kind: 'exam', title: 'In the exam', lines: ['State the ILO definitions precisely and calculate rates with the right denominator (labour force vs population)',
        'Derive $u^*$ from inflow = outflow before using it'] },
    ],
    questions: [
      { id: 'q1', marks: 4, tex: 'A country has a population aged 16+ of 50m, 30m employed and 2m unemployed. Find the labour force, the unemployment rate, the participation rate and the number inactive.' },
      { id: 'q2', marks: 6, tex: 'Each month 2% of employed workers lose their jobs and 30% of unemployed workers find one. Derive the steady-state unemployment rate and the average length of a spell. Find the new steady state if the job-finding rate falls to 18%.' },
      { id: 'q3', marks: 8, tex: 'In a recession, 0.5m unemployed people stop looking for work because they think there are no jobs. Using the numbers in question 1, show what happens to the unemployment rate, the participation rate and the employment rate. Explain why the unemployment rate can be a misleading guide to the labour market.' },
      { id: 'q4', marks: 10, tex: 'Evaluate the claim that the UK labour market in 2022 was "tight" despite unemployment being only slightly below its pre-pandemic level.' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
