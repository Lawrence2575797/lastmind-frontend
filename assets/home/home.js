/* LastMind home: a ring in the middle to talk to LastMind by voice, a text box that does the same job, today's tasks with their status,
   a countdown to the next exam (only when there is one), and the conversation. The conversation is the same one the old chat kept
   (learn/index.html's tutorStore, synced through /tutor/home); tasks and exams are calendar events in LastMind's records (/tutor/memory). */
(function () {
  var deps = null;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var KIND = { exam: 'Exam', test: 'Test', review: 'Review', study: 'Study', other: 'Task' };
  var STATUS_TEXT = { todo: 'To do', doing: 'In progress', done: 'Done' };
  var NEXT_STATUS = { todo: 'doing', doing: 'done', done: 'todo' };

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var fromIso = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  var today = function () { return iso(new Date()); };
  var daysBetween = function (a, b) { return Math.round((fromIso(b) - fromIso(a)) / 86400000); };
  var shortDate = function (s) { var d = fromIso(s); return DAYS[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); };
  var statusOf = function (e) { return e.done ? 'done' : e.doing ? 'doing' : 'todo'; };
  var reduceMotion = function () { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  async function session() {
    try { var r = await deps.supabase.auth.getSession(); return r && r.data ? r.data.session : null; } catch (e) { return null; }
  }

  // ---------------- speaking: the browser's own voices, the most natural one it has
  var Speech = (function () {
    var synth = window.speechSynthesis, queue = [], current = null, onState = null, onWord = null, prefs = { voice: '', rate: 1.04 };
    try { var saved = JSON.parse(localStorage.getItem('lm-voice') || 'null'); if (saved) prefs = Object.assign(prefs, saved); } catch (e) { /* defaults */ }
    var keep = function () { try { localStorage.setItem('lm-voice', JSON.stringify(prefs)); } catch (e) { /* not kept */ } };
    // neural and "natural" voices sound far more human than the older ones; British English first
    var score = function (v) {
      var n = v.name, s = 0;
      if (/^en[-_]GB/i.test(v.lang)) s += 30; else if (/^en/i.test(v.lang)) s += 12; else return -1;
      if (/natural|neural/i.test(n)) s += 60;
      if (/enhanced|premium/i.test(n)) s += 45;
      if (/online/i.test(n)) s += 10;
      if (/^Google UK English/i.test(n)) s += 28; else if (/^Google/i.test(n)) s += 14;
      if (/Sonia|Libby|Ryan|Maisie|Thomas|Serena|Daniel|Kate|Arthur|Martha/i.test(n)) s += 6;
      if (/compact|eloquence|novelty|whisper|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|albert|jester|organ|superstar|wobble|grandma|grandpa|rocko|shelley|flo|eddy|reed|sandy/i.test(n)) s -= 80;
      return s;
    };
    // only voices that sound like a person: the neural ones (Edge's "Natural", Apple's Enhanced and Premium), at most six; a browser with none
    // offers Google's own voices, or else its best two
    var REAL = /natural|neural|enhanced|premium/i;
    var voices = function () {
      var all = (synth ? synth.getVoices() : []).filter(function (v) { return score(v) >= 0; }).sort(function (a, b) { return score(b) - score(a); });
      var real = all.filter(function (v) { return REAL.test(v.name); });
      if (real.length) return real.slice(0, 6);
      var google = all.filter(function (v) { return /^Google/i.test(v.name); });
      return google.length ? google.slice(0, 3) : all.slice(0, 2);
    };
    var chosen = function () { var list = voices(); return list.filter(function (v) { return v.name === prefs.voice; })[0] || list[0] || null; };
    // what a voice can say: maths written for the eye is turned into words
    var speakable = function (t) {
      return String(t || '')
        .replace(/\$+([^$]+)\$+/g, '$1')
        .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1 over $2').replace(/\\sqrt\{([^{}]*)\}/g, 'the square root of $1').replace(/\\(?:times|cdot)/g, ' times ').replace(/\\([a-zA-Z]+)/g, '$1').replace(/[{}]/g, '')
        .replace(/\(([^()]{1,30})\)\/\(([^()]{1,30})\)/g, '$1 over $2')
        .replace(/(\w)\^2\b/g, '$1 squared').replace(/(\w)\^3\b/g, '$1 cubed').replace(/\^\(?([\w-]+)\)?/g, ' to the power $1')
        .replace(/√\(?([^()\s]+)\)?/g, 'root $1').replace(/→|⇒/g, ' to ').replace(/≤/g, ' less than or equal to ').replace(/≥/g, ' greater than or equal to ')
        .replace(/≠/g, ' not equal to ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/±/g, ' plus or minus ').replace(/≈/g, ' about ')
        .replace(/π/g, ' pi ').replace(/θ/g, ' theta ').replace(/∞/g, ' infinity ').replace(/Σ/g, ' the sum of ').replace(/∫/g, ' the integral of ')
        .replace(/https?:\/\/\S+/g, '').replace(/[*_#`>|]/g, '').replace(/[ \t]+/g, ' ').trim();
    };
    // a sentence at a time: some voices stop part-way through a long passage
    var chunks = function (t) {
      var out = [], cur = '';
      speakable(t).split(/(?<=[.!?:;])\s+|\n+/).forEach(function (s) {
        s = s.trim(); if (!s) return;
        if (cur && (cur + ' ' + s).length > 180) { out.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s;
      });
      if (cur) out.push(cur);
      return out;
    };
    var next = function () {
      if (!queue.length) { current = null; if (onState) onState(false); return; }
      var text = queue.shift(), u = new SpeechSynthesisUtterance(text), v = chosen();
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
      u.rate = prefs.rate; u.pitch = 1;
      u.onboundary = function () { if (onWord) onWord(); };
      u.onstart = function () { if (onWord) onWord(text); };
      u.onend = u.onerror = function () { if (current === u) next(); };
      current = u;
      synth.speak(u);
    };
    return {
      supported: !!synth,
      voices: voices, chosen: chosen, prefs: prefs,
      setVoice: function (name) { prefs.voice = name; keep(); },
      setRate: function (r) { prefs.rate = Math.max(0.7, Math.min(1.4, r)); keep(); },
      // a browser that only lets a page speak after a tap: an empty word said during the tap opens the way
      unlock: function () { if (!synth) return; try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch (e) { /* nothing to open */ } },
      say: function (text, stateFn, wordFn) {
        if (!synth) return false;
        this.stop(); onState = stateFn; onWord = wordFn;
        queue = chunks(text); if (!queue.length) return false;
        if (onState) onState(true);
        next(); return true;
      },
      stop: function () { queue = []; var was = current; current = null; if (synth) synth.cancel(); if (was && onState) onState(false); },
      speaking: function () { return !!current; },
      onVoices: function (fn) { if (synth && 'onvoiceschanged' in synth) synth.addEventListener('voiceschanged', fn); },
    };
  })();

  // ---------------- listening: the browser's speech recognition (Chrome, Edge, Safari)
  var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  function render(host, o) {
    o = o || {};
    host.innerHTML = '<section class="hm" data-voice="off" data-state="idle" aria-labelledby="hmGreet">'
      + '<header class="hm-top"><div class="hm-hello"><p class="hm-date" id="hmDate"></p><h1 class="hm-greet" id="hmGreet"></h1></div><div class="hm-links" id="libGrid"></div><div class="hm-count" id="hmCount" hidden></div></header>'
      + (o.compact ? '' : '<nav class="hm-views" id="hmViews" aria-label="LastMind, Learn and Derive">'
        + '<button type="button" data-view="talk" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/></svg>LastMind</button>'
        + '<button type="button" data-view="learn" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h6a2 2 0 0 1 2 2V19a2 2 0 0 0-2-2H4zM20 5.5h-6a2 2 0 0 0-2 2V19a2 2 0 0 1 2-2h6z"/></svg>Learn</button>'
        + '<button type="button" data-view="derive" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l4-14M15 5l-4 14M4 9.5h15M3 14.5h15"/></svg>Derive</button></nav>')
      + '<div class="hm-view" data-view="talk">'
      + '<nav class="hm-spaces" id="hmSpaces" aria-label="Your spaces"></nav>'
      + '<div class="hm-grid">'
      + '<aside class="hm-col hm-left"><section class="hm-card hm-today" aria-labelledby="hmTodayH"><header class="hm-card-h"><h2 id="hmTodayH">Today</h2><span class="hm-prog" id="hmProg"></span></header><div class="hm-tasks" id="hmTasks"></div>'
      + '<form class="hm-add" id="hmAdd"><input type="text" maxlength="120" placeholder="Add a task for today" aria-label="Add a task for today"><button type="submit" aria-label="Add task">+</button></form></section>'
      + '<section class="hm-card hm-made" aria-labelledby="hmMadeH"><header class="hm-card-h"><h2 id="hmMadeH">Your lessons</h2></header><div class="hm-made-list" id="hmMade"></div></section></aside>'
      + '<div class="hm-col hm-centre"><nav class="hm-tabs" id="hmTabs" aria-label="Open lessons" hidden></nav>'
      + '<article class="hm-lesson" id="hmLesson" hidden></article><div class="hm-stage" id="hmStage">'
      + '<button type="button" class="hm-gear" id="hmGear" aria-label="Voice settings" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></button>'
      + '<div class="hm-voicebox" id="hmVoiceBox" hidden></div>'
      + '<div class="hm-ring"><svg class="hm-rings" viewBox="0 0 400 400" aria-hidden="true">' + ringSvg() + '</svg><canvas class="hm-viz" aria-hidden="true"></canvas>'
      + '<button type="button" class="hm-orb" id="hmOrb" aria-pressed="false" aria-label="Talk to LastMind"><span class="hm-orb-glow"></span><span class="hm-orb-core"></span>'
      + '<svg class="hm-mic" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button></div>'
      + '<p class="hm-status" id="hmStatus" aria-live="polite"></p><p class="hm-caption" id="hmCaption"></p></div>'
      + '<form class="hm-input" id="hmForm"><div class="hm-files" id="hmFiles" hidden></div><div class="chat-box hm-box">'
      + '<button type="button" class="hm-attach" id="hmAttach" aria-label="Share a file with LastMind" title="Share a file: pictures, PDFs, text"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.2-8.2a3.3 3.3 0 0 1 4.7 4.7l-8.2 8.2a1.7 1.7 0 0 1-2.4-2.4l7.5-7.5"/></svg></button>'
      + '<input type="file" id="hmFileInput" multiple hidden accept="image/*,application/pdf,.pdf,.txt,.md,.csv,.tex,.json,.py,.js,.ts,.java,.c,.cpp,.h,.r,.m,.sql,.html,.css,.xml,.ipynb">'
      + '<div id="hmEditor"></div>'
      + '<button type="button" class="hm-mini-mic" id="hmMiniMic" aria-label="Talk instead" title="Talk instead"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button>'
      + '<button type="submit" class="chat-send hm-send" aria-label="Send" title="Send (Enter)" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></div></form></div>'
      + '<aside class="hm-col hm-right"><section class="hm-card hm-convo" aria-labelledby="hmConvoH"><header class="hm-card-h"><h2 id="hmConvoH">Conversation</h2></header><div class="hm-log" id="hmLog" role="log" aria-live="polite"></div></section></aside>'
      + '</div></div>'
      + (o.compact ? '' : '<div class="hm-view hm-view-learn" data-view="learn" hidden></div><div class="hm-view hm-view-derive" data-view="derive" hidden></div>')
      + '</section>';

    var root = host.querySelector('.hm'), $ = function (id) { return root.querySelector('#' + id); };
    // ---- the three views: LastMind (talking), Learn (the subjects and their lessons) and Derive (the derivation box)
    var VIEW_KEY = 'lm-home-view', painted = {};
    function showView(v, fresh) {
      if (o.compact || !root.querySelector('.hm-view[data-view="' + v + '"]')) v = 'talk';
      root.querySelectorAll('.hm-view').forEach(function (el) { el.hidden = el.dataset.view !== v; });
      root.querySelectorAll('#hmViews [data-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); });
      root.dataset.view = v;
      try { localStorage.setItem(VIEW_KEY, v); } catch (e) { /* not kept */ }
      var el = root.querySelector('.hm-view[data-view="' + v + '"]');
      if (v === 'learn' && deps.renderLearn && (fresh || !painted.learn)) { painted.learn = true; deps.renderLearn(el); }
      if (v === 'derive' && window.LMDerive && !painted.derive) { painted.derive = true; window.LMDerive.render(el, {}); }
    }
    if (!o.compact) {
      $('hmViews').addEventListener('click', function (e) { var b = e.target.closest('[data-view]'); if (b) showView(b.dataset.view, b.dataset.view === 'learn' && root.dataset.view === 'learn'); });
      var startView = o.view || 'talk'; if (!o.view) { try { startView = localStorage.getItem(VIEW_KEY) || 'talk'; } catch (e) { /* the first view */ } }
      setTimeout(function () { if (root.isConnected) showView(startView); }, 0);
    }
    // the app on the home screen: the same page, laid out for talking and today's list first
    if (o.compact) root.classList.add('hm-compact');
    var logEl = $('hmLog'), tasksEl = $('hmTasks'), statusEl = $('hmStatus'), captionEl = $('hmCaption'), orb = $('hmOrb'), sendBtn = root.querySelector('.hm-send');
    var store = null, mem = null, signedIn = false, waiting = false, problem = '', uid = '';
    var alive = function () { return root.isConnected; };

    // ---- greeting, date and the private projects (law and football) for those who own them
    var d = new Date();
    $('hmDate').textContent = DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
    deps.studentName().then(function (name) { if (alive()) $('hmGreet').textContent = deps.greeting() + (name ? ', ' + name : '') + '.'; }).catch(function () { $('hmGreet').textContent = deps.greeting() + '.'; });
    if (deps.extraLinks) deps.extraLinks($('libGrid'));

    // ---- the text box: the same maths keyboard as everywhere else
    var editor = deps.makeEditor('Message LastMind…', { hideShortcutHint: true });
    $('hmEditor').appendChild(editor.container);
    editor.setWritingMode(true);

    // ---------------- the ring: idle, listening, thinking, speaking
    var voiceOn = false, listening = false, rec = null, heard = '', interim = '', silence = null, restartTimer = null, level = 0, raf = 0;
    var setState = function (s) {
      root.dataset.state = s; root.dataset.voice = voiceOn ? 'on' : 'off';
      orb.setAttribute('aria-pressed', voiceOn ? 'true' : 'false');
      orb.setAttribute('aria-label', voiceOn ? (s === 'speaking' ? 'Stop LastMind talking and listen' : 'Turn the voice off') : 'Talk to LastMind');
      var text = { idle: Recognition ? 'Tap the ring to talk' : 'Type below to talk to LastMind', listening: 'Listening · end with “mind” to send, “last” to keep it as text', thinking: 'Thinking', speaking: 'Speaking · tap to cut in' }[s];
      if (s === 'idle' && voiceOn) text = 'Voice on';
      statusEl.textContent = text;
      var pill = root.querySelector('.hm-vpill span'); if (pill) pill.textContent = voiceOn || s === 'thinking' ? text.replace(' · tap to cut in', '') : 'Talk';
      kick();
    };
    var caption = function (html) { captionEl.innerHTML = html || ''; };

    // the bars round the ring move with the voice: speech as it is heard, and each word as LastMind says it
    var canvas = root.querySelector('.hm-viz'), ctx = canvas.getContext('2d');
    var bump = function (n) { level = Math.min(1, level + (n || 0.35)); kick(); };
    function kick() { if (!raf && alive()) raf = requestAnimationFrame(draw); }
    function draw(t) {
      raf = 0;
      if (!alive()) return;
      var st = root.dataset.state, active = st === 'listening' || st === 'speaking' || st === 'thinking';
      var size = canvas.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!size) return;
      if (canvas.width !== Math.round(size * dpr)) { canvas.width = canvas.height = Math.round(size * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      if (st === 'speaking') level = Math.max(level, 0.25 + 0.12 * Math.sin(t / 140));
      else if (st === 'listening') level = Math.max(level, 0.08 + 0.04 * Math.sin(t / 400));
      else if (st === 'thinking') level = Math.max(level, 0.12);
      var c = size / 2, inner = size * 0.335, n = 96, still = reduceMotion();
      ctx.lineCap = 'round';
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2 - Math.PI / 2;
        var wobble = still ? 0.5 : 0.5 + 0.5 * Math.sin(i * 1.7 + t / (st === 'thinking' ? 90 : 210)) * Math.cos(i * 0.6 - t / 330);
        var len = size * (0.012 + level * 0.07 * wobble);
        if (st === 'thinking') len = size * (0.01 + 0.05 * Math.max(0, Math.sin(a * 3 - t / 160)));
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.25 + level * 0.65 * wobble).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.2, size * 0.006);
        ctx.beginPath();
        ctx.moveTo(c + Math.cos(a) * inner, c + Math.sin(a) * inner);
        ctx.lineTo(c + Math.cos(a) * (inner + len), c + Math.sin(a) * (inner + len));
        ctx.stroke();
      }
      root.style.setProperty('--lvl', level.toFixed(3));
      level *= 0.92;
      if (active || level > 0.01) raf = requestAnimationFrame(draw);
      else { ctx.clearRect(0, 0, size, size); root.style.setProperty('--lvl', '0'); }
    }

    var startListening = function () {
      if (!voiceOn || listening || waiting || Speech.speaking()) return;
      if (interim.trim()) { heard += (heard ? ' ' : '') + interim.trim(); interim = ''; }
      try {
        rec = new Recognition();
        rec.lang = 'en-GB'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
        rec.onresult = function (e) {
          interim = '';
          for (var i = e.resultIndex; i < e.results.length; i++) {
            var r = e.results[i];
            if (r.isFinal) heard += (heard ? ' ' : '') + r[0].transcript.trim(); else interim += r[0].transcript;
          }
          bump(0.3);
          caption('<span class="hm-you">' + esc((heard + ' ' + interim).trim()) + '</span>');
          // pauses never send: the message ends when its last word is a code word, "mind" (send it, LastMind answers) or "last" (keep it as text in the box)
          clearTimeout(silence);
          if (codeWord((heard + ' ' + interim).trim())) silence = setTimeout(finishHearing, 900);
        };
        rec.onerror = function (e) {
          if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { voiceOff(); problemSay('LastMind can’t hear you: the microphone is blocked for this site. Allow it in your browser’s site settings, then tap the ring again.'); }
          else if (e.error === 'network') { voiceOff(); problemSay('Voice needs an internet connection. Reconnect, then tap the ring again.'); }
          else if (e.error === 'audio-capture') { voiceOff(); problemSay('No microphone was found. Plug one in or type instead.'); }
        };
        rec.onend = function () {
          listening = false; rec = null;
          // the browser stops listening after a while of quiet: it starts again while the voice is on
          if (voiceOn && !waiting && !Speech.speaking() && alive()) { clearTimeout(restartTimer); restartTimer = setTimeout(startListening, 250); }
        };
        rec.start(); listening = true; setState('listening');
      } catch (e) { listening = false; }
    };
    var stopListening = function () { clearTimeout(silence); clearTimeout(restartTimer); if (rec) { var r = rec; rec = null; listening = false; try { r.abort(); } catch (e) { /* already stopped */ } } };
    var CODE = /[\s,.;:!?-]*\b(mind|mined|last)[\s.,!?]*$/i;
    var codeWord = function (t) { var m = CODE.exec(t); return m ? (/^last$/i.test(m[1]) ? 'last' : 'mind') : ''; };
    var finishHearing = function () {
      var all = (heard + ' ' + interim).trim(), word = codeWord(all);
      if (!word) return;
      var text = all.replace(CODE, '').trim(); heard = ''; interim = '';
      var typed = String(editor.getValue() || '').trim();
      if (word === 'last') {
        // dictation: the words go into the text box and LastMind says nothing; listening carries on
        if (text) editor.setHtml(esc((typed ? typed + ' ' : '') + text));
        caption(text ? '<span class="hm-you">Added to your message.</span>' : '');
        return;
      }
      var whole = (typed ? typed + ' ' : '') + text;
      if (!whole) { caption(''); return; }
      stopListening();
      editor.setHtml('');
      send(whole);
    };
    var voiceOnNow = function () {
      if (!Recognition) { problemSay('This browser can’t take speech. Use Chrome, Edge or Safari to talk to LastMind, or type below.'); return; }
      if (!signedIn) { problemSay(signUp); return; }
      voiceOn = true; heard = ''; interim = ''; Speech.unlock(); problem = ''; paintLog();
      setState('idle'); startListening();
    };
    var voiceOff = function () { voiceOn = false; stopListening(); Speech.stop(); setState(waiting ? 'thinking' : 'idle'); caption(''); };
    orb.addEventListener('click', function () {
      if (Speech.speaking()) { Speech.stop(); if (voiceOn) startListening(); else setState('idle'); return; }
      if (voiceOn) voiceOff(); else voiceOnNow();
    });
    $('hmMiniMic').addEventListener('click', function () { if (voiceOn) voiceOff(); else voiceOnNow(); });
    // LastMind answers out loud while the voice is on; listening starts again once it has finished
    var speak = function (text) {
      if (!voiceOn || !Speech.supported) return;
      stopListening();
      Speech.say(text, function (on) {
        if (!alive()) { Speech.stop(); return; }
        if (on) setState('speaking');
        else { caption(''); if (voiceOn) { setState('idle'); startListening(); } else setState('idle'); }
      }, function (sentence) { bump(0.45); if (sentence) caption(esc(sentence)); });
    };

    // ---- voice settings: which voice and how fast
    var gear = $('hmGear'), box = $('hmVoiceBox');
    var paintVoices = function () {
      var list = Speech.voices(), cur = Speech.chosen();
      box.innerHTML = Speech.supported && list.length
        ? '<label>Voice<select id="hmVoiceSel">' + list.map(function (v) { return '<option' + (cur && v.name === cur.name ? ' selected' : '') + ' value="' + esc(v.name) + '">' + esc(v.name.replace(/^Microsoft |^Google /, '').replace(/ - English.*$/, '')) + '</option>'; }).join('') + '</select></label>'
          + '<label>Speed<input type="range" id="hmRate" min="0.8" max="1.3" step="0.02" value="' + Speech.prefs.rate + '"></label>'
          + '<button type="button" class="hm-try" id="hmTry">Hear it</button>'
          + '<p class="hm-note">Voices come from your browser. Edge and Safari have the most natural ones.</p>'
        : '<p class="hm-note">This browser has no voices to read replies aloud.</p>';
      var sel = box.querySelector('#hmVoiceSel'), rate = box.querySelector('#hmRate'), tryBtn = box.querySelector('#hmTry');
      if (sel) sel.addEventListener('change', function () { Speech.setVoice(sel.value); });
      if (rate) rate.addEventListener('input', function () { Speech.setRate(Number(rate.value)); });
      if (tryBtn) tryBtn.addEventListener('click', function () { Speech.say('Right. Let’s get you to full marks. What are we working on first?', function (on) { if (!on && alive()) setState(voiceOn ? 'idle' : 'idle'); }); });
    };
    gear.addEventListener('click', function () { var open = box.hidden; if (open) paintVoices(); box.hidden = !open; gear.setAttribute('aria-expanded', String(open)); });
    Speech.onVoices(function () { if (alive() && !box.hidden) paintVoices(); });
    document.addEventListener('click', function shut(e) {
      if (!alive()) { document.removeEventListener('click', shut); return; }
      if (!box.hidden && !box.contains(e.target) && !gear.contains(e.target)) { box.hidden = true; gear.setAttribute('aria-expanded', 'false'); }
    });

    // ---------------- files shared with LastMind: kept for this visit, and sent with every message until taken off
    var attached = [], MAX_FILES = 5;
    var TEXT_EXT = /\.(txt|md|csv|tex|json|py|js|ts|java|c|cpp|h|r|m|sql|html|css|xml|ipynb)$/i;
    var readAs = function (file, how) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; r[how](file); }); };
    // a big photo is made smaller first: plenty to read from, and far cheaper to send
    var shrink = function (file) {
      return new Promise(function (ok, no) {
        var url = URL.createObjectURL(file), img = new Image();
        img.onload = function () {
          var k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.86).split(',')[1]);
        };
        img.onerror = function () { URL.revokeObjectURL(url); no(new Error('picture')); };
        img.src = url;
      });
    };
    async function addFiles(list) {
      var problems = [];
      for (var i = 0; i < list.length; i++) {
        var f = list[i], name = f.name || 'file';
        if (attached.length >= MAX_FILES) { problems.push('Five files at most at a time: take one off to add another.'); break; }
        if (attached.some(function (a) { return a.name === name && a.size === f.size; })) continue;
        try {
          if (/^image\//.test(f.type) && !/svg/.test(f.type)) attached.push({ name: name, size: f.size, kind: 'image', media: 'image/jpeg', data: await shrink(f) });
          else if (f.type === 'application/pdf' || /\.pdf$/i.test(name)) {
            if (f.size > 20 * 1024 * 1024) { problems.push(esc(name) + ' is over 20 MB: share a smaller part of it.'); continue; }
            attached.push({ name: name, size: f.size, kind: 'pdf', data: String(await readAs(f, 'readAsDataURL')).split(',')[1] });
          } else if (/^text\//.test(f.type) || TEXT_EXT.test(name)) {
            var text = String(await readAs(f, 'readAsText'));
            if (text.length > 150000) { text = text.slice(0, 150000); problems.push('Only the first part of ' + esc(name) + ' is shared: it is very long.'); }
            attached.push({ name: name, size: f.size, kind: 'text', text: text });
          } else if (/\.(docx?|pptx?|xlsx?|pages|key|numbers|odt)$/i.test(name)) problems.push(esc(name) + ' can’t be read yet. Save it as a PDF and share that.');
          else problems.push(esc(name) + ' isn’t a kind of file LastMind can read. Pictures, PDFs and text files work.');
        } catch (e) { problems.push(esc(name) + ' couldn’t be opened.' + (/^image\//.test(f.type) ? ' Try a JPG or PNG.' : '')); }
      }
      paintFiles();
      if (problems.length) { problem = problems.join(' '); paintLog(); caption('<span class="hm-cap-problem">' + problem + '</span>'); }
    }
    var FILE_ICON = { image: '<path d="M4 5h16v14H4z"/><path d="M4 16l5-5 4 4 3-3 4 4"/>', pdf: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>', text: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 11h6M9 14h6M9 17h4"/>' };
    function paintFiles() {
      var el = $('hmFiles');
      el.hidden = !attached.length;
      el.innerHTML = attached.length ? '<span class="hm-files-l">LastMind can see</span>' + attached.map(function (f, i) {
        return '<span class="hm-file"><svg viewBox="0 0 24 24" aria-hidden="true">' + FILE_ICON[f.kind] + '</svg><b title="' + esc(f.name) + '">' + esc(f.name) + '</b><button type="button" data-unfile="' + i + '" aria-label="Stop sharing ' + esc(f.name) + '" title="Stop sharing">×</button></span>';
      }).join('') : '';
    }
    var fileInput = $('hmFileInput');
    $('hmAttach').addEventListener('click', function () { if (!signedIn) { problemSay(signUp); return; } fileInput.click(); });
    fileInput.addEventListener('change', function () { var list = Array.prototype.slice.call(fileInput.files || []); fileInput.value = ''; addFiles(list); });
    $('hmFiles').addEventListener('click', function (e) { var b = e.target.closest('[data-unfile]'); if (!b) return; attached.splice(+b.dataset.unfile, 1); paintFiles(); });
    // files dropped anywhere on the page are shared too
    var dragging = function (e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; };
    root.addEventListener('dragover', function (e) { if (!dragging(e)) return; e.preventDefault(); root.classList.add('hm-drop'); });
    root.addEventListener('dragleave', function (e) { if (!root.contains(e.relatedTarget)) root.classList.remove('hm-drop'); });
    root.addEventListener('drop', function (e) {
      if (!dragging(e)) return;
      e.preventDefault(); root.classList.remove('hm-drop');
      if (!signedIn) { problemSay(signUp); return; }
      addFiles(Array.prototype.slice.call(e.dataTransfer.files || []));
    });

    // ---------------- the conversation
    // ---- the steps under a reply: what LastMind changed, confirmed by the page only once it is saved (like a list of tool calls)
    var stepIcon = function (s) { return s.doing ? '<span class="hm-step-spin" aria-hidden="true"></span>' : s.ok ? '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 7"/></svg>' : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 6l8 8M14 6l-8 8"/></svg>'; };
    var stepsHtml = function (m) {
      return Array.isArray(m.steps) && m.steps.length ? '<ul class="hm-steps">' + m.steps.map(function (s) { return '<li class="' + (s.doing ? 'is-doing' : s.ok ? 'is-done' : 'is-fail') + '">' + stepIcon(s) + '<span>' + esc(s.text) + '</span></li>'; }).join('') + '</ul>' : '';
    };
    // what the model is told happened after each of its replies
    function stepsNote(m) {
      if (m.who !== 'lm' || !Array.isArray(m.steps) || !m.steps.length) return '';
      var done = m.steps.filter(function (s) { return s.ok && !s.doing; }).map(function (s) { return s.text; }), failed = m.steps.filter(function (s) { return !s.ok; }).map(function (s) { return s.text; });
      return (done.length ? '\n[Done: ' + done.join('; ') + ']' : '') + (failed.length ? '\n[Not saved: ' + failed.join('; ') + ']' : '');
    }
    var list = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
    // a change to their subjects, in words: what is being done, and what is done
    function profileChange(was, now) {
      var added = now.subjects.filter(function (s) { return was.subjects.indexOf(s) < 0; }), gone = was.subjects.filter(function (s) { return now.subjects.indexOf(s) < 0; });
      var kept = now.subjects.filter(function (s) { return was.subjects.indexOf(s) >= 0; }), keptBefore = was.subjects.filter(function (s) { return now.subjects.indexOf(s) >= 0; });
      var teach = now.subjects.filter(function (s) { return (now.roles || {})[s] === 'teaching' && (was.roles || {})[s] !== 'teaching' && added.indexOf(s) < 0; });
      var study = now.subjects.filter(function (s) { return (was.roles || {})[s] === 'teaching' && (now.roles || {})[s] !== 'teaching'; });
      var doing = [], done = [];
      if (added.length && gone.length === added.length && gone.length === 1) { doing.push('Renaming ' + gone[0] + ' to ' + added[0]); done.push('Renamed ' + gone[0] + ' to ' + added[0] + ' on your Learn page'); }
      else {
        if (added.length) { doing.push('Adding ' + list(added) + ' to your Learn page'); done.push('Added ' + list(added) + ' to your Learn page'); }
        if (gone.length) { doing.push('Removing ' + list(gone)); done.push('Removed ' + list(gone) + ' from your Learn page'); }
      }
      if (!added.length && !gone.length && JSON.stringify(kept) !== JSON.stringify(keptBefore)) { doing.push('Reordering your subjects'); done.push('Reordered your subjects on Learn: ' + now.subjects.join(', ')); }
      if (teach.length) { doing.push('Marking ' + list(teach) + ' as tutoring'); done.push('Marked ' + list(teach) + ' as a subject you tutor'); }
      if (study.length) { doing.push('Marking ' + list(study) + ' as studying'); done.push('Marked ' + list(study) + ' as a subject you study'); }
      if (now.level !== was.level && now.level) { doing.push('Changing your level to ' + now.level); done.push('Changed your level to ' + now.level); }
      if (!doing.length && JSON.stringify(now.levels || {}) !== JSON.stringify(was.levels || {})) { doing.push('Updating your subjects'); done.push('Updated your subjects on Learn'); }
      return doing.length ? { doing: doing.join('. ') + '…', done: done.join('. ') } : null;
    }
    async function saveProfileStep(msg, step, words) {
      paintLog();
      var ok = false;
      try { ok = await deps.keepProfile(); } catch (e) { ok = false; }
      step.doing = false; step.ok = !!ok;
      step.text = ok ? words.done : 'Couldn’t save the change to your subjects. Ask again, or check your connection';
      deps.save();
      if (alive()) paintLog();
    }
    function calendarSteps(before, after) {
      var a = (before && before.calendar) || [], b = (after && after.calendar) || [], out = [];
      var byId = function (list, id) { return list.filter(function (e) { return e.id === id; })[0]; };
      b.forEach(function (e) {
        var old = byId(a, e.id);
        if (!old) { if (e.kind !== 'review' || !a.length) out.push('Added to your calendar: ' + e.title + ', ' + shortDate(e.date) + (e.time ? ' ' + e.time : '')); }
        else if (old.date !== e.date || old.time !== e.time) out.push('Moved ' + e.title + ' to ' + shortDate(e.date) + (e.time ? ' ' + e.time : ''));
        else if (!old.done && e.done) out.push('Marked done: ' + e.title);
        else if (!old.doing && e.doing && !e.done) out.push('Marked in progress: ' + e.title);
      });
      a.forEach(function (e) { if (!byId(b, e.id)) out.push('Removed from your calendar: ' + e.title); });
      return (out.length > 5 ? out.slice(0, 4).concat(['And ' + (out.length - 4) + ' more calendar changes']) : out).map(function (t) { return { text: t, ok: true }; });
    }
    var spaceStep = function (op) {
      var s = op.id ? spaceById(op.id) : null, t = op.title || (s && s.title) || 'your space';
      return { create: 'Made a new space: ' + t, edit: 'Updated ' + t, feedback: 'Added feedback to ' + t + (op.mark ? ' (' + op.mark + ')' : ''), remove: 'Removed the space', order: 'Reordered your spaces' }[op.op] || 'Updated your spaces';
    };
    var bubble = function (m) {
      return '<div class="hm-msg ' + (m.who === 'lm' ? 'from-lm' : 'from-me') + '">' + (m.who === 'lm' ? '<b>LastMind</b>' : '') + '<p>' + deps.mathInline(m.text) + '</p>' + stepsHtml(m)
        + (Array.isArray(m.files) && m.files.length ? '<small class="hm-msg-files">Shared: ' + m.files.map(esc).join(', ') + '</small>' : '')
        + (m.who === 'lm' && Number(m.tokens) > 0 ? '<small class="hm-tokens">' + Number(m.tokens).toLocaleString('en-GB') + ' LM token' + (Number(m.tokens) === 1 ? '' : 's') + '</small>' : '') + '</div>';
    };
    function paintLog() {
      if (!store) return;
      logEl.innerHTML = store.chat.map(bubble).join('') + (waiting ? '<div class="hm-msg from-lm hm-wait"><b>LastMind</b><p><span class="lm-loading" aria-label="Thinking"><i></i><i></i><i></i></span></p></div>' : '') + (problem ? '<p class="hm-problem">' + problem + '</p>' : '');
      var last = logEl.lastElementChild;
      if (!waiting && !problem && last && last.classList.contains('from-lm')) logEl.scrollTop += last.getBoundingClientRect().top - logEl.getBoundingClientRect().top - 10;
      else logEl.scrollTop = logEl.scrollHeight;
    }
    var problemSay = function (html) { problem = html; paintLog(); caption('<span class="hm-cap-problem">' + html + '</span>'); };
    var signUp = '<a href="/account/?returnTo=' + encodeURIComponent(deps.home || '/learn/') + '">Sign up or log in</a> to talk to LastMind.';

    var ask = async function () {
      waiting = true; problem = ''; paintLog(); setState('thinking'); caption('');
      var said = '';
      try {
        var ses = await session();
        if (!ses || ses.user.is_anonymous) problem = signUp;
        else {
          if (navigator.onLine === false) throw Object.assign(new Error('offline'), { offline: true });
          var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, attached.length ? 150000 : 90000);
          var resp = await fetch(deps.backend + '/tutor/chat', {
            method: 'POST', signal: ctl.signal,
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ses.access_token },
            body: JSON.stringify({ messages: store.chat.slice(-16).map(function (m) { return { role: m.who === 'lm' ? 'assistant' : 'user', content: m.text + stepsNote(m) }; }), memory: mem, profile: { level: store.level || '', subjects: store.subjects, levels: store.levels || {}, roles: store.roles || {} }, today: today(), voice: voiceOn,
              lessons: store.lessons.map(function (l) { return { id: l.id, title: l.title, subject: l.subject }; }), open: activeLesson(),
              spaces: store.spaces.map(function (s) { return { id: s.id, kind: s.kind, title: s.title }; }), openSpace: activeSpace(),
              files: attached.map(function (f) { return f.kind === 'text' ? { name: f.name, kind: 'text', text: f.text } : { name: f.name, kind: f.kind, media: f.media, data: f.data }; }) }),
          });
          clearTimeout(timer);
          var body = await resp.json().catch(function () { return {}; });
          // what LastMind changes is shown as steps under its reply: being done, then done (or not saved), written by the page once it has happened
          var steps = [], profileStep = null, memBefore = mem;
          if (resp.ok && body.memory) { mem = body.memory; if (window.LMLessons) window.LMLessons.memory(ses.user.id, body.memory); steps = steps.concat(calendarSteps(memBefore, body.memory)); }
          if (resp.ok && body.profile && Array.isArray(body.profile.subjects) && body.profile.subjects.length) {
            var was = { level: store.level || '', subjects: store.subjects.slice(), levels: Object.assign({}, store.levels || {}), roles: Object.assign({}, store.roles || {}) };
            store.level = body.profile.level || store.level; store.subjects = body.profile.subjects; store.levels = body.profile.levels || {}; store.roles = body.profile.roles || {}; deps.save();
            profileStep = profileChange(was, store);
            if (profileStep) steps.unshift({ text: profileStep.doing, ok: true, doing: true });
            else deps.keepProfile();
          }
          if (resp.ok && body.lesson) steps.push({ text: { create: 'Opened a new lesson: ', edit: 'Updated the lesson: ', remove: 'Removed a lesson' }[body.lesson.op] + (body.lesson.op === 'remove' ? '' : (body.lesson.title || (lessonById(body.lesson.id) || {}).title || '')), ok: true });
          if (resp.ok && body.space) steps.push({ text: spaceStep(body.space), ok: true });
          // personal details in what they sent are taken out of what is kept
          if (resp.ok && typeof body.message === 'string') { var mine = store.chat[store.chat.length - 1]; if (mine && mine.who === 'me') mine.text = body.message; }
          if (resp.ok && body.lesson) applyLesson(body.lesson);
          if (resp.ok && body.space) applySpace(body.space);
          if (resp.ok && body.reply) {
            var msg = { who: 'lm', text: body.reply, tokens: body.tokens };
            if (steps.length) msg.steps = steps.slice(0, 8);
            store.chat.push(msg); if (store.chat.length > 60) store.chat.splice(0, store.chat.length - 60); deps.save(); said = body.reply;
            if (profileStep) saveProfileStep(msg, msg.steps[0], profileStep);
          } else if (profileStep) deps.keepProfile();
          else if (resp.status === 401) problem = signUp;
          else if (resp.status === 402) problem = 'You have used all your LM tokens for this month.';
          else if (resp.status === 429) problem = 'Slow down a moment, then <button type="button" data-retry>try again</button>.';
          else if (resp.status === 413) problem = 'Those files are too big to send together. Take one off, then <button type="button" data-retry>try again</button>.';
          else if (resp.status === 422) problem = 'LastMind couldn’t read one of your files. A PDF may have too many pages (100 at most) or be damaged. Take it off or try a smaller one, then <button type="button" data-retry>try again</button>.';
          else problem = 'That didn’t go through. <button type="button" data-retry>Try again</button>';
        }
      } catch (err) {
        console.error('LastMind: the chat could not be reached.', err);
        problem = err && err.name === 'AbortError' ? 'LastMind is taking too long to answer. <button type="button" data-retry>Try again</button>'
          : (err && err.offline) || navigator.onLine === false ? 'You’re offline. Reconnect to the internet, then <button type="button" data-retry>try again</button>.'
          : 'LastMind couldn’t be reached. Check your internet connection, then <button type="button" data-retry>try again</button>.';
      }
      waiting = false;
      if (!alive()) return;
      paintLog(); paintToday(); paintLessons();
      if (problem) { caption('<span class="hm-cap-problem">' + problem.replace(/<button[^>]*>|<\/button>/g, '') + '</span>'); setState('idle'); if (voiceOn) startListening(); return; }
      if (said && voiceOn) speak(said);
      else { setState('idle'); if (voiceOn) startListening(); }
    };
    logEl.addEventListener('click', function (e) { if (e.target.closest('[data-retry]') && !waiting) ask(); });
    var send = function (given) {
      var text = String(given != null ? given : editor.getValue() || '').trim();
      var fresh = attached.filter(function (f) { return !f.sent; });
      if (!text && fresh.length) text = 'I’ve shared ' + fresh.map(function (f) { return f.name; }).join(', ') + '.';
      if (!text || waiting || !store) return;
      if (!signedIn) { problemSay(signUp); return; }
      store.chat.push(Object.assign({ who: 'me', text: text.slice(0, 2000) }, fresh.length ? { files: fresh.map(function (f) { return f.name; }) } : {}));
      fresh.forEach(function (f) { f.sent = true; }); paintFiles();
      if (deps.guessProfile) deps.guessProfile(store, text);
      deps.save();
      if (given == null) editor.setHtml('');
      ask();
    };
    $('hmForm').addEventListener('submit', function (e) { e.preventDefault(); send(); });
    $('hmEditor').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.defaultPrevented) { e.preventDefault(); send(); } });

    // ---------------- today: the calendar's events for today, and anything earlier still not done
    var events = function () { return (mem && Array.isArray(mem.calendar)) ? mem.calendar : []; };
    function paintCount() {
      var t = today(), exams = events().filter(function (e) { return e.kind === 'exam' && e.date >= t; });
      var el = $('hmCount');
      if (!exams.length) { el.hidden = true; el.innerHTML = ''; return; }
      var first = exams[0], n = daysBetween(t, first.date);
      el.hidden = false;
      el.innerHTML = '<div class="hm-count-main"><span class="hm-count-n">' + (n === 0 ? 'Today' : n) + '</span><span class="hm-count-l">' + (n === 0 ? '' : 'day' + (n === 1 ? '' : 's') + ' until') + '<b>' + esc(first.title) + '</b><small>' + esc(shortDate(first.date)) + (first.time ? ' · ' + esc(first.time) : '') + '</small></span></div>'
        + (exams.length > 1 ? '<ul class="hm-count-more">' + exams.slice(1, 3).map(function (e) { return '<li><span>' + daysBetween(t, e.date) + 'd</span>' + esc(e.title) + '</li>'; }).join('') + '</ul>' : '');
    }
    function paintToday() {
      paintCount();
      var t = today();
      var todays = events().filter(function (e) { return e.date === t && e.kind !== 'busy'; });
      var carried = events().filter(function (e) { return e.date < t && !e.done && e.kind !== 'busy' && e.kind !== 'exam'; }).slice(-6);
      var all = todays.concat(carried), done = all.filter(function (e) { return e.done; }).length;
      $('hmProg').textContent = all.length ? done + ' of ' + all.length + ' done' : '';
      var row = function (e) {
        var s = statusOf(e);
        return '<li class="hm-task" data-status="' + s + '"><button type="button" class="hm-tick" data-status-ev="' + esc(e.id) + '" aria-label="' + esc(e.title) + ': ' + STATUS_TEXT[s] + '. Change status" title="' + STATUS_TEXT[s] + ' · click to change"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path class="hm-half" d="M10 2a8 8 0 0 1 0 16z"/><path class="hm-check" d="M6 10.5l2.6 2.6L14.2 7.4"/></svg></button>'
          + '<div class="hm-task-t"><b>' + esc(e.title) + '</b><span>' + esc(KIND[e.kind] || 'Task') + (e.time ? ' · ' + esc(e.time) : '') + (e.date < t ? ' · from ' + esc(shortDate(e.date)) : '') + ' · ' + STATUS_TEXT[s] + '</span></div>'
          + (e.lesson && deps.openLesson ? '<button type="button" class="hm-open" data-open="' + esc(e.lesson) + '">Open</button>' : '')
          + '<button type="button" class="hm-del" data-del-ev="' + esc(e.id) + '" aria-label="Remove ' + esc(e.title) + '" title="Remove">×</button></li>';
      };
      tasksEl.innerHTML = all.length
        ? (todays.length ? '<ul>' + todays.map(row).join('') + '</ul>' : '') + (carried.length ? '<h3 class="hm-sub">Still to do from before</h3><ul>' + carried.map(row).join('') + '</ul>' : '')
        : '<p class="hm-empty">Nothing planned for today. Ask LastMind to plan your day, or add a task below.</p>';
    }
    // a change here goes to the server, which hands back the updated records; it shows at once and goes back if it does not save
    var changing = false;
    var change = async function (ops, preview) {
      if (changing) return;
      var ses = await session();
      if (!ses || ses.user.is_anonymous) { problemSay(signUp); return; }
      var before = mem || { calendar: [] }, shown = JSON.parse(JSON.stringify(before));
      if (!Array.isArray(shown.calendar)) shown.calendar = [];
      preview(shown); mem = shown; paintToday();
      changing = true;
      try {
        var r = await fetch(deps.backend + '/tutor/calendar', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ses.access_token }, body: JSON.stringify({ ops: ops, today: today(), memory: before }) });
        var b = await r.json().catch(function () { return {}; });
        if (r.ok && b.memory) { mem = b.memory; if (window.LMLessons) window.LMLessons.memory(ses.user.id, b.memory); }
        else { mem = before; caption('<span class="hm-cap-problem">That didn’t save. Try again.</span>'); }
      } catch (e) { mem = before; caption('<span class="hm-cap-problem">Your tasks couldn’t be reached. Check your connection.</span>'); }
      changing = false;
      if (alive()) paintToday();
    };
    tasksEl.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.statusEv) {
        var ev = events().filter(function (x) { return x.id === b.dataset.statusEv; })[0]; if (!ev) return;
        var to = NEXT_STATUS[statusOf(ev)];
        change([{ op: 'status', id: ev.id, status: to }], function (m) { m.calendar.forEach(function (x) { if (x.id === ev.id) { x.done = to === 'done'; if (to === 'doing') x.doing = true; else delete x.doing; } }); });
      } else if (b.dataset.delEv) {
        var id = b.dataset.delEv;
        change([{ op: 'remove', id: id }], function (m) { m.calendar = m.calendar.filter(function (x) { return x.id !== id; }); });
      } else if (b.dataset.open && deps.openLesson) { voiceOff(); deps.openLesson(b.dataset.open); }
    });
    $('hmAdd').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = e.target.querySelector('input'), title = input.value.trim(); if (!title) return;
      input.value = '';
      change([{ op: 'add', date: today(), title: title, kind: 'other' }], function (m) { m.calendar.push({ id: 'new' + Date.now(), date: today(), time: '', title: title, kind: 'other', subject: '', lesson: '', step: 0, done: false, note: '' }); });
    });

    // ---------------- lessons LastMind has made: each opens in a tab of its own, beside the ring
    var lessonById = function (id) { return store && store.lessons.filter(function (l) { return l.id === id; })[0] || null; };
    function activeLesson() { var l = store && store.active ? lessonById(store.active) : null; return l ? { id: l.id, title: l.title, subject: l.subject, body: l.body } : null; }
    var rating = function (id) { var u = mem && mem.understanding; return u && typeof u[id] === 'number' ? u[id] : null; };
    var newId = function () { var s = ''; while (s.length < 8) s += Math.random().toString(36).slice(2); return 'my-' + s.slice(0, 8); };
    var openTab = function (id) { if (store.tabs.indexOf(id) < 0) store.tabs.push(id); if (store.tabs.length > 8) store.tabs.splice(0, store.tabs.length - 8); store.active = id; };
    function applyLesson(op) {
      if (op.op === 'create') {
        var l = { id: newId(), title: op.title, subject: op.subject || '', body: op.body, at: Date.now() };
        store.lessons.push(l);
        // the oldest closed lessons go first when there are a great many
        while (store.lessons.length > 60) { var k = store.lessons.findIndex(function (x) { return store.tabs.indexOf(x.id) < 0; }); store.lessons.splice(k >= 0 ? k : 0, 1); }
        openTab(l.id);
      } else if (op.op === 'edit') {
        var e = lessonById(op.id); if (!e) return;
        e.body = op.body; if (op.title) e.title = op.title; e.at = Date.now();
        openTab(e.id);
      } else if (op.op === 'remove') {
        store.lessons = store.lessons.filter(function (x) { return x.id !== op.id; });
        store.tabs = store.tabs.filter(function (x) { return x !== op.id; });
        if (store.active === op.id) store.active = '';
      }
      deps.save();
    }
    // maths in a lesson goes through KaTeX (matrices, sums, integrals), the rest through the page's own formatting
    // (each piece is held as a private-use mark and letters, which the page's formatting leaves alone)
    var mark = function (k) { return '' + String(k).replace(/\d/g, function (c) { return 'abcdefghij'[+c]; }) + ''; };
    var rich = function (text) {
      if (!window.katex) return deps.mathRich(text);
      var keep = [], t = String(text).replace(/\$\$([\s\S]+?)\$\$|\$(?![\s$])([^$\n]+?)(?<![\s\\])\$/g, function (m, a, b) {
        try { keep.push(window.katex.renderToString(a || b, { displayMode: !!a, throwOnError: false, output: 'html', trust: false })); return mark(keep.length - 1); }
        catch (e) { return m; }
      });
      return deps.mathRich(t).replace(/([a-j]+)/g, function (m, k) { return keep[+k.replace(/[a-j]/g, function (c) { return 'abcdefghij'.indexOf(c); })] || ''; });
    };
    // a lesson is written as lines: "## " a heading, "- " a point, "→ " a sub-point under it; maths in $…$
    function lessonHtml(body) {
      var out = '', list = false;
      var close = function () { if (list) { out += '</ul>'; list = false; } };
      String(body || '').split('\n').forEach(function (line) {
        var t = line.trim();
        if (!t) { close(); return; }
        var m;
        if ((m = t.match(/^#{1,3}\s+(.*)$/))) { close(); out += '<h3>' + rich(m[1]) + '</h3>'; }
        else if ((m = t.match(/^(?:→|->|⇒)\s*(.*)$/))) { if (!list) { out += '<ul>'; list = true; } out += '<li class="hm-sub-pt">' + rich(m[1]) + '</li>'; }
        else if ((m = t.match(/^[-•*]\s+(.*)$/))) { if (!list) { out += '<ul>'; list = true; } out += '<li>' + rich(m[1]) + '</li>'; }
        else { close(); out += '<p>' + rich(t) + '</p>'; }
      });
      close();
      return out;
    }
    // LastMind's rating of how well they understand it, as a ring
    var meter = function (p, big) {
      var r = big ? 22 : 9, c = 2 * Math.PI * r, w = big ? 4 : 2.5, s = (r + w) * 2;
      return '<svg class="hm-meter" viewBox="0 0 ' + s + ' ' + s + '" width="' + s + '" height="' + s + '" aria-hidden="true"><circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" stroke-width="' + w + '" class="hm-meter-bg"/>'
        + (p == null ? '' : '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" stroke-width="' + w + '" class="hm-meter-fg" stroke-dasharray="' + (c * p / 100).toFixed(2) + ' ' + c.toFixed(2) + '" transform="rotate(-90 ' + s / 2 + ' ' + s / 2 + ')"/>')
        + (big ? '<text x="50%" y="50%" dy="0.35em" text-anchor="middle">' + (p == null ? '–' : p + '%') + '</text>' : '') + '</svg>';
    };
    // ---------------- their own spaces: an essay or other piece of work (a brief, the document, LastMind's feedback) or a checklist.
    // Each has a shortcut at the top of the page and opens in a tab like a lesson. LastMind makes and changes them from the chat too.
    var spaceById = function (id) { return store && store.spaces.filter(function (s) { return s.id === id; })[0] || null; };
    var tabItem = function (id) { return lessonById(id) || spaceById(id); };
    var isSpace = function (x) { return !!(x && /^sp-/.test(x.id)); };
    function activeSpace() {
      var s = store && store.active ? spaceById(store.active) : null;
      if (!s) return null;
      var last = s.feedback && s.feedback.length ? s.feedback[s.feedback.length - 1] : null;
      return { id: s.id, kind: s.kind, title: s.title, brief: s.brief, body: s.body, items: s.items, feedback: last ? (last.mark ? 'Estimated mark: ' + last.mark + '\n' : '') + last.text : '' };
    }
    var newSpaceId = function () { var s = ''; while (s.length < 8) s += Math.random().toString(36).slice(2); return 'sp-' + s.slice(0, 8); };
    function makeSpace(kind, title, brief, body, items) {
      var sp = { id: newSpaceId(), kind: kind === 'checklist' ? 'checklist' : 'document', title: title || (kind === 'checklist' ? 'New checklist' : 'New document'), brief: brief || '', body: body || '', items: items || [], feedback: [], at: Date.now() };
      store.spaces.push(sp);
      if (store.spaces.length > 30) store.spaces.splice(0, store.spaces.length - 30);
      openTab(sp.id);
      return sp;
    }
    function applySpace(op) {
      if (op.op === 'create') makeSpace(op.kind, op.title, op.brief, op.body, op.items);
      else if (op.op === 'edit' || op.op === 'feedback') {
        var s = spaceById(op.id); if (!s) return;
        if (op.op === 'edit') { ['title', 'brief', 'body', 'items'].forEach(function (k) { if (op[k] !== undefined) s[k] = op[k]; }); }
        else { s.feedback = (s.feedback || []).concat([{ text: op.text, mark: op.mark || '', at: Date.now() }]).slice(-10); }
        s.at = Date.now(); openTab(s.id);
      } else if (op.op === 'remove') removeSpace(op.id);
      else if (op.op === 'order') {
        var first = op.ids.map(spaceById).filter(Boolean);
        store.spaces = first.concat(store.spaces.filter(function (s) { return first.indexOf(s) < 0; }));
      }
      deps.save();
    }
    function removeSpace(id) {
      store.spaces = store.spaces.filter(function (s) { return s.id !== id; });
      store.tabs = store.tabs.filter(function (x) { return x !== id; });
      if (store.active === id) store.active = '';
    }
    var words = function (t) { t = String(t || '').trim(); return t ? t.split(/\s+/).length : 0; };
    var latest = function (s) { return s.feedback && s.feedback.length ? s.feedback[s.feedback.length - 1] : null; };
    var SPACE_ICON = { document: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 11h6M9 14h6M9 17h4"/>', checklist: '<path d="M4 6l2 2 3-3M4 13l2 2 3-3M4 20l2 2 3-3"/><path d="M12 7h8M12 14h8M12 21h8"/>' };
    var spaceMenu = false;
    function paintSpaces() {
      var el = $('hmSpaces');
      el.innerHTML = store.spaces.map(function (s) {
        return '<button type="button" class="hm-space-pill' + (store.active === s.id ? ' is-on' : '') + '" data-tab="' + esc(s.id) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + (SPACE_ICON[s.kind] || SPACE_ICON.document) + '</svg><span>' + esc(s.title) + '</span></button>';
      }).join('')
        + '<span class="hm-space-new"><button type="button" class="hm-space-pill hm-space-add" data-space-menu aria-expanded="' + spaceMenu + '"><span>+ New space</span></button>'
        + (spaceMenu ? '<span class="hm-space-menu" role="menu"><button type="button" role="menuitem" data-space-new="document">Document<small>An essay or piece of work, with feedback</small></button><button type="button" role="menuitem" data-space-new="checklist">Checklist<small>Steps to tick off</small></button></span>' : '') + '</span>';
    }
    // a space's page; while they are typing in it, only the parts LastMind changes are redrawn, so the cursor stays put
    var confirmSpace = '', undoBody = null;
    function spaceHtml(s) {
      var last = latest(s), earlier = (s.feedback || []).slice(0, -1).reverse();
      var head = '<header class="hm-lesson-h"><div><p class="hm-lesson-sub">Your space · ' + (s.kind === 'checklist' ? 'Checklist' : 'Document') + '</p><textarea class="hm-sp-title" data-sp="title" rows="1" maxlength="80" aria-label="Title">' + esc(s.title) + '</textarea></div>'
        + (s.kind === 'document' ? '<div class="hm-sp-mark" data-sp-part="mark">' + markHtml(last) + '</div>' : '') + '</header>';
      var brief = '<label class="hm-sp-label" for="hmSpBrief">' + (s.kind === 'checklist' ? 'What it’s for' : 'The brief') + '</label><textarea id="hmSpBrief" class="hm-sp-brief" data-sp="brief" rows="3" maxlength="6000" placeholder="' + (s.kind === 'checklist' ? 'What this list is for' : 'The question or task, the word limit, the deadline, and the mark scheme or assessment criteria. Paste them here.') + '">' + esc(s.brief) + '</textarea>';
      if (s.kind === 'checklist') {
        return head + brief + '<ul class="hm-sp-items" data-sp-part="items">' + itemsHtml(s) + '</ul>'
          + '<form class="hm-sp-additem" data-sp-additem><input type="text" maxlength="200" placeholder="Add a step" aria-label="Add a step"><button type="submit" aria-label="Add step">+</button></form>' + spaceFoot(s);
      }
      return head + brief
        + '<div class="hm-sp-bar"><span class="hm-sp-label">Your document <small data-sp-part="count">' + words(s.body) + ' words</small></span>'
        + '<span class="hm-sp-acts"><button type="button" class="hm-sp-btn" data-sp-upload>Upload</button><input type="file" hidden data-sp-file accept=".docx,.txt,.md,text/plain">'
        + '<button type="button" class="hm-sp-btn hm-sp-go" data-sp-feedback>Get feedback</button></span></div>'
        + '<p class="hm-sp-note" data-sp-part="note">' + (undoBody != null ? 'Replaced with your upload. <button type="button" class="hm-sp-link" data-sp-undo>Undo</button>' : '') + '</p>'
        + '<textarea class="hm-sp-doc" data-sp="body" maxlength="60000" placeholder="Write here, paste your draft, or upload a Word or text file.">' + esc(s.body) + '</textarea>'
        + '<section class="hm-sp-fb" data-sp-part="feedback">' + feedbackHtml(last, earlier) + '</section>' + spaceFoot(s);
    }
    var markHtml = function (last) { return last && last.mark ? '<b>' + esc(last.mark) + '</b><small>LastMind’s estimate</small>' : '<small>Ask for feedback to get an estimated mark</small>'; };
    var when = function (at) { var d = new Date(at || Date.now()); return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3) + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
    function feedbackHtml(last, earlier) {
      if (!last) return '<h3 class="hm-sp-fb-h">Feedback</h3><p class="hm-empty">When your draft is here, press Get feedback. LastMind marks it against the brief and shows what stands between it and full marks.</p>';
      return '<h3 class="hm-sp-fb-h">Feedback <small>' + esc(when(last.at)) + '</small></h3><div class="hm-lesson-body">' + lessonHtml(last.text) + '</div>'
        + (earlier.length ? '<details class="hm-sp-earlier"><summary>Earlier feedback (' + earlier.length + ')</summary>' + earlier.map(function (f) { return '<div class="hm-sp-old"><p class="hm-sp-old-h">' + esc(when(f.at)) + (f.mark ? ' · ' + esc(f.mark) : '') + '</p><div class="hm-lesson-body">' + lessonHtml(f.text) + '</div></div>'; }).join('') + '</details>' : '');
    }
    function itemsHtml(s) {
      return (s.items || []).map(function (it, i) { return '<li class="hm-sp-item' + (it.done ? ' is-done' : '') + '"><label><input type="checkbox" data-sp-tick="' + i + '"' + (it.done ? ' checked' : '') + '><span>' + esc(it.text) + '</span></label><button type="button" class="hm-del" data-sp-unitem="' + i + '" aria-label="Remove ' + esc(it.text) + '" title="Remove">×</button></li>'; }).join('')
        || '<li class="hm-empty">Nothing on the list yet. Add a step below, or ask LastMind to plan it with you.</li>';
    }
    function spaceFoot(s) {
      return '<p class="hm-lesson-hint">' + (s.kind === 'checklist' ? 'Ask LastMind to plan the steps with you, or to change the list.' : 'Talk to LastMind about it while it’s open: “is my argument clear?”, “what would get this to full marks?”') + '</p>'
        + '<p class="hm-sp-del">' + (confirmSpace === s.id ? 'Delete “' + esc(s.title) + '” and everything in it? <button type="button" class="hm-sp-link" data-sp-delete-yes>Delete</button> <button type="button" class="hm-sp-link" data-sp-delete-no>Keep</button>' : '<button type="button" class="hm-sp-link" data-sp-delete>Delete this space</button>') + '</p>';
    }
    function paintSpace(el, s) {
      var typing = el.dataset.space === s.id && el.contains(document.activeElement);
      if (!typing) { el.dataset.space = s.id; el.innerHTML = spaceHtml(s); return; }
      var part = function (n) { return el.querySelector('[data-sp-part="' + n + '"]'); };
      if (part('mark')) part('mark').innerHTML = markHtml(latest(s));
      if (part('feedback')) part('feedback').innerHTML = feedbackHtml(latest(s), (s.feedback || []).slice(0, -1).reverse());
      if (part('items') && !part('items').contains(document.activeElement)) part('items').innerHTML = itemsHtml(s);
      ['title', 'brief', 'body'].forEach(function (k) { var f = el.querySelector('[data-sp="' + k + '"]'); if (f && f !== document.activeElement && f.value !== s[k]) f.value = s[k]; });
    }
    // a Word document is read in the browser (mammoth, loaded the first time it is needed); the file itself goes nowhere
    var mammothReady = null;
    var loadMammoth = function () {
      if (window.mammoth) return Promise.resolve(window.mammoth);
      if (!mammothReady) mammothReady = new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js'; sc.onload = function () { ok(window.mammoth); }; sc.onerror = function () { mammothReady = null; no(new Error('mammoth')); }; document.head.appendChild(sc); });
      return mammothReady;
    };
    async function uploadInto(s, file) {
      var el = $('hmLesson'), note = el.querySelector('[data-sp-part="note"]'), name = file.name || 'file', text = '';
      var say = function (h) { if (note) note.innerHTML = h; };
      try {
        if (/\.docx$/i.test(name)) { say('Reading ' + esc(name) + '…'); var m = await loadMammoth(); text = (await m.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value; }
        else if (/\.(txt|md)$/i.test(name) || /^text\//.test(file.type)) text = await file.text();
        else { say(esc(name) + ' can’t be read here. Upload a Word (.docx) or text file, or paste the text in.'); return; }
      } catch (e) { say(esc(name) + ' couldn’t be read. Try saving it again as .docx, or paste the text in.'); return; }
      text = String(text || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
      if (!text) { say(esc(name) + ' has no text in it that LastMind can read.'); return; }
      if (text.length > 60000) text = text.slice(0, 60000);
      undoBody = s.body; s.body = text; s.at = Date.now(); deps.save();
      el.dataset.space = ''; paintLessons();
    }
    var saveSoon = null;
    var keepTyping = function () { clearTimeout(saveSoon); saveSoon = setTimeout(function () { deps.save(); paintSpaces(); paintTabsOnly(); }, 700); };
    function paintTabsOnly() { var tabsEl = $('hmTabs'), s = store.active ? spaceById(store.active) : null; if (s) { var t = tabsEl.querySelector('[data-tab="' + s.id + '"]'); if (t) t.textContent = s.title; } }

    var confirmRemove = '';
    function paintLessons() {
      if (!store) return;
      var tabsEl = $('hmTabs'), lessonEl = $('hmLesson'), stage = $('hmStage'), list = $('hmMade');
      paintSpaces();
      var open = store.tabs.map(tabItem).filter(Boolean), active = store.active ? tabItem(store.active) : null;
      if (!active) store.active = '';
      if (active && isSpace(active)) {
        tabsEl.hidden = false;
        tabsEl.innerHTML = tabsHtml(open, active);
        stage.hidden = true; lessonEl.hidden = false; root.classList.add('hm-in-lesson');
        lessonEl.classList.add('hm-space-view');
        paintSpace(lessonEl, active);
        paintMade(list);
        return;
      }
      lessonEl.classList.remove('hm-space-view'); lessonEl.dataset.space = '';
      tabsEl.hidden = !open.length;
      tabsEl.innerHTML = open.length ? tabsHtml(open, active) : '';
      stage.hidden = !!active; lessonEl.hidden = !active;
      root.classList.toggle('hm-in-lesson', !!active);
      if (active) {
        var p = rating(active.id);
        lessonEl.innerHTML = '<header class="hm-lesson-h"><div><p class="hm-lesson-sub">' + esc(active.subject || 'Lesson') + '</p><h2>' + esc(active.title) + '</h2></div>'
          + '<div class="hm-under" title="LastMind’s rating of your understanding, from your answers">' + meter(p, true) + '<span>Understanding<small>' + (p == null ? 'Answer the questions to get a rating' : 'From your answers so far') + '</small></span></div></header>'
          + '<div class="hm-lesson-body">' + lessonHtml(active.body) + '</div>'
          + '<p class="hm-lesson-hint">Ask LastMind to change anything here: “make the example harder”, “explain step 3 again”.</p>';
      }
      paintMade(list);
    }
    function tabsHtml(open, active) {
      return '<div class="hm-tabs-row" role="tablist">'
        + '<button type="button" role="tab" class="hm-tab hm-tab-home" data-tab="" aria-selected="' + (!active) + '"><i class="hm-tab-dot"></i>LastMind</button>'
        + open.map(function (l) { return '<span class="hm-tab-wrap' + (active && active.id === l.id ? ' is-on' : '') + '"><button type="button" role="tab" class="hm-tab" data-tab="' + esc(l.id) + '" aria-selected="' + !!(active && active.id === l.id) + '" title="' + esc(l.title) + '">' + esc(l.title) + '</button><button type="button" class="hm-tab-x" data-close="' + esc(l.id) + '" aria-label="Close ' + esc(l.title) + '">×</button></span>'; }).join('')
        + '</div><button type="button" class="hm-vpill" aria-label="Talk to LastMind"><i></i><span>Talk</span></button>';
    }
    function paintMade(list) {
      list.innerHTML = store.lessons.length
        ? '<ul>' + store.lessons.slice().reverse().map(function (l) {
          var p = rating(l.id);
          return '<li class="hm-made-row' + (store.active === l.id ? ' is-on' : '') + '">' + (confirmRemove === l.id
            ? '<span class="hm-made-ask">Remove “' + esc(l.title) + '”?</span><button type="button" class="hm-open" data-remove-yes="' + esc(l.id) + '">Remove</button><button type="button" class="hm-open" data-remove-no>Keep</button>'
            : '<button type="button" class="hm-made-open" data-tab="' + esc(l.id) + '">' + meter(p, false) + '<span><b>' + esc(l.title) + '</b><small>' + esc(l.subject || 'Lesson') + ' · ' + (p == null ? 'not rated yet' : p + '% understood') + '</small></span></button>'
              + '<button type="button" class="hm-del" data-remove="' + esc(l.id) + '" aria-label="Remove ' + esc(l.title) + '" title="Remove">×</button>') + '</li>';
        }).join('') + '</ul>'
        : '<p class="hm-empty">Ask LastMind to teach you something, and the lesson opens here in its own tab.</p>';
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !store || !root.contains(b)) return;
      if (b.classList.contains('hm-vpill')) { if (Speech.speaking()) { Speech.stop(); if (voiceOn) startListening(); } else if (voiceOn) voiceOff(); else voiceOnNow(); return; }
      // ---- spaces
      if (b.dataset.spaceMenu != null) { spaceMenu = !spaceMenu; paintSpaces(); return; }
      if (b.dataset.spaceNew) { spaceMenu = false; makeSpace(b.dataset.spaceNew); deps.save(); paintLessons(); var t = $('hmLesson').querySelector('[data-sp="title"]'); if (t) { t.focus(); t.select(); } return; }
      var sp = store.active ? spaceById(store.active) : null;
      if (sp && $('hmLesson').contains(b)) {
        if (b.dataset.spUpload != null) { $('hmLesson').querySelector('[data-sp-file]').click(); return; }
        if (b.dataset.spUndo != null) { if (undoBody != null) { sp.body = undoBody; undoBody = null; deps.save(); $('hmLesson').dataset.space = ''; paintLessons(); } return; }
        if (b.dataset.spFeedback != null) {
          if (!words(sp.body)) { caption('<span class="hm-cap-problem">Put your draft in the space first: paste it, upload it or write it.</span>'); return; }
          deps.save(); send('Please give me feedback on “' + sp.title + '” and tell me what would get it to full marks.'); return;
        }
        if (b.dataset.spDelete != null) { confirmSpace = sp.id; $('hmLesson').dataset.space = ''; paintLessons(); return; }
        if (b.dataset.spDeleteNo != null) { confirmSpace = ''; $('hmLesson').dataset.space = ''; paintLessons(); return; }
        if (b.dataset.spDeleteYes != null) { confirmSpace = ''; removeSpace(sp.id); deps.save(); paintLessons(); return; }
        if (b.dataset.spUnitem != null) { sp.items.splice(+b.dataset.spUnitem, 1); deps.save(); $('hmLesson').querySelector('[data-sp-part="items"]').innerHTML = itemsHtml(sp); return; }
      }
      if (b.dataset.tab != null && (b.classList.contains('hm-tab') || b.classList.contains('hm-made-open') || b.classList.contains('hm-space-pill'))) {
        spaceMenu = false; undoBody = null; confirmSpace = '';
        if (b.dataset.tab) openTab(b.dataset.tab); else store.active = '';
        deps.save(); paintLessons();
        if (b.dataset.tab) { var le = $('hmLesson'); le.scrollTop = 0; if (window.matchMedia('(max-width: 720px)').matches) le.scrollIntoView({ block: 'start' }); }
        return;
      }
      if (b.dataset.close) { var at = store.tabs.indexOf(b.dataset.close); store.tabs.splice(at, 1); if (store.active === b.dataset.close) store.active = store.tabs[Math.min(at, store.tabs.length - 1)] || ''; deps.save(); paintLessons(); return; }
      if (b.dataset.remove) { confirmRemove = b.dataset.remove; paintLessons(); return; }
      if (b.dataset.removeNo != null) { confirmRemove = ''; paintLessons(); return; }
      if (b.dataset.removeYes) { confirmRemove = ''; applyLesson({ op: 'remove', id: b.dataset.removeYes }); paintLessons(); }
    });
    // typing in a space is kept as it goes
    var lessonPane = $('hmLesson');
    lessonPane.addEventListener('input', function (e) {
      var f = e.target.closest('[data-sp]'), s = store && store.active ? spaceById(store.active) : null;
      if (!f || !s) return;
      if (f.dataset.sp === 'title' && /\n/.test(f.value)) f.value = f.value.replace(/\n/g, ' ');
      s[f.dataset.sp] = f.dataset.sp === 'title' ? f.value.slice(0, 80) : f.value; s.at = Date.now();
      if (f.dataset.sp === 'body') { var c = lessonPane.querySelector('[data-sp-part="count"]'); if (c) c.textContent = words(s.body) + ' words'; if (undoBody != null) { undoBody = null; var n = lessonPane.querySelector('[data-sp-part="note"]'); if (n) n.innerHTML = ''; } }
      keepTyping();
    });
    lessonPane.addEventListener('change', function (e) {
      var s = store && store.active ? spaceById(store.active) : null; if (!s) return;
      if (e.target.dataset.spTick != null) { var it = s.items[+e.target.dataset.spTick]; if (it) { it.done = e.target.checked; e.target.closest('li').classList.toggle('is-done', it.done); deps.save(); } }
      if (e.target.dataset.spFile != null) { var file = e.target.files && e.target.files[0]; e.target.value = ''; if (file) uploadInto(s, file); }
    });
    lessonPane.addEventListener('submit', function (e) {
      var form = e.target.closest('[data-sp-additem]'), s = store && store.active ? spaceById(store.active) : null;
      if (!form || !s) return;
      e.preventDefault();
      var input = form.querySelector('input'), text = input.value.trim().slice(0, 200); if (!text) return;
      input.value = ''; s.items.push({ text: text, done: false }); deps.save();
      lessonPane.querySelector('[data-sp-part="items"]').innerHTML = itemsHtml(s);
    });
    document.addEventListener('click', function shutMenu(e) {
      if (!alive()) { document.removeEventListener('click', shutMenu); return; }
      if (spaceMenu && !e.target.closest('.hm-space-new')) { spaceMenu = false; paintSpaces(); }
    });

    // ---------------- loading
    setState('idle');
    (async function () {
      var ses = await session();
      signedIn = !!(ses && !ses.user.is_anonymous); uid = ses && ses.user ? ses.user.id : '';
      sendBtn.disabled = !signedIn;
      store = await deps.load();
      if (!alive()) return;
      if (!Array.isArray(store.lessons)) store.lessons = [];
      if (!Array.isArray(store.tabs)) store.tabs = [];
      if (!Array.isArray(store.spaces)) store.spaces = [];
      store.spaces.forEach(function (s) { if (!Array.isArray(s.items)) s.items = []; if (!Array.isArray(s.feedback)) s.feedback = []; if (typeof s.body !== 'string') s.body = ''; if (typeof s.brief !== 'string') s.brief = ''; });
      if (typeof store.active !== 'string') store.active = '';
      // the introduction, rewritten for as long as they have not replied to it
      if (!store.chat.some(function (m) { return m.who === 'me'; })) {
        var name = await deps.studentName().catch(function () { return ''; });
        if (!alive()) return;
        store.chat = [{ who: 'lm', text: (name ? 'Hi ' + name : 'Hi') + '. I’m LastMind.\n\nMy job is to get you to full marks. We’ll work through lessons together. I’ll follow your working, show you where it slips, and push a right answer until it’s a top-grade one.\n\nType below, or tap the ring and just talk.\n\nSo, what are you studying? Tell me your year, your subjects or modules, and the grades you’re aiming for.' }];
        deps.save();
      }
      paintLog(); paintLessons();
      if (uid && window.LMLessons) { try { mem = await window.LMLessons.memory(uid); } catch (e) { mem = null; } }
      if (!alive()) return;
      paintToday(); paintLessons();
      // the account's copy of the records, so tasks are the same on every device
      if (signedIn) {
        try {
          var r = await fetch(deps.backend + '/tutor/memory', { headers: { Authorization: 'Bearer ' + ses.access_token } });
          var b = r.ok ? await r.json() : null;
          if (b && b.memory && alive() && !changing) { mem = b.memory; if (window.LMLessons) window.LMLessons.memory(uid, b.memory); paintToday(); paintLessons(); }
        } catch (e) { /* this device's copy stands */ }
      }
    })();
    var fresh = function () { if (alive() && !waiting) { paintLog(); paintLessons(); } };
    document.addEventListener('lm-tutor-updated', fresh);
    var onShow = function () {
      if (!alive()) { document.removeEventListener('visibilitychange', onShow); document.removeEventListener('lm-tutor-updated', fresh); Speech.stop(); stopListening(); return; }
      if (document.visibilityState === 'visible' && !waiting && deps.pull) deps.pull().then(function (got) { if (got) fresh(); });
      if (document.visibilityState === 'hidden' && voiceOn) voiceOff();
    };
    document.addEventListener('visibilitychange', onShow);
    // leaving the page turns the voice off
    var gone = new MutationObserver(function () { if (!alive()) { gone.disconnect(); voiceOn = false; stopListening(); Speech.stop(); } });
    gone.observe(host.parentNode || document.body, { childList: true, subtree: true });
  }

  // the rings drawn behind the orb: an outer edge, a dial of ticks, and two arcs that turn
  function ringSvg() {
    var ticks = '';
    for (var i = 0; i < 120; i++) {
      var a = (i / 120) * Math.PI * 2, long = i % 10 === 0, r1 = long ? 176 : 181, r2 = 188;
      ticks += '<line x1="' + (200 + Math.cos(a) * r1).toFixed(1) + '" y1="' + (200 + Math.sin(a) * r1).toFixed(1) + '" x2="' + (200 + Math.cos(a) * r2).toFixed(1) + '" y2="' + (200 + Math.sin(a) * r2).toFixed(1) + '"' + (long ? ' class="hm-tick-l"' : '') + '/>';
    }
    return '<defs><radialGradient id="hmHalo" cx="50%" cy="50%" r="50%"><stop offset="55%" stop-color="#fff" stop-opacity="0"/><stop offset="78%" stop-color="#d9fbe9" stop-opacity=".16"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>'
      + '<circle class="hm-halo" cx="200" cy="200" r="198" fill="url(#hmHalo)"/>'
      + '<circle class="hm-edge" cx="200" cy="200" r="196"/>'
      + '<g class="hm-dial">' + ticks + '</g>'
      + '<g class="hm-arc hm-arc-a"><circle cx="200" cy="200" r="164" pathLength="100" stroke-dasharray="22 6 9 6 31 6 14 6"/></g>'
      + '<g class="hm-arc hm-arc-b"><circle cx="200" cy="200" r="154" pathLength="100" stroke-dasharray="0.6 1.4"/></g>';
  }

  window.LMHome = {
    init: function (d) { deps = d; },
    render: render,
    _speech: Speech,
  };
})();
