/* Lesson: Enzymes (AQA GCSE Biology 8461, 4.2.2.1, Required practical 5). Built by scripts/build-lessons.js. */
(function (root) {
  var G = 'green', B = 'navy', M = 'muted';
  var bell = function (top, opt, width, fallW) { return function (x) { return x <= opt ? top * Math.exp(-Math.pow((x - opt) / width, 2)) : Math.max(0, top * (1 - Math.pow((x - opt) / fallW, 2))); }; };
  var LESSON = {
    id: 'enzymes',
    subject: 'biology',
    title: 'Enzymes',
    spec: ['4.2.2.1', 'RP5'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'What enzymes are' },
      { id: 'a-1', type: 'p', lines: ['A <b>catalyst</b> speeds up a reaction without being used up',
        'Enzymes are <b>biological catalysts</b>: large protein molecules made by living cells',
        '>each is a long chain of amino acids, folded into a unique shape',
        'Part of that shape is the <b>active site</b>, where the substrate fits',
        '>the <b>substrate</b> is the molecule the enzyme acts on'] },

      { id: 'b-h', type: 'h', text: 'The lock and key model' },
      { id: 'b-fig', type: 'fig', geo: {
        w: 520, h: 230, view: [0, 20, 0, 7.4],
        items: [
          { t: 'poly', pts: [[0.6, 1], [5.4, 1], [5.4, 4], [4.0, 4], [3.6, 3.1], [2.4, 3.1], [2.0, 4], [0.6, 4]], fill: 'greenSoft', color: G, w: 2.2 },
          { t: 'poly', pts: [[2.05, 5.6], [2.45, 4.6], [3.55, 4.6], [3.95, 5.6]], fill: 'navySoft', color: B },
          { t: 'vec', a: [6.0, 3], b: [7.4, 3], color: M },
          { t: 'poly', pts: [[7.8, 1], [12.6, 1], [12.6, 4], [11.2, 4], [10.8, 3.1], [9.6, 3.1], [9.2, 4], [7.8, 4]], fill: 'greenSoft', color: G, w: 2.2 },
          { t: 'poly', pts: [[9.25, 4.0], [9.65, 3.12], [10.75, 3.12], [11.15, 4.0]], fill: 'navySoft', color: B },
          { t: 'vec', a: [13.2, 3], b: [14.6, 3], color: M },
          { t: 'poly', pts: [[15.0, 1], [19.8, 1], [19.8, 4], [18.4, 4], [18.0, 3.1], [16.8, 3.1], [16.4, 4], [15.0, 4]], fill: 'greenSoft', color: G, w: 2.2 },
          { t: 'poly', pts: [[16.0, 6.4], [16.3, 5.4], [17.0, 5.4], [17.0, 6.4]], fill: 'navySoft', color: B }, { t: 'poly', pts: [[17.6, 6.4], [17.6, 5.4], [18.3, 5.4], [18.6, 6.4]], fill: 'navySoft', color: B },
        ] },
        callouts: [
          { at: [3, 3.1], lines: ['The <b>active site</b> has a specific shape'] },
          { at: [3, 5.2], lines: ['The substrate fits it exactly, like a key in a lock'] },
          { at: [10.2, 3.6], lines: ['An enzyme–substrate complex forms, and the reaction happens'] },
          { at: [17.3, 5.9], lines: ['The products leave; the enzyme is unchanged and can be used again'] },
        ],
        alt: 'An enzyme with a notch-shaped active site. A substrate of matching shape fits into it, forming an enzyme–substrate complex; then two product molecules leave and the enzyme is unchanged.' },
      { id: 'b-1', type: 'p', lines: ['Enzymes are <b>specific</b>: each catalyses one reaction, because only one substrate fits its active site',
        'The lock and key theory is a simplified model; other models exist'] },

      { id: 'c-h', type: 'h', text: 'Temperature and pH' },
      { id: 'c-fig', type: 'fig', plots: [
        { x: [0, 70], y: [0, 10], w: 260, h: 230, noTicks: true, xLabel: 'temperature', yLabel: 'rate', curves: [{ fn: bell(9, 37, 26, 13), color: G }], dots: [{ at: [37, 9], color: G, label: 'optimum', pos: 'n' }] },
        { x: [0, 14], y: [0, 10], w: 260, h: 230, noTicks: true, xLabel: 'pH', yLabel: 'rate', curves: [{ fn: function (x) { return 9 * Math.exp(-Math.pow((x - 2) / 1.3, 2)); }, color: B }, { fn: function (x) { return 9 * Math.exp(-Math.pow((x - 7) / 1.3, 2)); }, color: G }], labels: [{ at: [2, 9.6], text: 'pepsin', color: B, pos: 'c' }, { at: [7, 9.6], text: 'amylase', color: G, pos: 'c' }] },
      ], alt: 'Left: enzyme activity rises with temperature to an optimum, then drops steeply. Right: two enzymes with different optimum pH values, pepsin at about pH 2 and amylase at about pH 7.' },
      { id: 'c-1', type: 'p', lines: ['<b>Temperature</b>',
        '>as it rises, molecules move faster and collide more often, so the rate increases',
        '>above the <b>optimum</b> (about 37 °C for human enzymes), the enzyme is <b>denatured</b>',
        '>>bonds holding its shape break; the active site changes shape; the substrate no longer fits',
        '>>denaturing is permanent: the rate falls quickly to zero',
        '<b>pH</b>',
        '>each enzyme has an optimum pH; too far from it, the active site changes shape and the enzyme is denatured',
        '>stomach protease (pepsin) works best at about pH 2; amylase at about pH 7'] },

      { id: 'd-h', type: 'h', text: 'Required practical 5: pH and amylase' },
      { id: 'd-box', type: 'box', kind: 'practical', title: 'Method', ordered: true, lines: ['Put a drop of iodine solution in each well of a spotting tile',
        'Put amylase, starch solution and a pH buffer in separate tubes in a water bath at 35 °C, to reach the same temperature',
        'Mix the amylase, buffer and starch, and start the stopwatch',
        'Every 30 seconds, take a drop of the mixture and add it to a fresh well of iodine (continuous sampling)',
        'When the iodine stays orange-brown, all the starch has been digested: record the time',
        'Repeat with buffers of other pH values (e.g. pH 4, 5, 6, 7, 8); repeat each and calculate means'] },
      { id: 'd-1', type: 'p', lines: ['Iodine turns blue-black while starch is present',
        'Variables',
        '>independent: pH; dependent: time for the starch to be digested',
        '>control: temperature (water bath), volume and concentration of starch and of amylase',
        'Calculating a rate from a time',
        '>$$\\text{rate} = \\frac{1}{\\text{time}}$$',
        '>>all digested in 120 s: rate $= \\dfrac{1}{120} = 0.0083$ per second',
        '>>a larger rate means faster',
        'A limitation: sampling every 30 s means the true time is only known to within 30 s'] },

      { id: 'k-def', type: 'box', kind: 'definition', title: 'Definitions to learn word for word', lines: ['<b>Enzyme</b>: a biological catalyst, a protein that speeds up a reaction without being used up',
        '<b>Active site</b>: the part of an enzyme where the substrate binds, with a shape complementary to the substrate',
        '<b>Denatured</b>: the active site has changed shape, so the substrate no longer fits and the enzyme no longer works',
        '<b>Optimum</b>: the temperature or pH at which an enzyme works fastest'] },
      { id: 'k-exam', type: 'box', kind: 'exam', title: 'Exam technique', lines: ['Explaining the drop at high temperature or extreme pH: denatured → active site changes shape → substrate no longer fits → fewer enzyme–substrate complexes',
        'Never say the enzyme is “killed” or “dies”: enzymes are not alive',
        'At low temperature the enzyme is not denatured, just slower: fewer collisions'] },
    ],
    questions: [
      { id: 'q1', marks: 2, tex: 'What is an enzyme?' },
      { id: 'q2', marks: 3, tex: 'Use the lock and key model to explain why each enzyme catalyses only one reaction.' },
      { id: 'q3', marks: 4, tex: 'Explain why the rate of an enzyme-controlled reaction falls rapidly above 40 °C.' },
      { id: 'q4', marks: 2, tex: 'Explain why the rate increases as temperature rises from 10 °C to 30 °C.' },
      { id: 'q5', marks: 2, tex: 'In an investigation, the starch was all digested after 120 seconds. Calculate the rate of reaction. Give the unit.' },
      { id: 'q6', marks: 6, tex: 'Describe how you would investigate the effect of pH on the rate of reaction of amylase.' },
      { id: 'q7', marks: 2, tex: 'Why is iodine solution used in this investigation, and what colour change shows starch is present?' },
      { id: 'q8', marks: 1, tex: 'Give one limitation of sampling every 30 seconds.' },
      { id: 'q9', marks: 2, tex: 'Stomach protease works best at pH 2, but amylase at pH 7. Explain why the stomach protease stops working in the small intestine.' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
