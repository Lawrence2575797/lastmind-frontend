/* Lesson: Particle motion and gas pressure (AQA GCSE Physics 8463, 4.3.3.1). Built by scripts/build-lessons.js. */
(function (root) {
  var LESSON = {
    id: 'gas-pressure',
    subject: 'physics',
    title: 'Particle motion and gas pressure',
    spec: ['4.3.3.1'],
    blocks: [
      { id: 'a-h', type: 'h', text: 'What you need first' },
      { id: 'a-1', type: 'p', lines: ['Gas particles are far apart, moving quickly and randomly in all directions',
        'Pressure = force ÷ area: how hard something presses on each square metre, in pascals (Pa)',
        'Kinetic energy of a particle: faster means more',
        'Temperature and particle speed: higher temperature, higher <b>average</b> kinetic energy'] },

      { id: 'b-h', type: 'h', text: 'What causes gas pressure' },
      { id: 'b-1', type: 'p', lines: ['Particles are in <b>constant random motion</b>: random directions and a range of speeds'] },
      { id: 'b-pr', type: 'box', kind: 'practical', ordered: true, title: 'Where the pressure comes from', lines: ['Particles collide with the walls of the container',
        'Each collision pushes outwards on the wall: a tiny force',
        'Very many collisions every second give a total force <b>at right angles</b> to the wall',
        'Force ÷ area is the pressure of the gas'] },
      { id: 'b-fig', type: 'fig', geo: { w: 500, h: 277, view: [0, 10, 0, 5.2], items: [{ t: 'rect', x0: 1.5, y0: 0.7, x1: 8.5, y1: 4.5, fill: 'white', color: 'ink', w: 2.4 }, { t: 'circle', c: [2.6, 1.6], r: 0.2, fill: 'greenSoft', color: 'green', w: 1.4 }, { t: 'seg', a: [2.87, 1.69], b: [3.44, 1.88], color: 'green', arrow: true, w: 1.5 }, { t: 'circle', c: [4.2, 3.4], r: 0.2, fill: 'greenSoft', color: 'green', w: 1.4 }, { t: 'seg', a: [4.02, 3.58], b: [3.64, 3.96], color: 'green', arrow: true, w: 1.5 }, { t: 'circle', c: [5.6, 1.9], r: 0.2, fill: 'greenSoft', color: 'green', w: 1.4 }, { t: 'seg', a: [5.825, 1.765], b: [6.3, 1.48], color: 'green', arrow: true, w: 1.5 }, { t: 'circle', c: [6.8, 3.3], r: 0.2, fill: 'greenSoft', color: 'green', w: 1.4 }, { t: 'seg', a: [7.025, 3.435], b: [7.5, 3.72], color: 'green', arrow: true, w: 1.5 }, { t: 'circle', c: [3.2, 3.9], r: 0.2, fill: 'greenSoft', color: 'green', w: 1.4 }, { t: 'seg', a: [2.975, 3.81], b: [2.5, 3.62], color: 'green', arrow: true, w: 1.5 }, { t: 'circle', c: [7.6, 1.4], r: 0.2, fill: 'greenSoft', color: 'green', w: 1.4 }, { t: 'seg', a: [7.78, 1.535], b: [8.16, 1.82], color: 'green', arrow: true, w: 1.5 }, { t: 'circle', c: [5.1, 2.8], r: 0.2, fill: 'greenSoft', color: 'green', w: 1.4 }, { t: 'seg', a: [5.145, 3.07], b: [5.24, 3.64], color: 'green', arrow: true, w: 1.5 }, { t: 'seg', a: [8.5, 2.6], b: [9.5, 2.6], color: 'red', arrow: true, w: 2.4 }, { t: 'seg', a: [1.5, 2.6], b: [0.5, 2.6], color: 'red', arrow: true, w: 2.4 }, { t: 'seg', a: [5, 4.5], b: [5, 5.15], color: 'red', arrow: true, w: 2.4 }, { t: 'seg', a: [5, 0.7], b: [5, 0.05], color: 'red', arrow: true, w: 2.4 }, { t: 'text', at: [8.55, 3.1], text: 'pressure', color: 'red', pos: 'e', dx: -6 }] }, alt: 'A container of gas particles with arrows in different directions, and arrows from the collisions with the walls pushing outwards.' },

      { id: 'c-h', type: 'h', text: 'Temperature and pressure (fixed volume)' },
      { id: 'c-1', type: 'p', lines: ['Temperature up → particles move <b>faster</b> (average kinetic energy up)',
        '>they hit the walls <b>more often</b>',
        '>and <b>harder</b> (bigger force each time)',
        '>→ pressure <b>increases</b>',
        'Temperature of a gas is related to the <b>average kinetic energy</b> of its particles'] },
      { id: 'c-fig', type: 'fig', plot: { w: 420, h: 240, x: [0, 10], y: [0, 10], noTicks: true, xLabel: 'temperature', yLabel: 'pressure', polylines: [{ pts: [[0.2, 3.2], [9.4, 8.6]], color: 'red' }], labels: [{ at: [4.5, 4.2], text: 'fixed volume', color: 'red', pos: 'e' }] }, alt: 'Graph of pressure against temperature for a fixed volume of gas: a straight line rising as temperature rises.' },
      { id: 'c-2', type: 'p', lines: ['A bike tyre or a spray can heated: fixed volume, pressure rises, it may burst',
        'Cooling a sealed bottle: fewer, gentler collisions, pressure falls'] },

      { id: 'k-def', type: 'box', kind: 'definition', title: 'Key ideas to learn', lines: ['Gas pressure: the total force at right angles to the walls per unit area, from particle collisions',
        'Constant volume: higher temperature → higher pressure'] },
      { id: 'k-exam', type: 'box', kind: 'exam', title: 'Exam technique', lines: ['Always say the particles hit the <b>walls</b> “more frequently and with more force”',
        'Temperature increase means a higher <b>average</b> kinetic energy, not that every particle is faster'] },
    ],
    questions: [
      { id: 'q1', marks: 2, tex: 'Describe the motion of the particles of a gas.' },
      { id: 'q2', marks: 3, tex: 'Explain how gas particles cause a pressure on the walls of their container.' },
      { id: 'q3', marks: 3, tex: 'A sealed can of gas is heated. Explain why the pressure increases.' },
      { id: 'q4', marks: 1, tex: 'What property of the particles is the temperature of a gas related to?' },
      { id: 'q5', marks: 2, tex: 'A balloon is put in a freezer. Explain why it shrinks.' },
      { id: 'q6', marks: 2, tex: 'A car tyre’s pressure is measured when cold and after a long drive. Explain why it is higher after the drive.' },
      { id: 'q7', marks: 2, tex: 'Why does doubling the number of particles in a fixed volume increase the pressure, at the same temperature?' },
      { id: 'q8', marks: 4, tex: 'Plan how a student could show that the pressure of a fixed volume of air increases with its temperature.' },
      { id: 'q9', marks: 3, tex: 'A sealed, rigid container of gas is cooled. Explain what happens to the pressure.' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSON;
  else { root.LM_LESSONS = root.LM_LESSONS || {}; root.LM_LESSONS[LESSON.id] = LESSON; }
})(this);
