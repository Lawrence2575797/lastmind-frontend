/* Lesson: Food tests (AQA GCSE Biology 8461, 4.2.2.1, Required practical 4). Built by scripts/build-lessons.js. */
(function (root) {
  var LESSON = {
    id: 'food-tests',
    subject: 'biology',
    title: 'Food tests',
    spec: ['4.2.2.1', 'RP4'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'What you need first' },
      { id: 'a-1', type: 'p', lines: ['Food contains three main groups of large molecules',
        '><b>carbohydrates</b>: sugars (such as glucose) and starch',
        '><b>lipids</b>: fats and oils',
        '><b>proteins</b>',
        'A <b>qualitative</b> test shows whether something is present, not how much',
        'A <b>reagent</b> is a chemical added to cause a reaction that shows a result'] },

      { id: 'b-h', type: 'h', text: 'Preparing a food sample' },
      { id: 'b-box', type: 'box', kind: 'practical', title: 'Method', ordered: true, lines: ['Grind a small amount of the food with a little distilled water, using a pestle and mortar',
        'Transfer it to a beaker, add more distilled water and stir, to dissolve the soluble molecules',
        'Filter the mixture through filter paper (or let solids settle), to get a clear solution',
        'Put the same volume of this solution into separate test tubes, one for each test'] },

      { id: 'c-h', type: 'h', text: 'The tests' },
      { id: 'c-1', type: 'p', lines: ['<b>Benedict’s test</b> for sugars (such as glucose)',
        '>add Benedict’s solution and heat in a water bath at about 75 °C for 5 minutes',
        '>positive: <b>blue → green, yellow or brick red</b>',
        '>>the more sugar, the further the colour goes: green (a little), yellow, then brick red (a lot)',
        '<b>Iodine test</b> for starch: add a few drops of iodine solution; no heating',
        '>positive: <b>orange-brown → blue-black</b>',
        '<b>Biuret test</b> for protein: add biuret reagent and shake; no heating',
        '>positive: <b>blue → purple (lilac)</b>',
        '<b>Sudan III test</b> for lipids: add a few drops and shake',
        '>positive: a <b>red-stained layer</b> collects on the surface',
        '>an alternative: the emulsion test, shaking with ethanol then adding water; lipids give a cloudy white emulsion'] },
      { id: 'c-2', type: 'p', lines: ['Fair comparisons: the same volume of food solution and of reagent in each tube',
        'A <b>control</b>: test distilled water too, to see the colour of a negative result',
        'Safety',
        '>wear eye protection: biuret reagent contains sodium hydroxide, which is corrosive',
        '>Benedict’s is heated: use a water bath, not a direct flame, and point tubes away from people',
        '>Sudan III is dissolved in ethanol, which is flammable: keep it away from flames',
        '>iodine stains skin and is an irritant'] },
      { id: 'c-ex', type: 'box', kind: 'example', title: 'Reading results', lines: ['A food turns Benedict’s brick red, iodine stays orange-brown, biuret turns purple',
        '>it contains a lot of sugar and some protein, and no starch',
        'Benedict’s colour is semi-quantitative: brick red means more sugar than green'] },

      { id: 'k-def', type: 'box', kind: 'definition', title: 'Definitions to learn word for word', lines: ['<b>Qualitative test</b>: a test that shows whether a substance is present, but not how much of it',
        '<b>Reagent</b>: a substance added to cause a chemical reaction, used to test for another substance'] },
      { id: 'k-exam', type: 'box', kind: 'exam', title: 'Exam technique', lines: ['Give both colours: the starting colour and the positive result (e.g. “blue to brick red”)',
        'Benedict’s is the only test that needs heating',
        'Iodine is orange-brown, not “clear”; biuret is blue, not “colourless”'] },
    ],
    questions: [],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
