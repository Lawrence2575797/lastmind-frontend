/* How each physics lesson runs: a few notes, then the questions on them, then the next part. Same format as maths/flow.js, which holds LMFlow and loads first. */
Object.assign(window.LM_FLOW = window.LM_FLOW || {}, {
  'energy-stores': '0:0|2:1,2|5:3|8:4|11:5,6|13:',
  'kinetic-gravitational': '0:|2:0,1,2|9:3,4|14:5,6|22:',
  'elastic-energy': '0:0|2:1,2,3,4,6|9:5|13:',
  'specific-heat-capacity': '0:|2:0,1,2,3|7:4,5,6|14:',
  'power': '0:|2:0,1,5|9:2,3,4|13:6|16:',
  'efficiency': '0:|2:0,1,2,5|8:3|10:4|11:6|13:',
  'thermal-insulation': '0:|2:0,1|4:2,3,4|8:5,6|15=Why the cooling slows:7|17:',
  'energy-resources': '0:|2:0|4:1|7:2,3,4,5|9:6,7|12:',
});
