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
  'digestive-system': '0:0|2:1,2|6:3,4|10:5|12:',
  'enzymes': '0:0|2:1|5:2,3,4|8:6,5|11:',
  'food-tests': '0:|2:0|4:1,2,3,4|6=Controls and safety:6|7:5|8:',
  'heart': '0:0|2:1,3|5:4|7:5|9:2',
  'blood-vessels-lungs': '0:0,1,2|3=Rate of blood flow:3|4:4,5|8:',
  'blood': '0:0|2:1,2,3|5:5|7:4',
  'coronary-heart-disease': '0:|2:0,1|5:2,3|7=Faulty heart valves:4|8=Heart transplants:5|9:',
  'plant-tissues': '0:|2:0,1|5:2,3,4,5|8:',
  'transpiration': '0:|2:0|4:1,5|7:2,3|9:4|14:6|16:',
  'photosynthesis': '0:0|2:1|7:2|9:3,4|13:5|16:6|20:7|25:8|27:9|30:',
  'respiration': '0:0,1|2:2|6:3,4,5|12:6|14:',
  'exercise-metabolism': '0:|2:0|5:1,2,3|7:4,5|10:',
});
window.LM_FLOW_Q = window.LM_FLOW_Q || {};
