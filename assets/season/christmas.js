/* Christmas on the map and in the lessons: garland, ribbons, candy canes and snow. It turns itself on from 1 December to 6 January and off after that
   (html gets the class "xmas"; everything in christmas.css hangs off it). Add ?xmas=1 or ?xmas=0 to the address to see it on or off.
   map.js asks for the pieces it needs; lesson.js calls LMXmas.lesson(host) when a lesson opens. */
(function () {
  var now = new Date(), ask = /[?&]xmas=([01])/.exec(location.search);
  if (!(ask ? ask[1] === '1' : now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6))) return;
  document.documentElement.classList.add('xmas');
  var RED = '#c4202f', DARK = '#8f1420', f1 = function (n) { return Math.round(n * 10) / 10; };
  // the same picture every time, not a new one on each redraw
  var dice = function (seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; };

  function bow(x, y, k, turn) {
    return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + (turn || 0) + ') scale(' + k + ')">'
      + '<path fill="' + DARK + '" d="M-2 2L-17 25L-9.5 23.5L-6 30L3 4Z"/><path fill="#a81926" d="M2 2L17 25L9.5 23.5L6 30L-3 4Z"/>'
      + '<path fill="' + RED + '" d="M0 0C-8-17-29-19-29-4C-29 11-10 9 0 0ZM0 0C8-17 29-19 29-4C29 11 10 9 0 0Z"/>'
      + '<path fill="' + DARK + '" d="M-5-1C-11-9-22-11-23-4C-23 3-12 4-5-1ZM5-1C11-9 22-11 23-4C23 3 12 4 5-1Z"/>'
      + '<path fill="none" stroke="#e8707a" stroke-width="1.4" stroke-linecap="round" d="M-25-9C-20-14-12-12-7-7M25-9C20-14 12-12 7-7"/>'
      + '<rect x="-5.5" y="-6.5" width="11" height="13" rx="4" fill="' + RED + '"/><path stroke="' + DARK + '" stroke-width="1.2" d="M-1.5-4V4M2-4V4"/></g>';
  }
  function bauble(x, y, r, red) {
    return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" fill="' + (red ? RED : '#fff') + '" stroke="' + (red ? DARK : '#c9d8d0') + '" stroke-width="1"/><circle cx="' + f1(x - r * 0.35) + '" cy="' + f1(y - r * 0.35) + '" r="' + f1(r * 0.26) + '" fill="' + (red ? '#f0a3aa' : '#e6efea') + '"/>';
  }
  // pine needles along a line of points [x, y, angle]
  var TONES = ['#123f2b', '#1d5a3e', '#357f5a', '#5aa27d', '#e9f3ee'];
  function pine(pts, long, seed) {
    var r = dice(seed), d = TONES.map(function () { return ''; });
    pts.forEach(function (p) {
      for (var i = 0; i < 5; i++) {
        var t = r(), tone = t < 0.28 ? 0 : t < 0.58 ? 1 : t < 0.82 ? 2 : t < 0.95 ? 3 : 4, a = p[2] + (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.85), l = long * (0.6 + r() * 0.5);
        d[tone] += 'M' + f1(p[0]) + ' ' + f1(p[1]) + 'l' + f1(Math.cos(a) * l) + ' ' + f1(Math.sin(a) * l);
      }
    });
    return d.map(function (s, i) { return '<path d="' + s + '" fill="none" stroke="' + TONES[i] + '" stroke-width="1.7" stroke-linecap="round"/>'; }).join('');
  }
  function garland(W) {
    var small = W < 700, n = Math.max(2, Math.round(W / (small ? 170 : 270))), pad = small ? 18 : 34, sag = small ? 16 : 27, top = 14, w = (W - 2 * pad) / n, long = small ? 9 : 13, pts = [], hung = '', H = top + sag + (small ? 24 : 34);
    for (var i = 0; i < n; i++) {
      var x0 = pad + i * w, y = function (u) { return top + sag * 4 * u * (1 - u); };
      for (var s = 0; s < w; s += 3.4) { var u = s / w; pts.push([x0 + s, y(u), Math.atan2(sag * 4 * (1 - 2 * u), w)]); }
      [0.2, 0.36, 0.5, 0.64, 0.8].forEach(function (u, k) { hung += bauble(x0 + u * w, y(u) + (k % 2 ? 2 : 7), small ? 3.6 : k === 2 ? 6.4 : 5, k % 2 === 0); });
    }
    var bows = ''; for (i = 0; i <= n; i++) bows += bow(pad + i * w, top - 1, small ? 0.46 : 0.7);
    return '<svg class="xm-garland" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + pine(pts, long, 7) + hung + bows + '</svg>';
  }
  // round the lesson reached on the map
  function wreath() {
    var pts = [], R = 55, hung = '';
    for (var i = 0; i < 110; i++) { var a = i / 110 * Math.PI * 2; pts.push([80 + R * Math.cos(a), 80 + R * Math.sin(a), a + Math.PI / 2]); }
    for (i = 0; i < 11; i++) { a = -Math.PI / 2 + (i + 1) / 12 * Math.PI * 2; hung += bauble(80 + R * Math.cos(a), 80 + R * Math.sin(a), i % 2 ? 3.6 : 4.8, i % 2 === 0); }
    return '<svg class="xm-wreath" viewBox="0 0 160 160" aria-hidden="true">' + pine(pts, 11, 11) + hung + bow(80, 24, 0.72) + '</svg>';
  }
  var cane = function (turn, flip) {
    var d = 'M50 92V34a11 11 0 0 1 22 0v5';
    return '<g transform="' + (flip ? 'translate(100 0) scale(-1 1) ' : '') + 'rotate(' + turn + ' 50 62)"><path d="' + d + '" fill="none" stroke="#d9e4de" stroke-width="12" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="' + RED + '" stroke-width="10" stroke-dasharray="6.5 7.5"/></g>';
  };
  var ART = {
    canes: function () { return cane(-24, false) + cane(-24, true) + bow(50, 66, 0.62); },
    gift: function () {
      return '<rect x="20" y="46" width="60" height="46" rx="3" fill="#fff"/><path fill="#dfe9e4" d="M20 46h60v7H20z"/><rect x="15" y="34" width="70" height="15" rx="3" fill="#fff"/><path fill="' + RED + '" d="M44 34h12v58H44z"/><path fill="' + DARK + '" d="M44 49h12v4H44z"/>' + bow(50, 31, 0.8);
    },
    tree: function () {
      return '<path fill="#7b4a2d" d="M45 82h10v12H45z"/><path fill="#17492f" d="M50 44L80 84H20Z"/><path fill="#1f5e3f" d="M50 28L74 64H26Z"/><path fill="#2f7d55" d="M50 12L68 44H32Z"/>'
        + '<path fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" d="M34 44q8 5 16 0t16 0M28 64q11 6 22 0t22 0M22 84q14 7 28 0t28 0"/>'
        + bauble(44, 37, 3, true) + bauble(58, 55, 3.4, true) + bauble(40, 57, 3, false) + bauble(34, 76, 3.4, true) + bauble(52, 74, 3, false) + bauble(66, 77, 3.4, true)
        + '<path fill="#fff" d="M50 2l2.9 6.6 7.1.7-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L40 9.300l7.100-.7z"/>';
    },
    baubles: function () {
      return '<path stroke="#d7e4dd" stroke-width="1.6" d="M34 12V42M66 12V58"/><rect x="30" y="38" width="8" height="6" rx="1.5" fill="#d7e4dd"/><rect x="62" y="54" width="8" height="6" rx="1.5" fill="#d7e4dd"/><circle cx="34" cy="62" r="19" fill="' + RED + '"/><path fill="none" stroke="#fff" stroke-width="3" d="M16.500 56q17.500 9 35 0M16.500 66q17.500 9 35 0"/><circle cx="66" cy="76" r="17" fill="#fff"/><path fill="none" stroke="' + RED + '" stroke-width="3" d="M50 71q16 8 32 0M50 80q16 8 32 0"/>' + bow(34, 34, 0.42) + bow(66, 50, 0.42);
    },
  };
  var KINDS = ['canes', 'gift', 'tree', 'baubles'];
  function art(i, x, y, size) { return '<svg class="xm-art" style="left:' + f1(x) + 'px;top:' + f1(y) + 'px;width:' + size + 'px" viewBox="0 0 100 100" aria-hidden="true">' + ART[KINDS[i % KINDS.length]]() + '</svg>'; }

  // slanted stripes along the road: legs = [[x0, y0, x1, y1, x2, y2, x3, y3], ...]. Gives [{ at: distance along, d: path }]
  function stripes(legs, half) {
    var pts = [], len = 0;
    legs.forEach(function (b) {
      for (var i = pts.length ? 1 : 0; i <= 36; i++) {
        var t = i / 36, q = 1 - t, x = q * q * q * b[0] + 3 * q * q * t * b[2] + 3 * q * t * t * b[4] + t * t * t * b[6], y = q * q * q * b[1] + 3 * q * q * t * b[3] + 3 * q * t * t * b[5] + t * t * t * b[7], p = pts[pts.length - 1];
        if (p) len += Math.hypot(x - p[0], y - p[1]);
        pts.push([x, y, len]);
      }
    });
    var k = 0, at = function (l) {
      while (k < pts.length - 2 && pts[k + 1][2] < l) k++;
      while (k > 0 && pts[k][2] > l) k--;
      var a = pts[k], b = pts[k + 1], g = (b[2] - a[2]) || 1, u = (l - a[2]) / g; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (b[0] - a[0]) / g, (b[1] - a[1]) / g];
    };
    var edge = function (l, s) { var p = at(l); return f1(p[0] - p[3] * s) + ' ' + f1(p[1] + p[2] * s); }, out = [];
    for (var l = 12; l < len - 24; l += 26) out.push({ at: l + 20, d: 'M' + edge(l, -half) + 'L' + edge(l + 12, -half) + 'L' + edge(l + 22, half) + 'L' + edge(l + 10, half) + 'Z' });
    return out;
  }

  // slow snow behind the road
  function snow(root) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var c = document.createElement('canvas'); c.className = 'xm-snow'; c.setAttribute('aria-hidden', 'true'); root.insertBefore(c, root.firstChild);
    var g = c.getContext('2d'), box = root.closest('.content') || document.documentElement, W = 0, H = 0, k = Math.min(2, window.devicePixelRatio || 1), flakes = [], last = 0;
    function size() {
      var r = box.getBoundingClientRect(); if (r.width === W && r.height === H) return;
      W = r.width; H = r.height; c.style.left = r.left + 'px'; c.style.top = r.top + 'px'; c.style.width = W + 'px'; c.style.height = H + 'px'; c.width = W * k; c.height = H * k;
      flakes = []; for (var i = 0, n = Math.min(90, Math.round(W * H / 14000)); i < n; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.2, v: 10 + Math.random() * 22, p: Math.random() * 6.3 });
    }
    var tick = 0;
    (function draw(t) {
      if (last && !c.isConnected) return;
      requestAnimationFrame(draw);
      if (!t) return;
      if (t - last < 30) return;                                   // about 30 frames a second is plenty
      var dt = Math.min(0.1, (t - last) / 1000); last = t; if (tick++ % 20 === 0) size();
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = '#fff';
      flakes.forEach(function (f) {
        f.y += f.v * dt; f.p += dt * 0.7; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        g.globalAlpha = 0.25 + f.r * 0.17; g.beginPath(); g.arc(f.x + Math.sin(f.p) * 9, f.y, f.r, 0, 6.3); g.fill();
      });
    })(0);
  }
  // a garland across the top of an element, redrawn when its width changes
  function hang(el) {
    var d = document.createElement('div'), w = 0; d.className = 'xm-hang'; el.insertBefore(d, el.firstChild);
    var draw = function () { var n = Math.round(d.clientWidth); if (n && n !== w) { w = n; d.innerHTML = garland(n); } };
    draw(); var ro = new ResizeObserver(function () { if (!d.isConnected) return ro.disconnect(); draw(); }); ro.observe(d);
  }
  window.LMXmas = { wreath: wreath, art: art, stripes: stripes, map: function (root) { hang(root); snow(root); }, lesson: function (host) { var lx = host.querySelector('.lx'); if (lx) hang(lx); } };
})();
