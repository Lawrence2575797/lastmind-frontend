/* Written methods set out as a grid of digit boxes, for the set-up questions (frames.js): adding and taking away in columns, short and long multiplication (whole numbers),
   and short division (the bus stop). Nothing is marked here: the grid hands back the line it makes, such as "23 × 47 = 1081", to be marked with the rest.
   LMGrid.make(kind, a, b): kind '+', '−', '×' or '÷'; returns { el, result(), get(), set(values), focus() }. result() is '' until the answer row has a digit. */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function digits(s) { var p = String(s).split('.'); return { d: (p[0] + (p[1] || '')).split('').map(Number), dp: (p[1] || '').length }; }
  function pad(x, n, dp) { var d = x.d.slice(), z = dp - x.dp; while (z-- > 0) d.push(0); while (d.length < n) d.unshift(null); return d; }
  function cell(cls, max) { return '<input class="gd-d ' + cls + '" inputmode="numeric" maxlength="' + (max || 1) + '" autocomplete="off" autocorrect="off" aria-label="digit">'; }
  var join = function (a) { return a.map(function (x) { return x.value; }).join(''); };
  var tidy = function (v) { return v.replace(/^0+(?=\d)/, '').replace(/^\./, '0.').replace(/\.$/, ''); };

  function make(kind, aText, bText) {
    var A = digits(aText), B = digits(bText), root = document.createElement('div'), order = [], res, h, i, c;
    root.className = 'gd';
    var row = function (cls, cols, f, pt) { var s = '<div class="gd-row ' + cls + '">'; for (var k = 0; k < cols; k++) s += (pt && k === pt ? '<i class="gd-pt">.</i>' : '') + f(k); return s + '</div>'; };
    var dg = function (d) { return '<span class="gd-dg">' + (d == null ? '' : d) + '</span>'; };
    if (kind === '÷') {
      var n = A.d.length, q, r, at = function (k) { return A.dp && k === n - A.dp ? '<i class="gd-pt">.</i>' : ''; };
      h = '<div class="gd-bus"><div class="gd-brow"><span class="gd-dv gd-hide">' + esc(bText) + '</span>';
      for (i = 0; i < n; i++) h += '<span class="gd-bc">' + at(i) + cell('gd-q') + '</span>';
      h += '</div><div class="gd-brow gd-bline"><span class="gd-dv">' + esc(bText) + '</span>';
      for (i = 0; i < n; i++) h += '<span class="gd-bc">' + at(i) + dg(A.d[i]) + cell('gd-r gd-sm') + '</span>';
      root.innerHTML = h + '</div></div><p class="gd-note">Write each answer digit above its digit, and any remainder small beside the next digit.</p>';
      q = [].slice.call(root.querySelectorAll('.gd-q')); r = [].slice.call(root.querySelectorAll('.gd-r'));
      for (i = 0; i < n; i++) { order.push(q[i]); order.push(r[i]); }
      res = function () {
        var s = join(q); if (!s) return '';
        var left = r[n - 1].value, w = tidy(A.dp ? s.slice(0, n - A.dp) + '.' + s.slice(n - A.dp) : s);
        return aText + ' ÷ ' + bText + ' = ' + w + (left && left !== '0' ? ' remainder ' + left : '');
      };
    } else if (kind === '×') {
      // short multiplication when the second number is one digit; long multiplication (a row for each digit, then add) when it is more
      var dpx = 0, w = A.d.length + B.d.length, a2 = pad({ d: A.d, dp: 0 }, w, 0), b2 = pad({ d: B.d, dp: 0 }, w, 0), cols = w + 1, rows = [], carry, ans, pt = 0;
      h = '<div class="gd-col">' + row('gd-num', cols, function (k) { return k === 0 ? '<span class="gd-op"></span>' : dg(a2[k - 1]); }, pt);
      h += row('gd-num gd-bot', cols, function (k) { return k === 0 ? '<span class="gd-op">×</span>' : dg(b2[k - 1]); }, pt);
      if (B.d.length > 1) {
        for (i = 0; i < B.d.length; i++) h += row('gd-part', cols, function (k) { return k === 0 ? '<span class="gd-op">' + (i ? '+' : '') + '</span>' : cell('gd-p gd-p' + i); });
        h += '<div class="gd-rule"></div>';
      }
      h += row('gd-top', cols, function (k) { return k === 0 ? '<span class="gd-op"></span>' : cell('gd-sm gd-c'); });
      h += row('gd-ans', cols, function (k) { return k === 0 ? '<span class="gd-op"></span>' : cell('gd-a'); }, pt);
      root.innerHTML = h + '</div><p class="gd-note">' + (B.d.length > 1 ? 'Multiply by each digit in turn, one row each, starting on the right. Then add the rows.' : 'Start on the right. Write any carry in the small box over the next column.') + '</p>';
      for (i = 0; i < B.d.length && B.d.length > 1; i++) rows.push([].slice.call(root.querySelectorAll('.gd-p' + i)));
      carry = [].slice.call(root.querySelectorAll('.gd-c')); ans = [].slice.call(root.querySelectorAll('.gd-a'));
      rows.forEach(function (rw) { for (c = w - 1; c >= 0; c--) order.push(rw[c]); });
      for (c = w - 1; c >= 0; c--) { order.push(ans[c]); if (c) order.push(carry[c - 1]); }
      res = function () { var s = join(ans); if (!s) return ''; return aText + ' × ' + bText + ' = ' + tidy(dpx ? s.slice(0, s.length - dpx) + '.' + s.slice(s.length - dpx) : s); };
    } else {
      var dp = Math.max(A.dp, B.dp), wd = Math.max(A.d.length + (dp - A.dp), B.d.length + (dp - B.dp)), add = kind === '+', cl = add ? wd + 1 : wd, off = cl - wd;
      var top = pad(A, wd, dp), bot = pad(B, wd, dp), cut = dp ? cl - dp + 1 : 0, small, an;
      h = '<div class="gd-col">' + row('gd-top', cl + 1, function (k) { return k === 0 ? '<span class="gd-op"></span>' : cell('gd-sm gd-c' + (add ? '' : ' gd-c2'), add ? 1 : 2); }, cut);
      h += row('gd-num', cl + 1, function (k) { return k === 0 ? '<span class="gd-op"></span>' : dg(top[k - 1 - off]); }, cut);
      h += row('gd-num gd-bot', cl + 1, function (k) { return k === 0 ? '<span class="gd-op">' + kind + '</span>' : dg(bot[k - 1 - off]); }, cut);
      h += row('gd-ans', cl + 1, function (k) { return k === 0 ? '<span class="gd-op"></span>' : cell('gd-a'); }, cut);
      root.innerHTML = h + '</div><p class="gd-note">' + (add ? 'Start on the right. Write any carry small, above the next column.' : 'Start on the right. If you change a number to take away from, write the new number above it.') + '</p>';
      small = [].slice.call(root.querySelectorAll('.gd-c')); an = [].slice.call(root.querySelectorAll('.gd-a'));
      for (c = cl - 1; c >= 0; c--) { if (add) { order.push(an[c]); if (c) order.push(small[c - 1]); } else { order.push(small[c]); order.push(an[c]); } }
      res = function () { var s = join(an); if (!s) return ''; return aText + ' ' + kind + ' ' + bText + ' = ' + tidy(dp ? s.slice(0, s.length - dp) + '.' + s.slice(s.length - dp) : s); };
    }
    var all = [].slice.call(root.querySelectorAll('input'));
    // typing a digit moves on to the next place to write; backspace in an empty box goes back
    order.forEach(function (x, k) {
      x.addEventListener('input', function () { x.value = x.value.replace(/[^\d]/g, ''); if (x.value.length >= x.maxLength && order[k + 1]) order[k + 1].focus(); });
      x.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !x.value && order[k - 1]) { e.preventDefault(); order[k - 1].focus(); } else if (e.key === 'Enter') e.preventDefault(); });
      x.addEventListener('focus', function () { all.forEach(function (y) { y.classList.toggle('gd-now', y === x); }); });
    });
    return { el: root, result: res, get: function () { return all.map(function (x) { return x.value; }); }, set: function (v) { (v || []).forEach(function (x, k) { if (all[k]) all[k].value = x; }); }, focus: function () { if (order[0]) order[0].focus(); } };
  }
  window.LMGrid = { make: make };
})();
