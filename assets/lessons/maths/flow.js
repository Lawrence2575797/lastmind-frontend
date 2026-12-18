/* How each maths lesson runs: a few notes, then the questions on them, then the next part.
   'block=Title:questions' for each part, in order. block is where in the lesson's notes the part starts (2.3: from line 3 of block 2);
   the title is only for a part that does not start at a heading; questions are places in the check's plan, none for a part that is only read. ~ asks the idea's
   second question first, because the first is the example the notes have just worked through; where the notes use both, LM_FLOW_Q has a new one. */
window.LM_FLOW = {
  'algebraic-fractions': '0:0|2:1,~2|5:~3|7=Subtracting:~4|8:5|11:~6|13:',
  'angles-polygons': '0:0|2:1|5:2|9=Angles written with letters:3,~4|10:5|13=Exterior angles:~6|16:',
  'arcs-sectors': '0:0,1|1.3=The area of a circle:~2|3:~3,~4|7=Working backwards:~5|8:',
  'averages': '0:0,~1|3:~2|7:~3|12:~4|14:5|17:',
  'bounds': '0:~0,1|2=Estimating:~2|3:~3|7=Truncating:~4|8:~5|12:',
  'circle-equation': '0:0,1,~2|4=Is a point on the circle?:~3|5:4,5|9:',
  'circle-theorems': '0:0|2:2|5:1|7:3,4|10:5|13:6|15:',
  'completing-the-square': '0:|3:0,1|10=Completing the square:2|16=A number in front of x²:~3|18:4,5|25:6|34:',
  'compound-measures': '0:0,4|4:1|6=Converting a speed:~2|7:~3|11:',
  'congruence-similarity': '0:0|4:1,2|8=One triangle inside another:3|9:4|12=Working back from a volume:~5|13:',
  'constructions-loci': '0:0|5:1,2|9:3,~4|12=Journeys and scale:5|14:',
  'counting': '0:~0|5=When choices can repeat:~1|6:~2|8=When order does not matter:3|9=Counting with a condition:4|10:',
  'cumulative-frequency': '0:0,1|4=Reading the graph:2|5:3,4|8=Comparing two box plots:5|9:',
  'expanding-factorising': '0:1|2=Expanding and simplifying:0,2|3:3|6=Signs and squares:~4|9:5|11:',
  'factors-primes': '0:0|3:1|6:2|10:3,4|17:5|21:',
  'fractions': '0:0|5:~1|7:2,3|11=Adding and subtracting mixed numbers:4|12:5|16=Dividing:6|18:7|21:8|24:',
  'functions-identities': '0:0|2:1,~2|5:3|9:4|13:~5|15:|24:',
  'functions': '0:0,~1|2=Working backwards:2|3:3,4|7:5,~6|12:',
  'graph-transformations': '0:0|3=A minus sign outside:2|4:1|7=A minus sign inside:3|8:4|12:',
  'growth-decay': '0:0|3:1,2|6:3|8=Going back to the start:~4|9=Finding the time or the rate:~5|11:',
  'histograms': '0:0|3:1|7:~2,3|10=When there is no scale:4|11:',
  'indices': '0:0|3:1|4.3=Dividing powers:2|4.6=A power of a power:3|6:4,~5|11:6|17:',
  'inequalities': '0:~0|4:1,~2|6=Dividing by a negative:3|7=Double inequalities:~4|8:5|12:',
  'iteration': '0:~0|5:~1,~2|8=Showing it is accurate:~3|9:',
  'linear-equations': '0:0|2:1|5=Unknowns on both sides:2|6=Brackets:3,4|7:5|10=Setting up an equation:~6|11:|13:',
  'number-operations': '0:0|5:1|10=Multiplying and dividing negatives:2|11:|15:3|20:4|25:5|30:~6|35:',
  'other-graphs': '0:0,1|4=The shape of a cubic:2|8:3|13=Further to the left:4|15=Finding the equation:~5|16:6|18:',
  'percentages': '0:~0,1|3:2|7=Percentage change:~3|8:4|12:5|15:',
  'probability-basics': '0:0|3:~1,2|6:3,4|10:5|13:',
  'proof': '0:0,1|3:2,3|5=Showing a multiple:~4|6:5,6|11:',
  'proportion': '0:0|4:1|7:2|11=Scaling without finding k:3|12:~4|15:',
  'pythagoras': '0:0|3:~1|4.3=Finding a shorter side:~2|6:~3|8=Making a right angle:~4|9=Is it right-angled?:~5|10:',
  'quadratic-formula': '0:0|3:~1,~2,~3|6=Answers in surd form:4,~5|7:6|11:',
  'quadratic-graphs': '0:0|5:1|9:2,~3|12:4|19:5|23:6|25:',
  'quadratic-inequalities': '0:0,1,~2|4:~3|7=When x² is negative:5|8=A common mistake:~4|9=Integer solutions:6|10:',
  'rates-graphs': '0:0,1,2|3:3,4|6:5|9=The area under a curve:6|11:',
  'ratio': '0:0,1|4:2|6.1=Starting from one share or a difference:~3|8:~4|11=From a ratio to fractions:~5|12:',
  'rearranging': '0:0|2:~1|8=Clearing a fraction:~2|9=A minus sign in front:~3|10:4|13:5|17:',
  'reciprocal-graphs': '0:0,~1|4:2,3|10:~4|12=Direct or inverse?:5|14:',
  'recurring-decimals': '0:0|3=Which fractions terminate?:1,2|4:3|8=A longer repeat:4|9=When the repeat starts later:5|11:|13:',
  'sampling': '0:0|2:1|4:~2|7:~3,4|10:',
  'scatter-graphs': '0:0|5=Correlation and cause:1|6:2,3|8=The line as an equation:4,5|9:',
  'sequences': '0:0|2:~1|6=Is a number in the sequence?:~2|7:3,~4|11:5|13:',
  'simultaneous-linear': '0:0|3:1|5=Matching the coefficients:~2|7:~3|9:4|11:5,6|13:',
  'simultaneous-quadratic': '0:0|3:~1,~3|6:~2|9=How many solutions?:4|10:~5|13:',
  'sine-cosine-rules': '0:1|9=Finding an angle with the sine rule:2|10:3|14=Finding an angle with the cosine rule:4|15:~5|18:6,7|23=Choosing the rule:0',
  'solving-quadratics': '0:0,1|4:|9:2,3,4|12=Solving by factorising:5|17:|19:',
  'standard-form': '0:0|3:~1,2|6=Adjusting the front number:~3|8:4|12:5|15:',
  'straight-lines': '0:|6:0|9:1|13:2|15:3,4|18:~5|22=Midpoints:~6|23:',
  'substitution': '0:0,3|6:~1|10:2|15:~4|19:',
  'surds': '0:0|5:~1|7=Adding and subtracting surds:2|8:3,4|13:~5|16=A bracket on the bottom:~6|17:',
  'transformations': '0:0|4:1,2|7:3|10=Fractional and negative scale factors:4|12:5|14:',
  'tree-diagrams': '0:0,1,2|3:~3,4|8:~5|12:',
  'trig-3d': '0:~0,~1,~2|4:3,~4|6:5|9:',
  'trig-graphs': '0:0|4:2,1|9:3|13:4|17=When the value is negative:~5|18:',
  'trigonometry': '0:0|3:1|7:~2|9=When the unknown is on the bottom:~3|10:~4|12:5|18=Looking up and looking down:6|19:',
  'variables': '0:|4:0,1|9:2|15:3|17:4|21:',
  'vectors': '0:~0,1|5:~2,3|8=Dividing a line in a ratio:4,5|9:~6|12:',
  'venn-diagrams': '0:0|2:1|5:3,4|7=Probabilities in the diagram:2|9:',
  'volume-surface-area': '0:0|2=Changing units:1|3:2,3|7:4|8.3=The surface of a cone:5,6|11:~7|17:',
};
window.LM_FLOW_Q = {
  'algebraic-fractions': {
    5: {"k": "expr", "q": "Simplify `(x+2)/5÷(x^2-4)/10`.", "a": "2/(x-2)", "form": "single", "w": {"(x-2)/2": ["A2-FLIP", "Flipped the first fraction"], "(x+2)^2(x-2)/50": ["A2-FLIP", "Multiplied without flipping"]}},
  },
  'completing-the-square': {
    2: {"k": "expr", "q": "Write `x^2+8x+5` in the form `(x+p)^2+q`.", "a": "(x+4)^2-11", "form": "square", "w": {"(x+4)^2+5": ["Q2-ADDSQ", "Did not take away the 16"], "(x+4)^2+21": ["Q2-ADDSQ", "Added the 16"], "(x+8)^2-59": ["Q2-HALF", "Did not halve"]}},
    4: {"k": "pick", "q": "Solve `(x-1)^2=5`.", "o": [["`x=1±√5`", true], ["`x=1+√5`", "Q2-PM", "Gave only the positive root"], ["`x=-1±√5`", "Q2-TP", "Wrong sign on the 1"], ["`x=6`", "Q2-PM", "Did not square root"]]},
  },
  'congruence-similarity': {
    3: {"k": "num", "q": "In triangle `ABC`, `D` is on `AB` and `E` on `AC` with `DE` parallel to `BC`. `AD=3`, `DB=6`, `DE=4`. Find `BC`.", "a": [12], "w": {"10": ["G-ADDK", "Added 6"], "8": ["G-PART", "Used DB : AD"]}},
  },
  'constructions-loci': {
    5: {"k": "num", "q": "A walker goes `5` km north, then `12` km east. How far are they from the start?", "unit": "km", "a": [13], "w": {"7": [null, "Subtracted"], "17": ["Y-NOSQ", "Added"]}},
  },
  'counting': {
    3: {"k": "num", "q": "How many different pairs of people can be chosen from `8` people, if order does not matter?", "a": [28], "w": {"56": [null, "Counted each pair twice"]}},
    4: {"k": "num", "q": "How many `3`-digit numbers have every digit even? (`0` is even, but a number cannot start with `0`.)", "a": [100], "w": {"125": [null, "Let the first digit be 0"], "64": [null, "Left 0 out altogether"]}},
  },
  'cumulative-frequency': {
    2: {"k": "num", "q": "A cumulative frequency graph has total frequency `120`. At what cumulative frequency do you read across for the lower quartile?", "a": [30], "w": {"60": ["F-READ", "Used the median"], "90": ["F-READ", "Used the upper quartile"]}},
  },
  'expanding-factorising': {
    1: {"k": "expr", "q": "Expand `5(3x-2)`", "a": "15x-10", "form": "expanded", "w": {"15x-2": [null, "Multiplied the first term only"]}},
    2: {"k": "expr", "q": "Expand and simplify `5(x+2)-3(x-4)`", "a": "2x+22", "form": "expanded", "w": {"2x-2": ["X-NEGOUT", "Took 12 away instead of adding it"], "8x-2": ["X-NEGOUT", "Added the second bracket"]}},
  },
  'factors-primes': {
    4: {"k": "num", "q": "Find the lowest common multiple of `6` and `15`.", "a": [30], "w": {"90": ["F-LCMPROD", "Multiplied the two numbers"], "3": [null, "Found the HCF"]}},
  },
  'fractions': {
    4: {"k": "num", "q": "Work out `4 1/3 - 1 1/2`. Give your answer as a fraction or mixed number.", "a": [2.8333333333333335], "w": {"3 1/6": ["R-MIXED", "Took the smaller fraction from the bigger one"]}},
    5: {"k": "num", "q": "Work out `3/7×2/5`", "a": [0.17142857142857143], "w": {"5/12": ["R-MULCOM", "Added the tops and bottoms"]}},
    7: {"k": "num", "q": "`2/5` of a number is `18`. What is the number?", "a": [45], "w": {"7.2": ["R-REVERSE", "Found 2/5 of 18"]}},
    8: {"k": "num", "q": "Write `0.45` as a fraction in its simplest form.", "a": [0.45], "simplest": true, "w": {"45/10": ["R-DECDIG", "Read 0.45 as tenths"], "45/100": [null, "Did not simplify"]}},
  },
  'functions-identities': {
    3: {"k": "expr", "q": "Simplify `(2xy^3)^2`", "a": "4x^2y^6", "w": {"2x^2y^6": ["G-BRKPOW", "Did not square the 2"], "4xy^6": ["G-BRKPOW", "Did not square the x"], "4x^2y^5": ["I-POWADD", "Added the indices"]}},
  },
  'growth-decay': {
    3: {"k": "num", "q": "A car worth `£12000` loses `10%` of its value each year. Find its value after `2` years.", "unit": "£", "a": [9720], "w": {"9600": [null, "Took the same amount off each year"], "10800": [null, "One year only"]}},
  },
  'indices': {
    6: {"k": "num", "q": "Work out `16^(3/4)`.", "a": [8], "w": {"12": [null, "Multiplied by 3/4"]}},
  },
  'other-graphs': {
    1: {"k": "num", "q": "Where does `y=x(x+1)(x-4)` cross the `x`-axis? Type all three `x` values.", "a": [0, -1, 4], "w": {"0,1,-4": ["G2-ROOTSIGN", "Took the numbers in the brackets"], "-1,4": ["O2-CUBIC", "Missed the root from x"]}},
  },
  'percentages': {
    2: {"k": "num", "q": "What single multiplier decreases an amount by `30%`?", "a": [0.7], "w": {"0.3": ["P-MULT", "Found the decrease only"], "1.3": ["P-MULT", "Increased instead"]}},
    4: {"k": "num", "q": "After a `30%` discount, a bag costs `£42`. What was the original price?", "unit": "£", "a": [60], "w": {"54.6": [null, "Added 30% of the sale price"], "29.4": [null, "Took off 30% again"]}},
    5: {"k": "num", "q": "A price of `£50` goes up `20%`, then down `20%`. What is it now?", "unit": "£", "a": [48], "w": {"50": ["P-ADDCHG", "Added the percentages"]}},
  },
  'probability-basics': {
    2: {"k": "num", "q": "A spinner lands on A, B, C or D. `P(A)=0.3`, `P(B)=0.1`, and D is twice as likely as C. Find `P(D)`.", "a": [0.4], "w": {"0.2": [null, "Found P(C)"], "0.6": [null, "Found C and D together"]}},
  },
  'proof': {
    6: {"k": "expr", "q": "Expand and simplify `(n+2)^2-(n-2)^2`.", "a": "8n", "form": "simplified", "w": {"0": ["X-SQUARE", "Squared each term only"], "8": ["X-SQUARE", "Squared each term only"]}},
  },
  'quadratic-inequalities': {
    5: {"k": "pick", "q": "Solve `12-x-x^2>0`.", "o": [["`-4<x<3`", true], ["`x<-4` or `x>3`", "I2-NEGA", "Did not reverse the sign when multiplying by −1"], ["`-3<x<4`", "G2-ROOTSIGN", "Wrong roots"]]},
  },
  'rates-graphs': {
    6: {"k": "num", "q": "A velocity is `0`, `4`, `6` and `7` m/s at `0`, `3`, `6` and `9` seconds. Estimate the distance travelled using three trapezia.", "unit": "m", "a": [40.5], "w": {"17": ["T2-TRAP", "Added the velocities"], "30": ["T2-TRAP", "Used rectangles from the left"], "51": ["T2-TRAP", "Used rectangles from the right"]}},
  },
  'ratio': {
    1: {"k": "num", "q": "Write `50` cm `:` `3` m in its simplest form. Type it like `a:b`.", "a": [1, 6], "ord": true, "w": {"50,3": ["Q-UNITS", "Did not change the units"], "50,300": [null, "Not simplified"]}},
  },
  'rearranging': {
    4: {"k": "expr", "q": "Make `r` the subject of `S=4πr^2`, for a positive `r`.", "a": "sqrt(S/(4π))"},
    5: {"k": "expr", "q": "Make `x` the subject of `px-q=rx+s`.", "a": "(q+s)/(p-r)", "alt": ["(-q-s)/(r-p)"], "w": {"(q+s)/(p+r)": ["A-TWICE", "Lost the sign of rx"], "(s-q)/(p-r)": [null, "Took q away"]}},
  },
  'scatter-graphs': {
    5: {"k": "pick", "q": "A line of best fit for score `y` against hours of revision `x` is `y=40+3x`. What does `3` mean?", "o": [["each extra hour of revision goes with about `3` more marks", true], ["the score with no revision", "G-GRADMEAN", "Reads the gradient as the intercept"], ["the average number of hours", "G-GRADMEAN", "Does not read it as a rate"]]},
  },
  'sequences': {
    3: {"k": "num", "q": "Find the second differences of `3, 8, 17, 30, 47`.", "a": [4], "w": {"5": ["E-SECOND", "Gave a first difference"], "5,9,13,17": ["E-SECOND", "Gave the first differences"]}},
    5: {"k": "num", "q": "A geometric sequence starts `2, 10, 50`. What is the `5`th term?", "a": [1250], "w": {"250": [null, "Gave the 4th term"]}},
  },
  'sine-cosine-rules': {
    4: {"k": "num", "q": "A triangle has sides `4`, `6` and `8`. Find its largest angle, to `1` decimal place.", "unit": "°", "a": [104.5], "tol": 0.05, "w": {"75.5": ["S-COSANG", "Lost the minus sign in cos C"], "29.0": ["S-COSANG", "Found the angle opposite 4"]}},
  },
  'standard-form': {
    4: {"k": "pick", "q": "Work out `(3×10^4)×(5×10^6)`, in standard form.", "o": [["`1.5×10^11`", true], ["`15×10^10`", "S-RANGE", "Not in standard form"], ["`1.5×10^24`", "S-POWMUL", "Multiplied the powers"], ["`8×10^10`", "S-POWMUL", "Added the front numbers"]]},
    5: {"k": "pick", "q": "Work out `2.5×10^4+3×10^3`, in standard form.", "o": [["`2.8×10^4`", true], ["`5.5×10^7`", "S-ADDPOW", "Added the powers as if multiplying"], ["`5.5×10^4`", "S-ADDPOW", "Added the front numbers with different powers"], ["`5.5×10^3`", "S-ADDPOW", "Added the front numbers"]]},
  },
  'straight-lines': {
    0: {"k": "num", "q": "For `y=7-3x`, give the gradient and the `y`-intercept. Type them like `m, c`.", "a": [-3, 7], "ord": true, "w": {"7,-3": ["L-MC", "Swapped the gradient and intercept"], "3,7": ["L-MC", "Lost the sign of the gradient"]}},
    4: {"k": "expr", "q": "Find the equation of the line through `(1, 3)` and `(3, 11)`. Type it as `y=...`.", "a": "4x-1", "w": {"y=4x+3": ["L-FINDC", "Used the y value as c"], "y=4x+7": ["L-FINDC", "Sign error finding c"]}},
  },
  'substitution': {
    2: {"k": "num", "q": "`s=ut+1/2at^2`. Find `s` when `u=5`, `a=-4` and `t=2`.", "a": [2], "w": {"18": ["U-NEGSUB", "Lost the sign of a"], "42": ["U-ORDER", "Squared the whole of at"]}},
  },
  'surds': {
    2: {"k": "expr", "q": "Simplify `√27+√12`.", "a": "5√3", "form": "surd", "formMis": "D-ADDROOT", "w": {"√39": ["D-ADDROOT", "Added under the roots"]}},
    4: {"k": "expr", "q": "Expand and simplify `(√5+1)^2`.", "a": "6+2√5", "form": "surd", "w": {"6": [null, "Squared each term only"]}},
  },
  'transformations': {
    4: {"k": "num", "q": "Enlarge `(3, 2)` by scale factor `-2` from the centre `(1, 1)`. Type the image like `x, y`.", "a": [-3, -1], "ord": true, "w": {"5,3": ["X-NEG", "Ignored the minus"], "-6,-4": ["X-CENTRE", "Enlarged from the origin"]}},
  },
  'trig-3d': {
    5: {"k": "num", "q": "A pyramid has a square base `8` cm by `8` cm with its apex `10` cm vertically above the centre. Find a sloping edge, to `1` decimal place.", "unit": "cm", "a": [11.5], "tol": 0.05, "w": {"12.8": ["D3-HALF", "Used the full side"], "10.8": ["D3-HALF", "Used half the side, not half the diagonal"]}},
  },
  'trig-graphs': {
    4: {"k": "num", "q": "Solve `sinx=0.7` for `0°≤x≤360°`. Give both answers to the nearest degree.", "unit": "°", "a": [44, 136], "w": {"44": ["W-ONE", "Gave only the calculator answer"], "44,316": ["W-ONE", "Used the cosine symmetry"]}},
  },
  'variables': {
    2: {"k": "expr", "q": "Simplify `6x+2y-4x+3y-1`", "a": "2x+5y-1", "form": "simplified", "w": {"7xy-1": ["V-UNLIKE", "Combined unlike terms"], "10x+5y-1": ["V-SIGN", "Added the 4x instead of taking it away"], "2x+5y": [null, "Lost the −1"]}},
    3: {"k": "expr", "q": "Simplify `4x×3x`", "a": "12x^2", "w": {"12x": [null, "Did not multiply the letters"], "7x": [null, "Added"], "7x^2": [null, "Added the numbers"]}},
  },
  'venn-diagrams': {
    1: {"k": "num", "q": "In a class of `28`, `15` study French, `12` study Spanish, and `4` study both. How many study French only?", "a": [11], "w": {"15": ["V-OVERLAP", "Put all 15 in French only"], "19": [null, "Added 4"]}},
  },
  'volume-surface-area': {
    4: {"k": "num", "q": "A cone has radius `6` cm and height `5` cm. Find its volume, in terms of `π`.", "unit": "cm³", "a": [188.49555921538757], "tol": 0.05, "w": {"180π": [null, "Did not take a third"]}},
    6: {"k": "num", "q": "A cone has radius `8` cm and height `6` cm. Find its curved surface area, in terms of `π`.", "unit": "cm²", "a": [251.32741228718345], "tol": 0.05, "w": {"48π": ["W-SLANT", "Used the height instead of the slant height"], "64π": ["W-SLANT", "Found the base"]}},
  },
};
/* LMFlow(lesson, check): the parts of the lesson, each with its own notes, and the check with its questions in the order the parts ask them */
window.LMFlow = function (lesson, D) {
  var text = window.LM_FLOW[lesson.id], fresh = window.LM_FLOW_Q[lesson.id] || {}; if (!text) return null;
  var plan = [], C = Object.assign({}, D.C), Q = Object.assign({}, D.Q), B = lesson.blocks;
  var parts = text.split('|').map(function (p) {
    var m = p.match(/^(\d+)(?:\.(\d+))?(?:=([^:]+))?:(.*)$/), a = plan.length;
    (m[4] ? m[4].split(',') : []).forEach(function (x) {
      var i = Number(x.replace('~', '')), id = D.plan[i], c = C[id];
      if (fresh[i]) { Q['new-' + i] = fresh[i]; C[id] = Object.assign({}, c, { main: 'new-' + i }); }
      else if (x[0] === '~') C[id] = Object.assign({}, c, { main: c.spare, spare: c.main });
      plan.push(id);
    });
    return { id: m[1] + (m[2] ? '.' + m[2] : ''), b: Number(m[1]), l: Number(m[2] || 0), title: m[3] || '', from: a, to: plan.length - 1 };
  });
  parts.forEach(function (p, i) {
    var end = parts[i + 1] || { b: B.length, l: 0 }, first = B[p.b];
    p.blocks = B.slice(p.b, end.b + (end.l ? 1 : 0)).map(function (b, k) {
      var s = k === 0 ? p.l : 0, e = end.l && p.b + k === end.b ? end.l : undefined;
      return s || e !== undefined ? Object.assign({}, b, { lines: b.lines.slice(s, e) }) : b;
    });
    if (!p.title) p.title = first.type === 'h' ? first.text : first.title; else p.blocks.unshift({ id: 'part-' + p.id, type: 'h', text: p.title });
  });
  return { parts: parts, data: Object.assign({}, D, { plan: plan, C: C, Q: Q }) };
};
