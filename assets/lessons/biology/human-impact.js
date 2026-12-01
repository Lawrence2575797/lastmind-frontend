/* Lesson: Biodiversity, waste and land use (AQA GCSE Biology 8461, 4.7.3.1 to 4.7.3.4). Built by scripts/build-lessons.js. */
(function (root) {
  var LESSON = {
    id: 'human-impact',
    subject: 'biology',
    title: 'Biodiversity, waste and land use',
    spec: ['4.7.3.1', '4.7.3.2', '4.7.3.3', '4.7.3.4'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'Biodiversity' },
      { id: 'a-1', type: 'p', lines: ['<b>Biodiversity</b> is the variety of all the different species of organisms on Earth, or within an ecosystem',
        'A high biodiversity ensures the stability of ecosystems',
        '>it reduces the dependence of one species on another for food, shelter and the maintenance of the physical environment',
        '>>if one species declines, others can take its place in food webs',
        'The future of the human species on Earth relies on us maintaining a good level of biodiversity',
        '>food, medicines, materials, clean water and air all depend on it',
        'Many human activities are reducing biodiversity, and only recently have measures been taken to try to stop this'] },

      { id: 'b-h', type: 'h', text: 'Waste and pollution' },
      { id: 'b-1', type: 'p', lines: ['Rapid growth in the human population and an increase in the standard of living mean that increasingly more resources are used and more waste is produced',
        'Unless waste and chemical materials are properly handled, more pollution will be caused',
        'Pollution can occur',
        '>in <b>water</b>: from sewage, fertiliser or toxic chemicals',
        '>>e.g. fertiliser runs into rivers, algae grow rapidly and block light, plants die, bacteria decaying them use up the oxygen, and fish die',
        '>in <b>air</b>: from smoke and acidic gases (e.g. sulfur dioxide, causing acid rain)',
        '>on <b>land</b>: from landfill and from toxic chemicals (e.g. pesticides, herbicides)',
        'Pollution kills plants and animals, which can reduce biodiversity'] },

      { id: 'c-h', type: 'h', text: 'Land use' },
      { id: 'c-1', type: 'p', lines: ['Humans reduce the amount of land available for other animals and plants by building, quarrying, farming and dumping waste',
        '<b>Peat bogs</b>: the destruction of peat bogs, and other areas of peat, to produce garden compost reduces the area of this habitat and so the variety of species it supports',
        '>peat is plant material that has not fully decayed (waterlogged, acidic, little oxygen), so it stores a lot of carbon',
        '>the decay or burning of peat releases carbon dioxide into the atmosphere, adding to global warming',
        'The conflict: cheap peat compost helps gardeners and growers produce more food, but we also need to conserve peat bogs as habitats and to reduce carbon dioxide emissions',
        '>peat-free composts are an alternative'] },

      { id: 'd-h', type: 'h', text: 'Deforestation' },
      { id: 'd-1', type: 'p', lines: ['Large-scale deforestation in tropical areas has occurred to',
        '>provide land for cattle and rice fields',
        '>grow crops for biofuels',
        'Environmental effects',
        '>loss of habitat and of biodiversity (tropical forests hold huge numbers of species)',
        '>less carbon dioxide removed by photosynthesis',
        '>more carbon dioxide released when trees are burned, or decay (microorganisms respire)',
        '>soil erosion, and changes to the local water cycle',
        'Rice fields and cattle also release methane, another greenhouse gas'] },

      { id: 'k-def', type: 'box', kind: 'definition', title: 'Definitions to learn word for word', lines: ['<b>Biodiversity</b>: the variety of all the different species of organisms on Earth, or within an ecosystem',
        '<b>Deforestation</b>: the large-scale cutting down of forests',
        '<b>Peat bog</b>: an area of waterlogged land where plant material has only partly decayed, storing carbon'] },
      { id: 'k-exam', type: 'box', kind: 'exam', title: 'Exam technique', lines: ['Link each human activity to its effect on biodiversity <b>and</b>, where relevant, on carbon dioxide',
        'Name pollutants specifically: sewage, fertiliser, toxic chemicals, smoke, acidic gases',
        'Evaluation questions: give both sides (e.g. cheap compost for food vs habitat and CO₂), then a conclusion'] },
    ],
    questions: [
      { id: 'q1', marks: 2, tex: 'What is biodiversity, and why does a high biodiversity make an ecosystem stable?' },
      { id: 'q2', marks: 2, tex: 'Explain why more waste is produced now than in the past.' },
      { id: 'q3', marks: 3, tex: 'Give one pollutant of water, one of air and one of land.' },
      { id: 'q4', marks: 4, tex: 'Explain why destroying peat bogs to produce compost harms the environment.' },
      { id: 'q5', marks: 2, tex: 'Give two reasons for large-scale deforestation in tropical areas.' },
      { id: 'q6', marks: 4, tex: 'Explain how deforestation increases the amount of carbon dioxide in the atmosphere.' },
      { id: 'q7', marks: 3, tex: 'Name three ways humans reduce the land available for other species.' },
      { id: 'q8', marks: 4, tex: 'Evaluate the use of peat compost by farmers and gardeners.' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
