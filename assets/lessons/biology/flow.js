/* How each biology lesson runs: a few notes, then the questions on them, then the next part. Same format as maths/flow.js, which holds LMFlow and loads first. */
Object.assign(window.LM_FLOW = window.LM_FLOW || {}, {
  'cell-structure': '0:0|2:1,2,3|6:4|9:5,6|13:',
  'microscopy': '0:|2:0,1,2|8:3|11:5,6,4|16:',
  'specialised-cells': '0:0,1,2|5:3,4|8:5,6|11:',
  'diffusion': '0:0,6|4:1,2|6:3,4|10:5|14:',
  'osmosis': '0:0|2:1|5:2,3|7:4,5|13:6',
  'active-transport': '0:|2:0,2|5:1,3|7:4,5|10:',
  'cell-division': '0:0,1|2:2,3|6:4,5|9:',
  'stem-cells': '0:|2:0|5:1|7:2,3,4|10:5|12:',
});
window.LM_FLOW_Q = window.LM_FLOW_Q || {};
