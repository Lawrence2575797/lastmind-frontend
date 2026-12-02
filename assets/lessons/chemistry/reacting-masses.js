/* Lesson: Reacting masses and limiting reactants (AQA GCSE Chemistry 8462, 4.3.2.2 to 4.3.2.4, Higher). Built by scripts/build-lessons.js. */
(function (root) {
  var G = 'green', B = 'navy', M = 'muted';
  var LESSON = {
    id: 'reacting-masses',
    subject: 'chemistry',
    title: 'Reacting masses and limiting reactants (Higher)',
    spec: ['4.3.2.2', '4.3.2.3', '4.3.2.4'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'What you need first' },
      { id: 'a-1', type: 'p', lines: ['moles = mass ÷ $M_r$; mass = moles × $M_r$',
        'The balancing numbers in an equation give the <b>mole ratio</b>',
        '>2Mg + O₂ → 2MgO: Mg : O₂ : MgO = 2 : 1 : 2',
        'Simplifying a ratio: divide every part by the smallest'] },

      { id: 'b-h', type: 'h', text: 'Mass of product from mass of reactant' },
      { id: 'b-1', type: 'p', lines: ['Three steps',
        '>1. mass → moles of the substance you know',
        '>2. use the equation’s ratio to get moles of the substance you want',
        '>3. moles → mass of that substance'] },
      { id: 'b-ex', type: 'box', kind: 'example', title: 'Mass of magnesium oxide from 6.0 g of magnesium', lines: ['2Mg + O₂ → 2MgO',
        '>1. moles Mg = 6.0 ÷ 24 = 0.25 mol',
        '>2. ratio Mg : MgO = 2 : 2 = 1 : 1, so 0.25 mol MgO',
        '>3. mass = 0.25 × 40 = <b>10 g</b>'] },
      { id: 'b-ex2', type: 'box', kind: 'example', title: 'Iron from iron oxide: Fe₂O₃ + 3CO → 2Fe + 3CO₂', lines: ['Mass of iron from 80 g of Fe₂O₃ ($M_r$ 160)?',
        '>1. moles Fe₂O₃ = 80 ÷ 160 = 0.5 mol',
        '>2. ratio Fe₂O₃ : Fe = 1 : 2, so 1.0 mol Fe',
        '>3. mass = 1.0 × 56 = <b>56 g</b>'] },

      { id: 'c-h', type: 'h', text: 'Balancing an equation from masses' },
      { id: 'c-1', type: 'p', lines: ['Reverse the idea: turn each mass into moles, then find the simplest whole-number ratio',
        '>those are the balancing numbers'] },
      { id: 'c-ex', type: 'box', kind: 'example', title: '4.8 g Mg reacts with 3.2 g O₂ to make 8.0 g MgO', lines: ['Mg: 4.8 ÷ 24 = 0.2 mol',
        'O₂: 3.2 ÷ 32 = 0.1 mol',
        'MgO: 8.0 ÷ 40 = 0.2 mol',
        'Divide by the smallest (0.1): 2 : 1 : 2',
        '<b>2Mg + O₂ → 2MgO</b>'] },

      { id: 'd-h', type: 'h', text: 'Limiting reactants' },
      { id: 'd-1', type: 'p', lines: ['Often one reactant is added <b>in excess</b>, so that all of the other one reacts',
        'The reactant that is completely used up is the <b>limiting reactant</b>',
        '>it limits the amount of product: once it is gone the reaction stops',
        '>the amount of product is worked out from the limiting reactant only',
        'To find it: work out the moles of each, then use the ratio to see which one runs out first'] },
      { id: 'd-ex', type: 'box', kind: 'example', title: '2.4 g Mg with 0.5 mol HCl: Mg + 2HCl → MgCl₂ + H₂', lines: ['moles Mg = 2.4 ÷ 24 = 0.1 mol',
        '0.1 mol Mg needs 2 × 0.1 = 0.2 mol HCl; there is 0.5 mol, so HCl is in excess',
        '<b>Magnesium is limiting</b>',
        'H₂ made: ratio Mg : H₂ = 1 : 1, so 0.1 mol × 2 = <b>0.2 g</b>'] },

      { id: 'k-def', type: 'box', kind: 'definition', title: 'Key ideas to learn', lines: ['<b>Limiting reactant</b>: the reactant completely used up, which limits the amount of product',
        '<b>In excess</b>: more than enough of a reactant, so some is left over'] },
      { id: 'k-exam', type: 'box', kind: 'exam', title: 'Exam technique', lines: ['Lay out the three steps and label each line (moles of…), so each method mark can be seen',
        'Use the ratio the right way round: wanted ÷ known',
        'Do not use the mass ratio from the equation; always go through moles'] },
    ],
    questions: [
      { id: 'q1', marks: 3, tex: 'Calculate the mass of carbon dioxide made when 25 g of calcium carbonate decomposes. CaCO₃ → CaO + CO₂ ($M_r$: CaCO₃ 100, CO₂ 44)' },
      { id: 'q2', marks: 3, tex: 'Calculate the mass of water made when 4.0 g of hydrogen burns completely. 2H₂ + O₂ → 2H₂O' },
      { id: 'q3', marks: 4, tex: '5.6 g of iron reacts with 10.65 g of chlorine, Cl₂, to make 16.25 g of iron chloride, FeCl₃ ($M_r$ 162.5). Use moles to write the balanced equation.' },
      { id: 'q4', marks: 4, tex: '4.0 g of hydrogen is mixed with 16 g of oxygen and ignited. 2H₂ + O₂ → 2H₂O. Which reactant is limiting, and what mass of water forms?' },
      { id: 'q5', marks: 2, tex: 'Explain why a reactant is often used in excess.' },
      { id: 'q6', marks: 4, tex: 'Aluminium is made by electrolysis: 2Al₂O₃ → 4Al + 3O₂. Calculate the mass of aluminium made from 51 kg of aluminium oxide. ($A_r$: Al 27, O 16)' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
