/* Lesson: Adaptations (AQA GCSE Biology 8461, 4.7.1.4). Built by scripts/build-lessons.js. */
(function (root) {
  var LESSON = {
    id: 'adaptations',
    subject: 'biology',
    title: 'Adaptations',
    spec: ['4.7.1.4'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'What an adaptation is' },
      { id: 'a-1', type: 'p', lines: ['Organisms have features (<b>adaptations</b>) that enable them to survive in the conditions in which they normally live',
        '>they arose by natural selection: individuals with these features survived and bred more',
        'Adaptations may be',
        '><b>structural</b>: the body’s shape or parts (thick fur, long roots)',
        '><b>behavioural</b>: the way the organism acts (migrating, being active at night)',
        '><b>functional</b>: processes inside the body (producing concentrated urine, hibernating)'] },

      { id: 'b-h', type: 'h', text: 'Hot, dry places' },
      { id: 'b-1', type: 'p', lines: ['<b>Camel</b>',
        '>structural: fat stored in the hump, so little fat insulates the rest of the body and heat is lost easily; wide feet do not sink in sand; long eyelashes keep sand out',
        '>functional: very concentrated urine, so little water is lost; can tolerate a large rise in body temperature without sweating',
        '<b>Cactus</b>',
        '>structural: leaves reduced to spines, so a small surface area and less water lost by transpiration; spines also deter animals',
        '>a thick, swollen stem stores water; a thick waxy cuticle reduces evaporation',
        '>roots: either very deep to reach water, or spread widely just below the surface to absorb rain quickly',
        '>stomata open at night, when it is cooler, so less water is lost'] },

      { id: 'c-h', type: 'h', text: 'Cold places' },
      { id: 'c-1', type: 'p', lines: ['<b>Polar bear</b> and <b>arctic fox</b>',
        '>structural: thick fur and a thick layer of fat (blubber) insulate the body',
        '>a large body with small ears: a small surface area to volume ratio, so less heat is lost',
        '>white fur for camouflage against snow, to approach prey (or avoid predators)',
        '>large feet spread the weight on snow; fur on the soles for grip',
        'Behavioural: some animals migrate to warmer places, or hibernate through winter'] },

      { id: 'd-h', type: 'h', text: 'Extremophiles' },
      { id: 'd-1', type: 'p', lines: ['Some organisms live in environments that are very extreme: very high temperature, pressure, or salt concentration',
        '>these are <b>extremophiles</b>',
        '>e.g. bacteria living in deep-sea hydrothermal vents, at high temperature and pressure',
        '>>their enzymes are adapted not to be denatured at high temperatures'] },

      { id: 'e-h', type: 'h', text: 'Answering adaptation questions' },
      { id: 'e-1', type: 'p', lines: ['You will often be given an organism you have not studied: use the information',
        '>1 identify the feature',
        '>2 say what it does',
        '>3 link it to survival in that environment',
        'e.g. “large ears (feature) give a large surface area (what it does), so more heat is lost to the air, which helps it survive in the desert (link)”'] },

      { id: 'k-def', type: 'box', kind: 'definition', title: 'Definitions to learn word for word', lines: ['<b>Adaptation</b>: a feature that enables an organism to survive in the conditions in which it normally lives',
        '<b>Extremophile</b>: an organism that lives in a very extreme environment, such as at high temperature, pressure or salt concentration'] },
      { id: 'k-exam', type: 'box', kind: 'exam', title: 'Exam technique', lines: ['Feature + function + link to the environment, every time',
        'Surface area to volume ratio explains a lot: small SA:V keeps heat in (cold), large SA:V loses heat (hot)',
        'Classify if asked: structural, behavioural or functional'] },
    ],
    questions: [
      { id: 'q1', marks: 3, tex: 'Adaptations can be structural, behavioural or functional. Give one example of each.' },
      { id: 'q2', marks: 4, tex: 'Explain how a cactus is adapted to survive in the desert.' },
      { id: 'q3', marks: 3, tex: 'Explain how a polar bear is adapted to live in the Arctic.' },
      { id: 'q4', marks: 2, tex: 'What is an extremophile? Give an example.' },
      { id: 'q5', marks: 2, tex: 'Bacteria in hot springs have enzymes that work at 80 °C. Explain why this is an adaptation.' },
      { id: 'q6', marks: 3, tex: 'A desert fox has very large ears. Explain how this helps it survive.' },
      { id: 'q7', marks: 2, tex: 'Explain how adaptations arise in a population.' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
