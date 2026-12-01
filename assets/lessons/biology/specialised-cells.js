/* Lesson: Cell specialisation and differentiation (AQA GCSE Biology 8461, 4.1.1.3, 4.1.1.4). Built by scripts/build-lessons.js. */
(function (root) {
  var G = 'green', B = 'navy', M = 'muted';
  var oval = function (cx, cy, rx, ry) { var p = []; for (var a = 0; a < 360; a += 12) { var r = a * Math.PI / 180; p.push([cx + rx * Math.cos(r), cy + ry * Math.sin(r)]); } return p; };
  var LESSON = {
    id: 'specialised-cells',
    subject: 'biology',
    title: 'Cell specialisation and differentiation',
    spec: ['4.1.1.3', '4.1.1.4'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'Structure fits function' },
      { id: 'a-1', type: 'p', lines: ['A <b>specialised cell</b> has a structure adapted to one job',
        '>it gains extra sub-cellular structures, or a special shape, for that job',
        'The skill in the exam: name the feature, then say <b>how it helps</b> the cell do its job',
        '>“many mitochondria” alone is not an answer; “many mitochondria, to release energy for the tail to move” is',
        'Remember what the structures do',
        '>mitochondria: aerobic respiration releases energy',
        '>nucleus: contains the genetic material',
        '>chloroplasts: photosynthesis'] },

      { id: 'b-h', type: 'h', text: 'Animal cells' },
      { id: 'b-fig', type: 'fig', geo: {
        w: 520, h: 210, view: [0, 18, 0, 6],
        items: [
          { t: 'poly', pts: oval(3.2, 3, 1.9, 1.3), fill: 'navySoft', color: B, w: 2 },
          { t: 'poly', pts: [[1.4, 3.6], [1.9, 4.1], [3.2, 4.35], [4.5, 4.1], [5.0, 3.6]], open: true, color: G, w: 4 },
          { t: 'rect', x0: 5.1, y0: 2.55, x1: 7.4, y1: 3.45, fill: 'mutedSoft', color: M, round: 6 },
          { t: 'poly', pts: [[7.4, 3], [8.6, 3.5], [9.8, 2.5], [11, 3.4], [12.2, 2.6], [13.4, 3.2], [14.6, 2.8], [15.8, 3.1], [17, 2.9]], open: true, color: M, w: 2 },
        ] },
        callouts: [
          { at: [3.2, 3.0], lines: ['The <b>nucleus</b> carries the genetic material from the father', '>half the chromosomes of a body cell'] },
          { at: [3.2, 4.3], lines: ['The <b>acrosome</b> holds enzymes that digest a way into the egg'] },
          { at: [6.2, 3.0], lines: ['A middle section packed with <b>mitochondria</b>: they release energy for the tail'] },
          { at: [12, 2.7], lines: ['A <b>tail</b> to swim to the egg'] },
        ],
        alt: 'A sperm cell: a head containing a nucleus with an acrosome at its tip, a middle section of mitochondria, and a long tail.' },
      { id: 'b-1', type: 'p', lines: ['<b>Sperm cell</b>: carries the father’s genetic material to the egg',
        '>tail for swimming; many mitochondria to release energy for it; acrosome of enzymes; a streamlined head',
        '<b>Nerve cell</b>: carries electrical impulses around the body',
        '>long, so impulses travel a long way quickly',
        '>branched endings (dendrites) to connect with many other cells',
        '<b>Muscle cell</b>: contracts to move part of the body',
        '>protein fibres that slide over each other to make the cell shorter',
        '>many mitochondria to release the energy for contraction'] },

      { id: 'c-h', type: 'h', text: 'Plant cells' },
      { id: 'c-fig', type: 'fig', geo: {
        w: 520, h: 210, view: [0, 18, 0, 6],
        items: [
          { t: 'rect', x0: 1, y0: 2, x1: 6.5, y1: 4.6, fill: 'white', color: G, w: 3, round: 6 },
          { t: 'poly', pts: [[6.5, 2.4], [12, 2.4], [12.6, 3.0], [12, 3.6], [6.5, 3.6]], fill: 'white', color: G, w: 3 },
          { t: 'rect', x0: 1.8, y0: 2.6, x1: 5.6, y1: 4.0, fill: 'navySoft', color: B, round: 10 },
          { t: 'circle', c: [8.2, 3], r: 0.4, fill: 'navySoft', color: B },
          { t: 'poly', pts: oval(10.3, 3.0, 0.5, 0.25), fill: 'white', color: 'red' }, { t: 'poly', pts: oval(5.6, 4.3, 0.45, 0.2), fill: 'white', color: 'red' },
          { t: 'text', at: [14.6, 3.0], text: 'soil water', color: M, small: true },
        ] },
        callouts: [
          { at: [9.5, 2.4], lines: ['A long hair: a <b>large surface area</b> for absorbing water and mineral ions'] },
          { at: [10.3, 3.0], lines: ['<b>Mitochondria</b> release energy for the active transport of mineral ions'] },
          { at: [3.7, 3.3], lines: ['No chloroplasts: it is underground, with no light'] },
        ],
        alt: 'A root hair cell: a cell with a long thin extension into the soil, a large vacuole, a nucleus in the hair, mitochondria, and no chloroplasts.' },
      { id: 'c-1', type: 'p', lines: ['<b>Root hair cell</b>: absorbs water and mineral ions from the soil',
        '>long hair for a large surface area; many mitochondria for active transport; no chloroplasts',
        '<b>Xylem cells</b>: carry water and mineral ions up from the roots',
        '>the cells are dead, with no end walls, forming long hollow tubes',
        '>their walls are strengthened with <b>lignin</b>, which supports the plant',
        '<b>Phloem cells</b>: carry dissolved sugars around the plant',
        '>sieve tube cells with few sub-cellular structures, joined end to end by sieve plates with pores',
        '>companion cells beside them, with many mitochondria to provide energy'] },

      { id: 'd-h', type: 'h', text: 'Differentiation' },
      { id: 'd-1', type: 'p', lines: ['<b>Differentiation</b>: the process by which a cell changes to become specialised',
        '>it gains the sub-cellular structures it needs for its job',
        'In animals, most cells differentiate at an early stage of development',
        '>in a mature animal, cell division is mainly for repair and replacement',
        'In plants, many cells keep the ability to differentiate throughout life',
        '>in meristems, at the tips of shoots and roots',
        'Why it matters: specialised cells can do their job far better than general ones',
        '>and they work together as tissues, organs and organ systems'] },
      { id: 'd-2', type: 'p', lines: ['The levels of organisation',
        '>cell → tissue (a group of similar cells with a similar function)',
        '>→ organ (several tissues working together) → organ system → organism'] },

      { id: 'k-def', type: 'box', kind: 'definition', title: 'Definitions to learn word for word', lines: ['<b>Specialised cell</b>: a cell whose structure is adapted to carry out a particular function',
        '<b>Differentiation</b>: the process by which cells become specialised',
        '<b>Tissue</b>: a group of cells with a similar structure and function'] },
      { id: 'k-exam', type: 'box', kind: 'exam', title: 'Exam technique', lines: ['Questions often give you a cell you have not met: look for the same kinds of features',
        '>large surface area, many mitochondria, a shape, missing structures',
        'Always link the feature to the function: “… so that …”'] },
    ],
    questions: [
      { id: 'q1', marks: 3, tex: 'Explain how a sperm cell is adapted to its function.' },
      { id: 'q2', marks: 2, tex: 'Explain why muscle cells contain many mitochondria.' },
      { id: 'q3', marks: 3, tex: 'Explain how a root hair cell is adapted to absorb water and mineral ions.' },
      { id: 'q4', marks: 3, tex: 'Describe how the structure of xylem is related to its function.' },
      { id: 'q5', marks: 2, tex: 'Phloem companion cells contain many mitochondria. Suggest why.' },
      { id: 'q6', marks: 2, tex: 'Explain how a nerve cell is adapted to carry impulses around the body.' },
      { id: 'q7', marks: 1, tex: 'What is meant by differentiation?' },
      { id: 'q8', marks: 3, tex: 'Compare cell differentiation in animals and in plants.' },
      { id: 'q9', marks: 2, tex: 'Put these in order from smallest to largest, and define a tissue: organ, cell, organ system, tissue.' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
