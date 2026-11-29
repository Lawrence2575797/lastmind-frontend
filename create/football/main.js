// The game page: a season of eight clubs, a day-by-day calendar, the league table and squad, the live match
// and the tactics page. All the football itself is in engine.js, match.js and league.js.
(async function () {
  const DEMO_MODE = /(?:^|[?&])demo=1(?:&|$)/.test(location.search);
  const cleanUrl = () => location.pathname + (DEMO_MODE ? '?demo=1' : '');
  const { L, W } = FM.PITCH;
  const el = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const world = { league: null, view: 'home', match: null, fixture: null, running: true, speed: 1, highlightsOnly: false, highlightUntil: 0, highlightSearching: false, highlightRevealFrom: 0, shownEvents: 0, lastStats: '', trails: [], impacts: [], vt: 0, commentaryUntil: 0, commentaryTurns: {}, tab: 'squad', selSlot: null, selBench: null, saveTimer: null, renderPos: new Map(), renderBall: null, frameDt: .016 };
  FM.debugWorld = world;   // a handle for testing the match view from the console
  const REAL_SECONDS_FOR_MATCH = 5400; // a full 90 minutes takes 90 real minutes at 1x (real time); the faster buttons and "Sim to end" are for getting through it
  const MATCH_SPEED = 1.5;   // (1.5 times real time is what 1x means now: it was found to be the right pace to watch) 1x was real time: a second of play is a second on the clock, so passes, runs and build-up look as they do in a real match (the faster buttons are for skipping)
  const SUBSTEP = 0.1;
  const TIER_NAMES = { gcse: 'GCSE', alevel: 'A-level', above: 'Beyond A-level' };

  const userTeam = () => FM.teamById(world.league, world.league.userId);
  const shortName = (p) => { const parts = p.name.split(' '); return parts.length > 1 ? parts[0][0] + '. ' + parts.slice(1).join(' ') : p.name; };
  const playerBy = (team, number) => team.squad.find((p) => p.number === number);
  const saveSoon = () => { clearTimeout(world.saveTimer); world.savePending = true; world.saveTimer = setTimeout(() => { world.savePending = false; if (world.league) FM.saveLeague(world.league); }, 500); };
  // a change made just before the tab is closed, hidden or navigated away from is written at once, not lost to the half-second wait
  const flushSave = () => { if (world.savePending && world.league) { clearTimeout(world.saveTimer); world.savePending = false; try { FM.saveLeague(world.league); } catch (e) { /* the next save tries again */ } } };
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
  FM.requestSave = () => saveSoon();

  // ---------- drawing the match ----------
  const canvas = el('pitch');
  const ctx = canvas.getContext('2d');
  const MARGIN = 3; // metres of grass drawn around the pitch lines
  let scale = 1;
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.parentElement.clientWidth - (window.innerWidth <= 640 && document.body.getAttribute('data-view') === 'match' ? 0 : 20);
    if (cssW <= 0) return;
    const cssH = cssW * (W + 2 * MARGIN) / (L + 2 * MARGIN);
    canvas.style.height = cssH + 'px';
    // on a phone the 3D view is as tall as the screen allows (it reads better upright than in a wide strip)
    const phone = window.innerWidth <= 640, h3H = phone ? Math.max(cssH, Math.min(window.innerHeight * 0.5, cssW * 1.1)) : cssH;
    { const h3 = el('pitch3d'); if (h3) { h3.style.height = h3H + 'px'; if (FM.view3d && FM.view3d.ready) FM.view3d.resize(); } }
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    scale = canvas.width / (L + 2 * MARGIN);
  }
  const px = (x) => (x + MARGIN) * scale;
  const py = (y) => (y + MARGIN) * scale;

  function drawPitch() {
    ctx.fillStyle = '#2E7D3E';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const stripes = 14;
    for (let i = 0; i < stripes; i++) {
      if (i % 2) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.055)';
      ctx.fillRect(px(i * L / stripes), 0, (L / stripes) * scale, canvas.height);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = Math.max(1.5, scale * 0.18);
    ctx.strokeRect(px(0), py(0), L * scale, W * scale);
    ctx.beginPath(); ctx.moveTo(px(L / 2), py(0)); ctx.lineTo(px(L / 2), py(W)); ctx.stroke();
    ctx.beginPath(); ctx.arc(px(L / 2), py(W / 2), 9.15 * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath(); ctx.arc(px(L / 2), py(W / 2), scale * 0.3, 0, Math.PI * 2); ctx.fill();
    [0, 1].forEach((side) => {
      const dir = side === 0 ? 1 : -1;
      const gx = side === 0 ? 0 : L;
      const box = (depth, halfW) => ctx.strokeRect(px(side === 0 ? gx : gx - depth), py(W / 2 - halfW), depth * scale, halfW * 2 * scale);
      box(16.5, 20.16); box(5.5, 9.16);
      const spotX = gx + dir * 11;
      ctx.beginPath(); ctx.arc(px(spotX), py(W / 2), scale * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      const a = Math.acos((16.5 - 11) / 9.15);
      ctx.arc(px(spotX), py(W / 2), 9.15 * scale, side === 0 ? -a : Math.PI - a, side === 0 ? a : Math.PI + a);
      ctx.stroke();
      ctx.strokeRect(px(side === 0 ? -2 : L), py(W / 2 - 3.66), 2 * scale, 7.32 * scale);
    });
    // Real-metre scale, kept inside the touchline so it remains visible at
    // every responsive canvas size without increasing the pitch footprint.
    ctx.save();
    ctx.font = `700 ${Math.max(9, Math.round(scale * 1.15))}px Arial, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.strokeStyle = 'rgba(0,0,0,.72)'; ctx.lineWidth = Math.max(2, scale * .28);
    ctx.textBaseline = 'bottom';
    [0, 25, 50, 75, 100, 105].forEach((m) => {
      const x = px(m); ctx.textAlign = m === 0 ? 'left' : m === 105 ? 'right' : 'center';
      const label = m + 'm'; ctx.strokeText(label, x, py(W) - 4); ctx.fillText(label, x, py(W) - 4);
    });
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    [0, 17, 34, 51, 68].forEach((m) => { const label = m + 'm', x = px(0) + 5, y = py(m); ctx.strokeText(label, x, y); ctx.fillText(label, x, y); });
    ctx.restore();
  }

  function drawPlayers() {
    const r = Math.max(8, scale * 1.55);
    const m = world.match;
    interpolate(m);
    m.teams.forEach((team) => {
      team.players.forEach((p) => {
        const rp = world.renderPos.get(p.id);
        const cx = px(rp.x), cy = py(rp.y);
        ctx.beginPath(); ctx.arc(cx + 1.5, cy + 2.5, r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = team.kit.shirt; ctx.fill();
        if (m.carrier && m.carrier.player === p) {
          ctx.beginPath(); ctx.arc(cx, cy, r * 1.5, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(2, r * 0.18); ctx.stroke();
        }
        const selected = world.selSlot === p;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.lineWidth = selected ? Math.max(3, r * 0.3) : Math.max(1.5, r * 0.14);
        ctx.strokeStyle = selected ? '#F2C14E' : '#FFFFFF';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(rp.facing) * r * .65, cy + Math.sin(rp.facing) * r * .65);
        ctx.lineTo(cx + Math.cos(rp.facing) * r * 1.28, cy + Math.sin(rp.facing) * r * 1.28);
        ctx.strokeStyle = selected ? '#F2C14E' : 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(2, r * .16); ctx.stroke();
        ctx.fillStyle = team.kit.number;
        ctx.font = `700 ${Math.round(r * 1.05)}px Helvetica, Arial, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(p.number), cx, cy + r * 0.06);
      });
    });
    if (!world.renderBall) world.renderBall = { x: m.ball.x, y: m.ball.y };
    const bx = px(world.renderBall.x), by = py(world.renderBall.y), bz = Math.max(0, m.ball.z || 0), br = Math.max(5, scale * 0.9);
    // a ball in the air is bigger (it is nearer the eye) and throws a shadow on the grass that stays on the ground line
    if (bz > 0.15) { ctx.beginPath(); ctx.ellipse(bx + bz * scale * 0.35, by + bz * scale * 0.55, br * (1 - Math.min(0.35, bz * 0.03)), br * 0.7 * (1 - Math.min(0.35, bz * 0.03)), 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill(); }
    ctx.beginPath(); ctx.arc(bx, by - bz * scale * 0.5, br * (1 + Math.min(0.9, bz * 0.07)), 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#111'; ctx.stroke();
  }

  // ---------- running the match ----------
  function advanceMatch(matchSeconds) {
    const m = world.match;
    let left = matchSeconds;
    while (left > 1e-6 && m.phase !== 'halftime' && m.phase !== 'fulltime') {
      const dt = Math.min(SUBSTEP, left);
      FM.stepMatch(m, dt);
      left -= dt;
    }
  }
  // Skipping (to the next break, or to full time) used to run the whole stretch in one go, which freezes the page for as long as it takes
  // and ignores every click meanwhile. It now runs a few milliseconds at a time between screen updates, so the page stays alive, the Play
  // button turns into "Stop skipping", and it stops by itself at a break, at full time, or when a player is injured.
  // An opponent's change of approach is worth stopping for, whatever is running (play, skipping, highlights): these are the events that say so, looked for as the match is simulated.
  const isAlert = (m, e) => e.type === 'tactic' && e.alert && e.team !== (world.league || {}).userId && e.team != null;
  function alertSince(m, from) { for (let i = from; i < m.events.length; i++) if (isAlert(m, m.events[i])) return i; return -1; }
  function stopForAlert() { world.skipTo = null; world.running = false; world.highlightSearching = false; world.hlWait = null; world.hlScanned = null; hlOverlay(false); }
  function skipSlice(m) {
    const t0 = performance.now();
    let seen = m.events.length;
    while (performance.now() - t0 < 30) {
      if (m.injuryPause || m.phase === 'fulltime') { world.skipTo = null; return; }
      if (m.phase === 'halftime') {
        if (world.skipTo === 'end') FM.startSecondHalf(m);
        else { world.skipTo = null; return; }
      }
      FM.stepMatch(m, SUBSTEP);
      if (alertSince(m, seen) >= 0) { stopForAlert(); return; }
      seen = m.events.length;
    }
  }
  // Highlights are goals, missed penalties and a few clear chances that were missed or saved, and nothing else. Between them the match is simulated at speed behind a loading screen that
  // shows the clock running; each highlight then plays from a few seconds before it (from the match's own recording of where everyone was).
  function isImportantMoment() { return world.vt < world.highlightUntil; }   // the seconds after a highlight, played live
  const HL_CLOCK = (m) => { const t = Math.max(0, Math.floor(m.clock)); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
  function hlOverlay(on, m) {
    let box = document.getElementById('hlLoad');
    if (!box) {
      const wrap = document.querySelector('.pitch-wrap'); if (!wrap) return;
      box = document.createElement('div'); box.id = 'hlLoad'; box.className = 'hl-load'; box.hidden = true;
      box.innerHTML = '<div class="hl-clock" id="hlClock">00:00</div><div class="hl-bar"><i></i></div><div class="hl-sub">Playing on to the next highlight</div>';
      wrap.appendChild(box);
    }
    box.hidden = !on;
    if (on && m) { const c = document.getElementById('hlClock'); if (c) c.textContent = HL_CLOCK(m); }
  }
  function hlRestore() {
    const h = world.hl;
    if (!h || !h.saved) return;
    h.saved.players.forEach((q) => { q.p.x = q.x; q.p.y = q.y; });
    h.saved.ball.p.x = h.saved.ball.x; h.saved.ball.p.y = h.saved.ball.y;
  }
  function hlCancel() {
    hlRestore(); world.hl = null; world.hlHold = null; if (world.match) world.match.hlNow = null; world.hlScanned = null; world.hlWait = null; world.highlightSearching = false; hlOverlay(false);
  }
  function hlStartReplay(m, e, index, tail) {
    const r = m.rec, t0 = e.t - (e.type === 'goal' ? 20 : 16), t1 = e.t + tail;   // a long run-up: for the first part of it there is no telling who the attack will come through
    const frames = r && r.buf ? r.buf.filter((f) => f.t >= t0 && f.t <= t1 + 0.01) : [];
    world.highlightRevealFrom = index;
    world.highlightSearching = false; hlOverlay(false);
    world.hlScanned = m.events.length; world.hlWait = null;
    if (frames.length < 4) { world.highlightUntil = world.vt + 4.5; return true; }   // nothing recorded: carry on live from here
    const saved = { players: m.home.players.concat(m.away.players).map((p) => ({ p, x: p.x, y: p.y })), ball: { p: m.ball, x: m.ball.x, y: m.ball.y } };
    const span = frames[frames.length - 1].t - frames[0].t;
    // A highlight is a replay of recorded positions, but it must keep the same
    // viewing pace as the rest of the match instead of dropping into slow motion.
    world.hl = { phase: 'replay', frames, start: performance.now(), span, dur: span * 1000 / (MATCH_SPEED * world.speed), saved }; m.hlNow = frames[0].t;   // the replay's clock: the 3D view plays what happened in it as it reaches it
    // the score and the goal's commentary wait for the ball to cross the line in the replay: until then the scoreboard shows what it showed before
    if (e.type === 'goal') world.hlHold = { index, goalT: e.t, home: m.score[m.home.id] - (e.team === m.home.id ? 1 : 0), away: m.score[m.away.id] - (e.team === m.away.id ? 1 : 0) };
    return true;
  }
  function hlReplayStep(m, now, dt) {
    const h = world.hl, el = now - h.start, fr = h.frames;
    world.vt += dt;
    const tt = fr[0].t + h.span * Math.min(1, el / Math.max(1, h.dur)); m.hlNow = tt;
    let k = 0; while (k < fr.length - 2 && fr[k + 1].t <= tt) k++;
    const a = fr[k], b = fr[Math.min(k + 1, fr.length - 1)], u = b.t > a.t ? Math.max(0, Math.min(1, (tt - a.t) / (b.t - a.t))) : 0;
    const put = (list, from, to) => list.forEach((p) => { const f = from.find((z) => z[0] === p.number), g = to.find((z) => z[0] === p.number); if (f) { p.x = f[1] + ((g ? g[1] : f[1]) - f[1]) * u; p.y = f[2] + ((g ? g[2] : f[2]) - f[2]) * u; } });
    put(m.home.players, a.h, b.h); put(m.away.players, a.a, b.a);
    m.ball.x = a.b[0] + (b.b[0] - a.b[0]) * u; m.ball.y = a.b[1] + (b.b[1] - a.b[1]) * u;
    draw();
    if (world.hlHold && tt >= world.hlHold.goalT) { world.hlHold = null; updateHud(); }   // the ball is in the net: now the score and the call
    if (el >= h.dur) { hlRestore(); world.hl = null; world.hlHold = null; m.hlNow = null; world.highlightUntil = world.vt + 4.5; }
  }
  function seekHighlight(m) {
    if (world.hlScanned == null) world.hlScanned = m.events.length;
    world.highlightSearching = true; hlOverlay(true, m);
    const t0 = performance.now();
    let scanned = world.hlScanned;
    while (performance.now() - t0 < 34 && m.phase !== 'halftime' && m.phase !== 'fulltime' && !m.injuryPause) {
      FM.stepMatch(m, SUBSTEP);
      if (alertSince(m, scanned) >= 0) { stopForAlert(); return; }
      for (; scanned < m.events.length; scanned++) {
        const e = m.events[scanned];
        if (e.type === 'goal') return hlStartReplay(m, e, scanned, 1.0);
        if (e.type === 'shot' && e.setPiece === 'penalty' && e.outcome !== 'goal') world.hlWait = { until: m.clock + 2.2, ev: e, index: scanned };
        // a close chance that was missed or saved is a highlight too, but not many of them: a clear chance, at least four minutes after the last one, and a few a match
        else if (e.type === 'shot' && e.outcome !== 'goal' && e.outcome !== 'blocked' && e.setPiece !== 'penalty' && e.setPiece !== 'freekick' && (e.xg || 0) >= 0.26) {
          const hc = m.hlChance = m.hlChance || { n: 0, last: -999 };
          if (hc.n < 4 && e.t - hc.last >= 240 && !world.hlWait) { hc.n++; hc.last = e.t; world.hlWait = { until: m.clock + 2.2, ev: e, index: scanned }; }
        }
      }
      if (world.hlWait && m.clock >= world.hlWait.until) { const w = world.hlWait; return hlStartReplay(m, w.ev, w.index, 2.2); }
    }
    world.hlScanned = scanned;
    const c = document.getElementById('hlClock'); if (c) c.textContent = HL_CLOCK(m);
    if (m.phase === 'halftime' || m.phase === 'fulltime' || m.injuryPause) { world.highlightSearching = false; world.hlScanned = null; world.hlWait = null; hlOverlay(false); }
    return false;
  }
  // The buttons that run the match (pause, play, highlights, speed) follow the match even when the pitch is hidden behind the highlight loading screen.
  function refreshControls(m) {
    const playing = world.running && m.phase !== 'halftime' && m.phase !== 'fulltime';
    el('playBtn').textContent = world.skipTo ? 'Stop skipping' : m.phase === 'halftime' ? 'Start second half' : m.phase === 'fulltime' ? 'Full time' : world.running ? 'Pause' : 'Play';
    el('playBtn').classList.toggle('on', playing);
    el('highlightBtn').classList.toggle('on', world.highlightsOnly); el('highlightBtn').setAttribute('aria-pressed', String(world.highlightsOnly));
    { const pz = el('pitchPause'); if (pz) { const running = (playing || !!world.skipTo || (world.highlightsOnly && world.running)) && m.phase !== 'fulltime' && m.phase !== 'halftime'; pz.hidden = !running; pz.textContent = world.skipTo ? 'Stop skipping' : 'Pause'; } }
    { const pp = el('pitchPlay'); if (pp) { pp.hidden = playing || m.phase === 'fulltime' || !!m.injuryPause || !!world.skipTo; pp.textContent = m.phase === 'halftime' ? 'Start second half' : (m.clock > 0 ? 'Play on' : 'Kick off'); } }
  }
  let last = performance.now();
  function frame(now) {
    { const ld = document.getElementById('fmLoading'); if (ld) ld.remove(); }   // the page has loaded: the spinner goes
    const dt = Math.min(0.1, (now - last) / 1000);
    world.frameDt = dt; world.simDt = 0;
    last = now;
    const m = world.match;
    if (world.view === 'match' && m && world.hl && world.hl.phase === 'replay') {
      if (world.running) hlReplayStep(m, now, dt); else world.hl.start += dt * 1000;   // paused: the replay waits
      refreshControls(m); requestAnimationFrame(frame); return;
    }
    if (world.view === 'match' && m) {
      if (FM.scout && world.league) FM.scout.watch(world.league, m);
      if (world.skipTo) { m.skipFx = true; m.wantReplay = false; skipSlice(m); if (!world.skipTo) world.trails = []; }
      else if (world.running && m.phase !== 'halftime' && m.phase !== 'fulltime') {
        m.skipFx = !!world.highlightsOnly; m.wantReplay = !world.highlightsOnly && !world.hl && (world.viewMode === 'touchline' || world.viewMode === 'stands') && !!(FM.view3d && FM.view3d.ready);
        if (world.highlightsOnly && !isImportantMoment(m)) seekHighlight(m);
        else { advanceMatch(dt * MATCH_SPEED * world.speed); world.simDt = dt * MATCH_SPEED * world.speed; world.highlightSearching = false; }
        world.vt += dt;
      }
      if (!world.highlightSearching) { draw(); updateHud(); } else { if (!world.highlightsOnly) hlOverlay(false); refreshControls(m); }
    }
    requestAnimationFrame(frame);
  }
  // Where the ball just went: a fading line for each recent pass and shot. They fade with time spent watching, so they stay while paused.
  function drawTrails() {
    const t = world.vt;
    world.trails = world.trails.filter((tr) => t - tr.born < 3).slice(-12);
    world.trails.forEach((tr) => {
      const a = Math.max(0, 1 - (t - tr.born) / 3);
      const col = tr.kind === 'pass' ? '255,255,255' : tr.kind === 'fail' ? '255,110,110' : tr.kind === 'goal' ? '242,193,78' : '255,205,130';
      ctx.strokeStyle = `rgba(${col},${(0.8 * a).toFixed(2)})`;
      ctx.lineWidth = Math.max(2, scale * (tr.kind === 'pass' || tr.kind === 'fail' ? 0.3 : 0.55));
      ctx.setLineDash(tr.kind === 'fail' ? [7, 7] : tr.air ? [2, 9] : []);
      if (tr.air) { ctx.lineCap = 'round'; ctx.lineWidth = Math.max(3, scale * 0.45); }
      ctx.beginPath(); ctx.moveTo(px(tr.x0), py(tr.y0)); ctx.lineTo(px(tr.x1), py(tr.y1)); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(px(tr.x1), py(tr.y1), Math.max(3, scale * 0.55), 0, Math.PI * 2); ctx.fillStyle = `rgba(${col},${(0.95 * a).toFixed(2)})`; ctx.fill();
    });
  }
  function drawImpacts() {
    world.impacts = world.impacts.filter((hit) => world.vt - hit.born < 1.15);
    world.impacts.forEach((hit) => {
      const age = (world.vt - hit.born) / 1.15, radius = (1.8 + age * 5.5) * scale;
      ctx.beginPath(); ctx.arc(px(hit.x), py(hit.y), radius, 0, Math.PI * 2);
      ctx.strokeStyle = hit.kind === 'tackle' ? `rgba(255,214,112,${1 - age})` : `rgba(255,255,255,${.8 * (1 - age)})`;
      ctx.lineWidth = Math.max(2, scale * .34 * (1 - age * .5)); ctx.stroke();
    });
  }
  // A goal is announced on the pitch itself: a flash, rings spreading out from the goal that was scored in, and GOAL with the scorer, for a few seconds.
  function drawGoalFx() {
    const g = world.goalFx; if (!g) return;
    const age = world.vt - g.born, T = 4.2;
    if (age < 0 || age > T) { if (age > T) world.goalFx = null; return; }
    const fade = age < 3.2 ? 1 : Math.max(0, 1 - (age - 3.2) / (T - 3.2));
    if (age < 0.5) { ctx.fillStyle = `rgba(255,236,160,${(0.38 * (1 - age / 0.5)).toFixed(3)})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    [0, 0.35, 0.7].forEach((delay) => {
      const a = (age - delay) / 1.6; if (a < 0 || a > 1) return;
      ctx.beginPath(); ctx.arc(px(g.x), py(g.y), (2 + a * 20) * scale, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(242,193,78,${(0.9 * (1 - a)).toFixed(3)})`; ctx.lineWidth = Math.max(3, scale * 0.7 * (1 - a * 0.5)); ctx.stroke();
    });
    const pop = Math.min(1, age / 0.28), size = scale * (7 + 2 * Math.sin(Math.min(1, age / 0.5) * Math.PI)) * (0.55 + 0.45 * pop), cx = canvas.width / 2, cy = canvas.height * 0.44;
    ctx.save(); ctx.globalAlpha = fade; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(8,20,14,.55)'; const bw = Math.min(canvas.width * 0.8, size * 6.2), bh = size * 2.6; ctx.fillRect(cx - bw / 2, cy - bh * 0.62, bw, bh * 1.55);
    ctx.font = `800 ${size}px system-ui, sans-serif`; ctx.lineWidth = Math.max(3, size * 0.12); ctx.strokeStyle = '#0b1c13'; ctx.fillStyle = '#f2c14e';
    ctx.strokeText('GOAL!', cx, cy); ctx.fillText('GOAL!', cx, cy);
    ctx.font = `700 ${size * 0.34}px system-ui, sans-serif`; ctx.fillStyle = '#fff'; ctx.lineWidth = Math.max(2, size * 0.05);
    ctx.strokeText(g.who, cx, cy + size * 0.78); ctx.fillText(g.who, cx, cy + size * 0.78);
    ctx.font = `600 ${size * 0.26}px system-ui, sans-serif`; ctx.fillStyle = '#f4edda';
    ctx.strokeText(g.score, cx, cy + size * 1.16); ctx.fillText(g.score, cx, cy + size * 1.16);
    ctx.restore();
  }
  // where the shirts are drawn follows the match a little behind, so movement looks smooth; the 3D views use the same positions
  // The match runs in steps of a tenth of a second. Drawing each step as it lands makes everything move in ten little jumps a second, so what is drawn is the point between
  // the last two steps, as far through the present step as the clock is: continuous at any frame rate. (A jump of more than a few metres in one step, such as a kick-off
  // set-up, is a placing, not a movement, and is not drawn as a slide.)
  // Between two steps the point is on a smooth curve (a cubic through both positions with the speeds the match had at each end) rather than a straight line, so the speed
  // does not change in a jerk ten times a second. Where the speed changed abruptly (a kick, a touch, a tackle) it stays a straight line, and it never strays far from it.
  function herm(p0, p1, a, maxDv) {
    const T = 0.1, lin = (k) => p0[k] + (p1[k] - p0[k]) * a;
    const dvx = (p1.vx || 0) - (p0.vx || 0), dvy = (p1.vy || 0) - (p0.vy || 0);
    if (p0.vx === undefined || Math.hypot(dvx, dvy) > (maxDv == null ? 6 : maxDv)) return { x: lin('x'), y: lin('y') };
    const t2 = a * a, t3 = t2 * a, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + a, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2, out = {};
    ['x', 'y'].forEach((k) => {
      const v = k === 'x' ? 'vx' : 'vy', l = lin(k), c = h00 * p0[k] + h10 * T * (p0[v] || 0) + h01 * p1[k] + h11 * T * (p1[v] || 0);
      out[k] = Math.max(l - 0.15, Math.min(l + 0.15, c));
    });
    return out;
  }
  function interpolate(m) {
    const a = Math.max(0, Math.min(1, (m.fixedStepRemainder || 0) / 0.1));
    const lerpAng = (f0, f1, t) => { let d = f1 - f0; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return f0 + d * t; };
    m.teams.forEach((team) => team.players.forEach((p) => {
      const f1 = Number.isFinite(p.facing) ? p.facing : (team.attackDir === 1 ? 0 : Math.PI), pv = FM.prevOf ? FM.prevOf(p) : null;
      let rp = world.renderPos.get(p.id);
      if (!rp) { rp = { x: p.x, y: p.y, facing: f1 }; world.renderPos.set(p.id, rp); }
      if (pv && Math.hypot(p.x - pv.x, p.y - pv.y) < 5) { const h = herm(pv, p, a), LEAD = FM.RENDER_LEAD == null ? 0.06 : FM.RENDER_LEAD; rp.x = h.x + (p.vx || 0) * LEAD; rp.y = h.y + (p.vy || 0) * LEAD; rp.facing = Number.isFinite(pv.f) ? lerpAng(pv.f, f1, a) : f1; }
      else { rp.x = p.x; rp.y = p.y; rp.facing = f1; }
    }));
    if (!world.renderBall) world.renderBall = { x: m.ball.x, y: m.ball.y };
    const bp = FM.prevOf ? FM.prevOf(m.ball) : null;
    if (bp && Math.hypot(m.ball.x - bp.x, m.ball.y - bp.y) < 8) { const h = herm(bp, m.ball, a, 2.5); world.renderBall.x = h.x; world.renderBall.y = h.y; }
    else { world.renderBall.x = m.ball.x; world.renderBall.y = m.ball.y; }
  }
  function stepRender(m) { interpolate(m); }
  // How the match is watched: the 2D birds-eye pitch, or the same match in 3D from the touchline or from the stands.
  // The 3D views are switched off for now (FM.ENABLE_3D = true brings the choice back); the code for them is all still here.
  try { world.viewMode = FM.ENABLE_3D ? (localStorage.getItem('lm_football_view') || '2d') : '2d'; } catch (e) { world.viewMode = '2d'; }
  function applyViewMode() {
    const v = world.viewMode, three = v === 'touchline' || v === 'stands', host = el('pitch3d'), sel = el('viewMode');
    const note = el('viewNote'), say = (t, bad) => { if (note) { note.textContent = t; note.className = 'view-note' + (t ? (bad ? ' bad' : ' busy') : ''); } };
    if (sel) sel.value = v; say('');
    if (!three) { canvas.hidden = false; if (host) host.hidden = true; return; }
    if (!FM.view3d || !host) { say('The 3D view is not available in this version.', true); return; }
    say(FM.view3d.ready ? 'Switching to ' + (v === 'stands' ? 'the stands view' : 'the touchline view') + '...' : 'Loading the 3D view, this takes a few seconds the first time...');
    resize();
    FM.view3d.ensure(host).then(() => { canvas.hidden = true; host.hidden = false; resize(); FM.view3d.setMode(v); world.view3dSnap = true; say(''); }).catch((e) => { world.viewMode = '2d'; canvas.hidden = false; host.hidden = true; if (sel) sel.value = '2d'; say('3D could not start on this browser (' + ((e && e.message) || 'unknown error') + '). Showing the 2D pitch instead.', true); try { console.error('3D view failed', e); } catch (x) { /* nothing to log to */ } });
  }
  function draw() {
    if ((world.viewMode === 'touchline' || world.viewMode === 'stands') && FM.view3d && FM.view3d.ready) {
      stepRender(world.match);
      try { FM.view3d.render(world.match, { dt: world.frameDt, simDt: world.simDt, renderPos: world.renderPos, renderBall: world.renderBall, snap: world.view3dSnap }); world.view3dSnap = false; return; }
      catch (e) { const sel = el('viewMode'), note = el('viewNote'); world.viewMode = '2d'; canvas.hidden = false; if (el('pitch3d')) el('pitch3d').hidden = true; if (sel) sel.value = '2d'; if (note) { note.className = 'view-note bad'; note.textContent = '3D stopped working (' + ((e && e.message) || 'unknown error') + '). Back to the 2D pitch.'; } try { console.error('3D render failed', e); } catch (x) { /* nothing to log to */ } }
    }
    drawPitch(); drawTrails(); drawImpacts(); drawPlayers(); drawGoalFx();
  }

  const pct = (a, b) => (b ? Math.round(100 * a / b) + '%' : '-');
  const RESTART_NAMES = { throw: 'Throw-in', goalkick: 'Goal kick', corner: 'Corner', freekick: 'Free kick', penalty: 'Penalty' };
  function say(text, mood, seconds) {
    const ribbon = el('matchCommentary');
    if (!ribbon) return;
    ribbon.textContent = text; ribbon.className = 'match-commentary' + (mood ? ' ' + mood : '');
    world.commentaryUntil = world.vt + (seconds || 2.5);
  }
  function call(key, choices) {
    const turn = world.commentaryTurns[key] || 0;
    world.commentaryTurns[key] = turn + 1;
    const choice = choices[turn % choices.length];
    return typeof choice === 'function' ? choice() : choice;
  }
  function liveCommentary(m) {
    if (world.vt < world.commentaryUntil || !m.carrier) return;
    const c = m.carrier, p = c.player, depth = FM.toTeamSpace(c.team.attackDir, p.x, p.y).d;
    const goalSide = (c.team === m.home ? m.away : m.home).players.filter((d) => d.group !== 'GK' && (d.x - p.x) * c.team.attackDir > -1 && Math.abs(d.y - p.y) < 18).length;
    const name = shortName(p);
    const wide = Math.abs(p.y - W / 2) > W * .28;
    if (depth > .86 && goalSide <= 1) say(call('through', [() => name + ' is in behind — one defender to beat!', () => name + ' has broken the line!', () => 'This is the chance for ' + name + '!', () => name + ' is bearing down on goal!']), 'hot', 1.15);
    else if (depth > .78 && wide) say(call('wideAttack', [() => name + ' attacks the outside channel.', () => c.team.name + ' stretch the defence out wide.', () => name + ' looks up for the delivery.', () => 'Space on the flank for ' + name + '.']), 'hot', 1.55);
    else if (depth > .78) say(call('boxAttack', [() => c.team.name + ' work it around the box.', () => name + ' searches for a shooting lane.', () => 'The defence are being pushed deeper now.', () => c.team.name + ' keep the pressure on.']), 'hot', 1.55);
    else if (depth < .34 && goalSide >= 4) say(call('deepCalm', [() => c.team.name + ' are allowed to build patiently.', () => 'No hurry for ' + name + ' at the back.', () => c.team.name + ' recycle possession and reset.', () => name + ' waits for the shape to open.']), '', 2.7);
    else if (depth < .38) say(call('deepPress', [() => name + ' has pressure arriving.', () => c.team.name + ' try to play through the first press.', () => name + ' needs an option here.', () => 'The press begins to close around ' + name + '.']), '', 2.2);
    else if (wide) say(call('wideMid', [() => name + ' carries down the line.', () => c.team.name + ' switch the point of attack.', () => name + ' advances into space out wide.', () => 'The flank opens up for ' + name + '.']), '', 2.25);
    else say(call('midfield', [() => name + ' carries it through midfield.', () => c.team.name + ' look for a route through the middle.', () => name + ' turns into space.', () => c.team.name + ' move the ball between the lines.']), '', 2.35);
  }
  // Important disciplinary incidents along the top of the match.
  function renderIncidents(m) {
    const box = el('incidents'); if (!box) return;
    const items = [];
    const nameOf = (id, n) => { const t = id === m.home.id ? m.home : m.away, p = t.squad.find((x) => x.number === n); return (p ? shortName(p) : 'number ' + n) + ' (' + t.name + ')'; };
    const min = (t) => Math.floor(t / 60) + "'";
    m.events.forEach((e) => {
      if (e.type === 'foul' && (e.card === 'red' || e.card === 'second yellow')) items.push('<span class="inc"><i class="card-red"></i>' + min(e.t) + ' ' + esc(nameOf(e.team, e.player)) + (e.card === 'second yellow' ? ' (second yellow)' : '') + ' sent off</span>');
      else if (e.type === 'drama' && e.kind === 'managers') items.push('<span class="inc hot">' + min(e.t) + ' Touchline row: ' + (e.both ? 'both managers' : esc(((e.team === m.home.id ? m.home : m.away).name)) + ' manager') + ' sent to the stands</span>');
      else if (e.type === 'drama' && e.kind === 'penalty') items.push('<span class="inc hot">' + min(e.t) + ' Disputed penalty</span>');
    });
    [m.home, m.away].forEach((t) => { const until = m.stands && m.stands[t.id]; if (until && until > m.clock) items.push('<span class="inc stand">' + esc(t.name) + ' manager in the stands: no changes until ' + FM.formatClock(until) + '</span>'); });
    const html = items.join('');
    if (html !== world.lastIncidents) { box.innerHTML = html; world.lastIncidents = html; }
  }
  function updateHud() {
    const m = world.match, home = m.home, away = m.away;
    { const hold = world.hl && world.hl.phase === 'replay' ? world.hlHold : null; el('scHome').textContent = hold ? hold.home : m.score[home.id]; el('scAway').textContent = hold ? hold.away : m.score[away.id]; }
    el('clock').textContent = m.shootout && !m.shootout.finished ? 'Penalty shootout: ' + m.shootout.score[m.home.id] + '–' + m.shootout.score[m.away.id] : m.phase === 'halftime' ? 'Half time' : m.phase === 'fulltime' ? (m.shootout ? 'Penalties ' + m.shootout.score[m.home.id] + '–' + m.shootout.score[m.away.id] : 'Full time') : (world.hl && world.hl.phase === 'replay' && m.hlNow != null ? FM.formatClock(m.hlNow) : FM.formatClock(m.clock) + (m.restart ? ' · ' + RESTART_NAMES[m.restart.kind] : ''));   // a highlight being replayed shows the time in the replay, not the restart that followed it
    renderIncidents(m);
    const h = m.stats[home.id], a = m.stats[away.id], tot = h.possession + a.possession;
    const rows = [
      ['Possession', pct(h.possession, tot), pct(a.possession, tot)],
      ['Shots', h.shots, a.shots], ['On target', h.onTarget, a.onTarget], ['Expected goals', h.xg.toFixed(2), a.xg.toFixed(2)],
      ['Passes', h.passes, a.passes], ['Pass accuracy', pct(h.passesOk, h.passes), pct(a.passesOk, a.passes)],
      ['Dribbles won', h.dribblesWon + '/' + h.dribbles, a.dribblesWon + '/' + a.dribbles],
      ['Challenges won', h.tacklesWon + '/' + h.tackles, a.tacklesWon + '/' + a.tackles],
      ['Fouls', h.fouls, a.fouls], ['Yellow cards', h.yellows, a.yellows], ['Red cards', h.reds, a.reds],
      ['Offsides', h.offsides, a.offsides], ['Corners', h.corners, a.corners], ['Free kicks', h.freeKicks, a.freeKicks],
    ];
    const html = rows.map((r) => '<tr><td>' + r[1] + '</td><td>' + r[0] + '</td><td>' + r[2] + '</td></tr>').join('');
    if (html !== world.lastStats) { el('stats').innerHTML = html; world.lastStats = html; }
    const feed = el('feed');
    const evLimit = world.hl && world.hl.phase === 'replay' && world.hlHold ? Math.min(world.hlHold.index, m.events.length) : m.events.length;
    for (; world.shownEvents < evLimit; world.shownEvents++) {
      const e = m.events[world.shownEvents];
      const team = e.team === home.id ? home : e.team === away.id ? away : null;
      if (!team) continue;
      const who = (n) => { const p = playerBy(team, n); return p ? shortName(p) : 'number ' + n; };
      const reveal = !world.highlightsOnly || world.shownEvents >= world.highlightRevealFrom;
      if (reveal && e.type === 'pass' && e.tx != null) world.trails.push({ x0: e.x, y0: e.y, x1: e.tx, y1: e.ty, kind: e.ok ? 'pass' : 'fail', air: !!e.air, born: world.vt });
      else if (reveal && e.type === 'shot') world.trails.push({ x0: e.x, y0: e.y, x1: e.ex != null ? e.ex : (team.attackDir === 1 ? L : 0), y1: e.ey != null ? e.ey : W / 2, kind: e.outcome === 'goal' ? 'goal' : 'shot', born: world.vt });
      if (reveal && e.type === 'tackle' && e.x != null) world.impacts.push({ x: e.x, y: e.y, kind: 'tackle', born: world.vt });
      let text = null;
      if (e.type === 'goal') text = 'GOAL, ' + team.name + ': ' + who(e.player);
      else if (e.type === 'shot') text = (e.setPiece ? ({ header: 'Header', freekick: 'Free kick', penalty: 'Penalty' }[e.setPiece]) : 'Shot') + ', ' + who(e.player) + ' (' + team.name + '): ' + (e.outcome === 'goal' ? 'on target' : e.outcome) + ' (xG ' + e.xg.toFixed(2) + ')';
      else if (e.type === 'foul') text = 'Foul by ' + who(e.player) + ' (' + team.name + ')' + (e.card ? ', ' + e.card.toUpperCase() : '');
      else if (e.type === 'offside') text = 'Offside, ' + who(e.player) + ' (' + team.name + ')';
      else if (e.type === 'drama') {
        const ot = team === home ? away : home, vsName = (n) => { const q = playerBy(e.vsTeam === home.id ? home : e.vsTeam === away.id ? away : ot, n); return q ? shortName(q) : 'number ' + n; };
        if (e.kind === 'managers') text = 'TOUCHLINE ROW: ' + (e.both ? 'both managers sent to the stands' : team.name + ' manager sent to the stands');
        else if (e.kind === 'penalty') text = 'CONTROVERSY: a penalty to ' + team.name + ', and the defenders are furious';
        else if (e.kind === 'invader') text = 'A supporter is on the pitch: play is held up';
      }
      else if (e.type === 'restart' && (e.kind === 'corner' || e.kind === 'penalty')) text = (e.kind === 'corner' ? 'Corner' : 'PENALTY') + ' to ' + team.name;
      else if (e.type === 'sub') text = 'Substitution, ' + team.name + ': ' + who(e.on) + ' on for ' + who(e.off);
      else if (e.type === 'injury') text = 'Injury: ' + who(e.player) + ' (' + team.name + ') with ' + e.name + ', out for ' + (e.matches === 1 ? 'one match' : e.matches + ' matches');
      else if (e.type === 'tactic') { text = e.alert ? e.alert.text : team.name + (e.direction === 'attack' ? ' have changed approach: more attacking' : ' have changed approach: more cautious'); if (e.alert && team.id !== (world.league || {}).userId) { showTacticAlert(e.alert); world.running = false; world.skipTo = null; } }
      else if (e.type === 'keeperSwap') text = team.name + ' goalkeeper change: ' + who(e.on) + ' in goal' + (e.emergency ? ' (an outfield player)' : '');
      if (reveal && e.type === 'goal') {
        world.highlightUntil = world.vt + 4.5;
        world.goalFx = { born: world.vt, x: team.attackDir === 1 ? L : 0, y: W / 2, who: who(e.player) + ' (' + team.name + ')', score: m.home.name + ' ' + m.score[m.home.id] + ' - ' + m.score[m.away.id] + ' ' + m.away.name };
        say(call('goal', [() => 'GOAL! ' + who(e.player) + ' finishes it for ' + team.name + '!', () => who(e.player) + ' scores! ' + team.name + ' have their breakthrough!', () => 'It is in! ' + who(e.player) + ' makes no mistake!', () => team.name + ' strike through ' + who(e.player) + '!']), 'goal', 4.5);
      } else if (reveal && e.type === 'shot') {
        world.highlightUntil = world.vt + 3;
        const shooter = who(e.player), big = (e.xg || 0) >= .28;
        if (e.outcome === 'goal') say(call('shotOn', [() => shooter + ' shoots!', () => 'A strike from ' + shooter + '!', 'He lets fly!']), 'hot', 2.4);
        else if (e.outcome === 'saved') say(call(big ? 'bigSave' : 'save', [() => (big ? 'What a save! ' : '') + 'The goalkeeper denies ' + shooter + '!', () => shooter + ' shoots — strong hands from the keeper!', () => 'Saved! ' + shooter + ' cannot find a way through.']), 'hot', 2.8);
        else if (e.outcome === 'blocked') say(call('block', [() => shooter + ' pulls the trigger — blocked!', 'A defender throws himself in the way!', 'The shot never gets through the crowd!']), 'hot', 2.6);
        else say(call(big ? 'bigMiss' : 'miss', [() => shooter + (big ? ' has to score — but puts it wide!' : ' shoots just wide!'), 'That flashes past the post!', () => shooter + ' cannot quite find the corner.']), 'hot', 2.7);
      } else if (reveal && e.type === 'tackle') {
        if (e.ok && e.x != null && (e.x < L * .22 || e.x > L * .78)) world.highlightUntil = Math.max(world.highlightUntil, world.vt + 1.8);
        say(e.ok ? call('wonTackle', [() => 'Superb challenge! ' + who(e.player) + ' wins it cleanly.', () => who(e.player) + ' times the tackle perfectly.', () => 'Brilliant defending from ' + who(e.player) + '.', () => who(e.player) + ' steps in and takes it.']) : call('lostTackle', [() => who(e.player) + ' dives in but cannot win it.', () => 'The attacker escapes ' + who(e.player) + '.', () => who(e.player) + ' mistimes the challenge.']), 'tackle', 2.2);
      } else if (reveal && e.type === 'restart' && e.kind === 'penalty') say(call('penalty', [() => 'PENALTY TO ' + team.name + '!', 'The referee points to the spot!', () => team.name + ' have a penalty!']), 'hot', 3.2);
      else if (reveal && e.type === 'restart' && e.kind === 'corner') say(call('corner', [() => team.name + ' force a corner.', () => 'Corner — another chance for ' + team.name + ' to load the box.', 'The pressure brings a corner.']), 'hot', 2.2);
      else if (reveal && e.type === 'foul' && e.card === 'red') say(call('red', [() => 'RED CARD! ' + who(e.player) + ' is sent off!', () => who(e.player) + ' is dismissed — ' + team.name + ' are down to ten!']), 'hot', 4);
      else if (reveal && e.type === 'foul' && e.card === 'yellow') say(call('yellow', [() => who(e.player) + ' goes into the book.', () => 'Yellow card for ' + who(e.player) + '.', () => who(e.player) + ' will have to be careful now.']), '', 2.2);
      else if (reveal && e.type === 'drama') {
        world.highlightUntil = Math.max(world.highlightUntil, world.vt + 4);
        if (e.kind === 'scuffle') say('Trouble! ' + who(e.player) + ' goes in late and both sides come running in. The referee has a lot to deal with.', 'hot', 5);
        else if (e.kind === 'managers') say('Chaos on the touchline: the benches are on their feet and the fourth official is between the two managers.', 'hot', 5);
        else if (e.kind === 'penalty') say('The referee points to the spot, and the protests are furious. That one will be talked about.', 'hot', 5);
        else if (e.kind === 'invader') say('A supporter has run onto the pitch and the stewards are chasing him across the penalty area.', 'hot', 4);
      }
      else if (reveal && e.type === 'offside') say(call('offside', [() => who(e.player) + ' went too early — offside.', 'The flag is up. The run came a fraction too soon.', () => who(e.player) + ' strays beyond the line.', 'A promising move ends with the offside flag.']), '', 2.1);
      if (!text) continue;
      const div = document.createElement('div');
      div.innerHTML = '<b>' + FM.formatClock(e.t) + '</b> ' + esc(text);
      feed.prepend(div);
    }
    liveCommentary(m);
    const playing = world.running && m.phase !== 'halftime' && m.phase !== 'fulltime';
    el('playBtn').textContent = world.skipTo ? 'Stop skipping' : m.phase === 'halftime' ? 'Start second half' : m.phase === 'fulltime' ? 'Full time' : world.running ? 'Pause' : 'Play';
    el('skipBtn').disabled = el('simEndBtn').disabled = !!world.skipTo;
    el('highlightBtn').classList.toggle('on', world.highlightsOnly);
    el('highlightBtn').setAttribute('aria-pressed', String(world.highlightsOnly));
    document.querySelectorAll('[data-speed]').forEach((x) => { x.disabled = world.highlightsOnly; });
    el('playBtn').classList.toggle('on', playing);
    { const pz = el('pitchPause'); if (pz) { const running = (playing || !!world.skipTo || (world.highlightsOnly && world.running)) && m.phase !== 'fulltime' && m.phase !== 'halftime'; pz.hidden = !running; pz.textContent = world.skipTo ? 'Stop skipping' : 'Pause'; } }
    { const pp = el('pitchPlay'); if (pp) { pp.hidden = playing || m.phase === 'fulltime' || !!m.injuryPause || !!world.skipTo; pp.textContent = m.phase === 'halftime' ? 'Start second half' : (m.clock > 0 ? 'Play on' : 'Kick off'); } }
    const ip = m.injuryPause;
    el('injuryBox').hidden = !ip;
    if (ip) {
      world.running = false; el('injuryText').textContent = ip.player.name + ' (number ' + ip.player.number + ') is injured. Choose a substitute from the bench below, or play on with ten men.';
      // take the manager straight to the squad page under the pitch, with the injured man marked and picked, so the next click on the bench is the substitution
      if (world.injuryFocus !== ip.player) { world.injuryFocus = ip.player; world.tab = 'squad'; world.selBench = null; world.subArmed = ip.player; try { renderTactics(); } catch (e) { /* the page will draw on its next pass */ } const t = document.getElementById('tactics'); if (t && t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    } else world.injuryFocus = null;
    const done = m.phase === 'fulltime';
    // a cup match that is level goes straight to the penalties: the shootout screen opens by itself, and the way on is shown only once it has been played
    const fxC = world.fixture, level = !!(done && fxC && fxC.cup && m.score[home.id] === m.score[away.id]);
    if (m.shootout && m.shootout.finished && fxC) noteShootout(fxC, m);
    const needShootout = level && !(fxC.shootout);
    if (needShootout && !m.shootout && !document.getElementById('cupShootoutOverlay')) { world.running = false; cupPenaltyShootout(fxC, m); }
    el('finishBox').hidden = !done || needShootout;
    if (done && !needShootout) el('finishText').textContent = 'Full time: ' + home.name + ' ' + m.score[home.id] + '-' + m.score[away.id] + ' ' + away.name + '.' + (fxC && fxC.shootout ? ' ' + (FM.teamById(world.league, fxC.shootout.winnerId) || {}).name + ' won ' + Math.max(fxC.shootout.home, fxC.shootout.away) + '–' + Math.min(fxC.shootout.home, fxC.shootout.away) + ' on penalties.' : '');
  }

  // the game also saves itself: once a minute, whenever it is not in the middle of a match
  setInterval(() => { try { if (world.league && !DEMO_MODE && !(world.match && world.match.phase !== 'fulltime') && !document.hidden) FM.saveLeagueRaw(world.league); } catch (e) { /* the next one tries again */ } }, 60000);   // this device only: the account copy is sent less often (see FM.cloudSaveSoon)
  // the Save button: saves the game now (this device and the account) and says so
  el('saveBtn').addEventListener('click', async () => {
    const b = el('saveBtn'); if (!world.league || b.disabled) return;
    b.disabled = true; b.classList.remove('ok', 'warn'); b.textContent = 'Saving...';
    let res = 'failed';
    try { res = await FM.saveNow(world.league); } catch (e) { res = 'failed'; }
    b.textContent = res === 'saved' ? 'Saved \u2713' : res === 'account' ? 'Saved to your account \u2713' : res === 'device' ? 'Saved on this device only' : 'Could not save';
    if (res === 'failed' && FM.lastSaveError) b.title = FM.lastSaveError; else b.title = '';
    if (res === 'failed' && FM.lastSaveError) { try { const n = document.createElement('div'); n.className = 'banner warn'; n.setAttribute('role', 'alert'); n.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:100002;max-width:min(520px,92vw);padding:10px 16px;background:#3a1f1c;color:#ffd9d2;border:1px solid #a8473b'; n.textContent = FM.lastSaveError; document.body.appendChild(n); setTimeout(() => n.remove(), 9000); } catch (e) { /* the button says it */ } }
    b.classList.add(res === 'saved' || res === 'account' ? 'ok' : 'warn');
    b.setAttribute('role', 'status');
    setTimeout(() => { b.disabled = false; b.classList.remove('ok', 'warn'); b.textContent = 'Save'; }, res === 'saved' ? 2500 : 5000);
  });
  // A saved game can be given a name; it is kept in the save and is what the account's project list shows.
  if (el('nameBtn')) el('nameBtn').addEventListener('click', async () => {
    if (!world.league) return;
    const cur = world.league.saveName || '', v = window.prompt('Name this saved game (leave it empty for the club name):', cur);
    if (v == null) return;
    const name = v.trim().slice(0, 60); if (name === cur) return;
    if (name) world.league.saveName = name; else delete world.league.saveName;
    const b = el('saveBtn'); if (b && !b.disabled) b.click(); else { try { await FM.saveNow(world.league); } catch (e) { /* the next save writes it */ } }
  });
  { const st = el('statsToggle'); if (st) st.addEventListener('click', () => { const on = document.body.classList.toggle('show-stats'); st.setAttribute('aria-expanded', String(on)); st.textContent = on ? 'Hide stats and events' : 'Match stats and events'; }); }
  el('pitchPlay').addEventListener('click', () => el('playBtn').click());
  el('pitchPause').addEventListener('click', () => el('playBtn').click());
  if (el('viewMode')) el('viewMode').addEventListener('change', () => { world.viewMode = el('viewMode').value; try { localStorage.setItem('lm_football_view', world.viewMode); } catch (e) { /* a convenience only */ } applyViewMode(); });
  // Show jobs: what each player is doing, written above his head in the 3D views.
  { const jb = el('jobsBtn'); if (jb) {
    const on = () => { try { return localStorage.getItem('lm_football_jobs') === '1'; } catch (e) { return false; } };
    const apply = (v) => { if (FM.view3d) FM.view3d.showJobs = v; jb.setAttribute('aria-pressed', v ? 'true' : 'false'); jb.textContent = v ? 'Hide jobs' : 'Show jobs'; };
    apply(on()); jb.addEventListener('click', () => { const v = !(FM.view3d && FM.view3d.showJobs); try { localStorage.setItem('lm_football_jobs', v ? '1' : '0'); } catch (e) { /* a convenience only */ } apply(v); });
  } }
  applyViewMode();
  el('playBtn').addEventListener('click', () => {
    const m = world.match;
    if (world.skipTo) { world.skipTo = null; world.running = false; return; } // stop skipping
    if (!m || m.injuryPause) return;
    if (m.phase === 'halftime') { FM.startSecondHalf(m); world.running = true; return; }
    if (m.phase === 'fulltime') return;
    world.running = !world.running;
  });
  document.querySelectorAll('[data-speed]').forEach((b) => b.addEventListener('click', () => {
    world.speed = parseFloat(b.dataset.speed);
    document.querySelectorAll('[data-speed]').forEach((x) => x.classList.toggle('on', x === b));
  }));
  el('highlightBtn').addEventListener('click', () => {
    const m = world.match;
    if (!m || m.phase === 'fulltime') return;
    world.highlightsOnly = !world.highlightsOnly;
    hlCancel();
    world.highlightUntil = world.vt; world.highlightSearching = false; world.highlightRevealFrom = m.events.length;
    world.running = true;
    say(world.highlightsOnly ? 'Highlights on: goals, missed penalties and the clearest chances.' : 'Full match view restored.', '', 2.2);
  });
  el('skipBtn').addEventListener('click', () => {
    const m = world.match;
    if (!m || world.skipTo || m.phase === 'fulltime') return;
    if (m.phase === 'halftime') FM.startSecondHalf(m);
    world.running = false;
    world.skipTo = 'break';
  });
  el('simEndBtn').addEventListener('click', () => {
    const m = world.match;
    if (!m || m.injuryPause || world.skipTo || m.phase === 'fulltime') return;
    world.running = false;
    world.skipTo = 'end';
  });


  // In a derby the press asks about the derby. The Iron Derby has its own questions (1997, the fans, the tempers); the lesser rivalries are
  // asked about the fixture's name and story. After the match, what happened in it is asked about too: a red card, a row on the touchline.
  function derbyInterview(kind, fx, result) {
    const lg = world.league, me = userTeam(), home = FM.teamById(lg, fx.homeId), away = FM.teamById(lg, fx.awayId), opp = home.id === me.id ? away : home;
    const d = FM.derbyBetween ? FM.derbyBetween(me.name, opp.name) : null;
    if (!d) return null;
    const iron = d.key === 'iron', sum = fx.summary || {}, reds = sum.reds || [], drama = sum.drama || [];
    if (kind === 'pre') {
      if (iron) return {
        questions: [
          'This is the Iron Derby, in your first game in charge, and all of Ashford has been waiting for it. How do you handle that?',
          'Some in Ashford have never forgiven Northfield for 1997, or for what happened with James Whitlock. Do you share that, or is it just another game?',
          'Derbies bring tempers: cards, rows on the touchline. How do you keep your players, and yourself, under control?',
        ],
        answers: [
          ['It means everything to the town, and I understand that. My job is to turn it into focus rather than nerves.', 'I will not pretend it is just another game. I will make sure the players are ready for what the Foundry will be like.', 'The supporters have waited a long time for this. We owe them a performance first and a result second.', 'I have been told what this match is. Now I want the players to enjoy the occasion and do their jobs.', 'It is a big game. It is also three points, and I will treat it that way in the dressing room.'],
          ['I understand where the feeling comes from. I want it in the stands, and I want the players clear-headed on the pitch.', 'I was not here for 1997. What I owe the club is a team that plays the game properly and wins it.', 'The history is real and I respect it. But the way to answer it is by winning on Saturday.', 'It is not just another game, and I will not insult the supporters by saying it is.', 'What happened before I arrived is for the people who lived it. My concern is the next ninety minutes.'],
          ['I have asked the players to be hard and fair. Win your challenges, and keep your heads.', 'Discipline wins derbies. I will tell them that again before kick-off.', 'Passion is welcome. Losing our heads is not, and I will make sure they know the difference.', 'I will not tell them to hold back: they are in a derby. I will tell them to stay in control.', 'I will keep myself in check too. I want to be on the touchline at the end.'],
        ],
      };
      return {
        questions: [
          `${d.name}: what does a game against ${opp.name} mean to your supporters?`,
          `${d.line} Does that history matter to you?`,
          'How do you stop the occasion getting to your players?',
        ],
        answers: [
          ['It means a great deal to them, and I want to give them something to be proud of.', 'The supporters have been talking about it all week. We are ready.', `${opp.name} are the game our people look for first. I understand that.`, 'It is a big one. We want it as much as they do.', 'The fans make a game like this, and I want the team to be worthy of them.'],
          ['It matters to the people at this club, so it matters to me.', 'The history is real, but it will not kick a ball on Saturday. That is up to us.', 'I know the story. I want to write the next chapter.', 'I respect it, and then I get on with the football.', 'It is a part of why we love the game, and I do not want to ignore it.'],
          ['By keeping the routine simple: the same preparation as any other game.', 'I will remind them that they are good enough, and that the occasion is a reason to play, not to worry.', 'Experience helps, and we have good senior players in the dressing room.', 'We talk about it openly. Nobody pretends it is not a derby.', 'We keep our shape, our discipline and our heads. That is the plan.'],
        ],
      };
    }
    // after the match
    const R = result === 'W' ? 'W' : result === 'L' ? 'L' : 'D';
    const incident = reds.length || drama.length;
    const q2 = incident
      ? (reds.length ? `There ${reds.length === 1 ? 'was a sending-off' : 'were ' + reds.length + ' sendings-off'}${drama.some((x) => x.kind === 'managers') ? ' and a row on the touchline' : ''}. What did you make of the match?` : 'There was a row on the touchline. What did you make of the match?')
      : 'It was a hard match without much trouble. Was it as demanding as you expected?';
    const first = iron
      ? { W: 'You have beaten Northfield in the Iron Derby. What do you say to the supporters?', L: 'You have lost the Iron Derby. What do you say to the supporters?', D: 'The Iron Derby ends level. What do you say to the supporters?' }[R]
      : { W: `You have won ${d.name}. What do you say to the supporters?`, L: `You have lost ${d.name}. What do you say to the supporters?`, D: `${d.name} ends level. What do you say to the supporters?` }[R];
    const third = iron ? 'The return at Millbank is in a few weeks. What does this result mean for it?' : `What does this result mean for the rest of the season?`;
    const a1 = {
      W: ['We have given them something to enjoy tonight. Now we keep our feet on the ground.', 'I am very proud of them. This is a result the whole town will remember.', 'It is one of the best afternoons I will have in this job. Tomorrow we get back to work.', 'The supporters were magnificent. They carried us through the difficult parts.', 'It is only three points on paper. I know what it means to them, and I am glad we got it.'],
      L: ['I am sorry. They deserved better and so do the players. We will answer it.', 'It hurts, and I will not hide from that. We take the lesson and go again.', 'I know what that result means to the town. I take the responsibility.', 'It is a difficult night. The supporters stayed with us, and we owe them a response.', 'We were not good enough on the day, and that is the end of it. The next game is the one that matters now.'],
      D: ['A point is not what anyone wanted in a derby, and we will say so. But it is not nothing.', 'We came to win and we did not. The supporters have every right to be frustrated.', 'There was not much between the teams. We move on.', 'I understand if it feels flat. We had chances, and so did they.', 'It is a fair result and an incomplete one. We go again.'],
    }[R];
    const a2 = incident
      ? ['The occasion got to a few people. That happens in derbies, and I will deal with it with the players.', 'I do not like seeing it, and I will speak to my players. The referee did what he felt he had to.', 'It was a derby. It was hot, and it boiled over a couple of times. I will not add to it.', 'I will watch it again before saying more. The emotion on the pitch was real on both sides.', 'We have to be better than that, and I include myself. A manager should set the tone.']
      : ['It was demanding and honest, and both teams stayed within themselves. That is to the credit of the players.', 'Harder than anyone watching would think. It was a tight game and nothing was given.', 'Yes. Every challenge was a contest, and the players handled it well.', 'It was a derby without the drama, which was a surprise. But the intensity was there.', 'Both sets of supporters got what they came for in terms of effort.'];
    const a3 = {
      W: ['It does a lot for belief. We go to Millbank knowing we can beat them there.', 'It lifts us, and we will use it. But Northfield will come to us for revenge.', 'Everyone will tell us what it means. I want to see it again at their place first.', 'It gives us a lead in the story. They will want it back.', 'It means we have got the first word. The second meeting is another game.'],
      L: ['It means we go to Millbank with something to prove, and I want the players to feel that.', 'It is not the end of anything. There are thirteen more games and a second derby.', 'We pay attention to what they did well, and then we answer it at their place.', 'It makes the return more important, and the players know it.', 'It means we have work to do. We do it quietly.'],
      D: ['It leaves everything for Millbank. That is fine by me.', 'The second meeting will decide who has the better of it. We have to be ready.', 'Neither of us has the advantage. That will change in a few weeks.', 'It keeps it open. We go there believing we can win.', 'A point here and a good game there would be the whole story.'],
    }[R];
    return { questions: [first, q2, third], answers: [a1, a2, a3] };
  }

  // The ready-made answers belong to the question they answer, and the ones after a match depend on the result.
  // The ready-made answers change from game to game: the ones that fit this game's own situation (the favourites or the underdogs, a heavy win
  // or a narrow defeat, a clean sheet) come first, and the rest are taken in a different order each round, so the same few lines do not
  // come up every week.
  function interviewAnswers(kind, fx, result) {
    const sets = interviewAnswersBase(kind, fx, result).map((a) => a.slice());
    const lg = world.league, me = userTeam(), home = FM.teamById(lg, fx.homeId), away = FM.teamById(lg, fx.awayId), opp = home.id === me.id ? away : home;
    const round = (fx.round || 0) + 3;
    const extra = [[], [], []];
    if (kind === 'pre') {
      const gap = (me.strength || 0) - (opp.strength || 0), atHome = home.id === me.id;
      if (gap <= -0.3) { extra[0].push(`${opp.name} will have the ball and the pressure, so we sit in, stay compact and look to hurt them on the break.`); extra[1].push('Staying in the game and being ruthless with the few chances we get.'); extra[2].push('Nobody expects anything from us. Go and enjoy proving them wrong.'); }
      else if (gap >= 0.3) { extra[0].push(`${opp.name} will sit deep and hope to counter, so we will need to be patient and not force it.`); extra[1].push('Being patient against a team that will defend deep, and not forcing it.'); extra[2].push('Do not wait for it to happen. Set the pace and make the quality count.'); }
      else { extra[0].push(`There is very little between us, so I expect them to set up much as we do. The details will decide it.`); }
      if (!atHome) extra[2].push('Silence their crowd early: a good start away from home changes the whole afternoon.'); else extra[2].push('Our supporters will lift us, so give them something to shout about from the first minute.');
    } else {
      const gf = fx.played ? (me.id === fx.homeId ? fx.hg : fx.ag) : (world.match ? world.match.score[me.id] : 0), ga = fx.played ? (me.id === fx.homeId ? fx.ag : fx.hg) : (world.match ? world.match.score[opp.id] : 0);
      if (result === 'W' && gf - ga >= 3) { extra[0].push(`That was as good as we have played. ${gf - ga} goals clear is a statement.`); extra[1].push('We were ahead early enough that they had to come at us, and we punished it.'); }
      if (result === 'W' && ga === 0) extra[1].push('At the back: we gave them nothing, and that is where it started.');
      if (result === 'W' && gf - ga === 1) extra[0].push('It was close and it could have gone either way, so I am pleased we held on.');
      if (result === 'L' && ga - gf >= 3) { extra[0].push('Nothing to say that makes it better. That was well below the standard I ask for.'); extra[2].push('Honesty. We look at it properly and we do not hide from it.'); }
      if (result === 'L' && ga - gf === 1) extra[1].push('One goal. A single moment, and we will look at exactly what it was.');
      if (result === 'D' && gf === 0) extra[0].push('We kept them out, but we did not threaten enough. That is the part we have to put right.');
      if (result === 'D' && gf > 0) extra[1].push('We scored, they scored, and we both had moments to take it. Neither side was brave enough at the end.');
    }
    return sets.map((arr, i) => {
      const rest = arr.slice(), k = rest.length ? (round + i * 2) % rest.length : 0;
      const rotated = rest.slice(k).concat(rest.slice(0, k));
      return extra[i].concat(rotated);
    });
  }
  function interviewAnswersBase(kind, fx, result) {
    { const dk = derbyInterview(kind, fx, result); if (dk) return dk.answers; }
    const lg = world.league, me = userTeam(), home = FM.teamById(lg, fx.homeId), away = FM.teamById(lg, fx.awayId), opp = home.id === me.id ? away : home;
    if (kind === 'pre') return [
      [
        `A hard game. ${opp.name} are well organised and they will make it difficult for us.`,
        `They are dangerous when they break, so we have to look after the ball and be careful when we lose it.`,
        `I expect them to sit deep and test our patience, so we will need to be sharp with the ball.`,
        `A tight game. They are set up to be hard to break down, and they have good players.`,
        `I expect them to press high and try to hurry us, so the first pass out of defence matters.`,
      ],
      [
        `Keeping our shape and being patient until the chances come.`,
        `Winning the ball back quickly and attacking before they can reset.`,
        `Controlling the middle of the pitch, because that is where the game will be decided.`,
        `Not giving them easy chances. Our defensive discipline comes first.`,
        `Getting the ball to our best players in space, and trusting them.`,
      ],
      [
        `Trust the work we have done, and enjoy the game.`,
        `Be brave on the ball and work for each other when we do not have it.`,
        `Stay calm, stick to the plan and take the chances we create.`,
        `Start with intensity from the first minute. We cannot wait for the game to come to us.`,
        `Nothing complicated: do your jobs, and the rest will follow.`,
      ],
    ];
    const R = result === 'W' ? 'W' : result === 'L' ? 'L' : 'D';
    const performance = {
      W: [`I am very pleased. The players carried out the plan well.`, `We deserved it, though there are things we can still do better.`, `A good performance, and the result reflects it.`, `It was not perfect, but the attitude and the effort were excellent.`, `Pleased with the result. We were a little fortunate at times, and I will say so to the players.`],
      L: [`Disappointed. We did not do enough, and the result is deserved.`, `There were some good moments, but we did not take our chances.`, `We were not good enough today, and I take responsibility for that.`, `The effort was there, but the details let us down.`, `It is a harsh result on the performance, but we have to take it.`],
      D: [`A fair result. Both sides had chances.`, `We wanted more, but it is a point we can build on.`, `Frustrating. We created enough to win it.`, `A solid performance, but we lacked the final touch.`, `We can be happy enough with a point, given how the match went.`],
    }[R];
    const decided = {
      W: [`In the key moments in both boxes. We were clean at the back and clinical at the other end.`, `In midfield: we won enough of the ball there to control the game.`, `In the first half, when we set the tone and made it difficult for them.`, `A moment of quality from us made the difference.`, `We stayed in the game and were sharper when it mattered.`],
      L: [`In the key moments in both boxes. They took theirs and we did not take ours.`, `In midfield: they won too much of the ball there.`, `Early on. We were slow to settle and we let them get a grip on the game.`, `One mistake at the wrong moment made the difference.`, `Over the whole game they were just that bit sharper.`],
      D: [`In the key moments in both boxes. Neither side took enough of theirs.`, `Nowhere, really. Midfield was very even and nobody could break the other down.`, `It was settled by who made the fewest mistakes, and that was neither of us.`, `A moment of quality, or a mistake, could have decided it and neither came.`, `Both teams had spells on top, and the draw reflects that.`],
    }[R];
    const next = {
      W: [`The belief that we can do it again. We keep the standards we set today.`, `Enjoy it tonight, and then back to work. The next one is a new game.`, `We build on what worked, and we do not get ahead of ourselves.`, `The same intensity. A win does not count for anything in the next match.`, `That we are a good side when we play as a group.`],
      L: [`The anger, and then the response. We learn from it quickly.`, `Look at what went wrong honestly, fix it on the training pitch and move on.`, `That one result does not define us. We back ourselves and go again.`, `The details. We were close, and the details are what we can change.`, `That we are better than that, and we have to show it next time.`],
      D: [`The things we did well, and we fix the final touch.`, `A point is a point. We take the positives and we go again.`, `That we are hard to beat, and now we need to be sharper in the final third.`, `More of the same, with the courage to go and win it.`, `We stay together and keep the standard high.`],
    }[R];
    return [performance, decided, next];
  }
  // Which of several wordings to use: it depends on the club, the season and the round, so each game's press conference reads differently.
  function variant(arr, fx, qi, salt) {
    const lg = world.league, h = FM.hashString([lg.seed, lg.runSeed || 0, lg.season || 1, fx.round || 0, qi, salt].join(':'));
    return arr[h % arr.length];
  }
  function interviewQuestions(kind, fx, result) {
    { const dk = derbyInterview(kind, fx, result); if (dk) return dk.questions; }
    const lg = world.league, me = userTeam(), home = FM.teamById(lg, fx.homeId), away = FM.teamById(lg, fx.awayId), opp = home.id === me.id ? away : home;
    if (kind === 'pre') return [
      variant([`What do you expect from ${opp.name} today?`, `How do you see ${opp.name} setting up against you?`, `What sort of game is this going to be against ${opp.name}?`, `${opp.name} are next. What are the dangers?`], fx, 0, 'q'),
      variant([`What will matter most in your game plan?`, `Where do you think this game will be won?`, `What are you asking of the team tactically?`, `What is the key to getting a result today?`], fx, 1, 'q'),
      variant([`What is your message to the players before kick-off?`, `What have you told the players in the dressing room?`, `How are you getting the team ready mentally?`, `Any final words for the players?`], fx, 2, 'q')
    ];
    const lead = result === 'W' ? 'After that win' : result === 'L' ? 'After that defeat' : 'After that draw';
    return [
      variant([`${lead}, how do you assess the performance?`, `${lead}, what did you make of the team's display?`, `What is your reaction to the result?`, `${lead}: pleased, or are there things you were unhappy with?`], fx, 0, 'q'),
      variant(['Where was the match decided?', 'What made the difference in the end?', 'When did you feel the game turned?', 'What was the key moment or phase?'], fx, 1, 'q'),
      variant(['What do you want the players to take into the next game?', 'How do you move on from this one?', 'What happens in training this week?', 'What is the focus now?'], fx, 2, 'q')
    ];
  }
  function interviewMoodChoices(kind, fx, result, questionIndex, standard) {
    const lg = world.league, me = userTeam(), home = FM.teamById(lg, fx.homeId), away = FM.teamById(lg, fx.awayId), opp = home.id === me.id ? away : home;
    let confident, provocative;
    if (kind === 'pre') {
      const confidentSet = [
        [`They will set up to frustrate us, but we have the quality to break them down.`, `Whatever shape ${opp.name} play, we have players who can hurt them.`, `They will make it hard, and we will be better than whatever they try.`],
        ['We will take control early and make them react to us.', 'We set the tempo and they follow, that is the plan.', 'We go out to dominate the ball and the game.'],
        ['Be brave, impose yourselves and give them a match they will remember.', 'Go and play like you know you can, and the rest takes care of itself.', 'Believe in each other and take the game to them.']
      ];
      const provocativeSet = [
        [`${opp.name} will sit deep and hope for a mistake. It is the only plan they have.`, `They will park the bus and call it tactics. We will pick it apart.`, `They have one idea, kick it long and hope. We have seen it already.`],
        ['Their plan is predictable. We know exactly where they are vulnerable.', 'They will try to wind us up. It will not work, and it will cost them.', 'We have studied them. There are weaknesses we will go straight for.'],
        ['Go after them from the first whistle. They will not enjoy it.', 'Make them uncomfortable from the first tackle. They are not used to it.', 'Remind them whose ground this is, and whose game.']
      ];
      confident = variant(confidentSet[questionIndex], fx, questionIndex, 'c'); provocative = variant(provocativeSet[questionIndex], fx, questionIndex, 'p');
    } else {
      const R = result === 'W' ? 'W' : result === 'L' ? 'L' : 'D';
      const confidentSet = {
        W: [['We were the better side and earned every bit of that win.', 'That was a complete performance and nobody can argue with the result.', 'We played the way we want to play, and it showed on the scoreboard.'],
          ['Our quality decided it when the pressure was highest.', 'When it mattered we were sharper than them, and that is what wins matches.', 'We were calmer in the big moments, and that was the difference.'],
          ['This is the standard now. We expect to keep winning.', 'We have shown what we can do, and now we expect it every week.', 'No one gets carried away, but we know we belong at this level.']],
        L: [['The result hurts, but this side is much better than it showed.', 'That is not who we are, and the next few weeks will prove it.', 'I saw plenty to be positive about, whatever the score says.'],
          ['Small margins decided it; the plan itself was right.', 'We were in it until a couple of moments, and the plan was sound.', 'On another day the same performance wins it.'],
          ['We will respond. I have complete faith in this group.', 'This group has the character to bounce back, and I back them.', 'We go again, and I am confident of the reaction.']],
        D: [['We were closer to winning it and should take confidence from that.', 'On the balance of play we should have taken all three.', 'We created enough to win, and that is what I will build on.'],
          ['We controlled the important parts but lacked the final touch.', 'The pattern was right. We just needed the last pass or the finish.', 'Everything but the goal, which tells me we are close.'],
          ['Keep playing like that and the wins will come.', 'Do that again and we will be celebrating next week.', 'The performance was there, so the results will follow.']]
      }[R];
      const provocativeSet = {
        W: [[`The score flattered ${opp.name}; they could not live with us.`, `${opp.name} were second best all afternoon and they know it.`, `${opp.name} were never in it. It could have been more.`],
          ['They spent the match chasing us and hoping for mistakes.', 'They had no answer to us, and no plan B either.', 'They hoped we would slip. We did not, and they ran out of ideas.'],
          ['Anyone doubting this team should start paying attention.', 'The critics can find something else to talk about now.', 'People wrote us off, and they were wrong.']],
        L: [[`${opp.name} can celebrate, but they were not the better team.`, `${opp.name} got the points, but I did not see a better side out there.`, `They will say they deserved it. They did not.`],
          ['The officials got the biggest decision wrong. Everyone saw it.', 'One decision changed the match, and it should not have gone the way it did.', 'I will keep my opinion on the referee to myself, but you all saw it.'],
          ['Some players should be worried about keeping their shirts.', 'There are players who need to look hard at themselves this week.', 'Standards slipped, and some people will pay for it.']],
        D: [[`${opp.name} came for a draw and played like it.`, `They defended as if a point was a victory. It says everything.`, `${opp.name} had no ambition and were happy to hang on.`],
          ['Their time-wasting killed the match, and the referee allowed it.', 'The game was constantly broken up, and it was allowed to be.', 'They slowed everything down and nobody stopped them.'],
          ['A few players were too comfortable today. That changes now.', 'Some of them thought it would be easy. They know better now.', 'Comfort is the enemy. Some players will be reminded this week.']]
      }[R];
      confident = variant(confidentSet[questionIndex], fx, questionIndex, 'c'); provocative = variant(provocativeSet[questionIndex], fx, questionIndex, 'p');
    }
    const reaction = (mood) => {
      if (mood === 'measured') return 1;
      if (kind === 'pre') return mood === 'confident' ? 1 : -2;
      if (mood === 'confident') return result === 'W' ? 2 : result === 'D' ? 0 : -2;
      return result === 'W' ? 3 : result === 'D' ? -2 : -4;
    };
    // six tones to answer in; four are offered (the measured one always is), and which other three changes from game to game
    const all = { measured: { text: standard, mood: 'measured', reaction: reaction('measured') }, confident: { text: confident, mood: 'confident', reaction: reaction('confident') }, provocative: { text: provocative, mood: 'provocative', reaction: reaction('provocative') } };
    const res = result === 'W' ? 'W' : result === 'L' ? 'L' : 'D', h0 = FM.hashString([lg.seed, lg.runSeed || 0, lg.season || 1, fx.round || 0, questionIndex, 'tones'].join(':'));
    ['humble', 'honest', 'humorous'].forEach((m) => { const t = FM.extraAnswer ? FM.extraAnswer(kind, res, questionIndex, m, opp.name, (h0 >>> (m.length % 5)) % 3) : null; if (t) all[m] = { text: t, mood: m, reaction: FM.interviewReaction(kind, m, res) }; });
    const others = Object.keys(all).filter((m) => m !== 'measured'), chosen = [];
    let h = h0;
    while (chosen.length < 3 && others.length) { const i = h % others.length; chosen.push(others.splice(i, 1)[0]); h = Math.floor(h / 7) + 13; }
    const order = ['measured'].concat(chosen).sort((a, b) => FM.INTERVIEW_MOODS.indexOf(a) - FM.INTERVIEW_MOODS.indexOf(b));
    return order.map((m) => all[m]);
  }
  function runInterview(kind, fx, result, done) {
    const room = el('interviewRoom'), body = el('pressRoomBody'), questions = interviewQuestions(kind, fx, result);
    // Press conferences are read at a glance: three distinct choices, each no
    // longer than one short sentence, even for the bespoke derby interviews.
    const concise = (answer) => {
      const text = String(answer || '').trim(), sentence = (text.match(/^.*?[.!?](?:\s|$)/) || [text])[0].trim();
      if (sentence.length <= 86) return sentence;
      const cut = sentence.slice(0, 83).replace(/\s+\S*$/, '');
      return (cut || sentence.slice(0, 83)).replace(/[,.!?;:]$/, '') + '…';
    };
    const answerSets = interviewAnswers(kind, fx, result).map((answers, i) => interviewMoodChoices(kind, fx, result, i, concise(answers[0])));
    const lg = world.league, key = kind + ':' + fx.round;
    lg.interviews = lg.interviews || [];
    if (lg.interviews.some((x) => x.key === key)) { done(); return; }
    const record = { key, kind, round: fx.round, day: lg.day, result: result || null, answers: [] };
    let index = 0;
    const close = (publish) => {
      room.hidden = true;
      if (publish) {
        record.opinionBefore = Number.isFinite(lg.publicOpinion) ? lg.publicOpinion : 50;
        const shift = record.answers.reduce((sum, answer) => sum + (Number(answer.reaction) || 0), 0);
        lg.publicOpinion = Math.max(0, Math.min(100, record.opinionBefore + shift));
        record.opinionAfter = lg.publicOpinion;
        lg.interviews.push(record); if (FM.publishInterview) FM.publishInterview(lg, record, fx); FM.saveLeague(lg);
      }
      done();
    };
    const draw = () => {
      el('pressRoomKicker').textContent = kind === 'pre' ? 'Before the match' : 'After the match';
      el('pressRoomTitle').textContent = kind === 'pre' ? 'Pre-match press conference' : 'Post-match press conference';
      const answers = answerSets[index] || [];
      body.innerHTML = `<div class="press-progress">${questions.map((_, i) => `<i class="${i <= index ? 'on' : ''}"></i>`).join('')}</div><p class="press-question">${esc(questions[index])}</p><div class="press-answers">${answers.map((a, i) => `<button class="press-answer" data-answer="${i}"><small class="press-tone">${esc((FM.INTERVIEW_MOOD_LABEL || {})[a.mood] || '')}</small>${esc(a.text)}</button>`).join('')}</div>
        ${FM.piiFilter ? `<div class="press-free"><label for="pressFree">Or say it in your own words</label><textarea id="pressFree" maxlength="240" rows="2" placeholder="Type your answer"></textarea><div class="press-free-row"><button type="button" id="pressFreeGo" class="primary">Answer in my own words</button><span id="pressFreeNote" class="press-free-note" role="status"></span></div></div>` : ''}
        <button id="skipInterview">Skip interview</button>`;
      body.querySelectorAll('[data-answer]').forEach((b) => b.addEventListener('click', () => {
        const picked = answers[+b.dataset.answer];
        record.answers.push({ question: questions[index], answer: picked.text, mood: picked.mood, reaction: picked.reaction });
        index++;
        if (index >= questions.length) close(true); else draw();
      }));
      const fg = body.querySelector('#pressFreeGo');
      if (fg) {
        let pending = null;
        const inp = body.querySelector('#pressFree'), note = body.querySelector('#pressFreeNote');
        inp.addEventListener('input', () => { pending = null; note.textContent = ''; });
        fg.addEventListener('click', () => {
          const f = FM.piiFilter(inp.value);
          if (f.empty) { note.textContent = f.removed.length ? 'That was only personal details, which are removed. Say it in other words.' : 'Type something first.'; return; }
          if (f.removed.length && !pending) { pending = f.text; inp.value = f.text; note.textContent = 'Removed ' + f.removed.join(', ') + '. Press again to answer with what is left.'; return; }
          const me2 = userTeam(), home2 = FM.teamById(lg, fx.homeId), away2 = FM.teamById(lg, fx.awayId), opp2 = home2.id === me2.id ? away2 : home2;
          const cls = FM.classifyAnswer(f.text, { opp: opp2.name, squad: me2.squad.map((p) => p.name.split(' ').slice(-1)[0]).concat(me2.squad.map((p) => p.name)) });
          const res = result === 'W' ? 'W' : result === 'L' ? 'L' : 'D', react = FM.interviewReaction(kind, cls.mood, res) + FM.freeAdjust(cls, kind, res);
          record.answers.push({ question: questions[index], answer: f.text, mood: cls.mood, reaction: react, free: true, topics: cls.topics, players: cls.players, about: cls.about, tone: cls.tone, intensity: cls.intensity });
          index++;
          if (index >= questions.length) close(true); else draw();
        });
      }
      body.querySelector('#skipInterview').addEventListener('click', () => close(false));
    };
    room.hidden = false; draw();
  }
  function beginPreMatchInterview() {
    const fx = FM.userFixtureToday(world.league);
    if (!fx || fx.played) return;
    runInterview('pre', fx, null, startMatch);
  }
  FM.cupTreeHtml = function (lg) {
    const cup = lg.cup; if (!cup) return '';
    const stages = cup.stages || [], byStage = (key) => (cup.fixtures || []).filter((f) => f.stage === key);
    const team = (id) => { const t = FM.teamById(lg, id); return t ? t.name : 'TBD'; };
    return `<div class="cup-tree">${stages.map((s) => `<section><h4>${esc(s.label)}</h4>${byStage(s.key).length ? byStage(s.key).map((f) => `<div class="cup-pair${f.homeId === lg.userId || f.awayId === lg.userId ? ' mine' : ''}"><span>${esc(team(f.homeId))}${f.hg != null ? ` <b>${f.hg}${f.shootout ? ' (' + f.shootout.home + ')' : ''}</b>` : ''}</span><span>${esc(team(f.awayId))}${f.ag != null ? ` <b>${f.ag}${f.shootout ? ' (' + f.shootout.away + ')' : ''}</b>` : ''}</span></div>`).join('') : '<div class="cup-pair pending"><span>TBD</span><span>TBD</span></div>'}</section>`).join('')}</div>`;
  };
  // A truly random draw: every save and every round is shuffled from the browser's own random numbers, never from the save's seed.
  function cupShuffle(list) {
    const a = list.slice(), rnd = () => { try { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] / 4294967296; } catch (e) { return Math.random(); } };
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  FM.cupShuffle = cupShuffle;
  // The draw is shown as pairings, laid out in two columns like a televised draw: each tie is two boxes with a "v" between them, filled in one club at a time.
  function showCupDraw(stage, done) {
    const lg = world.league, cup = lg.cup, prev = cup.stages[cup.stages.findIndex((s) => s.key === stage.key) - 1];
    const entrants = !prev ? cup.entrants.slice() : cup.fixtures.filter((f) => f.stage === prev.key && f.played).map((f) => f.shootout ? f.shootout.winnerId : f.hg > f.ag ? f.homeId : f.awayId);
    const order = cupShuffle(entrants), teamName = (id) => FM.teamById(lg, id).name, ties = order.length / 2, half = Math.ceil(ties / 2);
    const tieHtml = (k) => `<div class="cd-tie" data-tie="${k}"><div class="cd-name">Tie ${k + 1}</div><div class="cd-box" data-slot="${2 * k}"><span></span></div><div class="cd-v">v</div><div class="cd-box" data-slot="${2 * k + 1}"><span></span></div></div>`;
    const col = (from, to) => `<div class="cd-col">${Array.from({ length: to - from }, (_, i) => tieHtml(from + i)).join('')}</div>`;
    const shade = document.createElement('div'); shade.className = 'cup-overlay';
    shade.innerHTML = `<div class="cup-draw card"><div class="eyebrow">League Cup draw</div><h2>${esc(stage.label)}</h2><p class="desc">Clubs are drawn one at a time. Your club is highlighted in gold.</p><div class="cd-board">${col(0, half)}${col(half, ties)}</div><p id="cupDrawStatus" class="cup-status">The draw is about to begin…</p><div class="row"><button type="button" id="cupSkip">Show the whole draw</button></div></div>`;
    document.body.appendChild(shade);
    const status = shade.querySelector('#cupDrawStatus'); let i = 0, timer = null, finished = false;
    const reveal = (n) => { const box = shade.querySelector('[data-slot="' + n + '"]'); if (!box) return; box.classList.add('drawn'); box.firstElementChild.textContent = teamName(order[n]); if (order[n] === lg.userId) box.classList.add('mine'); };
    const finish = () => {
      if (finished) return; finished = true; clearTimeout(timer); for (let n = i; n < order.length; n++) reveal(n);
      FM.cupDraw(lg, stage.key, order); status.textContent = 'The draw is complete.'; const sk = shade.querySelector('#cupSkip'); if (sk) sk.remove();
      const b = document.createElement('button'); b.className = 'primary'; b.textContent = 'Continue'; b.addEventListener('click', () => { shade.remove(); FM.saveLeague(lg); done(); }); shade.querySelector('.cup-draw').appendChild(b);
    };
    const tick = () => {
      if (i >= order.length) { finish(); return; }
      reveal(i); status.textContent = teamName(order[i]) + (i % 2 ? ' are drawn against ' + teamName(order[i - 1]) + '.' : ' are drawn.'); i++;
      timer = setTimeout(tick, i % 2 ? 1700 : 1300);
    };
    shade.querySelector('#cupSkip').addEventListener('click', finish);
    timer = setTimeout(tick, 1200);
  }
  FM.showCupDraw = showCupDraw;
  // A League Cup match that is level at full time goes straight to the shootout: the takers are put in order of their penalty ability (the manager can move them), and then
  // the shootout is played on the pitch, in the same way as a penalty in the match, with the sides taking turns.
  function cupPenaltyShootout(fx, match) {
    const me = world.league.userId, myTeam = match.teams.find((t) => t.id === me) || match.home, oppTeam = match.teams.find((t) => t !== myTeam);
    let order = FM.penaltyOrder(myTeam);
    const shade = document.createElement('div'); shade.className = 'cup-overlay'; shade.id = 'cupShootoutOverlay';
    const render = () => {
      shade.innerHTML = `<div class="cup-shootout card"><div class="eyebrow">League Cup · penalties</div><h2>Level after 90 minutes: ${esc(match.home.name)} ${match.score[match.home.id]}–${match.score[match.away.id]} ${esc(match.away.name)}</h2><p class="desc">Your takers are in order of their penalty ability, best first. The first five take the kicks in this order, then it goes on in the same order if it is still level. Move a player up or down to change it.</p>
        <table class="cup-order"><thead><tr><th></th><th class="l">Taker</th><th>Position</th><th>Penalty ability</th><th></th></tr></thead><tbody>${order.map((p, k) => { const ab = FM.penaltyAbility(p); return `<tr class="${k < 5 ? 'first5' : ''}"><td>${k + 1}</td><td class="l">${esc(p.name)} <small>#${p.number}</small></td><td>${esc(p.natural || p.group)}</td><td><span class="ab"><i style="width:${Math.max(4, Math.min(100, ab))}%"></i></span> <b>${ab}</b></td><td class="mv"><button type="button" data-up="${k}" ${k === 0 ? 'disabled' : ''} aria-label="Move up">▲</button><button type="button" data-down="${k}" ${k === order.length - 1 ? 'disabled' : ''} aria-label="Move down">▼</button></td></tr>`; }).join('')}</tbody></table>
        <div class="row"><button class="primary" id="cupTake">Start the shootout</button></div></div>`;
      shade.querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.up; [order[k - 1], order[k]] = [order[k], order[k - 1]]; render(); }));
      shade.querySelectorAll('[data-down]').forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.down; [order[k + 1], order[k]] = [order[k], order[k + 1]]; render(); }));
      shade.querySelector('#cupTake').addEventListener('click', () => {
        shade.remove();
        FM.startShootout(match, { [myTeam.id]: order, [oppTeam.id]: FM.penaltyOrder(oppTeam) });
        world.highlightsOnly = false; world.skipTo = null; world.hl = null; world.running = true;
        say('Penalty shootout.', '', 2.2);
      });
    };
    render(); document.body.appendChild(shade);
  }
  // when the shootout has been played, its result goes on the fixture for the cup draw and the table
  function noteShootout(fx, m) {
    const so = m.shootout; if (!so || !so.finished || fx.shootout) return;
    fx.shootout = { home: so.score[m.home.id], away: so.score[m.away.id], winnerId: so.winnerId, kicks: so.kicks, summary: 'won on penalties' };
  }

  el('finishBtn').addEventListener('click', () => {
    const btn = el('finishBtn');
    const cupFx = world.fixture, cupMatch = world.match;
    if (cupFx && cupFx.cup && cupMatch.score[cupMatch.home.id] === cupMatch.score[cupMatch.away.id] && !cupFx.shootout) { if (!document.getElementById('cupShootoutOverlay')) cupPenaltyShootout(cupFx, cupMatch); return; }
    btn.disabled = true; btn.textContent = 'Playing the other matches...';
    setTimeout(async () => {
      const fx = world.fixture, m = world.match, me = world.league.userId;
      const mine = m.score[me], theirs = m.score[m.home.id === me ? m.away.id : m.home.id], result = mine > theirs ? 'W' : mine < theirs ? 'L' : 'D';
      // the rest of the round plays out on screen: a message while it happens, and each score as that match finishes
      const box = el('roundProgress'), list = el('rpList'), msg = el('rpMsg');
      const MSGS = ['The other grounds are kicking off...', 'Waiting for the final whistles...', 'Checking the scores come in...', 'Nearly there, the last games are finishing...'];
      let mi = 0; box.hidden = false; list.innerHTML = ''; msg.textContent = MSGS[0];
      const ticker = setInterval(() => { mi = (mi + 1) % MSGS.length; msg.textContent = MSGS[mi]; }, 1800);
      const line = (home, away, hg, ag, mineRow) => `<li class="${mineRow ? 'me' : ''}"><span>${esc(home)}</span><b>${hg} - ${ag}</b><span>${esc(away)}</span></li>`;
      list.insertAdjacentHTML('beforeend', line(m.home.name, m.away.name, m.score[m.home.id], m.score[m.away.id], true));
      let shownOther = false;
      const onResult = async (f, lg, otherDivision, already) => {
        if (otherDivision && !shownOther) { shownOther = true; list.insertAdjacentHTML('beforeend', '<li class="rp-head">Other division</li>'); }
        const h = FM.teamById(lg, f.homeId), a = FM.teamById(lg, f.awayId);
        list.insertAdjacentHTML('beforeend', line(h ? h.name : '', a ? a.name : '', f.hg, f.ag, false));
        await new Promise((r) => setTimeout(r, already ? 90 : 220));   // long enough to read each one (quicker for the ones that finished while the match was on)
      };
      try { await FM.completeRound(world.league, world.fixture, world.match, onResult, world.bg); } finally { clearInterval(ticker); world.bg = null; }
      msg.textContent = 'All the results are in.';
      await new Promise((r) => setTimeout(r, 700));
      box.hidden = true;
      world.league.prepStep = 0; world.league.prepPhaseMax = 0; world.league.testPhaseMax = 0;
      // The plan picked for this game is already in place when preparing the next one: the pages, positions and settings start from it
      { const lg = world.league, plan = (lg.tacticalPlans || []).find((p) => p.id === lg.activePlanId), tm = FM.teamById(lg, lg.userId); const changed = tm && world.startSig != null && shapeSig(tm) !== world.startSig; world.startSig = null;
        // positions the manager changed during the match are the shape that was played: the next preparation starts from them, for every phase. Only if nothing was changed does the picked plan go back in.
        // what was dragged during the match belonged to that match only: the team goes back to the plan it kicked off with
        if (tm && world.matchSnap) { const sn = world.matchSnap; tm.phasePos = JSON.parse(JSON.stringify(sn.phasePos)); tm.shape = JSON.parse(JSON.stringify(sn.shape)); tm.phaseBall = JSON.parse(JSON.stringify(sn.phaseBall)); tm.tactics = Object.assign(FM.defaultTactics(), JSON.parse(JSON.stringify(sn.tactics))); if (sn.plan !== undefined) { tm.plan = sn.plan ? JSON.parse(JSON.stringify(sn.plan)) : tm.plan; tm.rules = JSON.parse(JSON.stringify(sn.rules || [])); } world.matchSnap = null; if (FM.inferShapeTactics) FM.inferShapeTactics(tm); }
        else if (plan && tm && !changed) restorePlan(tm, plan);
        world.scn = {}; }
      // The instructions stay for the next game, to be changed in the same preparation as everything else. One that was written for a single game
      // is kept too, as an ordinary instruction that now applies whoever the opposition are.
      { const mine = FM.teamById(world.league, world.league.userId); if (mine && mine.rules) mine.rules.forEach((r) => { delete r.game; }); }
      world.match = null; world.fixture = null;
      FM.saveLeague(world.league);
      btn.disabled = false; btn.textContent = 'Finish and see the table';
      // the shareholders may have called a vote on the manager
      const afterMatch = () => {
        const due = !fx.cup && !fx.preseason && FM.cupNeedsDrawAfterRound ? FM.cupNeedsDrawAfterRound(world.league, fx.round) : null;
        if (due) {
          const entrants = due.key === 'r32' ? world.league.cup.entrants : world.league.cup.fixtures.filter((f) => f.stage === world.league.cup.stages[world.league.cup.stages.findIndex((s) => s.key === due.key) - 1].key && f.played).map((f) => f.shootout ? f.shootout.winnerId : f.hg > f.ag ? f.homeId : f.awayId);
          // Once eliminated, the competition carries on silently in the background; active managers see every draw.
          if (entrants.indexOf(world.league.userId) >= 0) return showCupDraw(due, () => { setView('home'); francescoSays(fx); });
          FM.cupDraw(world.league, due.key); FM.saveLeague(world.league);
        }
        setView('home');
        francescoSays(fx);
      };
      boardVerdict(world.league, () => { if (DEMO_MODE) showDemoComplete(); else runInterview('post', fx, result, afterMatch); });
    }, 40);
  });

  // After a match Francesco, the assistant manager, has a word: a small card in the bottom-right corner that stays until it is closed (or the next one replaces it).
  function francescoSays(fx) {
    if (DEMO_MODE || !world.league || world.league.mp) return;
    let text = null; try { text = FM.francescoNote ? FM.francescoNote(world.league, fx) : null; } catch (e) { text = null; }
    if (!text) return;
    const old = document.getElementById('fcNote'); if (old) old.remove();
    const box = document.createElement('div'); box.id = 'fcNote'; box.setAttribute('role', 'status');
    box.innerHTML = '<div class="fc-av" aria-hidden="true">F</div><div class="fc-body"><b>Francesco</b><p></p></div><button type="button" class="fc-x" aria-label="Close">×</button>';
    box.querySelector('p').textContent = text;
    if (!document.getElementById('fcCss')) { const st = document.createElement('style'); st.id = 'fcCss'; st.textContent = '#fcNote{position:fixed;right:18px;bottom:18px;z-index:9500;width:min(360px,calc(100vw - 36px));display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:start;padding:14px 14px 14px 16px;background:#16241e;color:#f4ede0;border:1px solid rgba(230,198,106,.55);box-shadow:0 14px 34px rgba(0,0,0,.5);animation:fcIn .35s ease-out}#fcNote .fc-av{width:38px;height:38px;border-radius:50%;background:#e6c66a;color:#1a232d;display:grid;place-items:center;font-weight:800;font-size:1.1rem}#fcNote b{display:block;font-size:.8rem;letter-spacing:.08em;text-transform:uppercase;color:#e6c66a;margin-bottom:3px}#fcNote p{margin:0;line-height:1.45;font-size:.95rem;color:#f4ede0}#fcNote .fc-x{background:transparent;border:0;color:#d9d2c4;font-size:1.3rem;line-height:1;cursor:pointer;padding:0 4px}@keyframes fcIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){#fcNote{animation:none}}'; document.head.appendChild(st); }
    document.body.appendChild(box);
    box.querySelector('.fc-x').addEventListener('click', () => box.remove());
  }
  // The board's two big moments are played as a scene in the middle of the screen: the final warning (an ultimatum for the next match, brought by the assistant manager, with the board's
  // approval and what this board expects) and the dismissal. Each has a picture behind it (assets/board_warning.jpg, assets/board_sacked.jpg); without one the scene is plain.
  // Taking a job: the club is changed in this same game (the league, the fixtures, the squad and the books become the new club's), and the page is loaded again on the new club so
  // nothing from the old one is left on screen. A short welcome follows.
  function takeJobFlow(o, sacked) {
    const lg = world.league; if (!lg || !o) return;
    if (!sacked && !window.confirm('Take the ' + o.club + ' job? You will leave ' + userTeam().name + '.')) return;
    const res = FM.careerTakeJob(lg, o); if (!res.ok) { window.alert(res.text); return; }
    const payload = { club: res.club, division: res.division, need: o.need || [], why: o.why || [] };
    try { FM.saveLeague(lg); } catch (e) { /* the page reloads from what was saved */ }
    const veil = document.createElement('div'); veil.className = 'verdict cutscene'; veil.innerHTML = '<div class="vd-scene" style="background-image:url(\'/create/football/assets/board_table.jpg?v=2\')"><div class="vd-shade"></div><div class="vd-body vd-wait"><div class="eyebrow">A new job</div><h2>Moving to ' + o.club + '</h2><div class="vd-bar"><i style="width:100%;transition:width 1.4s linear"></i></div></div></div>'; document.body.appendChild(veil);
    // no reload: the same game goes on, with the new club, from the home page
    setTimeout(() => {
      veil.remove();
      world.match = null; world.fixture = null; world.selSlot = null; world.selBench = null; world.tab = 'squad'; world.testing = false; world.oppMoved = {}; world.liveMoved = {}; world.homeBoard = 'table'; world.running = false;
      try { saveSoon(); } catch (e) { /* saved with the next change */ }
      setView('home');
      showWelcomeData(lg, payload);
    }, 1200);
  }
  function showWelcome(lg) {
    let w = null; try { w = JSON.parse(sessionStorage.getItem('lm-fb-welcome') || 'null'); sessionStorage.removeItem('lm-fb-welcome'); } catch (e) { w = null; }
    if (w) showWelcomeData(lg, w);
  }
  function showWelcomeData(lg, w) {
    const shade = document.createElement('div'); shade.className = 'verdict cutscene'; shade.setAttribute('role', 'dialog'); shade.setAttribute('aria-modal', 'true');
    const bd = lg.board || {};
    shade.innerHTML = '<div class="vd-scene" style="background-image:url(\'/create/football/assets/board_table.jpg?v=2\')"><div class="vd-shade"></div><div class="vd-body"><div class="eyebrow">A new appointment</div><h2>Welcome to ' + esc(w.club) + '</h2><p class="desc"><b>Francesco:</b> “Welcome to ' + esc(w.club) + ', boss. The board has appointed you to manage the club in the ' + esc(w.division) + '. ' + esc((w.need && w.need[0]) || '') + (bd.expectedPosition ? ' The board’s brief: ' + String(bd.expectation || '').toLowerCase() + ', ' + bd.expectedPosition + (['th', 'st', 'nd', 'rd'][bd.expectedPosition % 10 < 4 && (bd.expectedPosition % 100 < 11 || bd.expectedPosition % 100 > 13) ? bd.expectedPosition % 10 : 0]) + ' or better.' : '') + ' I will be with you every step.”</p><div class="row"><button class="primary" id="vdGo">Take charge</button></div></div></div>';
    document.body.appendChild(shade); shade.querySelector('#vdGo').addEventListener('click', () => shade.remove());
  }
  const nextClubPref = () => { try { return localStorage.getItem('lm-fb-next-club') || null; } catch (e) { return null; } };
  function boardVerdict(lg, done) {
    const b = lg.biz, c = b && b.conf; if (!c) { done(); return; }
    const team = userTeam(), ordinalS = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]);
    let kind = null;
    if (c.dismissed) kind = 'sack';   // a dismissed manager always meets this scene again until he starts over
    else if (c.ult && !c.ult.seen) kind = 'warn';
    else if (c.cleared && !c.cleared.seen) kind = 'clear';
    if (!kind) { done(); return; }
    const u = c.ult || {}, k = c.sack || c.cleared || u, foot = (k.kind || u.kind) === 'football';
    let tag, title, text, img, btn;
    if (kind === 'warn') {
      tag = 'A word from the board'; title = 'Final warning'; img = 'board_table.jpg'; btn = 'I understand';
      text = u.kind === 'football'
        ? `Francesco has come to see you with a message from the chairman. The board's approval of the football stands at <b>${Math.round(u.approval)}%</b>, and this season they expect it to stay above <b>${u.floor}%</b>, with the club ${u.expPos <= 3 ? 'in the top ' + u.expPos : 'finishing ' + ordinalS(u.expPos)}. You are ${ordinalS(u.pos)}. <b>${u.demand === 'win' ? 'If we do not win the next match, you are gone.' : 'If we lose the next match, you are gone.'}</b>`
        : `Francesco has come to see you with a message from the chairman. The board's approval of the finances stands at <b>${Math.round(u.approval)}%</b>, and this season they expect it to stay above <b>${u.floor}%</b>. <b>If the finances are not put right within the next three matchdays, you are gone.</b>`;
    } else if (kind === 'clear') {
      tag = 'A word from the board'; title = 'The board backs off'; img = 'board_table.jpg'; btn = 'Carry on';
      text = k.kind === 'football' ? 'The result answered the final warning. The chairman has told Francesco the matter is closed for now. They will be watching.' : 'The finances are back in order and the chairman has told Francesco the matter is closed for now. They will be watching.';
    } else {
      tag = 'The boardroom'; title = 'You have been dismissed'; img = 'board_table.jpg'; btn = 'No thanks: start a new game';
      const s0 = c.sack || {};
      text = s0.kind === 'finance' ? `The finances were not put right in the time the board gave you, and the chairman has asked you to clear your desk at ${team.name}.` : `The result did not answer the board's final warning. The chairman has asked you to clear your desk at ${team.name}.`;
    }
    if (kind === 'warn') u.seen = true; else if (kind === 'clear') c.cleared.seen = true; else if (c.sack) c.sack.seen = true;
    // after a dismissal: the clubs that would take him on, and why (from the football he has had his sides play)
    const offers = kind === 'sack' && FM.careerSacked ? (() => { try { return FM.careerSacked(lg); } catch (e) { return []; } })() : [];
    const offersHtml = offers.length ? '<style>' + (FM.careerCss || '') + '</style><div class="vd-offers"><div class="eyebrow">Job offers</div><div class="cr-offers">' + offers.map((o) => FM.careerOfferCard(o, { force: true, noDecline: true })).join('') + '</div></div>' : '';
    const shade = document.createElement('div');
    shade.className = 'verdict cutscene'; shade.setAttribute('role', 'dialog'); shade.setAttribute('aria-modal', 'true');
    // the board sits first, and the decision comes once they have reached it
    const WAIT = ['The board has gone into session', 'The directors are going through the results and the accounts', 'A decision is being reached'];
    shade.innerHTML = `<div class="vd-scene" style="background-image:url('/create/football/assets/${img}?v=2')"><div class="vd-shade"></div>
      <div class="vd-body vd-wait" id="vdWait"><div class="eyebrow">The boardroom</div><h2 id="vdWaitMsg">${WAIT[0]}</h2><div class="vd-bar"><i id="vdBar"></i></div></div>
      <div class="vd-body" id="vdDecision" hidden><div class="eyebrow">${tag}</div><h2>${title}</h2><p class="desc">${text}</p>${offersHtml}<div class="row"><button class="${offers.length ? '' : 'primary'}" id="vdGo">${btn}</button></div></div></div>`;
    document.body.appendChild(shade);
    if (!document.getElementById('vdCss')) { const st = document.createElement('style'); st.id = 'vdCss'; st.textContent = '.verdict.cutscene{background:rgba(0,0,0,.82)}.vd-scene{position:relative;width:min(980px,100%);max-height:94vh;overflow:auto;min-height:420px;display:grid;align-items:end;background:#13201a center/cover no-repeat;border:1px solid rgba(255,255,255,.18);box-shadow:0 30px 80px rgba(0,0,0,.6);overflow:hidden}.vd-shade{position:absolute;inset:0;background:linear-gradient(to top,rgba(5,10,8,.96) 8%,rgba(5,10,8,.55) 55%,rgba(5,10,8,.2))}.vd-body{position:relative;padding:28px 30px 26px;display:grid;gap:10px}.vd-body h2{font-size:clamp(1.8rem,4vw,2.6rem);margin:0;color:#fff;line-height:1.05}.vd-body .desc{color:#e8e2d2;font-size:1.02rem;line-height:1.55;max-width:60ch}.vd-body .eyebrow{color:#e6c66a}.vd-bar{height:4px;background:rgba(255,255,255,.18);overflow:hidden;max-width:420px}.vd-bar i{display:block;height:100%;width:0;background:#e6c66a;transition:width 4s linear}.vd-body[hidden]{display:none}.vd-wait h2{font-size:1.4rem;font-weight:600}.vd-scene .cr-offer{background:rgba(8,13,11,.94);color:#f1ead6;border-color:rgba(255,255,255,.22)}.vd-scene .cr-offer h3{color:#fff}.vd-scene .cr-offer li,.vd-scene .cr-offer small,.vd-scene .cr-offer .st{color:#e8e2d2}.vd-scene .cr-chip{color:#f1ead6}.vd-scene .cr-chip.up{color:#fff}.vd-scene .cr-offer-h,.vd-scene .cr-offer-f{border-color:rgba(255,255,255,.14)}.vd-offers{display:grid;gap:8px;margin-top:4px}.vd-offer{display:flex;justify-content:space-between;gap:14px;align-items:center;padding:10px 12px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14)}.vd-offer p{margin:4px 0 0;font-size:.92rem;color:#d9d2c0;line-height:1.45}.vd-offer small{opacity:.75}'; document.head.appendChild(st); }
    { const bar = shade.querySelector('#vdBar'), msg = shade.querySelector('#vdWaitMsg'); let i = 0;
      requestAnimationFrame(() => requestAnimationFrame(() => { if (bar) bar.style.width = '100%'; }));
      const tick = setInterval(() => { i++; if (msg && WAIT[i]) msg.textContent = WAIT[i]; }, 1400);
      setTimeout(() => { clearInterval(tick); const w = shade.querySelector('#vdWait'), d = shade.querySelector('#vdDecision'); if (w) w.hidden = true; if (d) d.hidden = false; }, 4200); }
    shade.querySelectorAll('[data-take]').forEach((bt) => bt.addEventListener('click', () => { const o = offers.find((x) => x.id === bt.dataset.take); if (o) { shade.remove(); takeJobFlow(o, true); } }));
    shade.querySelector('#vdGo').addEventListener('click', () => {
      shade.remove();
      if (kind === 'sack') { try { FM.clearSave(); } catch (e) { /* fine */ } location.href = cleanUrl() + (DEMO_MODE ? '&new=1' : '?new=1'); return; }
      FM.saveLeague(lg); done();
    });
  }
  FM.bizOnChange = () => { if (world.view === 'board' && world.league) setView('board'); };

  function startMatch() {
    world.skipTo = null;
    const fx = FM.userFixtureToday(world.league);
    if (!fx || fx.played) return;
    world.fixture = fx;
    world.match = FM.startFixture(world.league, fx, { interactive: true });
    // the other matches of the round are played in the background while this one is on the screen
    if (world.bg) world.bg.stop(); world.bg = null;
    if (!world.league.mp && !fx.friendly && !fx.cup && FM.roundBackground) { const mref = world.match; world.bg = FM.roundBackground(world.league, fx); world.bg.start(() => ({ alive: world.match === mref, paused: !world.running, over: mref.phase === 'fulltime' })); }
    world.startSig = shapeSig(FM.teamById(world.league, world.league.userId));
    { const t0 = FM.teamById(world.league, world.league.userId); world.matchSnap = JSON.parse(JSON.stringify({ phasePos: t0.phasePos || {}, shape: t0.shape || {}, phaseBall: t0.phaseBall || {}, tactics: t0.tactics, plan: t0.plan || null, rules: t0.rules || [] })); world.liveMoved = {}; }   // (what is changed in the match, positions or instructions, is for that match only)
    world.renderPos.clear(); world.renderBall = null;
    world.hl = null; world.hlScanned = null; world.hlWait = null; world.running = true; world.speed = 1; world.highlightsOnly = false; world.highlightUntil = 0; world.highlightSearching = false; world.highlightRevealFrom = 0; world.shownEvents = 0; world.lastStats = ''; world.trails = []; world.impacts = []; world.vt = 0; world.commentaryUntil = 0; world.commentaryTurns = {};
    say('The teams are ready. The match is about to begin.', '', 2.5);
    world.selSlot = null; world.selBench = null; world.tab = 'squad';
    document.querySelectorAll('[data-speed]').forEach((x) => x.classList.toggle('on', x.dataset.speed === '1'));
    const m = world.match;
    el('feed').innerHTML = '';
    el('nmHome').textContent = m.home.name; el('nmAway').textContent = m.away.name;
    el('swHome').style.background = m.home.kit.shirt; el('swAway').style.background = m.away.kit.shirt;
    el('legend').innerHTML = m.teams.map((t) => `<span style="display:inline-flex;align-items:center;gap:6px;"><span class="swatch" style="background:${t.kit.shirt}"></span>${esc(t.name)}${t === userTeam() ? ' (you)' : ''}</span>`).join('');
    setView('match');
    resize();
    saveSoon();
  }

  canvas.addEventListener('click', (evt) => {
    if (!world.match) return;
    const rect = canvas.getBoundingClientRect();
    const x = (evt.clientX - rect.left) / rect.width * canvas.width / scale - MARGIN;
    const y = (evt.clientY - rect.top) / rect.height * canvas.height / scale - MARGIN;
    const team = userTeam();
    let best = null, bestD = 2.6;
    team.players.forEach((p) => { const d = Math.hypot(p.x - x, p.y - y); if (d < bestD) { bestD = d; best = p; } });
    if (best) { world.selSlot = best; world.selBench = null; world.tab = 'squad'; renderTactics(); }
  });

  el('injuryTen').addEventListener('click', () => { if (world.match) FM.resolveInjury(world.match); });

  // ---------- views and navigation ----------
  const VIEWS = ['home', 'board', 'bonds', 'league', 'squad', 'recruit', 'analysis', 'workbench', 'reports', 'news', 'career', 'preview', 'mp', 'match'];
  const NAV = [];
  const SCREEN_TITLES = { home: 'Club overview', board: 'The Books', league: 'League centre', squad: 'First-team squad', recruit: 'Recruitment', bonds: 'The bond market', develop: 'Player development', reports: 'Opposition intelligence', news: 'Football world', analysis: 'Performance analysis', preview: 'Match preview', mp: 'Playing with other managers' };
  function demoMatchPlayed() {
    return !!(DEMO_MODE && world.league && world.league.fixtures.some((f) => f.played && (f.homeId === world.league.userId || f.awayId === world.league.userId)));
  }
  function showDemoComplete() {
    if (!DEMO_MODE || document.getElementById('demoComplete')) return;
    const modal = document.createElement('section');
    modal.id = 'demoComplete'; modal.className = 'demo-complete';
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'demoCompleteTitle');
    modal.innerHTML = `<div class="demo-complete-inner">
      <a class="demo-return" href="/learn/">← Return to LastMind</a>
      <article class="demo-football-card">
        <img src="/assets/create/football-manager.jpg" alt="A football manager on the touchline under stadium floodlights">
        <div><span class="eyebrow">Your season starts here</span><h2 id="demoCompleteTitle">LastMind Football</h2><p>You have played the free match. Take Ashford Rovers through the full season, with every opponent, report and tactical test.</p></div>
      </article>
      <button class="demo-purchase" type="button">${FM.FREE_FOR_NOW ? 'Play the full season · free for a limited time' : 'Purchase LastMind Football · £8.99/month'}</button>
    </div>`;
    document.body.appendChild(modal);
    modal.querySelector('.demo-purchase').addEventListener('click', async (event) => {
      const button = event.currentTarget;
      button.disabled = true; button.textContent = FM.FREE_FOR_NOW ? 'Opening the game…' : 'Opening secure checkout…';
      try { await FM.purchaseFootball(); }
      catch (err) { button.disabled = false; button.textContent = FM.FREE_FOR_NOW ? 'Play the full season · free for a limited time' : 'Purchase LastMind Football · £8.99/month'; alert(err.message || 'Could not open the secure checkout.'); }
    });
    modal.querySelector('.demo-return').focus();
  }
  // Lets another page (the Analysis Centre) open one of the tactics pages.
  // "Take me there" from another screen: a button stays on the tactics page that returns to the same place on the screen it came from.
  let backBtn = null;
  function dropBackBtn() { if (backBtn) { backBtn.remove(); backBtn = null; } }
  FM.goToTactics = (tab, from) => {
    dropBackBtn();
    world.testing = false; world.tab = tab; setView('tactics');
    if (!from) return;
    backBtn = document.createElement('button');
    backBtn.type = 'button'; backBtn.className = 'take-back'; backBtn.textContent = '‹ ' + (from.label || 'Take me back');
    backBtn.addEventListener('click', () => {
      dropBackBtn();
      if (from.fxId && FM.setAnalysisMatch) FM.setAnalysisMatch(from.fxId);
      setView('analysis');
      const sc = document.scrollingElement || document.documentElement;
      const go = () => { const a = from.anchor && document.getElementById(from.anchor); if (a) a.scrollIntoView({ block: 'start' }); else sc.scrollTop = from.scrollTop || 0; };
      go(); requestAnimationFrame(go); setTimeout(go, 120);
    });
    document.body.appendChild(backBtn);
  };
  // the side agent has become the Workbook's agent: anything that used to open it now opens the Workbook (with a first question, if it has one)
  let wbStarter = null;
  // the lesson that falls due before the next match, as a line on the club overview
  function lessonLine(lg) {
    try {
      const st = FM.knowledgeStatus ? FM.knowledgeStatus(lg) : null; if (!st || (!st.due.length && !st.overdue.length)) return '';
      const names = st.overdue.map((x) => x.t + ' (overdue by ' + x.late + ')').concat(st.due.map((x) => x.t + ' (due)')).slice(0, 3);
      return `<p class="desc"><b>Lesson:</b> ${esc(names.join('; '))}. <a href="#" data-golesson="1">Open the Workbook</a>. Its question changes your club for this match, and nothing is forced.</p>`;
    } catch (e) { return ''; }
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-golesson]'); if (!a) return; e.preventDefault();
    FM.goWorkbench();
    setTimeout(() => { try { const st = FM.knowledgeStatus(world.league), first = (st.overdue[0] || st.due[0]); if (window.wbPanels) { window.wbPanels.show('sug'); if (first && FM.knowledgeUI) FM.knowledgeUI.open(first.id); } } catch (x) { /* the Workbook is open either way */ } }, 300);
  });
  FM.goWorkbench = (arg) => { wbStarter = typeof arg === 'string' ? { starter: arg } : (arg || null); setView('workbench'); wbStarter = null; };
  function setView(v) {
    if (world.league) FM.curLeague = world.league; FM.today = world.league ? world.league.day : FM.today;   // (the fitness shown is worked out for the day it is)
    if (v === 'develop') v = 'squad';   // the Development page is gone: potential and growth are on the Squad page
    if (v !== 'tactics' && backBtn) dropBackBtn();
    world.view = v;
    { const sb = el('saveBtn'); if (sb) sb.hidden = !world.league; const nb = el('nameBtn'); if (nb) nb.hidden = !world.league || !!world.league.mp; }
    if (FM.agentHide) FM.agentHide(v !== 'analysis');
    if (FM.rafaelHide) FM.rafaelHide(v !== 'board');
    document.body.dataset.view = v; document.body.dataset.testing = (v === 'tactics' && world.testing) ? '1' : '0';
    VIEWS.forEach((k) => { el('view-' + k).hidden = k !== v; });
    el('newGame').hidden = true;
    el('tactics').hidden = !(v === 'tactics' || v === 'match');
    el('nav').hidden = v === 'match';
    VIEWS.forEach((k) => { const section = el('view-' + k); if (section) { if (SCREEN_TITLES[k]) section.dataset.screenTitle = SCREEN_TITLES[k]; else delete section.dataset.screenTitle; } });
    if (FM.showBoardBrief && world.league && v !== 'match' && !DEMO_MODE) setTimeout(() => { try { FM.showBoardBrief(world.league, { save: saveSoon, goto: setView }); } catch (e) { /* the brief comes with the next page */ } }, 80);
    document.querySelectorAll('body > .cap-modal').forEach((n) => n.remove());
    renderTop();
    renderNav();
    renderPrepFlow();
    // In a game with other managers, the match you have not yet watched back keeps its result to itself: the screens that would show it wait
    const mpHold = world.league && world.league.mp && FM.mpReplay && !FM.mpReplay.seen && ['home', 'league', 'news', 'reports', 'analysis', 'squad', 'develop', 'recruit'].indexOf(v) >= 0;
    if (mpHold) {
      const sec = el('view-' + v);
      sec.innerHTML = '<div class="card"><h2>Watch your match first</h2><p class="desc">The round has been played, and the result is kept back until you have watched the match. Nothing can be changed in it now.</p><div class="row"><button class="primary" id="gateWatch">Go to the match</button></div></div>';
      sec.querySelector('#gateWatch').addEventListener('click', () => setView('mp'));
    }
    else if (v === 'home') renderHome();
    else if (v === 'league') renderLeague();
    else if (v === 'squad') renderSquad();
    else if (v === 'recruit') FM.renderRecruit(el('view-recruit'), world.league, { save: saveSoon, openSquad: () => setView('squad') });
    else if (v === 'bonds') FM.renderBonds(el('view-bonds'), world.league, { save: saveSoon });
    else if (v === 'analysis') {
      const av = el('view-analysis');
      if (FM.preseasonPending(world.league)) {
        av.innerHTML = '<div class="card"><div class="eyebrow">Analysis</div><h2>Analysis opens after the pre-season match</h2><p class="desc">Francesco has nothing to look back on yet. Play the pre-season friendly first, and the analysis of it will be here.</p><div class="row"><button class="primary" id="anLockGo">Go to the match preview</button></div></div>';
        av.querySelector('#anLockGo').addEventListener('click', () => setView('preview'));
      } else
      // the analysis is of the match just played; who the next opponent are (and the history behind a derby) is on the match preview
      FM.renderAnalysis(av, world.league);
    }
    else if (v === 'workbench') FM.renderWorkbench(el('view-workbench'), world.league, Object.assign({ save: saveSoon }, wbStarter || {}));
    else if (v === 'reports') FM.renderReports(el('view-reports'), world.league);
    else if (v === 'news') FM.renderNews(el('view-news'), world.league);
    else if (v === 'career') FM.renderCareer(el('view-career'), world.league, { save: saveSoon, take: (o) => takeJobFlow(o, false) });
    else if (v === 'board') FM.renderBoard(el('view-board'), world.league, { save: saveSoon, goto: (to) => setView(to) });
    else if (v === 'preview') renderPreview();
    else if (v === 'mp') FM.renderMp(el('view-mp'), world.league, { prepare: () => { world.testing = false; world.tab = 'squad'; setView('tactics'); }, afterSync: () => { FM.saveLeague(world.league); renderTop(); } });
    else if (v === 'tactics' || v === 'match') renderTactics();
    const activeSection = SCREEN_TITLES[v] ? el('view-' + v) : null;
    if (activeSection && !activeSection.querySelector('.screen-heading')) activeSection.insertAdjacentHTML('afterbegin', `<div class="screen-heading">${SCREEN_TITLES[v]}</div>`);
    if (v === 'match') resize();
  }
  function renderNav() {
    const nav = el('nav');
    nav.innerHTML = ''; nav.hidden = true;
  }
  function renderPrepFlow() {
    const host = el('prepFlow');
    if (!FM.SHOW_PREP_FLOW || !world.league || world.view === 'match' || world.view === 'workbench') { host.hidden = true; return; }
    const active = world.view === 'analysis' ? 'analysis' : world.view === 'tactics' ? (world.testing ? 'test' : 'prepare') : world.view === 'preview' ? 'preview' : '';
    const oneOff = world.league.mp && world.league.mp.kind === 'match';
    const steps = oneOff ? [['prepare', 'Prepare tactics'], ['preview', 'Match preview']] : [['analysis', 'Analysis'], ['prepare', 'Prepare tactics'], ['test', 'Test phases'], ['preview', 'Match preview']];
    host.hidden = false;
    const max = world.league.prepStep || 0;
    host.innerHTML = steps.map(([k, label], i) => `${i ? '<span class="flow-arrow">›</span>' : ''}<button data-flow="${k}" data-step="${i + 1}" class="${active === k ? 'on' : ''}">${label}</button>`).join('');
    host.querySelectorAll('[data-flow]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.flow;
      if (k === 'analysis') { world.league.prepStep = Math.max(world.league.prepStep || 0, 1); saveSoon(); setView('analysis'); }
      else if (k === 'prepare') { world.testing = false; world.tab = 'squad'; world.league.prepPhaseMax = Math.max(world.league.prepPhaseMax || 0, 1); saveSoon(); setView('tactics'); }
      else if (k === 'test') { world.testing = true; world.tab = 'build'; setView('tactics'); }
      else setView('preview');
    }));
  }
  // The level (GCSE, A-level, beyond) is chosen when a game is started and stays with that save: the lessons, the knowledge map and what has been learnt all belong to it.
  // what the student is studying: GCSE Maths or A-level Maths, both Edexcel. (A game saved earlier at a level called Beyond A-level keeps it.)
  const LEVELS = [['gcse', 'GCSE'], ['alevel', 'A-level'], ['above', 'Beyond A-level']];
  FM.setLevel = (lg, v) => {
    if (!lg || !LEVELS.some((l) => l[0] === v) || lg.tier === v || lg.tier) return;   // a save that has a level keeps it
    lg.tier = v; try { localStorage.setItem('lm_football_level', v); } catch (e) { /* the choice is also in the game */ }
    saveSoon();
    document.querySelectorAll('#topLevel, #wbLevel').forEach((s) => { s.value = v; });
    if (world.view && ['workbench', 'match', 'tactics'].indexOf(world.view) < 0) setView(world.view);   // the screens that explain things are drawn again at the new level
  };
  function renderTop() {
    const lg = world.league;
    const host = el('topRight');
    if (!lg) { host.innerHTML = ''; el('subtitle').textContent = ''; return; }
    const subtitle = el('subtitle'); subtitle.textContent = ''; subtitle.hidden = true;
    const flowOn = (k) => ((k === 'analysis' && world.view === 'analysis') || (k === 'prepare' && world.view === 'tactics' && !world.testing) || (k === 'test' && world.view === 'tactics' && world.testing)) ? 'on' : '';
    host.innerHTML = `<button data-top="home" class="${world.view === 'home' ? 'on' : ''}">Home</button>
      ${lg.mp && lg.mp.kind === 'match' ? '' : `<button data-flow="analysis" class="${flowOn('analysis')}"${FM.preseasonPending(lg) ? ' disabled title="Analysis opens after the pre-season match"' : ''}>Analysis</button>`}<button data-flow="prepare" class="${flowOn('prepare')}">Tactics</button><button data-flow="test" class="${flowOn('test')}">Test phases</button>
      ${lg.mp && lg.mp.kind === 'match' ? '' : `<button data-top="board" class="${world.view === 'board' ? 'on' : ''}">The Books</button>`}
      ${lg.mp ? '' : `<button data-top="bonds" class="${world.view === 'bonds' ? 'on' : ''}">Bonds</button>`}
      <button data-top="squad" class="${world.view === 'squad' ? 'on' : ''}">Squad</button>
      ${lg.mp ? '' : `<button data-top="recruit" class="${world.view === 'recruit' ? 'on' : ''}">Recruitment</button>`}
      ${lg.mp ? '' : `<button data-top="career" class="${world.view === 'career' ? 'on' : ''}">Career</button>`}
      ${lg.mp && lg.mp.kind === 'match' ? '' : `<button data-top="news" class="${world.view === 'news' ? 'on' : ''}">News</button>`}
      ${lg.mp ? `<button data-top="mp" class="${world.view === 'mp' ? 'on' : ''}">Online</button>` : ''}`;
    host.querySelectorAll('[data-top]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.top)));
    host.querySelectorAll('[data-flow]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.flow;
      if (k === 'analysis') { world.league.prepStep = Math.max(world.league.prepStep || 0, 1); saveSoon(); setView('analysis'); }
      else if (k === 'prepare') { world.testing = false; world.tab = 'squad'; world.league.prepPhaseMax = Math.max(world.league.prepPhaseMax || 0, 1); saveSoon(); setView('tactics'); }
      else { world.testing = true; world.tab = 'build'; setView('tactics'); }
    }));
  }

  function renderPreview() {
    syncLabContext();
    const lg = world.league, host = el('view-preview'), fx = FM.nextUserFixture(lg), me = userTeam();
    if (!fx) {
      host.innerHTML = lg.mp ? '<div class="card"><h2>Waiting for the match</h2><p class="desc">There is nothing to preview until the other manager has joined.</p><div class="row"><button class="primary" id="mpBackOnline">Back to the game</button></div></div>' : '<div class="card"><h2>No fixture to preview</h2></div>';
      const bo = host.querySelector('#mpBackOnline'); if (bo) bo.addEventListener('click', () => setView('mp'));
      return;
    }
    const home = FM.teamById(lg, fx.homeId), away = FM.teamById(lg, fx.awayId), opp = home.id === me.id ? away : home;
    const profile = FM.clubProfile(opp), runs = (lg.labRuns || []).filter((r) => !r.opp || r.opp === opp.name), last = runs[runs.length - 1];
    const result = last && last.result, rate = result && result.beat ? Math.round(result.beat.p * 100) : null;
    const problems = FM.teamProblems(me, opp, (ph) => oppLine(ph));
    const familiarity = FM.previewTacticalFamiliarity ? FM.previewTacticalFamiliarity(me) : { score: 100, label: 'Settled', delta: 0, firstMatch: true };
    const familiarityChange = familiarity.firstMatch ? 'Your first match establishes the club’s tactical base.' : familiarity.delta < 0 ? `This match’s changes would reduce familiarity by ${Math.abs(familiarity.delta)} points.` : familiarity.delta > 0 ? `Keeping the base would restore ${familiarity.delta} points.` : 'This plan keeps the established base.';
    const today = FM.userFixtureToday(lg), canPlay = !FM.seasonOver(lg);
    const mpState = lg.mp && lg.mp.state;
    const mpRoundPlans = mpState && mpState.plans ? (mpState.plans[String(mpState.round)] || {}) : {};
    const mpSeats = mpState ? Object.keys(mpState.seats || {}) : [];
    const mpYourPlan = !!(lg.mp && mpRoundPlans[lg.mp.teamId]);
    const mpEveryoneReady = !!(lg.mp && mpSeats.length > 0 && (!lg.mp.kind || lg.mp.kind !== 'match' || mpSeats.length === 2) && mpSeats.every((id) => mpRoundPlans[id]));
    const mpButtonLabel = mpYourPlan ? (mpEveryoneReady ? 'Start match' : 'Waiting for other players') : 'Lock in my plan';
    const findings = result ? `${last.n} build-up tests gave a ${rate}% press-beating rate${result.beat.lo != null ? `, with a ${Math.round(result.beat.lo * 100)}–${Math.round(result.beat.hi * 100)}% interval` : ''}.` : 'No phase experiment has been run for this opponent. That is optional—you can still use the current plan.';
    host.innerHTML = `<div class="match-preview">
      <div class="preview-hero"><div class="eyebrow">${fx.preseason ? 'Pre-season friendly' : fx.cup ? 'League Cup · ' + esc((lg.cup.stages.find((s) => s.key === fx.stage) || {}).label || 'Knockout round') : 'Round ' + (fx.round + 1)} · ${home.id === me.id ? 'Home' : 'Away'}</div>
        <div class="preview-clubs"><div class="preview-club"><strong>${esc(home.name)}</strong><span>${esc(FM.formationName ? FM.formationName(home) : home.formationKey)}</span></div><div class="preview-v">VS</div><div class="preview-club"><strong>${esc(away.name)}</strong><span>${esc(FM.formationName ? FM.formationName(away) : away.formationKey)}</span></div></div>
        <div class="preview-actions"><button id="previewTactics">Review tactics</button>${lg.mp && lg.mp.kind === 'match' ? '' : '<button id="previewTest">Run an experiment</button>'}<button class="primary" id="enterMatch"${canPlay && (!lg.mp || !mpYourPlan || mpEveryoneReady) ? '' : ' disabled'}>${canPlay ? (lg.mp ? mpButtonLabel : 'Play match') : 'Season complete'}</button></div></div>
      <div class="preview-grid">
        <div class="card"><h2>Your match plan</h2><p class="fixture-big">${esc(FM.formationName ? FM.formationName(me) : me.formationKey)}</p><p class="desc">${(me.rules || []).filter((r) => !r.off).length} active player or team instruction${(me.rules || []).filter((r) => !r.off).length === 1 ? '' : 's'}.</p>${FM.SHOW_POSITION_ISSUES && problems.length ? `<p class="note">${problems.length} positional issue${problems.length === 1 ? '' : 's'} still need attention.</p>` : ''}</div>
        <div class="card"><h2>Fitness</h2>${(() => { const rows = me.players.map((p) => { const inj = FM.isInjured(p), c = Math.round(100 * FM.conditionOf(p)); return `<div class="fit-row${inj ? ' out' : c < 70 ? ' low' : ''}"><span class="fit-pos">${esc(p.natural)}</span><span class="fit-name">${esc(shortName(p))}</span><span class="fit-bar"><i style="width:${inj ? 0 : c}%"></i></span><b>${inj ? 'Injured' : c + '%'}</b></div>`; }); return rows.join(''); })()}<p class="note">Below 70% a player slows down and makes more mistakes.</p></div>
        <div class="card"><h2>Opponent</h2><p class="fixture-big">${esc(opp.name)}</p><p class="desc">${FM.derbyBetween && FM.derbyBetween(me.name, opp.name) ? '<b>' + esc(FM.derbyBetween(me.name, opp.name).name) + '</b> · ' : ''}${esc(profile.tag || 'Opponent')} · likely ${esc(opp.formationKey)} · ${esc({ balanced:'balanced',possession:'patient in possession',counter:'dangerous in transition',press:'aggressive without the ball',direct:'direct with the ball' }[opp.style] || opp.style)}.</p></div>
        <div class="card"><h2>Evidence so far</h2><p class="desc">${findings}</p></div>
      </div></div>`;
    // who the opponent are to this club (and, for a derby, how much the two sides hate each other)
    try {
      const hc = FM.historyCardHtml ? FM.historyCardHtml(lg, opp, fx) : '';
      const hero = host.querySelector('.preview-hero');
      if (hc && hero) hero.insertAdjacentHTML('afterend', '<details id="previewHistory" class="pv-history"><summary>The story behind this fixture</summary>' + hc + '</details>');
    } catch (e) { /* the history is a nicety */ }
    host.querySelector('#previewTactics').addEventListener('click', () => { world.testing = false; world.tab = 'squad'; setView('tactics'); });
    const pt = host.querySelector('#previewTest'); if (pt) pt.addEventListener('click', () => { world.testing = true; world.tab = 'build'; setView('tactics'); });
    const rep = host.querySelector('#previewReport'); if (rep) rep.addEventListener('click', () => setView('reports'));
    host.querySelector('#enterMatch').addEventListener('click', async () => {
      if (!canPlay) return;
      // With other managers the round is not played from here: the plan is handed in, and the round is played once everybody has
      if (lg.mp) {
        const b = host.querySelector('#enterMatch');
        b.disabled = true;
        if (mpYourPlan && mpEveryoneReady) {
          b.textContent = 'Starting match...';
          try { await FM.mpSync(lg, { playReady: true }); FM.saveLeague(lg); setView('mp'); } catch (e) { b.disabled = false; b.textContent = 'Start match'; }
        } else {
          b.textContent = 'Handing in...';
          try { await FM.mpSubmit(lg); FM.saveLeague(lg); renderPreview(); } catch (e) { b.disabled = false; b.textContent = 'Lock in my plan'; }
        }
        return;
      }
      // Move on to the next matchday. The day is still the one the last match was played on, so "a fixture today" is not enough: it has to be one
      // that has not been played yet.
      for (let guard = 0; guard < 30 && !FM.seasonOver(lg); guard++) { const today = FM.userFixtureToday(lg); if (today && !today.played) break; if (FM.advanceDay(lg)) break; }
      FM.saveLeague(lg); beginPreMatchInterview();
    });
    if (host._mpPreviewTimer) clearInterval(host._mpPreviewTimer);
    if (lg.mp && !mpState?.finished) host._mpPreviewTimer = setInterval(async () => {
      if (!host.isConnected || world.view !== 'preview') { clearInterval(host._mpPreviewTimer); host._mpPreviewTimer = null; return; }
      try { await FM.mpSync(lg); renderPreview(); } catch (e) { /* keep the current readiness state and try again */ }
    }, 3000);
  }

  // ---------- home ----------
  function tableHtml(rows, compact, level) {
    const me = world.league.userId;
    const head = compact ? '' : '<th>GF</th><th>GA</th>';
    const n = rows.length;
    const cls = (r, i) => [r.id === me ? 'me' : '', level < 4 && i >= n - 2 ? 'rel' : '', level < 4 && i === n - 2 ? 'rel-first' : '', level > 1 && i < 2 ? 'champ' : '', level === 1 && i === 0 ? 'champ' : ''].filter(Boolean).join(' ');
    return `<div class="tablewrap"><table class="data"><thead><tr><th class="l">#</th><th class="l">Club</th><th>P</th><th>W</th><th>D</th><th>L</th>${head}<th>GD</th><th>Pts</th>${compact ? '' : '<th class="l">Form</th>'}</tr></thead><tbody>` +
      rows.map((r, i) => `<tr class="${cls(r, i)}"><td class="l">${i + 1}</td><td class="l">${esc(r.name)}${compact ? '' : ` <span class="pm">${esc(FM.clubProfile(r).tag)}</span>`}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>${compact ? '' : `<td>${r.gf}</td><td>${r.ga}</td>`}<td>${r.gf - r.ga > 0 ? '+' : ''}${r.gf - r.ga}</td><td><b>${r.pts}</b></td>${compact ? '' : `<td class="l">${r.form.slice(-5).map((f) => `<span class="pill ${f}">${f}</span>`).join('')}</td>`}</tr>`).join('') +
      '</tbody></table></div>';
  }
  // The home page never leaves the screen empty: if something in the saved game stops it from drawing, the next match and the table are still shown, with
  // a note of what went wrong.
  function renderHome() {
    try { renderHomeFull(); } catch (e) {
      try { console.error('LastMind football: the home page failed to draw', e); } catch (e2) { /* fine */ }
      const lg = world.league, host = el('view-home');
      let body = '';
      try {
        const me = lg.userId, rows = FM.tableRows(lg), nf = FM.nextUserFixture(lg);
        if (nf) { const h = FM.teamById(lg, nf.homeId), a = FM.teamById(lg, nf.awayId); body += `<div class="card"><h2>Next match</h2><div class="fixture-big">${esc(h ? h.name : '?')} <span style="opacity:.6">v</span> ${esc(a ? a.name : '?')}</div><p class="desc">Round ${nf.round + 1} of 14. Work through the preparation flow above, then play from Match preview.</p></div>`; }
        body += `<div class="card"><h2>League table</h2><div class="tablewrap"><table class="data"><thead><tr><th class="l">#</th><th class="l">Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>Pts</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.id === me ? 'me' : ''}"><td class="l">${i + 1}</td><td class="l">${esc(r.name)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.pts}</td></tr>`).join('')}</tbody></table></div></div>`;
      } catch (e3) { /* the note below is all there is */ }
      host.innerHTML = `<div style="display:grid;gap:16px;max-width:900px">${body}<p class="note">Part of the home page could not be drawn (${esc(e && e.message ? e.message : 'unknown error')}). Your game is safe and the other pages work. If this keeps happening, tell me this message.</p></div>`;
    }
  }
  function renderHomeFull() {
    const lg = world.league, host = el('view-home'), me = lg.userId;
    const rows = FM.tableRows(lg);
    const divisions = FM.allDivisions(lg).sort((a, b) => a.level - b.level);
    const divisionRows = Object.fromEntries(divisions.map((d) => [d.level, FM.divisionTableRows(d)]));
    const over = FM.seasonOver(lg);
    const nextFx = FM.nextUserFixture(lg);
    const today = FM.userFixtureToday(lg);
    let next = '';
    if (over) {
      const pos = rows.findIndex((r) => r.id === me) + 1;
      const canUp = lg.divisionLevel > 1, canDown = lg.divisionLevel < 4;
      const mine = pos <= 2 && canUp ? `You finished ${pos}${pos === 1 ? 'st' : 'nd'} with ${rows[pos - 1].pts} points and are promoted.` : pos >= 7 && canDown ? `You finished ${pos}th of 8 with ${rows[pos - 1].pts} points and are relegated.` : pos === 1 && lg.divisionLevel === 1 ? 'You won the Premier Division.' : `You finished ${pos}${['st', 'nd', 'rd'][pos - 1] || 'th'} of 8 and remain in the ${esc(lg.divisionName)}.`;
      const movement = divisions.slice(0, -1).map((d, i) => `${esc(divisionRows[d.level][6].name)} and ${esc(divisionRows[d.level][7].name)} go down; ${esc(divisionRows[divisions[i + 1].level][0].name)} and ${esc(divisionRows[divisions[i + 1].level][1].name)} go up.`).join(' ');
      next = `<h2>Season complete</h2><div class="fixture-big">${esc(divisionRows[1][0].name)} are champions.</div><p class="desc">${movement}</p><p class="desc">${mine}</p><div class="row"><button class="primary" id="newSeasonBtn" style="flex:0 0 auto">Continue to season ${lg.season + 1}</button></div>`;
    } else if (nextFx) {
      const home = FM.teamById(lg, nextFx.homeId), away = FM.teamById(lg, nextFx.awayId);
      const opp = home.id === me ? away : home;
      const days = FM.daysUntilMatch(lg);
      const when = nextFx.preseason ? 'Before the season starts' : days === 0 ? 'Today, matchday' : days === 1 ? 'Tomorrow' : 'In ' + days + ' days, on Saturday';
      next = `<h2>Next match</h2>
        <div class="fixture-big">${esc(home.name)} <span style="opacity:.6">v</span> ${esc(away.name)}</div>
        <p class="desc">${when} · ${nextFx.preseason ? 'Pre-season friendly' : nextFx.cup ? 'League Cup · ' + esc((lg.cup.stages.find((s) => s.key === nextFx.stage) || {}).label || 'Knockout round') : 'Round ' + (nextFx.round + 1) + ' of 14'} · ${home.id === me ? 'Home' : 'Away'} against ${esc(opp.name)}</p>
        <div class="row"><button class="primary" id="homePreview" style="flex:0 0 auto">Match preview</button></div>`;
    }
    const played = lg.fixtures.filter((f) => f.played && (f.homeId === me || f.awayId === me)).sort((a, b) => b.round - a.round);
    const myFriendlies = (lg.friendlies || []).filter((f) => f.played && (f.homeId === me || f.awayId === me));
    let lastCard = '<h2>Last result</h2><p class="note">No league match played yet.</p>' + (myFriendlies.length ? '<p class="desc">Pre-season friendlies:</p>' + myFriendlies.filter((f) => FM.teamById(lg, f.homeId) && FM.teamById(lg, f.awayId)).map((f) => `<p class="note">${esc(FM.teamById(lg, f.homeId).name)} ${f.hg}-${f.ag} ${esc(FM.teamById(lg, f.awayId).name)}</p>`).join('') : '');
    // the latest match of any kind: a cup tie is played after the league round it is drawn for, so it counts as half a round later
    const cupPlayed = ((lg.cup && lg.cup.fixtures) || []).filter((f) => f.played && (f.homeId === me || f.awayId === me));
    const latestAll = played.map((f) => ({ f, k: f.round })).concat(cupPlayed.map((f) => ({ f, k: f.round + 0.5 }))).sort((a, b) => b.k - a.k)[0];
    if (latestAll) {
      const f = latestAll.f, home = FM.teamById(lg, f.homeId), away = FM.teamById(lg, f.awayId);
      const blank = { shots: 0, onTarget: 0, xg: 0, possession: 0 }, hs = (f.stats && f.stats[home.id]) || blank, as = (f.stats && f.stats[away.id]) || blank, tot = hs.possession + as.possession;
      lastCard = `<h2>Last result</h2><p class="desc">${f.cup ? 'League Cup · ' + esc((lg.cup.stages.find((s) => s.key === f.stage) || {}).label || '') : 'League · round ' + (f.round + 1)}</p><div class="fixture-big">${esc(home.name)} ${f.hg}-${f.ag} ${esc(away.name)}</div>${f.shootout ? '<p class="desc">' + esc((FM.teamById(lg, f.shootout.winnerId) || {}).name || '') + ' won ' + Math.max(f.shootout.home, f.shootout.away) + '–' + Math.min(f.shootout.home, f.shootout.away) + ' on penalties.</p>' : ''}
        <p class="desc">Shots ${hs.shots}-${as.shots} · On target ${hs.onTarget}-${as.onTarget} · xG ${hs.xg.toFixed(2)}-${as.xg.toFixed(2)} · Possession ${pct(hs.possession, tot)}-${pct(as.possession, tot)}</p>`;
    }
    const team = userTeam();
    const hurt = team.squad.filter(FM.isInjured), tired = team.players.filter((p) => !FM.isInjured(p) && FM.conditionOf(p) < 0.7);
    const hurtXI = team.players.filter(FM.isInjured);
    const fitCard = '<h2>Squad fitness</h2>' + (hurt.length ? '<div class="tablewrap"><table class="data"><tbody>' + hurt.map((p) => `<tr class="out"><td class="l">${esc(p.name)} (${p.natural})</td><td class="l">${esc(injuryText(p))}</td></tr>`).join('') + '</tbody></table></div>' : '<p class="desc">No injuries.</p>') +
      (hurtXI.length ? `<p class="note warnnote">${outList(hurtXI, ' (and in your starting line-up)')}. The best available replacement will start unless you change it on the Tactics page.</p>` : '') +
      (tired.length ? `<p class="desc">Tired starters: ${tired.map((p) => esc(shortName(p)) + ' ' + Math.round(100 * FM.conditionOf(p)) + '%').join(', ')}.</p><p class="note">Tired players slow down, make more mistakes and risk injury. Rest helps.</p>` : '<p class="note">The starting eleven is fresh.</p>');
    const latest = (world.league.news || []).slice(-3).reverse();
    const newsCard = '<h2>Latest news</h2>' + (latest.length ? latest.map((n) => `<div class="hyp"><div class="hyp-head"><span class="lvl ${n.mine ? 'alevel' : 'gcse'}">${esc(n.kind)}</span> <b>${esc(n.headline)}</b></div></div>`).join('') + '<div class="row"><button data-nav-news>All the news</button></div>' : '<p class="note">News appears after the first round of matches.</p>');
    const stH = seasonTables(lg, world.homeSeason), pastDivs = stH.sel === 'cur' ? null : stH.divs, tableDivs = pastDivs || divisions;
    const selectedLevel = tableDivs.some((d) => d.level === world.homeTableLevel) ? world.homeTableLevel : (tableDivs.some((d) => d.level === lg.divisionLevel) ? lg.divisionLevel : (tableDivs[0] && tableDivs[0].level));
    const shownRows = pastDivs ? ((pastDivs.find((d) => d.level === selectedLevel) || { rows: [] }).rows) : divisionRows[selectedLevel];
    const transfer = FM.transfer ? FM.transfer(lg) : lg.transfer, transferBudget = transfer && transfer.budget ? transfer.budget[me] || 0 : 0;
    const wageRoom = FM.wageRoom ? FM.wageRoom(lg, me) : 0;
    const board = lg.board || {}, currentPos = rows.findIndex((r) => r.id === me) + 1, leaguePlayed = rows.find((r) => r.id === me).p;
    const performance = !leaguePlayed ? 'The season has not started' : currentPos < (board.expectedPosition || currentPos) ? 'Ahead of expectations' : currentPos > (board.expectedPosition || currentPos) ? 'Below expectations' : 'Meeting expectations';
    const approval = (kind, value) => `<div class="approval-line"><span><b>${kind}</b><small>${esc(FM.approvalBand(value))}</small></span><div class="approval-track"><i style="width:${Math.max(0, Math.min(100, value))}%"></i></div><strong>${Math.round(value)}%</strong></div>`;
    const hv = world.homeBoard || 'table', hvTabs = `<div class="ld-tabs" role="tablist">${[['table', 'League table'], ['league', 'League stats'], ['club', 'Your club']].map(([k, t]) => `<button type="button" data-homeboard="${k}" class="${hv === k ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    const tableBody = hv === 'table' ? tableHtml(shownRows, true, selectedLevel) : (FM.leadersHtml ? FM.leadersHtml(lg, hv, selectedLevel) : '');
    const tableCard = `<div class="card home-league"><style>${FM.leadersCss || ''}</style><div class="card-title-row"><h2>${hv === 'table' ? 'League table' : hv === 'league' ? 'League stats' : 'Your club'}</h2><span class="row" style="gap:8px">${hv === 'table' ? seasonSelectHtml('homeSeasonSelect', stH) : ''}${hv === 'club' ? '' : `<select id="homeLeagueSelect" aria-label="Choose division">${tableDivs.map((d) => `<option value="${d.level}"${selectedLevel === d.level ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select>`}</span></div>${hvTabs}${tableBody}<div class="home-approvals">${approval('Public approval', Number.isFinite(lg.publicOpinion) ? lg.publicOpinion : 50)}</div></div>`;
    host.innerHTML = `<div class="two">
      <div style="display:grid;gap:16px"><div class="card">${next}</div><div class="card">${lastCard}</div>${cupCardHtml(lg)}<div class="card">${newsCard}</div></div>
      <div style="display:grid;gap:16px">${tableCard}</div></div>`;
    const seasonSel = host.querySelector('#homeSeasonSelect'); if (seasonSel) seasonSel.addEventListener('change', () => { world.homeSeason = seasonSel.value; renderHome(); });
    host.querySelectorAll('[data-homeboard]').forEach((b) => b.addEventListener('click', () => { world.homeBoard = b.dataset.homeboard; renderHome(); }));
    const leagueSelect = host.querySelector('#homeLeagueSelect'); if (leagueSelect) leagueSelect.addEventListener('change', () => { world.homeTableLevel = +leagueSelect.value; renderHome(); });
    const hp = host.querySelector('#homePreview'); if (hp) hp.addEventListener('click', () => setView('preview'));
    const nb = host.querySelector('[data-nav-news]'); if (nb) nb.addEventListener('click', () => setView('news'));
    const ns = host.querySelector('#newSeasonBtn'); if (ns) ns.addEventListener('click', () => { { const ex = FM.expiringContracts ? FM.expiringContracts(lg) : []; if (ex.length && !window.confirm('These players are in the last season of their contracts and will leave on free transfers if you carry on:' + String.fromCharCode(10, 10) + ex.map((q) => q.name + ' (' + FM.ageOf(q) + ')').join(', ') + String.fromCharCode(10, 10) + 'You can extend them in Recruitment, under Contracts. Carry on to the new season anyway?')) return; } ns.disabled = true; ns.textContent = 'Preparing the new season...'; if (FM.startNextSeason(lg)) { world.homeTableLevel = lg.divisionLevel; FM.saveLeague(lg); renderTop(); renderHome(); } });
  }

  // How many matches an injured player will still miss, counting from the next Saturday.
  function missesCount(until) {
    const today = FM.userFixtureToday(world.league);
    let sat = world.league.day + (today && !today.played ? 0 : 1); // today's match only counts if it has not been played yet
    while (sat % 7 !== 5) sat++;
    return Math.max(1, Math.ceil((until - sat) / 7));
  }
  const outWhy = (p) => (p && p.injury && p.injury.suspended ? 'suspended' : 'injured');
  const outList = (ps, tail) => { const g = { injured: [], suspended: [] }; ps.forEach((p) => g[outWhy(p)].push(p)); return Object.keys(g).filter((k) => g[k].length).map((k) => g[k].map((p) => esc(p.name)).join(', ') + (g[k].length > 1 ? ' are ' : ' is ') + k + (tail || '')).join('; '); };
  // How long a player is out, counted from the club's own fixtures: the league matches still to play before his injury (or ban) runs out, and the round he is back for.
  const injuryText = (p) => {
    if (!p.injury) return '';
    const lg = world.league, mine = lg.fixtures.filter((f) => !f.played && (f.homeId === lg.userId || f.awayId === lg.userId)).sort((x, y) => x.round - y.round);
    const dayOf = (f) => 5 + 7 * f.round, nf = FM.nextUserFixture ? FM.nextUserFixture(lg) : null, cupNext = !!(nf && nf.stage && !nf.played && !nf.preseason);   // a cup tie that is next is played before the next league match
    const out = mine.filter((f) => dayOf(f) < p.injury.until), back = mine.find((f) => dayOf(f) >= p.injury.until), n = out.length + (cupNext ? 1 : 0);
    if (!mine.length && !cupNext) return p.injury.name + ', out for the rest of the season';
    // said by round, so there is no doubt which match he is back for: he is marked injured until the day he recovers, which can be a few days before that match
    const days = Math.max(1, p.injury.until - FM.today), when = back ? 'back for round ' + (back.round + 1) : 'back next season';
    if (!n) return p.injury.name + ', ' + when + ' (' + days + (days === 1 ? ' day' : ' days') + ' to go, so he is available for it)';
    return p.injury.name + ', out for the next ' + (n === 1 ? 'match' : n + ' matches') + (cupNext ? ' (the cup tie included)' : '') + ', ' + when;
  };
  const condClass = (p) => (FM.isInjured(p) ? 'out' : FM.conditionOf(p) < 0.6 ? 'low' : '');

  // ---------- league and squad ----------
  // The League Cup as the manager sees it: every tie played so far with its score (and the shootout when there was one), the next tie or when the next draw is made, and the
  // whole tree to open. Cup matches are not in the league's fixtures, so they have to be shown from here.
  const cupWinnerId = (f) => (f.shootout ? f.shootout.winnerId : f.hg > f.ag ? f.homeId : f.awayId);
  const cupScoreText = (f) => (f.played ? f.hg + ' - ' + f.ag + (f.shootout ? ' (' + f.shootout.home + '–' + f.shootout.away + ' on pens)' : '') : 'v');
  function cupCardHtml(lg) {
    const cup = lg.cup; if (!cup) return '';
    const me = lg.userId, label = (key) => ((cup.stages.find((s) => s.key === key) || {}).label || key);
    const mine = (cup.fixtures || []).filter((f) => f.homeId === me || f.awayId === me), out = mine.find((f) => f.played && cupWinnerId(f) !== me);
    const line = (f) => { const h = FM.teamById(lg, f.homeId), a = FM.teamById(lg, f.awayId); return `<div class="res ${f.homeId === me || f.awayId === me ? 'me' : ''}"><span>${esc(h ? h.name : '')}</span><b>${cupScoreText(f)}</b><span>${esc(a ? a.name : '')}</span></div>`; };
    const next = FM.cupUserFixture ? FM.cupUserFixture(lg) : null, pending = cup.drawPending && cup.stages.find((s) => s.key === cup.drawPending);
    let status;
    if (cup.completed) status = out ? 'The League Cup is over for this season. ' + esc(label(out.stage)) + ' was as far as you got.' : 'The League Cup is over: you won it.';
    else if (out) status = 'Knocked out in the ' + esc(label(out.stage)) + '.';
    else if (next) status = 'Next: ' + esc(label(next.stage)) + ', ' + esc(FM.teamById(lg, next.homeId).name) + ' v ' + esc(FM.teamById(lg, next.awayId).name) + '. It is played after league round ' + (next.round + 1) + '.';
    else if (pending) status = 'The draw for the ' + esc(pending.label) + ' is made after league round ' + (pending.afterLeagueRound + 1) + ', and your tie is played straight after it.';
    else status = '';
    // what each round pays: the money earned so far, and what is still to play for (more every round, a win paying far more than a defeat)
    const paid = cup.prizes || [], earned = paid.reduce((t, x) => t + (x.prize || 0), 0), gateIn = paid.reduce((t, x) => t + (x.tickets || 0), 0), played = new Set(mine.filter((f) => f.played).map((f) => f.stage));
    const ladder = FM.cupPrizeMoney ? cup.stages.map((st, i) => ({ st, i, win: FM.cupPrizeMoney(lg, i, true), lose: FM.cupPrizeMoney(lg, i, false) })).filter((x) => !played.has(x.st.key)) : [];
    const money = (v) => (FM.money ? FM.money(v) : '£' + v + 'm');
    const prizeHtml = `<div class="cup-prize"><h3>Prize money</h3>${paid.length ? `<p class="desc">Earned so far: <b>${money(earned)}</b> in prizes${gateIn ? ' and about £' + Math.round(gateIn / 1000) + 'k from the gates' : ''}, all in your transfer budget.</p>` : '<p class="note">Nothing earned yet. Every round pays, and the money goes straight into your transfer budget.</p>'}${ladder.length && !out && !cup.completed ? `<table class="data"><thead><tr><th class="l">Round</th><th>Win</th><th>Lose</th></tr></thead><tbody>${ladder.map((x) => `<tr${next && next.stage === x.st.key ? ' class="me"' : ''}><td class="l">${esc(x.st.label)}</td><td>${money(x.win)}</td><td>${money(x.lose)}</td></tr>`).join('')}</tbody></table>` : ''}</div>`;
    const tieMoney = (f) => { const x = paid.find((q) => q.stage === f.stage); return x ? `<div class="note">${f.homeId === me ? 'Home' : 'Away'}: prize ${money(x.prize)} · gate £${Math.round(x.tickets / 1000)}k</div>` : ''; };
    return `<div class="card"><h2>League Cup</h2><p class="desc">${status}</p>${mine.length ? '<div class="rounds">' + mine.map((f) => `<div><h3>${esc(label(f.stage))}</h3>${line(f)}${tieMoney(f)}</div>`).join('') + '</div>' : '<p class="note">No tie has been played yet.</p>'}${prizeHtml}<details style="margin-top:10px"><summary>The whole cup</summary>${FM.cupTreeHtml ? FM.cupTreeHtml(lg) : ''}</details></div>`;
  }
  // The tables of every season there is: the current one, the ones played in this save, and the one simulated before the first (25/26 when the first is 26/27).
  const seasonName = (s) => (25 + s) + '/' + (26 + s);
  function seasonTables(lg, want) {
    if (lg.prior && lg.prior.v !== 2 && FM.applyBakedPrior) FM.applyBakedPrior(lg);   // a save from before last season matched the promotions and relegations gets the new one
    const hist = lg.seasonHistory || [], pr = lg.prior && lg.prior.divisions ? lg.prior : null;
    const opts = [{ v: 'cur', t: seasonName(lg.season || 1) + ' (this season)' }].concat(hist.slice().reverse().map((h) => ({ v: 'h' + h.season, t: seasonName(h.season) }))).concat(pr ? [{ v: 'prior', t: seasonName(0) + ' (before you arrived)' }] : []);
    const sel = opts.some((o) => o.v === want) ? want : 'cur';
    let divs = null;
    if (sel === 'prior') divs = pr.divisions.map((d) => ({ level: d.level, name: d.name, rows: d.table.map((r) => ({ id: r.id, name: r.name, p: r.P, w: r.W, d: r.D, l: r.L, gf: r.GF, ga: r.GA, pts: r.Pts, form: [] })) }));
    else if (sel !== 'cur') divs = ((hist.find((h) => 'h' + h.season === sel) || {}).divisions || []).map((d) => ({ level: d.level, name: d.name, rows: d.rows.map((r) => Object.assign({ form: [] }, r)) }));
    return { opts, sel, divs };
  }
  const seasonSelectHtml = (id, st) => `<select id="${id}" aria-label="Season">${st.opts.map((o) => `<option value="${o.v}"${o.v === st.sel ? ' selected' : ''}>${esc(o.t)}</option>`).join('')}</select>`;
  function renderLeague() {
    const lg = world.league, host = el('view-league'), me = lg.userId;
    const rows = FM.tableRows(lg);
    const rounds = {};
    lg.fixtures.forEach((f) => { (rounds[f.round] = rounds[f.round] || []).push(f); });
    const nextRound = FM.nextUserFixture(lg) ? FM.nextUserFixture(lg).round : 13;
    const keys = Object.keys(rounds).map(Number).filter((r) => r <= nextRound + 1).sort((a, b) => b - a);
    const roundHtml = keys.map((r) => `<div><h3>Round ${r + 1}</h3>` + rounds[r].map((f) => {
      const h = FM.teamById(lg, f.homeId), a = FM.teamById(lg, f.awayId);
      return `<div class="res ${f.homeId === me || f.awayId === me ? 'me' : ''}"><span>${esc(h.name)}</span><b>${f.played ? f.hg + ' - ' + f.ag : 'v'}</b><span>${esc(a.name)}</span></div>`;
    }).join('') + '</div>').join('');
    const fr = (lg.friendlies || []).filter((f) => f.played);
    const friendlyCard = fr.length ? `<div class="card"><h2>Pre-season friendlies</h2><p class="note">These did not count toward the table.</p><div class="rounds">${fr.map((f) => `<div class="res ${f.homeId === me || f.awayId === me ? 'me' : ''}"><span>${esc(FM.teamById(lg, f.homeId).name)}</span><b>${f.hg} - ${f.ag}</b><span>${esc(FM.teamById(lg, f.awayId).name)}</span></div>`).join('')}</div></div>` : '';
    const stt = seasonTables(lg, world.tableSeason), sel = stt.sel;
    let tableBody = tableHtml(rows, false, lg.divisionLevel), divPick = '';
    if (sel !== 'cur') {
      const divs = stt.divs, dl = divs.some((d) => d.level === world.tableLevel) ? world.tableLevel : (divs.some((d) => d.level === lg.divisionLevel) ? lg.divisionLevel : (divs[0] && divs[0].level)), dv = divs.find((d) => d.level === dl);
      divPick = `<select id="lgDiv" aria-label="Division">${divs.map((d) => `<option value="${d.level}"${d.level === dl ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select>`;
      tableBody = dv ? tableHtml(dv.rows, false, dv.level) : '<p class="note">No table was kept for that season.</p>';
    }
    const picker = `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">${seasonSelectHtml('lgSeason', stt)}${divPick}</div>`;
    host.innerHTML = `<div class="two"><div class="card"><div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap"><h2>League table</h2>${picker}</div>${tableBody}</div><div style="display:grid;gap:16px"><div class="card"><h2>Results and fixtures</h2><div class="rounds">${roundHtml}</div></div>${cupCardHtml(lg)}${friendlyCard}</div></div>`;
    const ss = host.querySelector('#lgSeason'); if (ss) ss.addEventListener('change', () => { world.tableSeason = ss.value; renderLeague(); });
    const dd = host.querySelector('#lgDiv'); if (dd) dd.addEventListener('change', () => { world.tableLevel = +dd.value; renderLeague(); });
  }
  // The ratings that matter for each kind of player, and how each of them compares with the whole league's players in that position.
  const SQ_STATS = { GK: ['gk'], CB: ['pace', 'tackling', 'heading', 'composure'], FB: ['pace', 'tackling', 'passing', 'stamina', 'dribbling'], DM: ['tackling', 'passing', 'stamina', 'composure'], CM: ['passing', 'dribbling', 'stamina', 'tackling'], AM: ['passing', 'dribbling', 'finishing', 'composure'], WF: ['pace', 'dribbling', 'finishing', 'passing'], ST: ['finishing', 'pace', 'heading', 'composure'] };
  function squadMarks(players) {
    const lg = world.league, pool = lg ? [].concat.apply([], lg.teams.map((t) => t.squad || [])) : players;
    const cache = {}, marks = {};
    const dist = (g, s) => {
      const k = g + ':' + s; if (cache[k]) return cache[k];
      const v = pool.filter((q) => q.natural === g && q.ratings).map((q) => FM.shown(q.ratings[s])), n = v.length;
      if (n < 6) return (cache[k] = null);
      const m = v.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / n) || 1;
      return (cache[k] = { m, sd });
    };
    players.forEach((p) => (SQ_STATS[p.natural] || []).forEach((s) => {
      const d = dist(p.natural, s); if (!d || !p.ratings || p.ratings[s] == null) return;
      const z = (FM.shown(p.ratings[s]) - d.m) / d.sd;
      if (z >= 0.9) (marks[p.id] = marks[p.id] || {})[s] = 'good'; else if (z <= -0.9) (marks[p.id] = marks[p.id] || {})[s] = 'bad';
    }));
    return marks;
  }
  FM.squadMarks = squadMarks;
  function renderSquad() {
    const team = userTeam(), host = el('view-squad');
    const onPitch = team.players.slice().sort((a, b) => a.index - b.index);
    const all = onPitch.concat(team.bench);
    // Green and red give a feel for the squad at a glance: a number is green when it is clearly above, and red when it is clearly below, what
    // the other players in the league who play the same position have, in the ratings that matter for that position.
    const marks = squadMarks(all);
    // high potential: room to grow well beyond what he is now, and a ceiling that is high in its own right
    const highPot = (p) => FM.potentialOf(p) >= 85 && FM.potentialOf(p) - FM.abilityOf(p) >= 8;
    const cell = (p, stat, text) => { const k = marks[p.id] && marks[p.id][stat]; return `<td${k ? ' class="hl-' + k + '" title="' + (k === 'good' ? 'Well above' : 'Well below') + ' the other ' + p.natural + 's in the league"' : ''}>${text}</td>`; };
    const row = (p) => `<tr class="player-row" data-player="${p.id}" tabindex="0"><td>${portraitCache[p.id] ? `<img class="squad-thumb" src="${portraitCache[p.id]}" alt="">` : `<span class="squad-thumb fallback">${esc(p.name.split(/\s+/).map((x) => x[0]).slice(0, 2).join(''))}</span>`}</td><td class="l">${p.number}</td><td class="l"><button class="player-link" data-player="${p.id}">${esc(p.name)}</button>${captain && p.id === captain.id ? ' <span class="cap-badge" title="Captain">C</span>' : ''}</td><td class="l">${esc(p.nation)}</td><td class="l">${p.natural}</td><td class="l">${p.slotKey ? p.slotKey : 'Bench'}</td><td class="l">${{ right: 'Right', left: 'Left', both: 'Both' }[p.foot] || ''}</td><td>${p.height || '-'}</td><td class="${condClass(p)}">${Math.round(100 * FM.conditionOf(p))}%</td><td class="l ${FM.isInjured(p) ? 'out' : ''}">${FM.isInjured(p) ? esc(injuryText(p)) : 'Fit'}</td>
      <td>${FM.ageOf(p)}</td><td><b>${FM.abilityOf(p)}</b></td><td${highPot(p) ? ' class="hl-good" title="High potential: far more to come"' : ''}>${FM.potentialOf(p)}</td><td class="l"><span class="dv-bar" title="${FM.abilityOf(p)} of a possible ${FM.potentialOf(p)}"><i style="width:${Math.min(100, Math.round(100 * FM.abilityOf(p) / Math.max(1, FM.potentialOf(p))))}%"></i></span></td><td>${FM.money(FM.valueOf(p))}</td>${cell(p, 'pace', FM.shown(p.ratings.pace))}${cell(p, 'dribbling', FM.shown(p.ratings.dribbling))}${cell(p, 'passing', FM.shown(p.ratings.passing))}${cell(p, 'finishing', FM.shown(p.ratings.finishing))}${cell(p, 'tackling', FM.shown(p.ratings.tackling))}${cell(p, 'heading', FM.shown(p.ratings.heading))}${cell(p, 'composure', FM.shown(p.ratings.composure))}${cell(p, 'stamina', p.ratings.stamina ? FM.shown(p.ratings.stamina) : '-')}${cell(p, 'gk', p.natural === 'GK' ? FM.shown(p.ratings.gk) : '-')}
      <td>${p.stats.apps}</td><td>${p.stats.goals}</td><td>${p.stats.shots}</td><td>${p.stats.yellows}</td><td>${p.stats.reds}</td></tr>`;
    const captain = FM.captainOf(world.league, team);
    const selected = all.find((p) => p.id === world.profilePlayerId) || captain || all[0];
    const head = `<thead><tr><th>Player</th><th class="l">#</th><th class="l">Name</th><th class="l">Nation</th><th class="l">Pos</th><th class="l">Now</th><th class="l">Foot</th><th title="Height in cm. Taller players are better in the air.">Ht</th><th>Cond</th><th class="l">Fitness</th><th title="Age in years">Age</th><th title="What he is worth to a team now, out of 100, in his natural position">Ability</th><th title="The most he can reach, out of 100">Potential</th><th class="l" title="How much of his potential he has reached">Growth</th><th title="What he is worth on the transfer market">Value</th><th>Pac</th><th>Dri</th><th>Pas</th><th>Fin</th><th>Tck</th><th>Hea</th><th>Com</th><th>Sta</th><th>GK</th><th>Apps</th><th>Goals</th><th>Shots</th><th>YC</th><th>RC</th></tr></thead>`;
    const GROUPS = [['Goalkeepers', ['GK']], ['Defenders', ['CB', 'FB']], ['Midfielders', ['DM', 'CM', 'AM']], ['Forwards', ['WF', 'ST']]];
    const open = world.squadOpen || (world.squadOpen = {});
    const groups = GROUPS.map(([title, kinds]) => {
      const list = all.filter((p) => kinds.indexOf(p.natural) >= 0);
      if (!list.length) return '';
      return `<details class="sq-group" data-group="${title}"${open[title] === false ? '' : ' open'}><summary>${title} <small>${list.length} player${list.length === 1 ? '' : 's'}</small></summary><div class="tablewrap"><table class="data">${head}<tbody>${list.map(row).join('')}</tbody></table></div></details>`;
    }).join('');
    const capIntro = !world.league.captainIntroSeen ? `<div class="cap-modal" role="dialog" aria-modal="true" aria-label="A message from your assistant manager"><div class="card cap-intro"><div class="cap-intro-who"><span class="squad-thumb fallback">FM</span><div><b>Francesco Moretti</b><small>Assistant manager</small></div></div><p>“Salve, mister, and welcome. I am Francesco, your assistant. I will be at your side all season: after every match I will tell you honestly how it went, and help you see what the numbers are saying.</p><p>This is the squad. Look through it when you have a moment, then open Analysis to see where we stand, and Tactics to prepare for our first game. Buona fortuna.”</p><button type="button" class="cap-intro-ok">Grazie, Francesco</button></div></div>` : '';
    host.innerHTML = `<div class="sq-layout"><div class="sq-main">${capIntro}<div id="playerProfile"></div><div class="card"><div class="row" style="justify-content:space-between"><h2>${esc(team.name)}: squad of ${all.length}</h2></div>
      <p class="sq-key"><span><i class="g"></i>Well above the other players in the league in that position</span><span><i class="r"></i>Well below</span></p>
      ${groups}
      </div></div>
      </div>`;
    const openPlayer = (id) => { world.profilePlayerId = id; renderSquad(); const pp = el('view-squad').querySelector('#playerProfile'); if (pp && pp.scrollIntoView) pp.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
    host.querySelectorAll('[data-player]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openPlayer(b.dataset.player); }));
    host.querySelectorAll('.sq-group').forEach((d) => d.addEventListener('toggle', () => { open[d.dataset.group] = d.open; }));
    // the pop-up sits on the body so it is centred on what is in view, whatever the page around it is doing
    document.querySelectorAll('body > .cap-modal').forEach((n) => n.remove());
    const capModal = host.querySelector('.cap-modal');
    if (capModal) document.body.appendChild(capModal);
    const okBtn = document.querySelector('.cap-modal .cap-intro-ok');
    if (okBtn) okBtn.addEventListener('click', () => { const mm = document.querySelector('body > .cap-modal'); if (mm) mm.remove(); world.league.captainIntroSeen = true; saveSoon(); renderSquad(); });
    renderPlayerProfile(team, selected, host.querySelector('#playerProfile'));
    ensurePortraitsLoaded(all);
  }

  const PORTRAIT_STORE = 'lm_football_ashford_portraits_v4';
  const PORTRAIT_KEY = (id) => 'v4:' + id;
  const portraitCache = (() => { try { return JSON.parse(localStorage.getItem(PORTRAIT_STORE) || '{}') || {}; } catch (e) { return {}; } })();
  let portraitDbPromise = null;
  function portraitDb() {
    if (!window.indexedDB) return Promise.resolve(null);
    if (!portraitDbPromise) portraitDbPromise = new Promise((resolve) => {
      const req = indexedDB.open('lastmind-football-media', 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('portraits')) req.result.createObjectStore('portraits'); };
      req.onsuccess = () => resolve(req.result); req.onerror = () => resolve(null);
    });
    return portraitDbPromise;
  }
  async function ensurePortraitsLoaded(players) {
    if (world.portraitsLoaded || world.portraitsLoading) return;
    world.portraitsLoading = true;
    const db = await portraitDb();
    if (db) for (const p of players) if (!portraitCache[p.id]) await new Promise((resolve) => { const req = db.transaction('portraits').objectStore('portraits').get(PORTRAIT_KEY(p.id)); req.onsuccess = () => { if (req.result) portraitCache[p.id] = req.result; resolve(); }; req.onerror = resolve; });
    world.portraitsLoaded = true; world.portraitsLoading = false;
    if (world.view === 'squad') renderSquad();
  }
  function portraitFallback(p) { return `<div class="player-portrait fallback">${esc(p.name.split(/\s+/).map((x) => x[0]).slice(0, 2).join(''))}</div>`; }
  function renderPlayerProfile(team, p, host) {
    if (!p || !host) return;
    const ashford = (FM.originalClubName ? FM.originalClubName(team) : team.name) === 'Ashford Rovers', image = ashford && portraitCache[p.id];
    const ratings = [['Pace',p.ratings.pace],['Dribbling',p.ratings.dribbling],['Passing',p.ratings.passing],['Finishing',p.ratings.finishing],['Tackling',p.ratings.tackling],['Heading',p.ratings.heading],['Composure',p.ratings.composure],['Stamina',p.ratings.stamina],['Goalkeeping',p.ratings.gk]].filter((x) => x[1] != null);
    const capBtnHook = () => { const b = host.querySelector('.cap-make'); if (b) b.addEventListener('click', () => { world.league.captains = world.league.captains || {}; world.league.captains[team.id] = b.dataset.cap; saveSoon(); renderSquad(); }); };
    host.innerHTML = `<article class="player-profile card"><div id="profilePortrait">${image ? `<img class="player-portrait" src="${image}" alt="Portrait of ${esc(p.name)}">` : portraitFallback(p)}</div><div><span class="eyebrow">${esc(team.name)} · #${p.number}</span><h2 class="profile-name">${esc(p.name)}</h2><p class="desc">${esc(p.nation)} · ${p.natural} · ${p.height || '—'} cm · ${p.foot || '—'} foot</p>${FM.captainOf(world.league, team) && FM.captainOf(world.league, team).id === p.id ? '<p class="cap-line"><span class="cap-badge">C</span> Club captain</p>' : (team.id === world.league.userId ? '<p class="cap-line"><button type="button" class="cap-make" data-cap="' + p.id + '">Make captain</button></p>' : '')}<div class="profile-stats"><b>${FM.playerRating(p).toFixed(1)}<small>Overall</small></b><b>${Math.round(100 * FM.conditionOf(p))}%<small>Condition</small></b><b>${p.stats.apps}<small>Apps</small></b><b>${p.stats.goals}<small>Goals</small></b></div></div><div class="attribute-grid">${ratings.map(([n,v]) => `<div><span>${n}</span><b>${FM.shown(v)}</b><i style="--v:${v}%"></i></div>`).join('')}</div></article><div id="pfHost"></div>`;
    capBtnHook();
    // the transfer list: on the squad page too, straight from the player's profile
    if (team.id === world.league.userId) { const art = host.querySelector('article'); if (art) { art.insertAdjacentHTML('beforeend', '<div class="pf-list" style="grid-column:1/-1;margin-top:10px">' + transferListHtml(p) + '</div>'); wireTransferList(host, p, () => renderSquad()); } }
    if (FM.renderForm) FM.renderForm(host.querySelector('#pfHost'), world.league, p, team);
  }

  // ---------- the tactics page ----------
  // One page, used on any preparation day and again when the match is paused. Changes apply to the rest of the match.
  const PREP_TABS = [
    ['squad', '1. Squad and formation'], ['build', '2. Build-up'], ['midfield', '3. Play through midfield'], ['final', '4. Final third'],
    ['transdef', '5. Defensive transition'], ['organised', '6. Organised defending'], ['transatt', '7. Attacking transition'], ['setpieces', 'Set pieces'],
  ];
  // In a match: the squad, then the shape in each phase of play.
  // The other side has changed how it plays: say so, and offer to go straight to the part of our own tactics that answers it.
  function showTacticAlert(a) {
    let stack = document.getElementById('tacAlerts'); if (!stack) { stack = document.createElement('div'); stack.id = 'tacAlerts'; document.body.appendChild(stack); }   // alerts stack up and stay until dismissed
    while (stack.children.length >= 4) stack.firstChild.remove();
    const box = document.createElement('div'); box.className = 'tac-alert'; box.setAttribute('role', 'alert');
    box.innerHTML = `<b>${esc(a.text)}</b><p>${esc(a.advice)}</p><div class="tac-alert-row"><button type="button" class="primary" data-go>${esc(a.label)}</button><button type="button" data-x>Dismiss</button></div>`;
    stack.appendChild(box);
    const gone = () => { if (box.parentNode) box.remove(); };
    box.querySelector('[data-x]').addEventListener('click', gone);
    box.querySelector('[data-go]').addEventListener('click', () => { gone(); world.tab = a.tab; renderTactics(); const t = document.getElementById('tactics'); if (t && t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    if (!document.getElementById('tacAlertCss')) { const st = document.createElement('style'); st.id = 'tacAlertCss'; st.textContent = '#tacAlerts{position:fixed;right:18px;bottom:18px;z-index:9000;display:flex;flex-direction:column;gap:10px;max-width:360px}.tac-alert{padding:14px 16px;background:#16241e;color:#f4ede0;border:1px solid var(--gold,#f2c14e);box-shadow:0 14px 34px rgba(0,0,0,.5);display:grid;gap:8px}.tac-alert b{color:#fff;font-size:.98rem;line-height:1.4}.tac-alert p{margin:0;font-size:.9rem;line-height:1.5;color:#d9d2c4}.tac-alert-row{display:flex;gap:8px;flex-wrap:wrap}.tac-alert-row button{flex:1 1 auto}'; document.head.appendChild(st); }
  }
  const MATCH_TABS = [['squad', 'Squad and substitutes'], ['build', 'Build-up'], ['midfield', 'Through midfield'], ['final', 'Final third'], ['organised', 'Defending']];
  const TEST_TABS = [['build','Build-up'],['midfield','Midfield'],['final','Final third'],['press','Pressing their build-up'],['organised','Defending your third'],['transdef','Defensive transition'],['transatt','Attacking transition']];
  // Each tab with a board shows the team in that phase of play.
  const BOARD_KEY = { squad: 'shape', build: 'build', midfield: 'midfield', final: 'final', organised: 'without' };
  const PHASE_TEXT = {
    shape: 'The team set up in its formation. Choose the formation here, and drag one player onto another to swap them (a shirt dropped anywhere else springs back). Every other phase follows from this shape and your instructions, and is where you place players by hand.',
    build: 'The team with the ball close to its own goal, which is why the ball starts beside the goalkeeper. These positions apply while the ball is in the team\'s own third, and the team moves toward the final-third positions as the ball goes forward. The ball here is only a guide, so you can drag it to picture other situations. A shirt you drag moves for this phase only, and only as far as the player could run from his other positions. A shirt with a gold dot has been placed by hand.',
    midfield: 'This phase starts from the positions chosen in build-up. Move the shirts again to show how the team plays through midfield; these become the starting positions for the final third. Each shirt position is an instruction in itself, so it does not need to be repeated in writing.',
    final: 'The team with the ball near the opposition goal. Attackers can stand on the edge of the box or inside it, but they are held at the offside line, and the same instructions apply as in every other phase.',
    transAtt: 'The few seconds just after winning the ball, before the team settles. This is where the first runs are made, so positions here pull players toward where the attack will go.',
    transDef: 'The few seconds just after losing the ball. Players here are pulled toward the positions that cut the counter-attack off, or toward the ball if the team presses.',
    press: 'The team pressing the opposition while they build from their own end. Place the shirts where you want each player to engage; their positions define how high and wide the press is.',
    without: 'The team without the ball, set to defend. The positions of the back line define its height, and the spread of the shirts defines the defensive width.',
  };
  // Every stage of play has two diagrams, each with the ball: how the team stands at the start of the stage and how it stands by the end. The
  // possession stages are one chain, so the end of one is the start of the next (the first diagram of the next page is the last of this one and
  // cannot be changed there). `locked` marks a diagram that belongs to another page.
  const BOARD_PAIRS = {
    build: [
      { key: 'build', title: 'The start: a goal kick', note: 'Where everyone stands before the ball is played. How the team then plays out is decided by the instructions below; where it gets to is worked out from them and shown on the next page.' },
      { key: 'buildEnd', title: 'Building out: the ball reaches midfield', note: 'Worked out from the goal kick and the instructions.' },
    ],
    midfield: [
      { key: 'buildEnd', title: '1. The start: where the build-up ended', locked: 'build', note: 'Set on the Build-up page.' },
      { key: 'midfield', title: '2. Through midfield: the ball is at the edge of the final third', note: 'How the team gets the ball up to the final third. This is where the final third starts.' },
    ],
    final: [
      { key: 'midfield', title: '1. The start: where the move through midfield ended', locked: 'midfield', note: 'Set on the Play through midfield page.' },
      { key: 'final', title: '2. Creating and taking a chance', note: 'How the team gets into the box and scores.' },
    ],
    organised: [
      { key: 'without', title: '1. They have the ball in midfield', note: 'How the team is set while the opposition are still some way from your goal.' },
      { key: 'withoutEnd', title: '2. They have the ball near your goal', note: 'How the team defends the area once the attack arrives.' },
    ],
    transdef: [
      { key: 'transDef', title: '1. The moment the ball is lost', note: 'Where everyone stands the instant you lose it.' },
      { key: 'transDefEnd', title: '2. A few seconds later', note: 'The shape you want to have reached.' },
    ],
    transatt: [
      { key: 'transAtt', title: '1. The moment the ball is won', note: 'Where everyone stands the instant you win it.' },
      { key: 'transAttEnd', title: '2. The attack is under way', note: 'Where the team wants to be a few seconds into the break.' },
    ],
  };
  const PAIR_TITLE = { build: 'Build-up from a goal kick', midfield: 'Play through midfield', final: 'The final third', organised: 'Organised defending', transdef: 'Defensive transition', transatt: 'Attacking transition' };
  // Draws the two diagrams of a page into the given host, and redraws them when asked.
  // Each stage has a first diagram that is fixed (the goal kick for build-up; for the stages after it, where the stage before ended) and a second
  // diagram where the stage ends. The second one can have more than one version: the default, and any "page" the manager adds, each with a label
  // and a condition the match checks. The stage after then shows one starting diagram for every version of the end before it.
  const DEF_ENDS = { withoutEnd: true, transDefEnd: true };
  function mountPair(host, team, tab, instr) {
    FM.ensurePages(team);
    const pair = BOARD_PAIRS[tab], startDef = pair[0], endDef = pair[1], endKey = endDef.key;
    // Tactics now have one clear version per phase. Older saves may still
    // contain conditional pages, so collapse them into the default view.
    team.pages[endKey] = [];
    const conds = tab === 'build' ? FM.BUILD_CONDS : (DEF_ENDS[endKey] ? FM.SCENARIO_CONDS_DEF : FM.SCENARIO_CONDS);
    const pagesOf = (k) => (team.pages && team.pages[k]) || [];
    team.pageDefaults = team.pageDefaults || {};
    const dfl = team.pageDefaults[endKey] = Object.assign({ label: 'Default page', cond: 'always' }, team.pageDefaults[endKey] || {});
    // When a page is chosen by how the opposition line up, the shirts are the ones dragged into place on its own diagram.
    const shapeNote = (pg) => (pg.cond === 'opp_shape' ? `<p class="note scn-shape">${pg.oppSig ? 'Their shape for this page is saved from the shirts you placed. Drag their shirts on its diagram to change it.' : 'Drag the opposition shirts on this page\'s diagram to show how they should line up when it applies.'}</p>` : '');
    const withKey = (k, pg) => (pg.id ? k + '#' + pg.id : k);
    const pname = (pg) => FM.pageName(team, endKey, pg && pg.id ? pg : null);
    const condOpts = (cur) => conds.map((c) => `<option value="${c.key}"${c.key === cur ? ' selected' : ''}>${esc(c.label)}</option>`).join('');
    // the starting diagrams: one fixed one, or one for each version of the end of the stage before (those are drawn on that stage's page)
    const prev = startDef.locked ? [{ id: null, label: 'Default page' }].concat(pagesOf(startDef.key)) : null;
    let starts = prev
      ? prev.map((pg) => ({ key: withKey(startDef.key, pg), locked: true, def: startDef, label: FM.pageName(team, startDef.key, pg.id ? pg : null) }))
      : [{ key: startDef.key, locked: false, def: startDef, label: null }];   // the goal kick is the start of the build-up, and is shown beside where it ends
    // The build-up has no default page: the pages are the ways the opposition may press that the manager has prepared for. Anything else is
    // set up from the formation, following the instructions of the nearest prepared page.
    const buildPages = false;
    const ends = (buildPages ? [] : [{ id: null, label: dfl.label, cond: dfl.cond }]).concat(pagesOf(endKey)).map((pg) => ({ key: withKey(endKey, pg), locked: false, def: endDef, pg }));
    if (buildPages) starts = ends.map((e) => ({ key: withKey('build', e.pg), locked: false, def: startDef, label: null, pg: e.pg, pgLink: e.pg }));
    // When a fixed start sits beside the end with its name and condition above it, the start carries an invisible copy of that row, so the two
    // diagrams begin at the same height.
    const levelWithEnd = buildPages || (starts.length === 1 && ends.length === 1);
    const holdHead = '';
    // Kept only to read old saved tactics; conditional-page controls are no
    // longer rendered and every phase now has one editable version.
    const presetLabel = (key) => ((conds.concat(FM.LINKED_CONDS).find((c) => c.key === key) || {}).label || '');
    const condKey = (h) => (h.from ? (h.extra || '') : (h.cond && h.cond !== 'always' ? h.cond : ''));
    const extraText = (h) => { const k = condKey(h); return k === 'custom' ? (h.custom && h.custom.text) || '' : k ? ((h.custom && h.custom.text) || presetLabel(k)) : ''; };
    const extraLabel = (h) => { const k = condKey(h); return k === 'custom' ? ((h.custom && (h.custom.summary || h.custom.text)) || 'Your own condition') : k ? ((h.custom && (h.custom.summary || h.custom.text)) || presetLabel(k)) : (h.from ? 'No extra condition' : 'No condition'); };
    const extraNote = (h) => { const k = condKey(h); return k === 'custom' ? (h.custom && h.custom.when ? 'Understood as: ' + (h.custom.summary || h.custom.text) + '.' : 'Not set yet, so this page is not used until it is.') : k ? '' : (h.from ? 'It is used whenever the stage before ended on the page it follows.' : ''); };
    // The build-up: a drop-down of the ways the opposition may press the goal kick, nothing to type
    const presetField = () => '';
    const ddFieldFree = () => '';
    const ddField = (h, id) => (tab === 'build' ? presetField(h, id) : ddFieldFree(h, id));
    const ddNote = (h, id) => (tab === 'build' ? '' : `<p class="note scn-custom-note" data-extra-note="${id}">${esc(extraNote(h))}</p>`);
    const customRow = (holder, id) => {
      const c = holder.custom || {};
      return `<div class="scn-custom"><input type="text" class="scn-custom-text" maxlength="200" placeholder="Say when, in your own words: for example when our full-backs have stepped high and we are drawing" value="${esc(c.text || '')}" data-custom-text="${id}" aria-label="When this page should be used"><button type="button" data-custom-go="${id}">${c.when ? 'Update' : 'Save'}</button></div><p class="note scn-custom-note" data-custom-note="${id}">${c.when ? 'Understood as: ' + esc(c.summary || c.text) + '.' : 'Not set yet, so this page is not used until it is.'}</p>`;
    };
    // Old saves can still be read, but no extra pages can be created.
    const startIdOf = (e) => (e.pg && e.pg.from) || 'default';
    const addAbove = () => '';
    const figure = (f, n) => `<figure class="bp${f.locked ? ' locked' : ''}" data-fig="${n}">
        ${buildPages ? '' : addAbove(f)}${!f.pg && levelWithEnd ? holdHead : ''}
        ${buildPages ? '' : `<figcaption><b>${esc(starts.length || !f.pg ? f.def.title : f.def.title.replace(/^\d+\.\s*/, ''))}</b><span class="note">${esc(f.label ? 'From the stage before: ' + f.label : f.def.note)}</span></figcaption>`}
        <div class="board-host" id="board${n}"></div>${f.locked ? '' : `<div class="row"><button data-reset="${f.key}">Reset this diagram</button></div>`}
      </figure>`;
    // One start and one end sit side by side. Otherwise the starts are along the top and the ends (the versions of the second diagram) below
    // them. Every diagram has its own instruction box directly beneath it, the same width as the diagram; a start that is alone at the top has
    // its box beside it instead.
    const all = buildPages ? starts : starts.concat(ends);
    const fig = (list, offset) => list.map((f, k) => figure(f, offset + k));
    const row = (items, cls) => `<div class="board-pair${cls ? ' ' + cls : ''}">${items.join('')}</div>`;
    const box = (n) => `<div class="bp bp-instr" id="dgInstr${n}"></div>`;
    const startBox = (n) => (starts[n].locked ? '<div class="bp bp-spacer"></div>' : box(n));
    const loneStart = starts.length === 1 && ends.length >= 2;
    let html;
    const addTop = '';
    if (buildPages && !starts.length) html = addTop + '<p class="note scn-empty">Add a page for each way the opposition might press your goal kick. Anything you have not prepared for, the team sets up from its formation.</p>';
    else if (buildPages) html = addTop + (starts.length === 1 ? row([figure(starts[0], 0)], 'solo') + row([box(0)], 'solo') : `<div class="board-pair cols" style="--n:${Math.min(starts.length, 3)}">` + starts.map((s, i) => `<div class="scn-col">${figure(s, i)}${box(i)}</div>`).join('') + '</div>');   // several pages sit side by side, each with its own box under it
    else if (!starts.length) html = ends.length === 1 ? row(fig(ends, 0), 'solo') + row([box(0)], 'solo') : row(fig(ends, 0), 'ends-row') + row(ends.map((e, i) => box(i)));
    else if (starts.length === 1 && ends.length === 1) html = row(fig(all, 0), 'linked') + row([startBox(0), box(1)]);
    else if (loneStart) html = row(fig(starts, 0).concat(starts[0].locked ? [] : [box(0)])) + row(fig(ends, 1), 'ends-row') + row(ends.map((e, i) => box(1 + i)));
    else {
      // several starts: a column for each, its own diagram on top and the pages that follow it underneath
      const startId = (s) => (s.key.indexOf('#') > 0 ? s.key.slice(s.key.indexOf('#') + 1) : 'default');
      const ids = starts.map(startId);
      const colOf = (e) => { const k = ids.indexOf(startIdOf(e)); return k < 0 ? 0 : k; };
      html = `<div class="board-pair cols" style="--n:${starts.length}">` + starts.map((s, i) => `<div class="scn-col">${figure(s, i)}${s.locked ? '' : box(i)}${ends.map((e, j) => (colOf(e) === i ? figure(e, starts.length + j) + box(starts.length + j) : '')).join('')}</div>`).join('') + '</div>';
    }
    host.innerHTML = `<div class="scn">${html}</div>`;
    // An arrow from each starting diagram to the end diagram that follows it (labelled with the page it came from), so it is plain which version
    // of the stage before leads to which version of this one.
    const drawArrows = () => {
      const scn = host.querySelector('.scn');
      if (!scn) return;
      const old = scn.querySelector('.scn-arrows'); if (old) old.remove();
      const figOf = (k) => scn.querySelector('figure.bp[data-fig="' + k + '"]');
      if (!starts.length || scn.querySelectorAll('figure.bp').length < 2) return;
      const seenStart = {};
      const o = scn.getBoundingClientRect(), W = Math.round(o.width), H = Math.round(o.height);
      const R = (el) => { const r = el.getBoundingClientRect(); return { l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top, cx: (r.left + r.right) / 2 - o.left, cy: (r.top + r.bottom) / 2 - o.top }; };
      let svg = '<defs><marker id="scnArr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#F2C14E"/></marker></defs>';
      ends.forEach((e, j) => {
        let i = buildPages ? j : 0;
        if (!buildPages && e.pg.from && e.pg.from !== 'default') { const k = starts.findIndex((s) => s.key.slice(s.key.indexOf('#') + 1) === e.pg.from && s.key.indexOf('#') > 0); if (k >= 0) i = k; }
        if (!buildPages && seenStart[i]) return; seenStart[i] = true;
        const sf = figOf(i), ef = figOf(starts.length + j);
        if (!sf || !ef) return;
        const label = starts[i].label || pname(e.pg) || '';
        const sr = R(sf), er = R(ef), rs = R(sf.parentElement), re = R(ef.parentElement);
        let d, mx, my;
        const sameParent = sf.parentElement === ef.parentElement, sameRow = sameParent && Math.abs(sr.t - er.t) < 20;
        if (sameRow) {   // side by side: straight across the gap, at the height of the middle of the pitch
          const bs = R(sf.querySelector('.board-host')), y = bs.cy;
          d = `M${sr.r + 4},${y} L${er.l - 6},${y}`; mx = (sr.r + er.l) / 2; my = y;
        } else {
          const x1 = sr.cx, y1 = (sameParent ? sr.b : rs.b) + 4, x2 = er.cx, y2 = (sameParent ? er.t : re.t) - 6, ym = (y1 + y2) / 2;
          d = Math.abs(x1 - x2) < 4 ? `M${x1},${y1} L${x2},${y2}` : `M${x1},${y1} C${x1},${ym} ${x2},${ym} ${x2},${y2}`;
          mx = (x1 + x2) / 2; my = ym;
        }
        svg += `<path d="${d}" fill="none" stroke="#F2C14E" stroke-width="3.5" stroke-linecap="round" marker-end="url(#scnArr)" opacity="0.95"/>`;
        if (label && !sameRow) {
          const text = label.length > 40 ? label.slice(0, 39) + '…' : label, w = Math.max(56, text.length * 6.9 + 18);
          svg += `<g><rect x="${(mx - w / 2).toFixed(1)}" y="${(my - 11).toFixed(1)}" width="${w.toFixed(1)}" height="22" rx="11" fill="#1A232D" stroke="#F2C14E" stroke-width="1.5"/><text x="${mx.toFixed(1)}" y="${(my + 4.5).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" font-family="Arial,sans-serif" fill="#F1EAD6">${esc(text)}</text></g>`;
        }
      });
      scn.insertAdjacentHTML('beforeend', `<svg class="scn-arrows" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${svg}</svg>`);
    };
    const draw = () => { if (!host.isConnected) return; all.forEach((f, n) => drawBoard(host.querySelector('#board' + n), team, f.key, { locked: f.locked, fit: true, big: !starts.length && ends.length === 1 })); drawArrows(); };
    draw();
    // The instruction box under one diagram. It is drawn again when a page is renamed, so its title follows the name as it is typed.
    const renderBox = (n) => {
      const f = all[n], at = host.querySelector('#dgInstr' + n);
      if (DEMO_MODE) { if (at) at.remove(); return; }
      if (!instr || !f || !at) return;
      {
        // where the shirts are for this box's diagram: from its start to its end, which is what Haiku is given along with the wording
        const startKeyFor = n < starts.length ? f.key : (f.pg.from && f.pg.from !== 'default' ? startDef.key + '#' + f.pg.from : startDef.key);
        const endKeyFor = n < starts.length ? endKey : f.key;
        const positions = () => team.players.map((p) => ({ number: p.number, name: p.name, slot: p.slotKey || '', start: FM.phasePos(team, p, startKeyFor), end: FM.phasePos(team, p, endKeyFor) }));
        if (n < starts.length) {
          if (f.locked) return;   // a start that came from the stage before has no box of its own: that stage's end page has it
          FM.renderInstructions(at, team, instr.hooks, { stage: instr.stage, part: buildPages ? null : 'start', fromId: null, pageId: buildPages ? (f.pgLink.id || 'default') : undefined, title: buildPages ? (ends.length > 1 ? 'How we build up: ' + pname(f.pgLink) : 'How we build up') : 'Instructions: the start', applies: buildPages ? 'applies to the whole build-up on this page: centrally or wide, short or long, who to find' : 'applies to the first part of this stage', positions });
        } else {
          const pgId = f.pg.id || 'default';
          FM.renderInstructions(at, team, instr.hooks, { stage: instr.stage, part: 'end', pageId: pgId, pageLabel: ends.length > 1 ? pname(f.pg) : null, title: ends.length > 1 ? 'Instructions: ' + pname(f.pg) : 'Instructions: the end', applies: ends.length > 1 ? 'applies to the end of this stage, on this page only' : 'applies to the end of this stage', positions });
        }
      }
    };
    all.forEach((f, n) => renderBox(n));
    host.querySelectorAll('[data-reset]').forEach((b) => b.addEventListener('click', () => { FM.clearPhase(team, b.dataset.reset); if (team.phaseBall) delete team.phaseBall[b.dataset.reset]; saveSoon(); renderTactics(); }));
    const endIndex = (id) => (buildPages ? 0 : starts.length) + ends.findIndex((e) => (e.pg.id || null) === (id || null));
    host.querySelectorAll('[data-def-label]').forEach((inp) => inp.addEventListener('input', () => { const v = inp.value.trim().slice(0, 40); dfl.label = v || 'Default page'; dfl.named = !!v; saveSoon(); renderBox(endIndex(null)); }));
    host.querySelectorAll('[data-preset]').forEach((sel) => sel.addEventListener('change', () => {
      const id = sel.dataset.preset, h = id === 'default' ? dfl : pagesOf(endKey).find((x) => x.id === id);
      if (!h) return;
      h.cond = sel.value; h.custom = null; h.extra = null; if (id !== 'default') h.named = false; else h.named = false;
      saveSoon(); renderTactics();
    }));
    host.querySelectorAll('[data-def-cond]').forEach((sel) => sel.addEventListener('change', () => { dfl.cond = sel.value; saveSoon(); renderTactics(); }));
    host.querySelectorAll('[data-add-after]').forEach((addBtn) => addBtn.addEventListener('click', () => {
      team.pages[endKey] = team.pages[endKey] || [];
      if (starts.length > 1 && !buildPages) {
        // a page that follows this start diagram: it is used when the stage before ended there and whatever is written for it holds
        team.pages[endKey].push({ id: 's' + Date.now().toString(36), label: 'Another page', cond: 'from_prev', from: addBtn.dataset.addAfter, extra: 'custom', custom: null, added: true });
        saveSoon(); renderTactics(); return;
      }
      const used = new Set(team.pages[endKey].map((x) => x.cond).concat([dfl.cond])), c = conds.find((x) => x.key !== 'always' && x.key !== 'opp_shape' && !used.has(x.key)) || conds[1];
      team.pages[endKey].push({ id: 's' + Date.now().toString(36), label: c.label.replace(/^The /, '').replace(/^./, (ch) => ch.toUpperCase()), cond: c.key, named: false });
      saveSoon(); renderTactics();
    }));
    host.querySelectorAll('[data-scn-label]').forEach((inp) => inp.addEventListener('input', () => {
      const pg = pagesOf(endKey).find((x) => x.id === inp.dataset.scnLabel); if (!pg) return;
      const v = inp.value.trim().slice(0, 40); pg.label = v || pg.label || 'Page'; pg.named = !!v; saveSoon();
      const n = endIndex(pg.id); renderBox(n);
    }));
    // a condition described in words: read once when it is saved, and kept as the situation the match checks
    host.querySelectorAll('[data-custom-go]').forEach((btn) => btn.addEventListener('click', async () => {
      const id = btn.dataset.customGo, holder = id === 'default' ? dfl : pagesOf(endKey).find((x) => x.id === id);
      if (!holder) return;
      const input = host.querySelector('[data-custom-text="' + id + '"]'), note = host.querySelector('[data-custom-note="' + id + '"]');
      const text = (input.value || '').trim();
      if (text.length < 3) { note.textContent = 'Write when this page should be used first.'; return; }
      btn.disabled = true; note.textContent = 'Reading it…';
      try {
        const opp = instr && instr.hooks && instr.hooks.opp ? instr.hooks.opp() : null;
        const out = { when: {}, summary: text };
        holder.custom = { text, when: out.when || {}, summary: out.summary || text };
        saveSoon(); renderTactics();
      } catch (err) { btn.disabled = false; note.textContent = err.message || 'LastMind could not read that just now. Try again.'; }
    }));
    // a following page's own condition: the box is empty for none, and whatever is written in it is read once and kept
    const holderOf = (id) => (id === 'default' ? dfl : pagesOf(endKey).find((x) => x.id === id));
    const setNone = (h) => { if (h.from) h.extra = null; else h.cond = 'always'; h.custom = null; };
    const saveExtra = async (id) => {
      const h = holderOf(id); if (!h) return;
      const input = host.querySelector('[data-extra-text="' + id + '"]'), note = host.querySelector('[data-extra-note="' + id + '"]'), btn = host.querySelector('[data-extra-go="' + id + '"]');
      const text = (input.value || '').trim();
      if (!text) { setNone(h); saveSoon(); renderTactics(); return; }
      if (text === extraText(h)) return;
      if (text.length < 3) { note.textContent = 'Say when this page should be used, or choose no condition.'; return; }
      btn.disabled = true; note.textContent = 'Reading it…';
      try {
        const opp = instr && instr.hooks && instr.hooks.opp ? instr.hooks.opp() : null;
        const presets = (h.from ? FM.LINKED_CONDS : conds).filter((c) => !['always', 'none', 'custom', 'opp_shape', 'from_prev'].includes(c.key)).map((c) => ({ key: c.key, label: c.label }));
        const out = { when: {}, summary: text, preset: null };
        const key = out.preset && presets.some((p) => p.key === out.preset) ? out.preset : 'custom';
        if (h.from) h.extra = key; else h.cond = key;
        h.custom = { text, when: out.when || {}, summary: out.summary || text };
        saveSoon(); renderTactics();
      } catch (err) { btn.disabled = false; note.textContent = err.message || 'LastMind could not read that just now. Try again.'; }
    };
    host.querySelectorAll('[data-extra-go]').forEach((b) => b.addEventListener('click', () => saveExtra(b.dataset.extraGo)));
    host.querySelectorAll('[data-dd-none]').forEach((b) => b.addEventListener('click', () => {
      const h = holderOf(b.dataset.ddNone); if (!h) return;
      setNone(h); saveSoon(); renderTactics();
    }));
    host.querySelectorAll('[data-dd-btn]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const panel = b.parentNode.querySelector('.scn-dd-panel'), open = panel.hidden;
      host.querySelectorAll('.scn-dd-panel').forEach((pn) => { pn.hidden = true; });
      host.querySelectorAll('[data-dd-btn]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
      panel.hidden = !open; b.setAttribute('aria-expanded', String(open));
      if (open) { const i = panel.querySelector('input'); if (i) i.focus(); }
    }));
    host.querySelectorAll('.scn-dd-panel').forEach((pn) => pn.addEventListener('click', (e) => e.stopPropagation()));
    const closeDd = (e) => {
      if (!host.isConnected) { document.removeEventListener('click', closeDd); return; }
      host.querySelectorAll('.scn-dd-panel').forEach((pn) => { pn.hidden = true; });
      host.querySelectorAll('[data-dd-btn]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
    };
    document.addEventListener('click', closeDd);
    host.querySelectorAll('[data-extra-text]').forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); saveExtra(i.dataset.extraText); } }));
    host.querySelectorAll('[data-scn-cond]').forEach((sel) => sel.addEventListener('change', () => {
      const pg = pagesOf(endKey).find((x) => x.id === sel.dataset.scnCond); if (!pg) return;
      pg.cond = sel.value; saveSoon(); renderTactics();
    }));
    host.querySelectorAll('[data-scn-del]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.scnDel, pg = pagesOf(endKey).find((x) => x.id === id); if (!pg) return;
      if (!confirm('Remove "' + pname(pg) + '" and its diagram?')) return;
      team.pages[endKey] = team.pages[endKey].filter((x) => x.id !== id);
      const k = endKey + '#' + id;
      if (team.phasePos) delete team.phasePos[k];
      if (team.phaseBall) delete team.phaseBall[k];
      if (buildPages) { const sk = 'build#' + id; if (team.phasePos) delete team.phasePos[sk]; if (team.phaseBall) delete team.phaseBall[sk]; }
      saveSoon(); renderTactics();
    }));
    world.redrawBoards = draw;
  }
  let boardResizeTimer = null, boardResizeW = 0;
  // One instruction box for each tactics page of the stage (the default page, then the ones the manager added), each applying only while its
  // own page is in use.
  function renderPageInstructions(host, team, hooks, tab, stage) {
    if (!host) return;
    if (DEMO_MODE) { host.innerHTML = ''; return; }
    FM.ensurePages(team);
    const pair = BOARD_PAIRS[tab], endKey = pair && pair[1].key;
    const dfl = (team.pageDefaults && team.pageDefaults[endKey]) || { label: 'Default page' };
    const pages = [{ id: 'default', label: dfl.label || 'Default page' }].concat(((team.pages && team.pages[endKey]) || []).map((p) => ({ id: p.id, label: p.label })));
    host.innerHTML = pages.map((p, i) => `<div class="page-instr" id="pageInstr${i}"></div>`).join('');
    pages.forEach((p, i) => FM.renderInstructions(host.querySelector('#pageInstr' + i), team, hooks, { stage, pageId: p.id, pageLabel: pages.length > 1 ? p.label : null }));
  }
  window.addEventListener('resize', () => { clearTimeout(boardResizeTimer); boardResizeTimer = setTimeout(() => { if (world.redrawBoards && Math.abs(window.innerWidth - boardResizeW) > 2) world.redrawBoards(); boardResizeW = window.innerWidth; }, 150); });
  const PHASE_CODE = { build: 'B', midfield: 'M', final: 'F', without: 'D' };
  // [key, label, left end, right end, min, max, what it does]
  const SLIDER_TABS = {
    squad: [],
    build: [],
    midfield: [],
    final: [
    ],
    transatt: [
      ['counterAttack', 'After winning the ball', 'Hold shape and build', 'Counter at once', 0, 1, 'For about eight seconds after a win, passes go forward faster and with more risk, before things settle.'],
    ],
    transdef: [],
    press: [],
    without: [
      ['tackleAggression', 'Tackling', 'Stay on feet', 'Go in hard', 0, 1, 'More challenges, but more fouls and more cards.'],
      ['offsideTrap', 'Offside trap', 'Do not play it', 'Step up together', 0, 1, 'Catches more runners who are only just onside, but a mistimed step leaves a gap.'],
    ],
  };

  // Surname only, shortened, so labels stay readable on a phone.
  const boardName = (p) => { const n = p.name.split(' ').slice(1).join(' ') || p.name; return n.length > 10 ? n.slice(0, 9) + '.' : n; };
  const KITNUM = (team) => 'background:' + team.kit.shirt + ';color:' + team.kit.number;
  const overall = (p) => { const r = p.ratings; return p.natural === 'GK' ? r.gk : Math.round((r.pace + r.dribbling + r.passing + r.finishing + r.tackling) / 5); };
  const inLive = () => world.match && world.match.clock > 0 && world.match.phase !== 'fulltime';

  // Puts back everything "Use default tactics" replaced.
  function undoDefaultTactics(team) {
    const u = world.undoDefaults; if (!u || !team) return;
    restorePlan(team, u.plan);
    Object.keys(u.extra).forEach((k) => { if (u.extra[k] !== undefined) team[k] = JSON.parse(JSON.stringify(u.extra[k])); else delete team[k]; });
    if (FM.ensurePages) FM.ensurePages(team);
    world.league.prepPhaseMax = u.prep.max; world.league.prepStep = u.prep.step; world.testing = u.testing; world.tab = u.tab; world.selSlot = null;
    world.undoDefaults = null;
    saveSoon(); renderTactics(); renderPrepFlow(); window.scrollTo(0, 0);
  }
  // the shape of the team in every phase, as one string, to tell whether it was changed
  function shapeSig(team) { return team ? JSON.stringify([team.phasePos || {}, team.shape || {}, team.phaseBall || {}, team.formationKey]) : ''; }
  function capturePlan(team, name) {
    return { id: 'plan-' + Date.now(), name, savedAt: Date.now(), formationKey: team.formationKey, formationLabel: team.formationLabel || null,
      tactics: JSON.parse(JSON.stringify(team.tactics)), shape: JSON.parse(JSON.stringify(team.shape || {})), phasePos: JSON.parse(JSON.stringify(team.phasePos || {})), phaseBall: JSON.parse(JSON.stringify(team.phaseBall || {})), pages: JSON.parse(JSON.stringify(team.pages || {})), pageDefaults: JSON.parse(JSON.stringify(team.pageDefaults || {})), rules: JSON.parse(JSON.stringify(team.rules || [])),
      players: team.players.map((p) => ({ id: p.id, roleId: p.roleId, options: JSON.parse(JSON.stringify(p.options || {})), instr: JSON.parse(JSON.stringify(p.instr || {})) })) };
  }
  function restorePlan(team, plan) {
    if (!plan) return;
    if (plan.formationKey !== team.formationKey) FM.setFormation(team, plan.formationKey);
    if (plan.formationLabel) team.formationLabel = plan.formationLabel; else delete team.formationLabel;
    team.tactics = Object.assign(FM.defaultTactics(), JSON.parse(JSON.stringify(plan.tactics || {})));
    team.shape = JSON.parse(JSON.stringify(plan.shape || {})); team.phasePos = JSON.parse(JSON.stringify(plan.phasePos || {})); team.phaseBall = JSON.parse(JSON.stringify(plan.phaseBall || {})); team.pages = JSON.parse(JSON.stringify(plan.pages || {})); team.pageDefaults = JSON.parse(JSON.stringify(plan.pageDefaults || {})); team.scenarios = JSON.parse(JSON.stringify(plan.scenarios || [])); team.defScenarios = JSON.parse(JSON.stringify(plan.defScenarios || [])); FM.ensurePages(team); team.rules = JSON.parse(JSON.stringify(plan.rules || []));
    (plan.players || []).forEach((saved) => { const p = team.players.find((x) => x.id === saved.id); if (p) { if (saved.roleId && FM.ROLES[saved.roleId]) p.roleId = saved.roleId; p.options = JSON.parse(JSON.stringify(saved.options || {})); p.instr = JSON.parse(JSON.stringify(saved.instr || {})); } });
  }
  // Saved match plans. Picking one applies it to the team straight away (it is what plays the next game), and "Save current plan" writes the
  // team as it now stands back into the picked plan; "Save as new plan" keeps the picked one and makes another.
  function renderPlanBar(team) {
    if (!FM.SHOW_PLAN_BAR) { const hb = el('planBar'); if (hb) { hb.innerHTML = ''; hb.hidden = true; } return; }   // the plan is kept automatically as you change the team
    const host = el('planBar'), lg = world.league, plans = lg.tacticalPlans = lg.tacticalPlans || [];
    const active = plans.find((p) => p.id === lg.activePlanId) || null;
    if (!active) lg.activePlanId = null;
    host.innerHTML = `<select id="planSelect" aria-label="Saved tactical plans"><option value="">Saved match plans</option>${plans.map((p) => `<option value="${p.id}"${active && active.id === p.id ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select><button id="savePlan" class="primary" title="${active ? 'Write the team as it is now into this plan' : 'Save the team as it is now as a new plan'}">${active ? 'Update plan' : 'Save as new plan'}</button><button id="newPlan" title="Start a new plan from a clean slate: only what you do from here is in it">New plan</button>${active ? '<button id="saveNewPlan">Save as new plan</button>' : ''}<button id="loadPlan"${active ? '' : ' disabled'} title="Discard changes since the plan was saved">Restore</button><button id="deletePlan"${active ? '' : ' disabled'}>Delete</button>${world.planNote ? `<span class="note plan-active" role="status">${esc(world.planNote)}</span>` : ''}${active ? `<span class="note plan-active">Playing the next game with “${esc(active.name)}”.</span>` : ''}`;
    world.planNote = '';
    const select = host.querySelector('#planSelect');
    select.addEventListener('change', () => {
      const plan = plans.find((p) => p.id === select.value);
      lg.activePlanId = plan ? plan.id : null;
      if (plan) { restorePlan(team, plan); world.selSlot = null; world.scn = {}; }   // the drawing pages start again from the plan's positions
      saveSoon(); renderTactics();
    });
    const saveNew = () => {
      const name = prompt('Name this tactical plan:', 'Plan ' + (plans.length + 1));
      if (!name || !name.trim()) return;
      const plan = capturePlan(team, name.trim());
      plans.push(plan); lg.activePlanId = plan.id; lg.labCtx = plan.id + '|' + ((nextOpponent() || {}).name || '');   // a copy of the team as it is: the tests still apply
      saveSoon(); renderTactics();
    };
    // New plan: the team goes back to its formation's defaults (positions, settings, pages, instructions; the squad and shape are kept), and from
    // here everything done belongs to this plan alone. The other plans are not touched.
    host.querySelector('#newPlan').addEventListener('click', () => {
      if (!confirm('Start a new plan from a clean slate? Positions, settings and instructions go back to the defaults for your formation, and only what you do from here will be in the new plan. Your other plans are kept.')) return;
      const name = prompt('Enter plan name (for example Plan ' + (plans.length + 1) + '):', 'Plan ' + (plans.length + 1));
      if (!name || !name.trim()) return;
      team.tactics = FM.defaultTactics();
      team.phasePos = {}; team.phaseBall = {}; team.pages = {}; team.pageDefaults = {};
      team.scenarios = []; team.defScenarios = []; team.scenarioEnd = {}; team.scenarioInfo = {}; team.scenarioBall = {}; team.scenarioEvidence = {}; team.scenarioDefEvidence = {};
      team.rules = [];
      if (FM.inferShapeTactics) FM.inferShapeTactics(team);
      const plan = capturePlan(team, name.trim());
      plans.push(plan); lg.activePlanId = plan.id; lg.labCtx = plan.id + '|' + ((nextOpponent() || {}).name || '');
      world.scn = {}; world.selSlot = null; world.planNote = '“' + plan.name + '” started: only what you do now is in it.';
      saveSoon(); renderTactics();
    });
    host.querySelector('#savePlan').addEventListener('click', () => {
      if (!active) { saveNew(); return; }
      // updating asks for the plan's name (the current one is offered, e.g. "Plan 1") and then says it has been updated
      const name = prompt('Enter plan name (for example Plan 1):', active.name);
      if (name == null) return;
      const clean = name.trim() || active.name;
      Object.assign(active, capturePlan(team, clean), { id: active.id });
      lg.activePlanId = active.id; world.planNote = '“' + clean + '” updated.'; saveSoon(); renderTactics();
    });
    const sn = host.querySelector('#saveNewPlan'); if (sn) sn.addEventListener('click', saveNew);
    host.querySelector('#loadPlan').addEventListener('click', () => { if (!active) return; restorePlan(team, active); world.selSlot = null; world.scn = {}; saveSoon(); renderTactics(); });
    host.querySelector('#deletePlan').addEventListener('click', () => { if (!active || !confirm('Delete the saved plan “' + active.name + '”?')) return; lg.tacticalPlans = plans.filter((p) => p.id !== active.id); lg.activePlanId = null; saveSoon(); renderTactics(); });
  }

  // The tests belong to the opposition they were run against and to the match plan that was in use: a different opponent (the next game), or a
  // different saved plan picked, starts the tests afresh. The earlier runs are kept in an archive, not thrown away.
  function syncLabContext() {
    const lg = world.league; if (!lg) return;
    const opp = nextOpponent(); if (!opp) return;
    const ctx = (lg.activePlanId || 'current') + '|' + opp.name;
    if (lg.labCtx !== undefined && lg.labCtx !== null && lg.labCtx !== ctx) {
      const had = (lg.labRuns || []).length || Object.keys(lg.phaseLabRuns || {}).some((k) => (lg.phaseLabRuns[k] || []).length);
      if (had) { lg.labArchive = (lg.labArchive || []).concat([{ ctx: lg.labCtx, at: Date.now(), build: lg.labRuns || [], phases: lg.phaseLabRuns || {} }]).slice(-12); }
      lg.labRuns = []; lg.phaseLabRuns = {}; world.phaseLabs = {};
    }
    lg.labCtx = ctx;
  }
  function renderTactics() {
    if (!world.league) return;
    syncLabContext();
    // Dropping a shirt (or any change on the page) redraws it; stay where the manager was on the same page, and start at the top on a new one.
    const keepY = world._tacTab === world.tab && world._tacTesting === world.testing ? (window.scrollY || document.documentElement.scrollTop || 0) : null;
    const keepX = window.scrollX || document.documentElement.scrollLeft || 0;
    try { renderTacticsInner(); } finally {
      world._tacTab = world.tab; world._tacTesting = world.testing;
      if (keepY != null) window.scrollTo(keepX, keepY);
    }
  }
  function renderTacticsInner() {
    const team = userTeam();
    if (FM.inferShapeTactics && !(world.view === 'match' && world.match)) FM.inferShapeTactics(team);   // in a match, moving a player moves only him: the side's line and width are not re-worked
    // During a match the board under the pitch is the squad and formation page, with the substitutes on the side: no tabs, no tests, no plans.
    // In a match the pages are the squad and the substitutes, and where the team stands in each phase of play as it is playing now: drag a
    // shirt to change it and the team plays from there. (No ball, no opposition, no tests: those are for the preparation.)
    const inMatch = world.view === 'match';
    if (!inMatch && !world.match) team.attackDir = 1;   // between matches the team always faces the way the boards are drawn (a match that swapped ends must not leave it reversed)
    if (inMatch) { world.testing = false; if (MATCH_TABS.every(([k]) => k !== world.tab)) world.tab = 'squad'; }
    el('tabs').hidden = false; el('planBar').hidden = inMatch;
    const head = document.querySelector('#tactics .tac-head h2'); if (head) head.textContent = inMatch ? (world.tab === 'squad' ? 'Squad and substitutes' : 'Positions in play') : 'Tactics';
    renderPlanBar(team);
    el('subInfo').textContent = '';
    el('subInfo').hidden = true;
    if (world.backToTests && !world.testing && !inMatch) {
      const si = el('subInfo'); si.hidden = false;
      si.innerHTML = '<button type="button" class="primary" id="backToTests">Back to tests</button> <span>Make your change here, then go back and test it again.</span>';
      const bb = si.querySelector('#backToTests');
      bb.addEventListener('click', () => { const ph = world.backToTests.phase; world.backToTests = null; world.testing = true; world.tab = ph; if (world.phaseLabs && world.phaseLabs[ph]) { world.phaseLabs[ph].view = 'results'; world.phaseLabs[ph].toAgain = true; } renderTactics(); renderPrepFlow(); });
    }
    // arriving at the tests afresh shows the controls (and what we recommend), not the last reading
    if (world.testing && world._tacTesting !== true) Object.keys(world.phaseLabs || {}).forEach((k) => { const lg0 = world.league, rr = k === 'build' ? (lg0.labRuns || []) : ((lg0.phaseLabRuns || {})[k] || []); if (!world.phaseLabs[k].busy) world.phaseLabs[k].view = rr.length ? 'results' : 'setup'; });
    const tabs = inMatch ? MATCH_TABS : world.testing ? TEST_TABS : PREP_TABS;
    const progressKey = world.testing ? 'testPhaseMax' : 'prepPhaseMax', maxPhase = world.league[progressKey] || 0;
    // A step you have visited and moved on from turns green.
    // In the testing phase every test is open at once (they are largely the same statistical work, so only one has to be done), and a test you have
    // run turns green.
    const testRuns = (k) => (k === 'build' ? (world.league.labRuns || []) : ((world.league.phaseLabRuns || {})[k] || [])).length > 0;
    el('tabs').innerHTML = tabs.map(([k, label], i) => inMatch
      ? `<button data-tab="${k}" data-phase-index="${i}" class="${world.tab === k ? 'on' : ''}">${label}</button>`
      : world.testing
      ? `<button data-tab="${k}" data-phase-index="${i}" class="${world.tab === k ? 'on' : (testRuns(k) ? 'done' : '')}">${label}</button>`
      : `<button data-tab="${k}" data-phase-index="${i}" class="${world.tab === k ? 'on' : (i < maxPhase ? 'done' : '')}">${label}</button>`).join('');
    el('tabs').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.phaseIndex; world.tab = b.dataset.tab;
      if (inMatch) { world.selSlot = null; renderTactics(); return; }
      if (!world.testing) {
        world.league[progressKey] = Math.max(world.league[progressKey] || 0, i + 1);
        if (i >= 6) world.league.prepStep = Math.max(world.league.prepStep || 0, 2);
      }
      saveSoon(); renderTactics(); renderPrepFlow();
    }));
    if (!inMatch && world.undoDefaults) { el('tabs').insertAdjacentHTML('beforeend', '<button type="button" id="undoDefaultsTop" class="take-back" title="Put back everything the default tactics replaced">Undo default tactics</button>'); el('undoDefaultsTop').addEventListener('click', () => undoDefaultTactics(team)); }
    clearInterval(world.liveTimer); { const exOld = el('phaseExtras'); if (exOld) exOld.remove(); if (world.phaseObs) { try { world.phaseObs.disconnect(); } catch (e) { /* none */ } world.phaseObs = null; } }
    if (inMatch) (['build', 'midfield', 'final', 'organised'].indexOf(world.tab) >= 0 ? renderLiveBoard(team, world.tab) : renderBoardTab(team, world.tab));
    else if (world.testing) renderTestPhase(team, world.tab);
    else if (world.tab === 'setpieces') renderSetPieces(team);
    else if (FM.renderPlanTab && ['build', 'midfield', 'final', 'organised', 'transdef', 'transatt'].indexOf(world.tab) >= 0) { mountPhaseExtras(team, world.tab); FM.renderPlanTab(el('tabBody'), team, world.tab, { save: saveSoon, openPlayer: (slot) => { const p = team.players.find((q) => q.slotKey === slot); if (p) { world.selSlot = p; world.selBench = null; world.tab = 'squad'; renderTactics(); } }, opp: (key) => { const sc = scoutFor(), cells = sc && oppCellsFor(sc, key); return cells ? { cells, opp: sc.opp, kit: FM.kitAgainst(sc.opp, userTeam()) } : null; }, report: (key) => { const sc = scoutFor(); if (!sc || !FM.tacticsPhaseReportHtml) return ''; const base = FM.baseKey(key), cells = oppCellsFor(sc, key); let cond = pageCondOf(key); if (cond === 'opp_press') cond = 'opp_high'; else if (cond === 'opp_sit') cond = 'opp_low'; if (cond === 'always') cond = oppTacticCond(sc.opp, base) || (base === 'build' ? 'opp_mid' : null); return FM.tacticsPhaseReportHtml(world.league, sc.opp.id, base, { cells: cells || undefined, tacticValue: sc.opp.tactics && OPP_TACTIC_FOR[base] ? sc.opp.tactics[OPP_TACTIC_FOR[base]] : undefined, label: cond ? COND_LABEL[cond] : '', why: cond ? oppWhy(sc.opp, base, cond) : '' }); } }); }
    else if (world.tab === 'transdef' || world.tab === 'transatt') renderTransitionTab(team, world.tab);
    else if (['build', 'midfield', 'final', 'organised'].indexOf(world.tab) >= 0 && FM.renderScenario && nextOpponent()) renderScenarioTab(team, world.tab);
    else renderBoardTab(team, world.tab);
  }

  // The defensive block is one choice for the whole defending side of the game: where the team stands when the other side have the ball
  // (the organised defending board), where it stands to press their build-up, and how hard it presses. It moves both boards, the settings the
  // match uses, and so what the team does in the game.
  function applyBlock(team, kind) {
    const target = { low: 0.2, mid: 0.3, high: 0.38 }[kind];
    const backs = team.players.filter((p) => p.group === 'CB' || p.group === 'FB'), now = backs.reduce((s, p) => s + FM.phasePos(team, p, 'without').d, 0) / Math.max(1, backs.length), shift = target - now;
    team.players.forEach((p) => {
      const q = FM.phasePos(team, p, 'without'); FM.setPhasePos(team, p, 'without', kind === 'low' && p.group !== 'GK' ? FM.defaultPhasePos(team, p, 'withoutLow') : { d: Math.max(.03, Math.min(p.group === 'CB' ? .44 : .82, q.d + shift)), w: q.w });   // a low block puts every outfield player in his own half
      // how high they stand to press a build-up is read off the two default shapes: the full press, and the block they drop into; mid is between
      if (p.group !== 'GK') { const hi = FM.defaultPhasePos(team, p, 'press'), lo = FM.defaultPhasePos(team, p, 'pressLow'), f = { high: 1, mid: 0.6, low: 0 }[kind]; FM.setPhasePos(team, p, 'press', { d: Math.max(.05, Math.min(.92, lo.d + (hi.d - lo.d) * f)), w: hi.w }); }
    });
    team.tactics.block = kind;
    team.tactics.pressing = kind === 'high' ? .82 : kind === 'mid' ? .5 : .22;
    team.tactics.pressBuildUp = kind === 'high' ? .85 : kind === 'mid' ? .45 : .1;
    FM.inferShapeTactics(team);
    world.scn = world.scn || {}; world.scn.press = null; world.scn.organised = null;   // the examples start again from the new block
  }
  const blockWord = (t) => (t.block ? t.block : (t.pressBuildUp == null ? .4 : t.pressBuildUp) >= .7 ? 'high' : (t.pressBuildUp == null ? .4 : t.pressBuildUp) >= .3 ? 'mid' : 'low');
  // Build-up, through midfield and the final third are prepared by showing the phase against the opposition (see scenario.js).
  function renderScenarioTab(team, tab) {
    const host = el('tabBody');
    const defTab = tab === 'organised', sub = defTab ? (world.defSub || 'press') : tab;
    const blk = defTab ? blockWord(team.tactics) : '';
    host.innerHTML = (defTab ? '<div class="def-sub" role="tablist"><button data-sub="press" class="' + (sub === 'press' ? 'on' : '') + '">1. Pressing their build-up</button><button data-sub="organised" class="' + (sub === 'organised' ? 'on' : '') + '">2. Defending your third</button></div>' : '') + '<div id="scnHost"></div>' + (DEMO_MODE ? '' : '<div id="scnInstr"></div>');
    host.querySelectorAll('[data-sub]').forEach((b) => b.addEventListener('click', () => { world.defSub = b.dataset.sub; renderScenarioTab(team, tab); }));
    world.scn = world.scn || {};
    FM.renderScenario(host.querySelector('#scnHost'), team, nextOpponent(), sub, { store: world.scn, save: saveSoon, applied: (done) => {
      FM.inferShapeTactics(team); renderPrepFlow();
      // "Use this and go on to ..." takes you to that phase's page
      const nk = done && done.nextKey, nb = nk && el('tabs').querySelector('button[data-tab="' + nk + '"]');
      if (nk === 'organised' && tab === 'organised') { world.defSub = 'organised'; renderScenarioTab(team, tab); }
      else if (nb) nb.click();
    } });
    const ph = FM.SCENARIO_PHASES[sub];
    if (!DEMO_MODE) FM.renderInstructions(host.querySelector('#scnInstr'), team, { save: saveSoon, opp: nextOpponent }, { stage: ph.stage, title: 'Anything else you want to tell them', applies: 'applies to this phase' });
  }
  function renderTransitionTab(team, tab) {
    const host = el('tabBody'), defensive = tab === 'transdef', key = defensive ? 'transDefChoices' : 'transAttChoices';
    // each third of the pitch, with the diagram of the team's set-up for that part of the game beside the choice (small, and not editable here)
    // After losing the ball the shapes shown are the ones the team attacks in; after winning it, the ones it defends in.
    const zones = defensive
      ? [['defensive', 'Defensive third', 'buildEnd', 'Your build-up'], ['middle', 'Middle third', 'midfield', 'Your play through midfield'], ['attacking', 'Attacking third', 'final', 'Your final third']]
      : [['defensive', 'Defensive third', 'withoutEnd', 'Your shape defending near your goal'], ['middle', 'Middle third', 'without', 'Your shape defending in midfield'], ['attacking', 'Attacking third', 'press', 'Your pressing shape']];
    const options = defensive
      ? [['counterpress', 'Counterpress'], ['contain', 'Delay and contain'], ['regroup', 'Regroup']]
      : [['counter', 'Counter quickly'], ['secure', 'Secure possession'], ['reset', 'Reset the attack']];
    const fallback = defensive ? 'contain' : 'secure';
    team.tactics[key] = team.tactics[key] || {};
    host.innerHTML = `<div class="card transition-plan"><span class="eyebrow">${defensive ? 'Lost the ball in…' : 'Won the ball in…'}</span><h2>${defensive ? 'Defensive transition' : 'Attacking transition'}</h2><p class="desc">Choose what the team does first when it ${defensive ? 'loses' : 'wins'} the ball in each third of the pitch. The small pitches show how you have set the team up ${defensive ? 'for that part of the game' : 'to defend'}.</p>
      <div class="transition-zones">${zones.map(([z, n, k, cap]) => `<label><b>${n}</b><select data-zone="${z}">${options.map(([v, l]) => `<option value="${v}"${(team.tactics[key][z] || fallback) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}</div>
      ${DEMO_MODE ? '' : '<div id="transInstr"></div>'}</div>`;
    host.querySelectorAll('[data-zone]').forEach((s) => s.addEventListener('change', () => { team.tactics[key][s.dataset.zone] = s.value; saveSoon(); }));
    world.redrawBoards = null;
    // one instruction box for the stage, as on the other pages
    if (!DEMO_MODE) FM.renderInstructions(host.querySelector('#transInstr'), team, { save: saveSoon, opp: nextOpponent }, { stage: defensive ? 'transDef' : 'transAtt', title: 'Instructions: ' + (defensive ? 'after losing the ball' : 'after winning the ball'), applies: 'applies to this stage only' });
  }

  function renderTestPhase(team, phase) {
    const host = el('tabBody'); host.innerHTML = '<div id="labPanel"></div>';
    renderLab(team, host.querySelector('#labPanel'), phase);
  }


  // ---------- the build-up lab ----------
  // Runs the first 40 seconds of your build-up many times (a Monte Carlo experiment) and reports the share of tests that end each way, each with
  // a 95% interval. The student predicts first, runs it, then changes one thing and runs it again to see whether the difference is real.
  const lpct = (x) => Math.round(x * 100) + '%';
  // Skipping and moving on. Any test may be skipped (they are largely the same statistical work), but at least one has to be done before you can
  // go on to read the evidence.
  function testsDoneCount() { const lg = world.league; return (lg.labRuns || []).length > 0 ? 1 + Object.keys(lg.phaseLabRuns || {}).filter((k) => (lg.phaseLabRuns[k] || []).length).length : Object.keys(lg.phaseLabRuns || {}).filter((k) => (lg.phaseLabRuns[k] || []).length).length; }
  function skipHtml(phase, st) {
    if (st.busy) return '';
    const idx = TEST_TABS.findIndex(([k]) => k === phase), last = idx === TEST_TABS.length - 1;
    if (testsDoneCount() > 0 && last) return '<button id="labToEvidence">Go to the match preview</button>';
    if (testsDoneCount() === 0 || last) return '';   // no skip button: run a test, then move on
    return '<button id="labSkip">Next test</button>';
  }
  function skipNote(phase) {
    const n = testsDoneCount();
    return '<p class="note">' + (n === 0 ? 'Run at least one test before the match preview. The others are optional.' : 'You have completed ' + n + ' test' + (n === 1 ? '' : 's') + '. Run the others, or go to the match preview now.') + (n > 0 ? ' <button class="linkbtn" id="labToEvidence2">Go to the match preview</button>' : '') + '</p>';
  }
  const SAT_TARGET = { build: 0.7, midfield: 0.65, final: 0.08, transatt: 0.06, organised: 0.92, transdef: 0.92, press: 0.5 };
  const SUCCESS_KEY = { build: 'beat', midfield: 'beat', final: 'shot', transatt: 'shot', organised: 'lost', transdef: 'lost', press: 'lost' };
  function renderLab(team, host, phase) {
    phase = phase || 'build';
    const lg = world.league, opp = nextOpponent(); if (!lg || !opp) { host.innerHTML = ''; return; }
    lg.labRuns = lg.labRuns || []; lg.phaseLabRuns = lg.phaseLabRuns || {};
    const reverse = phase === 'organised' || phase === 'transdef' || phase === 'press';
    const title = { build: 'Test the build-up', midfield: 'Test playing through midfield', final: 'Test the final third', organised: 'Test defending your third', press: 'Test pressing their build-up', transdef: 'Test the defensive transition', transatt: 'Test the attacking transition' }[phase];
    const lede = {
      build: 'We will play the same goal kick against ' + opp.name + ' again and again, with your players where you put them, and count how often you get out.',
      midfield: 'We will play the move through midfield against ' + opp.name + ' again and again and count how often it works.',
      final: 'We will send the same attack at ' + opp.name + '\'s goal again and again and count how often it ends in a shot.',
      organised: 'We will have ' + opp.name + ' come at your third again and again and count how often your shape stops them.',
      press: 'We will have ' + opp.name + ' build from their goalkeeper again and again, with your team pressing as you have set it, and count how often they are stopped before they get out.',
      transdef: 'We will have you lose the ball against ' + opp.name + ' again and again and count how often you stop the counter.',
      transatt: 'We will have you win the ball against ' + opp.name + ' again and again and count how often it becomes a shot.',
    }[phase];
    const runs = phase === 'build' ? lg.labRuns : (lg.phaseLabRuns[phase] = lg.phaseLabRuns[phase] || []);
    world.phaseLabs = world.phaseLabs || {};
    const st = world.phaseLabs[phase] = world.phaseLabs[phase] || { start: 'keeper', n: 100, view: runs.length ? 'results' : 'setup', busy: false, prog: 0, a: null, b: null, err: '' };
    const last = runs[runs.length - 1];
    const goEvidence = () => { world.league.prepStep = Math.max(world.league.prepStep || 0, 4); saveSoon(); setView('preview'); };
    // The shortcut to the tactics page for a change, with a way straight back to this test.
    const toTactics = (tab) => { world.testing = false; world.tab = tab; world.backToTests = { phase }; renderTactics(); renderPrepFlow(); window.scrollTo(0, 0); };

    // ---- the results page: the controls go, and the reading takes their place ----
    if (last && st.view === 'results' && !st.busy && FM.labResults) {
      host.innerHTML = '<div class="lab"><div id="labOutcome"></div></div>';
      const fresh = !!st.fresh; st.fresh = false;
      FM.labResults.outcome(host.querySelector('#labOutcome'), { phase, opp, team, runs, fresh, onAgain: () => { st.view = 'setup'; renderLab(team, host, phase); window.scrollTo(0, 0); }, onTactics: toTactics, onPreview: goEvidence,
        onImplement: (id) => { const out = FM.lab.implement(team, phase, id, last.result, { opp }); saveSoon(); if (FM.inferShapeTactics) FM.inferShapeTactics(team); return out; },
        onMoves: (moves) => { const out = FM.lab.applyMoves(team, phase, moves, { opp }); saveSoon(); if (FM.inferShapeTactics) FM.inferShapeTactics(team); return out; },
        onRevert: () => { const prevRun = runs[runs.length - 2]; const ok = prevRun && FM.lab.restore(team, prevRun.snap); if (ok) { if (FM.inferShapeTactics) FM.inferShapeTactics(team); saveSoon(); } return !!ok; } });
      if (st.toAgain) { st.toAgain = false; const tgt = host.querySelector('[data-act="again"]'); if (tgt && tgt.scrollIntoView) setTimeout(() => tgt.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80); }
      return;
    }

    // ---- the set-up: where to test from, how many, and (after a first run) what we recommend ----
    const sat = SAT_TARGET[phase] || 0.6, key = SUCCESS_KEY[phase] || 'beat';
    const lastRate = last && last.result && FM.labResults && FM.labResults.successRate ? FM.labResults.successRate(phase, last.result) : null;
    const unsat = lastRate != null && lastRate < sat;
    const fixedN = runs.length ? runs[runs.length - 1].n : st.n;
    if (runs.length) st.n = fixedN;
    const reco = !runs.length ? '' : `<div class="lab-back"><button type="button" class="el-go" id="labSeeLast">← Last results</button></div>`;
    const busyText = st.busy ? (st.planning ? 'Their manager is preparing…' : st.done ? st.n + '/' + st.n + ' tests run' : st.prog + '/' + st.n + ' tests run') : (runs.length ? 'Run ' + st.n + ' tests again' : 'Run ' + st.n + ' tests');
    host.innerHTML = `<div class="lab lab-pro">
      <div class="lab-head"><h2>${title}</h2><span class="lab-vs">vs ${esc(opp.name)}</span></div>
      ${reco}
      <div class="lab-ctl">
        <div class="lab-field"><span class="lab-lab">Tests</span>
          <div class="ng-seg lab-seg" role="radiogroup" aria-label="Number of tests">${[100, 400, 1000].map((n) => `<button type="button" role="radio" aria-checked="${st.n === n}" data-n="${n}" class="${st.n === n ? 'on' : ''}"${runs.length ? ' disabled' : ''}>${n}</button>`).join('')}</div>
        </div>
        <div class="lab-acts"><button class="primary" id="labRun"${st.busy ? ' disabled' : ''}>${busyText}</button>${skipHtml(phase, st)}</div>
      </div>
      <p class="err">${esc(st.err)}</p>
    </div>`;
    const q = (id) => host.querySelector(id);
    if (q('#labSkip')) q('#labSkip').addEventListener('click', () => { const i = TEST_TABS.findIndex(([k]) => k === phase); world.tab = TEST_TABS[Math.min(TEST_TABS.length - 1, i + 1)][0]; renderTactics(); });
    if (q('#labToEvidence')) q('#labToEvidence').addEventListener('click', goEvidence);
    if (q('#labToEvidence2')) q('#labToEvidence2').addEventListener('click', goEvidence);
    if (q('#labSeeLast')) q('#labSeeLast').addEventListener('click', () => { st.view = 'results'; renderLab(team, host, phase); });
    if (q('#labToTactics')) q('#labToTactics').addEventListener('click', () => toTactics(phase === 'press' ? 'organised' : phase));
    host.querySelectorAll('.lab-seg button').forEach((bt) => bt.addEventListener('click', () => { if (runs.length || st.busy) return; st.n = +bt.dataset.n; renderLab(team, host, phase); }));
    q('#labRun').addEventListener('click', async () => {
      if (st.busy) return;
      st.busy = true; st.done = false; st.prog = 0; st.err = ''; st.planning = true; renderLab(team, host, phase);
      let oppPlan = null; try { oppPlan = await FM.scout.labPlan(lg, team, opp); } catch (e) { oppPlan = FM.scout.plan1(FM.scout.profile(lg)); }
      st.planning = false;
      const snap = FM.lab.snapshot(team);
      try {
        const attackTest = ['final','transatt','organised','transdef'].includes(phase);
        const result = await FM.lab.run(lg, { n: st.n, phase: attackTest ? 'final' : (phase === 'midfield' ? 'midfield' : 'build'), user: reverse ? opp : team, opp: reverse ? team : opp, start: st.start, record: true, oppRules: reverse ? (team.rules || []) : oppPlan.rules, oppNudge: reverse ? {} : oppPlan.tactics }, (d) => { st.prog = d; const b2 = host.querySelector('#labRun'); if (b2) b2.textContent = d + '/' + st.n + ' tests run'; });
        runs.push({ id: phase[0] + 'r' + (runs.length + 1), phase, oppPlan: { source: oppPlan.source, rationale: oppPlan.rationale, scouted: oppPlan.scouted, note: oppPlan.note || '', rules: FM.scout.describe(oppPlan.rules, opp, team) }, n: st.n, start: st.start, opp: opp.name, pred: '', hyp: '', snap, changes: FM.lab.changes(last && last.snap, snap), result });
        runs.forEach((r, i) => { if (i < runs.length - 2 && r.result) delete r.result.clips; });
        st.a = Math.max(0, runs.length - 2); st.b = runs.length - 1; saveSoon();
        const phaseIndex = TEST_TABS.findIndex(([k]) => k === phase);
        if (phaseIndex >= 0) { lg.testPhaseMax = Math.max(lg.testPhaseMax || 0, phaseIndex + 1); lg.prepStep = Math.max(lg.prepStep || 0, 3); }
        // the button says all the tests have run, then the page refreshes into the results
        st.done = true;
        const b3 = host.querySelector('#labRun'); if (b3) b3.textContent = st.n + '/' + st.n + ' tests run';
        await new Promise((r) => setTimeout(r, 1100));
        st.view = 'results'; st.fresh = true;
      } catch (err) { st.err = 'The test could not run: ' + (err && err.message ? err.message : 'unknown error'); }
      st.busy = false; st.done = false;
      if (document.body.contains(host)) { renderTactics(); renderPrepFlow(); }
    });
  }

  function phaseResultHtml(phase, r) {
    if (!r) return '';
    const pc = (x) => Math.round((x && x.p || 0) * 100) + '%';
    const xg = r.xg ? r.xg.mean.toFixed(2) : '0.00';
    const kpis = phase === 'build' || phase === 'midfield' ? [['Reached the next phase',pc(r.beat)],['Lost it',pc(r.lost)],['Shot conceded',pc(r.shot)],['Goal conceded',pc(r.goal)]]
      : phase === 'final' || phase === 'transatt' ? [['xG per attack',xg],['Shot generated',pc(r.shot)],['Goal scored',pc(r.goal)],['Attack broke down',pc(r.lost)]]
      : [['xG conceded / attack',xg],['Attack stopped',pc(r.lost)],['Shot conceded',pc(r.shot)],['Goal conceded',pc(r.goal)]];
    return `<div class="phase-kpis">${kpis.map(([a,b]) => `<div><b>${b}</b><span>${a}</span></div>`).join('')}</div>`;
  }

  function phaseHistoryHtml(phase, runs) {
    if (!runs.length) return '';
    const metric = (r) => ['final','transatt','organised','transdef'].includes(phase) ? `${(r.result.xg && r.result.xg.mean || 0).toFixed(2)} xG` : `${Math.round(r.result.beat.p * 100)}% reached the next phase`;
    return `<div class="phase-history"><h3>Tests in this phase</h3>${runs.slice(-4).reverse().map((r, i) => `<div class="hyp"><b>Run ${runs.length - i}: ${metric(r)}</b><p class="note">${r.hyp ? esc(r.hyp) : 'Baseline run — no change was recorded.'}</p></div>`).join('')}</div>`;
  }

  function takerSelect(team, key, label) {
    const opts = ['<option value="">Automatic (best on the pitch)</option>'].concat(team.players.filter((p) => p.group !== 'GK').map((p) =>
      `<option value="${p.id}"${team.tactics[key] === p.id ? ' selected' : ''}>${esc(shortName(p))} (${p.slotKey}): passing ${FM.shown(p.ratings.passing)}, finishing ${FM.shown(p.ratings.finishing)}</option>`)).join('');
    return `<label>${label}<select data-sp="${key}">${opts}</select></label>`;
  }
  function renderSetPieces(team) {
    const t = team.tactics, host = el('tabBody');
    host.innerHTML = `<div class="sliders">
      <label>Corner delivery
        <select data-sp="cornerDelivery">${[['near', 'Near post'], ['far', 'Far post'], ['edge', 'Edge of the box'], ['short', 'Short, played to a teammate']].map(([v, n]) => `<option value="${v}"${t.cornerDelivery === v ? ' selected' : ''}>${n}</option>`).join('')}</select>
      </label>
      <label><span class="lbl"><span>Attackers in the box for corners and crossed free kicks</span><span data-v="cornerAttackers">${t.cornerAttackers}</span></span>
        <input type="range" min="1" max="7" step="1" value="${t.cornerAttackers}" data-sp="cornerAttackers">
        <span class="note">Your best headers go forward. The more you send, the fewer are left to defend a counter.</span></label>
      <label><span class="lbl"><span>Defenders marking when defending a corner</span><span data-v="cornerMarkers">${t.cornerMarkers}</span></span>
        <input type="range" min="3" max="9" step="1" value="${t.cornerMarkers}" data-sp="cornerMarkers">
        <span class="note">The rest stay up the pitch, ready to break.</span></label>
      <label>Free kicks in the attacking half
        <select data-sp="fkStyle">${[['shoot', 'Shoot when in range, otherwise cross'], ['cross', 'Cross into the box'], ['short', 'Play it short']].map(([v, n]) => `<option value="${v}"${t.fkStyle === v ? ' selected' : ''}>${n}</option>`).join('')}</select>
      </label>
      ${takerSelect(team, 'cornerTaker', 'Corner taker')}
      ${takerSelect(team, 'fkTaker', 'Free-kick taker')}
      ${takerSelect(team, 'penTaker', 'Penalty taker')}
    </div>`;
    host.querySelectorAll('[data-sp]').forEach((c) => c.addEventListener('input', () => {
      const k = c.dataset.sp;
      if (c.type === 'range') { t[k] = parseFloat(c.value); host.querySelector(`[data-v="${k}"]`).textContent = t[k]; }
      else t[k] = c.value || null;
      saveSoon();
    }));
  }

  function renderSliderTab(team, list, host) {
    host.innerHTML = '<div class="sliders">' + list.map(([k, label, lo, hi, min, max, why]) => `
      <label><span class="lbl"><span>${label}</span><span data-v="${k}">${team.tactics[k].toFixed(2)}</span></span>
        <input type="range" min="${min}" max="${max}" step="0.05" value="${team.tactics[k]}" data-k="${k}">
        <span class="ends"><span>${lo}</span><span>${hi}</span></span>
        <span class="note">${why}</span>
      </label>`).join('') + '</div>';
    list.forEach(([k]) => host.querySelector(`input[data-k="${k}"]`).addEventListener('input', (e) => {
      if (k === 'lineHeight') FM.shiftLine(team, team.tactics.lineHeight, parseFloat(e.target.value));
      team.tactics[k] = parseFloat(e.target.value);
      host.querySelector(`[data-v="${k}"]`).textContent = team.tactics[k].toFixed(2);
      if (world.redrawBoards) world.redrawBoards();
      saveSoon();
    }));
  }

  // ---------- the tactics board ----------
  // A vertical pitch, attacking up. Positions are team space: d (0 own goal, 1 opposition goal) and w (0 the team's left).
  // The pitch is BW wide in drawing units. A pair of diagrams stretches the pitch sideways so that each fills its half of the screen at whatever
  // size the screen is (see fitBoardWidth); SX is the number of units to a metre across the pitch, BS the same down it.
  const BS = 6.5, BH = 105 * BS;
  let BW = 68 * BS, SX = BS;
  const bpt = (pos) => ({ x: pos.w * BW, y: (1 - pos.d) * BH });
  // Width (in drawing units) that makes the board exactly fill its column: the picture is limited in height by the page (max-height in
  // the stylesheet), so its width follows from the column width over that height.
  function fitBoardWidth(host, big) {
    const w = host.clientWidth || host.parentElement && host.parentElement.clientWidth || 0;
    const maxH = big ? Math.min(0.92 * window.innerHeight, 1000) : Math.min(0.72 * window.innerHeight, 860);
    if (!w || !maxH) return 68 * BS;
    const ratio = Math.max(0.633, Math.min(1.5, w / maxH));    // drawing width over drawing height, within the pitch's own sensible range
    return Math.round(ratio * (BH + 92) - 48);
  }

  let BOARD_N = 0;
  function boardPitchSvg(key) {
    const cx = BW / 2, S = BS, X = SX;
    const ln = 'stroke="rgba(255,255,255,0.85)" stroke-width="2.5" fill="none"';
    let s = '';
    if (FM.planGfx) {
      // the pitch as it is drawn on the tactics page: mown stripes, true markings, drawn to this board's own width and height
      s += `<g transform="scale(${(BW / FM.planGfx.PW).toFixed(4)},${(BH / FM.planGfx.PH).toFixed(4)})">${FM.planGfx.surface('bd' + (++BOARD_N))}${FM.planGfx.markings()}</g>`;
      if (key === 'final') s += `<rect x="0" y="0" width="${BW}" height="${BH / 3}" fill="rgba(255,255,255,0.07)"/>`;
      if (key === 'build') s += `<rect x="0" y="${BH * 2 / 3}" width="${BW}" height="${BH / 3}" fill="rgba(255,255,255,0.07)"/>`;
    } else {
    for (let i = 0; i < 14; i++) s += `<rect x="0" y="${(i * BH / 14).toFixed(1)}" width="${BW}" height="${(BH / 14).toFixed(1)}" fill="${i % 2 ? '#3A4A40' : '#36463C'}"/>`;
    if (key === 'final') s += `<rect x="0" y="0" width="${BW}" height="${BH / 3}" fill="rgba(255,255,255,0.07)"/>`;
    if (key === 'build') s += `<rect x="0" y="${BH * 2 / 3}" width="${BW}" height="${BH / 3}" fill="rgba(255,255,255,0.07)"/>`;
    s += `<rect x="0" y="0" width="${BW}" height="${BH}" ${ln}/><line x1="0" y1="${BH / 2}" x2="${BW}" y2="${BH / 2}" ${ln}/>`;
    s += `<ellipse cx="${cx}" cy="${BH / 2}" rx="${9.15 * X}" ry="${9.15 * S}" ${ln}/><circle cx="${cx}" cy="${BH / 2}" r="3" fill="rgba(255,255,255,0.85)"/>`;
    [[0, 1], [BH, -1]].forEach(([y0, dir]) => {
      const y = (m) => y0 + dir * m * S;
      s += `<rect x="${cx - 20.16 * X}" y="${dir > 0 ? y0 : y(16.5)}" width="${40.32 * X}" height="${16.5 * S}" ${ln}/>`;
      s += `<rect x="${cx - 9.16 * X}" y="${dir > 0 ? y0 : y(5.5)}" width="${18.32 * X}" height="${5.5 * S}" ${ln}/>`;
      s += `<rect x="${cx - 3.66 * X}" y="${dir > 0 ? y0 - 2 * S : y0}" width="${7.32 * X}" height="${2 * S}" ${ln}/>`;
      s += `<circle cx="${cx}" cy="${y(11)}" r="3" fill="rgba(255,255,255,0.85)"/>`;
      s += `<path d="M ${cx - 7.31 * X} ${y(16.5)} A ${9.15 * X} ${9.15 * S} 0 0 ${dir > 0 ? 0 : 1} ${cx + 7.31 * X} ${y(16.5)}" ${ln}/>`;
    });
    }
    const scaleText = 'font-family="Arial,sans-serif" font-size="12" font-weight="700" fill="rgba(255,255,255,.9)" stroke="rgba(0,0,0,.72)" stroke-width="3" style="paint-order:stroke;pointer-events:none"';
    s += '<g aria-hidden="true">';
    [0, 17, 34, 51, 68].forEach((m) => { const x = m * X; s += `<line x1="${x}" y1="${BH}" x2="${x}" y2="${BH + 8}" stroke="rgba(255,255,255,.75)" stroke-width="2"/><text x="${x}" y="${BH + 24}" text-anchor="middle" ${scaleText}>${m}m</text>`; });
    [0, 25, 50, 75, 100, 105].forEach((m) => { const y = BH - m * S, yy = Math.max(13, Math.min(BH - 5, y + 4)); s += `<line x1="0" y1="${y}" x2="9" y2="${y}" stroke="rgba(255,255,255,.75)" stroke-width="2"/><text x="12" y="${yy}" text-anchor="start" ${scaleText}>${m}m</text>`; });
    s += '</g>';
    return s;
  }

  // When you are in one phase, the opposition are in the one that answers it.
  const OPP_PHASE = { build: 'press', buildEnd: 'press', midfield: 'without', final: 'without', press: 'build', without: 'final', withoutEnd: 'final', transDef: 'transAtt', transDefEnd: 'transAtt', transAtt: 'transDef', transAttEnd: 'transDef' };
  // The opposition shirts as placed on a page's diagram are kept on that page, as a two-number description of how they stand, so the match can
  // tell which page the opposition's real shape is closest to (see the condition 'The opposition line up like the shirts I place').
  function saveOppShape(team, key) {
    const base = FM.baseKey(key), sfx = FM.scnSuffix(key);
    if (FM.PAGE_ENDS.indexOf(base) < 0) return;
    const sc = scoutFor(), cells = sc && oppCellsFor(sc, key);
    if (!cells) return;
    const all = Object.assign({}, cells, (world.oppMoved && world.oppMoved[key]) || {});
    const sig = FM.oppSignature(Object.keys(all).filter((k) => !/^GK/.test(k)).map((k) => all[k].d));
    if (!sig) return;
    FM.ensurePages(team);
    const holder = sfx ? (team.pages[base] || []).find((x) => x.id === sfx.slice(1)) : (team.pageDefaults[base] = team.pageDefaults[base] || { label: 'Default page', cond: 'always' });
    if (holder) { holder.oppSig = sig; saveSoon(); }
  }
  function nextOpponent() {
    const lg = world.league, nx = lg && FM.nextUserFixture(lg);
    return nx ? FM.teamById(lg, nx.homeId === lg.userId ? nx.awayId : nx.homeId) : null;
  }
  // The offside line as drawn: where the deepest outfield player of the opposition shirts on the board stands (their moved positions
  // included), in the team's own space. Null when the opposition are not shown, and the editor falls back to their usual defending shape.
  // 'live' puts one shirt at a position it is being dragged to.
  function oppLine(key, live) {
    if (key === 'shape') return null;                // the line follows their scouted defence whether or not their shirts are shown
    const sc = scoutFor(), cells = sc && oppCellsFor(sc, key);
    if (!cells) return null;
    const moved = (world.oppMoved && world.oppMoved[key]) || {};
    let min = 1, any = false;
    Object.keys(cells).forEach((slot) => {
      if (/^GK/.test(slot)) return;
      const c = live && live.slot === slot ? live.c : (moved[slot] || cells[slot]);
      min = Math.min(min, c.d); any = true;
    });
    return any ? 1 - min : null;
  }
  // The condition a page applies under (a linked page takes the condition of the page it follows).
  function pageCondOf(key) {
    const team = userTeam(), base0 = FM.baseKey(key), sfx = FM.scnSuffix(key);
    const base = base0 === 'build' ? 'buildEnd' : base0;   // a page of the build-up has the goal kick as its start and the end beside it
    if (!team || FM.PAGE_ENDS.indexOf(base) < 0) return 'always';
    FM.ensurePages(team);
    const pg = sfx ? (team.pages[base] || []).find((x) => x.id === sfx.slice(1)) : (team.pageDefaults || {})[base];
    if (!pg) return 'always';
    if (pg.cond === 'from_prev' && pg.extra && /^opp_/.test(pg.extra)) return pg.extra;   // an extra condition about how they set up shows them that way
    if (pg.cond === 'from_prev' && pg.from && FM.PREV_END && FM.PREV_END[base]) return pageCondOf(FM.PREV_END[base] + (pg.from === 'default' ? '' : '#' + pg.from));
    return pg.cond || 'always';
  }
  // How the opposition stand on a page's diagram. Their scouted shape is the starting point; a page that applies when they press us shows them
  // pressed up the pitch, and one that applies when they sit off shows a compact, deep block. (d: 0 their own goal, 1 ours.)
  // The opposition's own tactics decide how they stand. For the phase of ours that is on the page, one of their settings says whether they are high or deep (or direct or short):
  // when you build, how hard they press your build-up; when you attack, how high their line is; when you press them, how directly they build; when you lose the ball, how fast they counter.
  const OPP_TACTIC_FOR = { build: 'pressBuildUp', midfield: 'lineHeight', final: 'lineHeight', press: 'buildDirect', transDef: 'counterAttack' };
  function oppTacticCond(opp, base) {
    const k = OPP_TACTIC_FOR[base], v = k && opp && opp.tactics ? opp.tactics[k] : null;
    if (typeof v !== 'number') return null;
    if (base === 'press') return v >= 0.62 ? 'opp_direct' : v <= 0.38 ? 'opp_short' : null;
    if (base === 'transDef') return v >= 0.62 ? 'opp_direct' : null;
    return v >= 0.62 ? 'opp_high' : v <= 0.38 ? 'opp_low' : null;
  }
  const COND_LABEL = { opp_high: 'High press, high line', opp_mid: 'Mid block', opp_low: 'Low block', opp_direct: 'Direct and quick', opp_short: 'Short and patient' };
  function oppWhy(opp, base, cond) {
    const t = opp.tactics || {}, pc = (v) => Math.round(100 * v) + '%';
    if (base === 'build') return cond === 'opp_high' ? `${opp.name} press your build-up hard (${pc(t.pressBuildUp)}): they step up onto your centre-backs and leave space behind them.` : cond === 'opp_low' ? `${opp.name} rarely press your build-up (${pc(t.pressBuildUp)}): they stay compact in their own half and let you play out.` : `${opp.name} press your build-up some of the time (${pc(t.pressBuildUp)}): they hold a block around the halfway line.`;
    if (base === 'midfield' || base === 'final') return cond === 'opp_high' ? `${opp.name} defend with a high line (${pc(t.lineHeight)}): they squeeze the pitch and leave space in behind.` : cond === 'opp_low' ? `${opp.name} defend with a deep line (${pc(t.lineHeight)}): a compact block with little space behind, but a lot of room in front of it.` : `${opp.name} hold a middling line (${pc(t.lineHeight)}).`;
    if (base === 'press') return cond === 'opp_direct' ? `${opp.name} build directly (${pc(t.buildDirect)}): their front players start high to receive long balls.` : cond === 'opp_short' ? `${opp.name} build short and patiently (${pc(t.buildDirect)}): their players stay close to the ball.` : `${opp.name} mix short and long build-up (${pc(t.buildDirect)}).`;
    if (base === 'transDef') return cond === 'opp_direct' ? `${opp.name} counter-attack quickly (${pc(t.counterAttack)}): their front players are already moving forward as you lose it.` : `${opp.name} counter at a measured pace (${pc(t.counterAttack)}).`;
    return '';
  }
  const shapeCache = new Map();
  function oppCellsFor(sc, key) {
    const cells = sc.shape.phases[OPP_PHASE[FM.baseKey(key)]];
    if (!cells) return null;
    const base = FM.baseKey(key);
    // A club that has been seen playing is drawn where it actually stood in this phase: its average positions over its recent matches (newer matches count for more). Nothing is
    // pushed into a standard block or the engine's default set-up, so every club looks like the club it is. Only what cannot happen is corrected (nobody in the penalty area at a
    // goal kick, and inside the pitch). A club nobody has seen play still falls back to the set-ups below.
    if (sc.shape && !sc.shape.unseen && sc.shape.matches > 0 && !FM.NO_SCOUTPOS) {
      const out = {}, kickPhase = base === 'buildEnd' || base === 'build', cap = 0.78;
      Object.keys(cells).forEach((k) => { const c = cells[k]; out[k] = Object.assign({}, c, { d: Math.max(0.02, Math.min(kickPhase && !/^GK/.test(k) ? cap : 0.97, c.d)), w: Math.max(0.03, Math.min(0.97, c.w)) }); });
      return out;
    }
    // A page that applies when they press high shows them pressed up the pitch, a mid block shows them around the halfway line and a low block
    // shows them compact in their own half. A page for "otherwise" shows the mid block.
    let cond = pageCondOf(key);
    const kick = base === 'buildEnd' || base === 'build';
    // For our build-up the opposition are drawn exactly where the match puts them: the engine's own defending positions for a ball beside our goalkeeper (the same ones the
    // simulation starts from), so the board and the simulation agree. (FM.NO_SIMOPP = true goes back to the older block drawing below.)
    if (kick && !FM.NO_SIMOPP && FM.lab && FM.lab.opposition && FM.scout && FM.scout.labPlanSync) {
      try {
        const lg = world.league, user = userTeam(), opp = sc.opp, plan = FM.scout.labPlanSync(lg, user, opp), at = FM.lab.opposition(lg, user, opp, plan, 'goalkick'), out = {}; let n = 0;
        Object.keys(cells).forEach((k) => { const w = at[k]; if (!w) { out[k] = cells[k]; return; } const q = FM.toTeamSpace(at.__dir != null ? at.__dir : opp.attackDir, w.x, w.y); out[k] = Object.assign({}, cells[k], { d: Math.max(0.02, Math.min(0.97, q.d)), w: Math.max(0.03, Math.min(0.97, q.w)) }); n++; });
        if (n >= 10) return out;
      } catch (e) { /* fall through to the drawn blocks */ }
    }
    // For our press they are building from their own goal kick, set up as the press test starts them.
    if (base === 'press' && !FM.NO_SIMOPP && FM.lab && FM.lab.oppBuilding) {
      try {
        const lg = world.league, user = userTeam(), opp = sc.opp, at = FM.lab.oppBuilding(lg, user, opp), out = {}; let n = 0;
        Object.keys(cells).forEach((k) => { const w = at[k]; if (!w) { out[k] = cells[k]; return; } const q = FM.toTeamSpace(at.__dir != null ? at.__dir : opp.attackDir, w.x, w.y); out[k] = Object.assign({}, cells[k], { d: Math.max(0.02, Math.min(0.97, q.d)), w: Math.max(0.03, Math.min(0.97, q.w)) }); n++; });
        if (n >= 10) return out;
      } catch (e) { /* fall through to the scouted shape */ }
    }
    // Every other phase: they stand as the engine sets that moment up (midfield, our settled attack, their settled attack on us).
    { const KIND = { midfield: 'midfield', final: 'final', transDef: 'final', transDefEnd: 'final', without: 'defend', withoutEnd: 'defend', transAtt: 'defend', transAttEnd: 'defend' }[base];
      if (KIND && !FM.NO_SIMOPP && FM.lab && FM.lab.oppAt) {
        try {
          const lg = world.league, user = userTeam(), opp = sc.opp, at = FM.lab.oppAt(lg, user, opp, KIND), out = {}; let n = 0;
          Object.keys(cells).forEach((k) => { const w = at[k]; if (!w) { out[k] = cells[k]; return; } const q = FM.toTeamSpace(at.__dir != null ? at.__dir : opp.attackDir, w.x, w.y); out[k] = Object.assign({}, cells[k], { d: Math.max(0.02, Math.min(0.97, q.d)), w: Math.max(0.03, Math.min(0.97, q.w)) }); n++; });
          if (n >= 10) return out;
        } catch (e) { /* fall through to the scouted shape */ }
      } }
    if (cond === 'opp_press') cond = 'opp_high'; else if (cond === 'opp_sit') cond = 'opp_low';
    // with no condition chosen on the page, they stand as their own tactics put them (a side that presses high is drawn pressing high up the pitch)
    if (cond === 'always') { const tc = oppTacticCond(sc.opp, base); if (tc) cond = tc; else if (kick) cond = 'opp_mid'; }
    const block = { opp_high: 1, opp_mid: 1, opp_low: 1 }[cond];
    const special = block || cond === 'opp_direct' || cond === 'opp_short';
    const finalThird = base === 'final';
    if (!special && !kick && !finalThird) return cells;
    const ck = sc.opp.id + '|' + OPP_PHASE[base] + '|' + cond + '|' + (kick ? 'k' : '');
    const hit = shapeCache.get(ck);
    if (hit && hit.src === cells) return hit.out;
    const slots = Object.keys(cells), outfield = slots.filter((k) => !/^GK/.test(k));
    const mean = outfield.reduce((a, k) => a + cells[k].d, 0) / Math.max(1, outfield.length);
    const front = outfield.slice().sort((a, b) => cells[b].d - cells[a].d).slice(0, 3);
    const out = {}, cl = (v) => Math.max(0.02, Math.min(0.97, v));
    // where the block's average depth sits (0 their goal, 1 ours), how much of the scouted spread it keeps, and how wide it stands
    // (From a goal kick a side that sits off does not retreat to its own box: the ball is a long way from their goal, so a low block there is around the halfway line, mostly in the ball's half but not pressing. It only sits deep when the ball comes to it.)
    const BLOCK = { opp_high: { m: kick ? 0.60 : 0.62, spread: 0.85, wide: 0.95 }, opp_mid: { m: kick ? 0.51 : 0.43, spread: 0.8, wide: 0.85 }, opp_low: { m: kick ? 0.45 : 0.28, spread: kick ? 0.75 : 0.6, wide: 0.7 } }[cond];
    slots.forEach((k) => {
      const c = cells[k]; let d = c.d, w = c.w;
      if (!/^GK/.test(k)) {
        if (BLOCK) { d = BLOCK.m + (c.d - mean) * BLOCK.spread; w = 0.5 + (c.w - 0.5) * BLOCK.wide; }
        else if (cond === 'opp_direct') { d = front.indexOf(k) >= 0 ? c.d + (1 - c.d) * 0.5 : c.d * 0.82; }
        else if (cond === 'opp_short') { d = mean + (c.d - mean) * 0.6; w = 0.5 + (c.w - 0.5) * 0.8; }
      }
      out[k] = Object.assign({}, c, { d: cl(d), w: Math.max(0.03, Math.min(0.97, w)) });
    });
    if (finalThird) {
      // we are attacking their goal: their back line sits on the edge of their own penalty area (it ends 0.157 of the pitch from their goal
      // line) and the rest of the team stands compact in front of it, as a defence does in reality
      const low = Math.min.apply(null, outfield.map((k) => out[k].d));
      const edge = cond === 'opp_high' ? 0.2 : 0.175;
      outfield.forEach((k) => { out[k].d = Math.max(0.02, Math.min(0.97, edge + (out[k].d - low) * 0.75)); });
    }
    if (kick) {
      // goal kick: nobody in the penalty area, and even a high press stands on its edge (the area ends 0.157 of the pitch from our goal line)
      const cap = cond === 'opp_high' ? 0.78 : cond === 'opp_low' ? 0.62 : 0.68;
      const top = Math.max.apply(null, outfield.map((k) => out[k].d));
      if (top > cap) outfield.forEach((k) => { out[k].d = Math.max(0.02, out[k].d * cap / top); });
    }
    shapeCache.set(ck, { src: cells, out });
    return out;
  }
  function scoutFor() {
    const opp = nextOpponent();
    if (!opp) return null;
    const shape = FM.scoutedShape(world.league, opp.id);
    return shape ? { opp, shape } : null;
  }

  // After a shirt (or the ball) has been dropped: draw the diagrams again in place and bring the side panels up to date, without redrawing the
  // whole page. A full redraw empties the page for a moment, which throws a zoomed-in view (or a scrolled one) to somewhere else.
  function afterBoardChange(team) {
    if (FM.inferShapeTactics && !(world.view === 'match' && world.match)) FM.inferShapeTactics(team);
    if (world.redrawBoards) {
      try { world.redrawBoards(); } catch (e) { renderTactics(); return; }
      if (el('playerPanel')) renderPlayerPanel(team);
      if (el('warnPanel')) renderWarnPanel(team);
    } else renderTactics();
  }
  function drawBoard(host, team, key, opts) {
    const locked = !!(opts && opts.locked);
    { const o0 = world.view !== 'match' ? nextOpponent() : null; if (o0 && FM.oppBackLine) { const ln0 = oppLine(key); team.oppLine = ln0 != null ? ln0 : FM.oppBackLine(world.league, o0.id); } }   // the line of the page being drawn   // forwards placed by hand stand against the next opponent's back line
    BW = opts && opts.fit ? fitBoardWidth(host, opts.big) : 68 * BS; SX = BW / 68;
    const selected = world.selSlot && team.players.includes(world.selSlot) ? world.selSlot : null;
    // With the ball nobody can stand beyond the other side's last outfield defender, so the pages where that applies show every outfield player no further forward than their line as it is drawn
    // on this page: a side that presses high or plays a high line does not leave the manager's forwards offside, and the shirts follow the line to the next opponent without being moved by hand.
    const offLimitFor = (p) => { if (key === 'shape' || world.view === 'match' || p.group === 'GK' || FM.OFFSIDE_PHASES.indexOf(FM.baseKey(key)) < 0) return null; const o = nextOpponent(), ln = o ? oppLine(key) : null; return ln == null ? null : FM.offsideLimit(o, p, ln); };
    const posOf = (p) => { if (key === 'shape') return FM.slotBase(team, p); const q = FM.phasePos(team, p, key), lim = offLimitFor(p); return lim != null && q.d > lim ? { d: lim, w: q.w } : q; };
    let ghosts = '';
    if (selected && key !== 'shape') {
      // The sideways limit still applies when dragging (see FM.clampToReach); nothing is drawn for it.
    }
    // The next opponent as scouted: where their players have stood in the phase that answers this one (when you build, they press).
    let opp = '';
    const sc = key !== 'shape' ? scoutFor() : null;
    if (sc && oppCellsFor(sc, key)) {
      const cells = oppCellsFor(sc, key);
      const kit = FM.kitAgainst(sc.opp, FM.teamById(world.league, world.league.userId));
      // Their shirts can be dragged to try out "what if they stood here". These moves are only for looking at, not saved, and the
      // button under the board puts them back where they were scouted.
      const moved = (world.oppMoved && world.oppMoved[key]) || {};
      opp = '<g>' + Object.keys(cells).map((slot) => {
        const c = moved[slot] || cells[slot], pt = bpt({ d: 1 - c.d, w: 1 - c.w });
        const player = sc.opp.players.find((p) => p.slotKey === slot), name = player ? boardName(player) : slot;
        return `<g class="odot" data-slot="${slot}" style="pointer-events:none" transform="translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})"><circle r="34" fill="transparent"/>${FM.planGfx ? `<g transform="scale(1.6)" style="pointer-events:none">${FM.planGfx.shirt(kit, player ? player.number : slot, { ghost: true, dash: true, stroke: kit.number })}</g>` : `<circle r="19" fill="${kit.shirt}" fill-opacity="0.9" stroke="${kit.number}" stroke-width="2.5" stroke-dasharray="4 3"/><text y="4.5" text-anchor="middle" font-size="12.5" font-weight="700" fill="${kit.number}" style="pointer-events:none">${player ? player.number : slot}</text>`}<text y="39" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" stroke="#000" stroke-width="3.5" style="paint-order:stroke">${esc(name)}</text>${moved[slot] ? '<circle cx="14" cy="-14" r="5" fill="#F2C14E" stroke="#1A232D" stroke-width="1.5"/>' : ''}</g>`;
      }).join('') + '</g>';
    }
    // With the ball, nobody can stand beyond the opposition's second-last defender: show that line, which moves with their defensive line.
    let offLine = '';
    const opp0 = nextOpponent();
    if (opp0 && world.view !== 'match' && FM.oppBackLine) team.oppLine = FM.oppBackLine(world.league, opp0.id);   // the line the forwards on these pages are placed against
    if (key !== 'shape' && opp0 && FM.OFFSIDE_PHASES.indexOf(FM.baseKey(key)) >= 0) {
      const y = (1 - FM.offsideLimit(opp0, null, oppLine(key))) * BH;
      offLine = `<g class="offline" style="pointer-events:none"><line x1="0" y1="${y.toFixed(1)}" x2="${BW}" y2="${y.toFixed(1)}" stroke="#FF6B5A" stroke-width="2.5" stroke-dasharray="3 7" stroke-opacity="0.9"/><text x="6" y="${(y - 6).toFixed(1)}" font-size="14" fill="#fff" stroke="#000" stroke-width="3" style="paint-order:stroke">Offside line (${esc(opp0.name)}'s deepest defender)</text></g>`;
    }
    let ball = '';
    if (key !== 'shape') {
      const bp = bpt(FM.phaseBall(team, key));
      ball = `<g class="ball" transform="translate(${bp.x.toFixed(1)},${bp.y.toFixed(1)})"><circle r="36" fill="transparent"/><circle r="20" fill="#fff" stroke="#111" stroke-width="3"/><circle r="7" fill="#111"/><text y="44" text-anchor="middle" font-size="15" fill="#fff" stroke="#000" stroke-width="3.5" style="paint-order:stroke">ball</text></g>`;
    }
    // the player nearest the ball (when it is at his feet) has a slightly bigger shirt
    let carrierIdx = null;
    if (key !== 'shape') { const bq = bpt(FM.phaseBall(team, key)); let best = 40; team.players.forEach((p) => { const q = bpt(posOf(p)), d = Math.hypot(q.x - bq.x, q.y - bq.y); if (d < best) { best = d; carrierIdx = p.index; } }); }
    const dots = team.players.map((p) => {
      const pt = bpt(posOf(p)), sel = selected === p, sr = p.index === carrierIdx ? 31 : 27;
      const manual = key === 'shape' ? !!(team.shape && team.shape[p.index]) : FM.isManual(team, p, key);
      return `<g class="dot" data-idx="${p.index}" transform="translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})">
        <circle r="46" fill="transparent"/>
        ${world.view === 'match' && FM.isInjured(p) ? '<circle r="44" fill="rgba(255,90,90,.15)" stroke="#ff5a5a" stroke-width="5"><animate attributeName="stroke-opacity" values="1;.25;1" dur="1.2s" repeatCount="indefinite"/></circle>' : ''}
        ${FM.planGfx ? `<g transform="scale(${(sr / 27 * 1.85).toFixed(2)})">${FM.planGfx.shirt(team.kit, p.number, sel ? { stroke: '#F2C14E', sw: 2.4 } : {})}</g>${sel ? '<circle r="40" fill="none" stroke="#F2C14E" stroke-width="4"/>' : ''}` : `<circle r="${sr}" fill="${team.kit.shirt}" stroke="${sel ? '#F2C14E' : '#fff'}" stroke-width="${sel ? 5 : 3}"/>
        <text y="10" text-anchor="middle" font-size="25" font-weight="700" fill="${team.kit.number}">${p.number}</text>`}
        <text y="52" text-anchor="middle" font-size="20" font-weight="700" fill="#fff" stroke="#000" stroke-width="4" style="paint-order:stroke">${esc(boardName(p))}</text>
        <text y="72" text-anchor="middle" font-size="16" fill="${FM.isInjured(p) ? '#FF9A9A' : FM.conditionOf(p) < 0.6 ? '#F2C8A0' : '#cfe8cf'}" stroke="#000" stroke-width="3.5" style="paint-order:stroke">${FM.isInjured(p) ? outWhy(p) : FM.playerRating(p, p.group).toFixed(1) + ' · ' + Math.round(100 * FM.conditionOf(p)) + '%'}</text>
        ${manual ? '<circle cx="23" cy="-23" r="7.5" fill="#F2C14E" stroke="#1A232D" stroke-width="1.5"/>' : ''}</g>`;
    }).join('');
    let guides = '';
    if (key === 'shape' || key === 'without' || key === 'withoutEnd' || key === 'press') {
      const defenders = team.players.filter((p) => p.group !== 'GK').map(posOf);
      const depth = defenders.length ? Math.min.apply(null, defenders.map((p) => p.d)) : .28;   // the deepest outfield player, whoever he is
      const y = (1 - depth) * BH;
      guides += `<g class="tactic-guide"><line x1="4" y1="${y}" x2="${BW-4}" y2="${y}"/><text x="${BW-8}" y="${y-8}" text-anchor="end">Defensive line</text></g>`;
    }
    if (['build', 'buildEnd', 'midfield', 'final', 'transAtt', 'transAttEnd'].indexOf(FM.baseKey(key)) >= 0) {
      const width = Math.min(.94, .58 * team.tactics.attackWidth), x1 = BW * (.5 - width/2), x2 = BW * (.5 + width/2);
      guides += `<g class="tactic-guide width"><line x1="${x1}" y1="30" x2="${x1}" y2="${BH-30}"/><line x1="${x2}" y1="30" x2="${x2}" y2="${BH-30}"/><text x="${BW/2}" y="24" text-anchor="middle">Attacking width</text></g>`;
    }
    host.innerHTML = `<svg class="board${key === 'shape' ? ' short' : ''}${locked ? ' locked' : ''}" viewBox="-24 -30 ${BW + 48} ${BH + 92}" role="img" aria-label="Tactics board">${boardPitchSvg(FM.baseKey(key))}${guides}${ghosts}${offLine}${opp}${dots}${ball}</svg>`;
    const svg = host.firstChild;
    const toPos = (e) => {
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY - (e.pointerType === 'touch' ? 28 : 0);
      const q = pt.matrixTransform(svg.getScreenCTM().inverse());
      return { d: clamp01(1 - q.y / BH, 0.02, 0.98), w: clamp01(q.x / BW, 0.03, 0.97), x: q.x, y: q.y };
    };
    let drag = null, dragBall = null;
    svg.addEventListener('pointerdown', (e) => {
      if (locked) return;   // this diagram belongs to another page
      const bl = e.target.closest('.ball');
      if (bl) { dragBall = { g: bl, pos: null }; svg.setPointerCapture(e.pointerId); e.preventDefault(); return; }
      const og = e.target.closest('.odot');
      if (og && !e.target.closest('.dot')) { drag = { opp: true, slot: og.dataset.slot, g: og, sx: e.clientX, sy: e.clientY, moved: false, pos: null }; svg.setPointerCapture(e.pointerId); e.preventDefault(); return; }
      const g = e.target.closest('.dot');
      if (!g) return;
      const p = team.players.find((x) => x.index === +g.dataset.idx);
      const prev = world.selSlot;
      world.selSlot = p;
      drag = { p, prev, g, sx: e.clientX, sy: e.clientY, moved: false, pos: null, fixed: key === 'shape' && p && p.group === 'GK' };   // the goalkeeper stays in goal: on the formation page he is picked (to be replaced) but not moved
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    // On a phone the page scrolls when the finger is on the pitch but not on a shirt or the ball; only a touch that starts on one of those moves it.
    svg.addEventListener('touchstart', (e) => { if (e.target.closest && e.target.closest('.dot, .odot, .ball')) e.preventDefault(); }, { passive: false });
    svg.addEventListener('pointermove', (e) => {
      if (dragBall) { const pos = toPos(e); dragBall.pos = pos; const pt = bpt(pos); dragBall.g.setAttribute('transform', `translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})`); return; }
      if (!drag) return;
      if (drag.fixed) return;   // the goalkeeper does not move
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return;
      drag.moved = true;
      let pos = toPos(e);
      drag.pos = pos;
      const pt = bpt(pos);
      drag.g.setAttribute('transform', `translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})`);
      // dragging one of their shirts moves the offside line with their deepest defender
      if (drag.opp) {
        const og = svg.querySelector('.offline'), ln = oppLine(key, { slot: drag.slot, c: { d: 1 - pos.d, w: 1 - pos.w } });
        if (og && ln != null) { const y = (1 - Math.max(ln, 0.5)) * BH; const l = og.querySelector('line'), t = og.querySelector('text'); l.setAttribute('y1', y.toFixed(1)); l.setAttribute('y2', y.toFixed(1)); t.setAttribute('y', (y - 6).toFixed(1)); }
      }
    });
    svg.addEventListener('pointerup', (e) => {
      if (dragBall) { if (dragBall.pos) { FM.setPhaseBall(team, key, { d: dragBall.pos.d, w: dragBall.pos.w }); saveSoon(); } dragBall = null; afterBoardChange(team); return; }
      if (!drag) return;
      const d = drag; drag = null;
      if (d.opp) {
        if (d.moved && d.pos) { world.oppMoved = world.oppMoved || {}; (world.oppMoved[key] = world.oppMoved[key] || {})[d.slot] = { d: 1 - d.pos.d, w: 1 - d.pos.w }; saveOppShape(team, key); afterBoardChange(team); }
        return;
      }
      // a plain click on a shirt arms it for a substitution: click a bench player next and he takes that shirt's place
      world.subArmed = (!d.moved && d.prev !== d.p && !world.selBench) ? d.p : null;
      if (!d.moved && world.selBench) { host.dispatchEvent(new CustomEvent('sub', { detail: { idx: d.p.index, id: world.selBench.id } })); return; }
      world.selBench = null;
      if (key === 'shape') {
        // Dropping on another shirt swaps the two players. Dropping into space
        // redraws the formation, and that new position is used by the engine.
        if (d.moved) {
          const q = toPos(e);
          const other = team.players.find((x) => { if (x === d.p || x.group === 'GK') return false; const o = bpt(FM.slotBase(team, x)); return Math.hypot(o.x - q.x, o.y - q.y) < 34; });
          if (other) { FM.swapSlots(team, d.p, other); FM.fixSlot(team, d.p); FM.fixSlot(team, other); world.selSlot = null; saveSoon(); }
          else { FM.setSlotBase(team, d.p, d.pos || q); world.selSlot = null; saveSoon(); }
        } else if (d.prev === d.p) world.selSlot = null;
        renderTactics();
        return;
      }
      if (d.moved) {
        if (key === 'shape') {
          // dropped on another shirt: swap the two players
          const q = toPos(e);
          const other = team.players.find((x) => { if (x === d.p || x.group === 'GK') return false; const o = bpt(FM.slotBase(team, x)); return Math.hypot(o.x - q.x, o.y - q.y) < 30; });
          if (other) { FM.swapSlots(team, d.p, other); FM.fixSlot(team, d.p); FM.fixSlot(team, other); }
          else FM.setSlotBase(team, d.p, d.pos);
        } else {
          FM.setPhasePos(team, d.p, key, d.pos);
          // placed against their back line: the offset is kept with the shirt
          if ((FM.baseKey(key) === 'midfield' || FM.baseKey(key) === 'final') && ['ST', 'WF', 'AM'].indexOf(d.p.group) >= 0 && team.oppLine != null && world.view !== 'match') team.phasePos[key][d.p.index].rel = d.pos.d - team.oppLine;
        }
        saveSoon();
      }
      afterBoardChange(team);
    });
    // a bench player dragged from the list onto a shirt is a substitution
  }
  const clamp01 = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // ---------- the live positioning boards, in a match ----------
  // The phase pages during a match show the pitch as it is right now: the opposition's shirts where they stand, and ours where our players stand. Only our own
  // shirts can be dragged, and where one is put changes how that player positions and moves for the rest of this game. It is not part of the plan:
  // when the match ends the plan comes back as it was before kick-off.
  // The page shows a snapshot taken when it is opened: every player of both sides at the average place he has stood in this phase (or, before it has been played for
  // long, where the plan has him / where he stands). Nothing on it moves by itself; only the shirt being dragged changes.
  function liveSnapshot(team, opp, key) {
    const AV = world.match && world.match.avgPos && world.match.avgPos[key], haveAvg = !!(AV && AV.t >= 4);
    const avgOf = (side, id) => { const r = AV && AV[side][id]; return r && r.t >= 3 ? { d: r.d / r.t, w: r.w / r.t } : null; };   // over the time he was actually on the pitch in this phase
    // what was on the page last: while there is no average to show (a phase that has not been played since a change), the page stays exactly as it was left, for both sides
    world.liveSnaps = world.liveSnaps && world.liveSnaps.match === world.match ? world.liveSnaps : { match: world.match };
    const prev = world.liveSnaps[key], moved = (world.liveMoved && world.liveMoved[key]) || {};
    const snap = { haveAvg, t: haveAvg ? AV.t : 0, ours: {}, theirs: {} };
    team.players.forEach((p) => {
      const a = (haveAvg && avgOf('ours', p.index)) || (moved[p.index] ? FM.phasePos(team, p, key) : (prev && prev.ours[p.index])) || FM.phasePos(team, p, key);
      snap.ours[p.index] = { d: a.d, w: a.w };
    });
    if (opp) opp.players.forEach((q) => { const a = (haveAvg && avgOf('theirs', q.number)) || (prev && prev.theirs[q.number]) || FM.toTeamSpace(team.attackDir, q.x, q.y); snap.theirs[q.number] = { d: a.d, w: a.w }; });
    world.liveSnaps[key] = snap;
    return snap;
  }
  function liveBoardSvg(team, opp, key, snap) {
    const W = 68, L = 105, moved = (world.liveMoved && world.liveMoved[key]) || {};
    const toXY = (d, w) => ({ x: w * W, y: (1 - d) * L });
    const lines = `<rect x="0" y="0" width="${W}" height="${L}" fill="none" stroke="#fff" stroke-width=".35"/><line x1="0" y1="${L / 2}" x2="${W}" y2="${L / 2}" stroke="#fff" stroke-width=".35"/><circle cx="${W / 2}" cy="${L / 2}" r="9.15" fill="none" stroke="#fff" stroke-width=".35"/>`
      + [0, 1].map((top) => { const y0 = top ? 0 : L; const dir = top ? 1 : -1; return `<rect x="${(W - 40.3) / 2}" y="${top ? 0 : L - 16.5}" width="40.3" height="16.5" fill="none" stroke="#fff" stroke-width=".35"/><rect x="${(W - 18.3) / 2}" y="${top ? 0 : L - 5.5}" width="18.3" height="5.5" fill="none" stroke="#fff" stroke-width=".35"/><rect x="${(W - 7.3) / 2}" y="${y0 + (top ? -1.6 : 0)}" width="7.3" height="1.6" fill="none" stroke="#fff" stroke-width=".3"/>`; }).join('');
    // average positions in this phase so far this match (not where they stand this second); the plan's own place until the phase has been played for a while
    const theirs = opp ? opp.players.map((q) => { const t = snap.theirs[q.number], c = toXY(t.d, t.w); return `<g pointer-events="none"><circle cx="${c.x.toFixed(2)}" cy="${c.y.toFixed(2)}" r="2.1" fill="#7fb3e0" stroke="#0e2a44" stroke-width=".35"/><text x="${c.x.toFixed(2)}" y="${(c.y + .85).toFixed(2)}" text-anchor="middle" font-size="2.4" font-weight="700" fill="#06182a">${q.number}</text></g>`; }).join('') : '';
    const ours = team.players.map((p) => {
      const mv = !!moved[p.index], pos = snap.ours[p.index], c = toXY(clamp01(pos.d, 0, 1), clamp01(pos.w, 0, 1));
      const nm = esc((p.name || '').split(' ').slice(-1)[0]);
      return `<g data-live="${p.index}" style="cursor:grab"><circle cx="${c.x.toFixed(2)}" cy="${c.y.toFixed(2)}" r="3.6" fill="transparent"/><circle cx="${c.x.toFixed(2)}" cy="${c.y.toFixed(2)}" r="2.3" fill="${mv ? '#f4edda' : '#fff'}" stroke="${mv ? '#e0a82e' : '#1f8a4c'}" stroke-width=".5"/><text x="${c.x.toFixed(2)}" y="${(c.y + .9).toFixed(2)}" text-anchor="middle" font-size="2.5" font-weight="700" fill="#14653a" pointer-events="none">${p.number}</text><text x="${c.x.toFixed(2)}" y="${(c.y + 5).toFixed(2)}" text-anchor="middle" font-size="2.2" fill="#fff" stroke="#000" stroke-width=".5" style="paint-order:stroke" pointer-events="none">${nm}</text></g>`;
    }).join('');
    return `<svg id="liveSvg" viewBox="-2 -2 ${W + 4} ${L + 4}" style="width:100%;max-width:560px;display:block;border-radius: 0;background:#2c7d40;touch-action:pan-y">${lines}${theirs}${ours}</svg>`;
  }
  function renderLiveBoard(team, tab) {
    const host = el('tabBody'), m = world.match, opp = m ? (m.home === team ? m.away : m.home) : null;
    const def = tab === 'organised', key = def ? (world.defSubM === 'organised' ? 'without' : 'press') : tab;
    world.liveMoved = world.liveMoved || {}; world.liveMoved[key] = world.liveMoved[key] || {};
    const title = def ? (key === 'press' ? 'Pressing their build-up' : 'Defending your third') : ({ build: 'Build-up', midfield: 'Through midfield', final: 'Final third' })[tab];
    host.innerHTML = `<div class="tb-grid"><aside class="tb-controls">
        <div class="row"><button type="button" id="liveReset">Put this page back to the plan</button></div>
      </aside><div class="tb-left">
        ${def ? '<div class="def-sub" role="tablist"><button data-msub="press" class="' + (key === 'press' ? 'on' : '') + '">Pressing their build-up</button><button data-msub="organised" class="' + (key === 'without' ? 'on' : '') + '">Defending your third</button></div>' : ''}
        <h2>${title}</h2><p class="note" id="liveNote"></p><div class="live-wrap"><div id="liveHost"></div><section class="card pl-right live-panel" id="livePanel"></section></div></div></div>`;
    { const ph = tab === 'organised' ? (key === 'press' ? 'press' : 'defence') : tab, pan = host.querySelector('#livePanel');
      if (pan && FM.planTeamPanelFor && FM.PLAN_TEAM && FM.PLAN_TEAM[ph]) {
        const paint = () => { pan.innerHTML = '<h4>Team approach: ' + esc(title.toLowerCase()) + '</h4>' + FM.planTeamPanelFor(team, ph); FM.planBindTeamPanel(pan, team, ph, () => { if (FM.inferShapeTactics && false) FM.inferShapeTactics(team); paint(); }); };
        paint();
      } else if (pan) pan.remove(); }
    const lh = host.querySelector('#liveHost'); let drag = null, snap = liveSnapshot(team, opp, key);
    const draw = () => { lh.innerHTML = liveBoardSvg(team, opp, key, snap); const ln = host.querySelector('#liveNote'); if (ln) ln.textContent = snap.haveAvg ? 'Where every player on both sides has stood on average in this phase so far (' + Math.round(snap.t / 60 * 10) / 10 + ' minutes of it). It updates as the match plays and holds still when you pause. Drag one of your players to set where he stands in this phase for the rest of the match; nobody else changes.' : 'This phase has not been played for long yet, so your players are shown where your plan has them and theirs where they stand now. It updates as the match plays and holds still when you pause. Drag one of your players to set where he stands in this phase for the rest of the match; nobody else changes.'; };
    draw();
    const toPos = (svg, ev) => { const r = svg.getBoundingClientRect(), W = 68, L = 105, vx = -2 + (ev.clientX - r.left) / r.width * (W + 4), vy = -2 + (ev.clientY - r.top) / r.height * (L + 4); return { d: clamp01(1 - vy / L, 0.02, 0.98), w: clamp01(vx / W, 0.03, 0.97) }; };
    lh.addEventListener('touchstart', (ev) => { if (ev.target.closest && ev.target.closest('[data-live]')) ev.preventDefault(); }, { passive: false });
    lh.addEventListener('pointerdown', (ev) => {
      const g = ev.target.closest && ev.target.closest('[data-live]'); if (!g) return;
      const svg = lh.querySelector('svg'); try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* fine */ }
      drag = { index: +g.dataset.live }; ev.preventDefault();
    });
    lh.addEventListener('pointermove', (ev) => {
      if (!drag) return;
      const p = team.players.find((q) => q.index === drag.index); if (!p) return;
      const pos = toPos(lh.querySelector('svg'), ev);
      FM.setPhasePos(team, p, key, pos); world.liveMoved[key][p.index] = true; snap.ours[p.index] = { d: pos.d, w: pos.w }; draw();
    });
    lh.addEventListener('pointerup', () => { if (drag) { drag = null; if (m && m.avgPos) delete m.avgPos[key]; if (world.liveSnaps) world.liveSnaps[key] = snap; draw(); } });   // the averages of this phase start again from the change: what was before it is ignored
    host.querySelectorAll('[data-msub]').forEach((b) => b.addEventListener('click', () => { world.defSubM = b.dataset.msub; renderTactics(); }));
    host.querySelector('#liveReset').addEventListener('click', () => {
      // put the shirts of this page back to how the plan had them for this game, and let them follow play again
      const snap = world.matchSnap;
      if (snap && snap.phasePos && snap.phasePos[key]) team.phasePos[key] = JSON.parse(JSON.stringify(snap.phasePos[key])); else if (team.phasePos) delete team.phasePos[key];
      world.liveMoved[key] = {}; if (world.liveSnaps) delete world.liveSnaps[key]; if (m && m.avgPos) delete m.avgPos[key]; renderTactics();
    });
    // The averages follow the match while it plays; paused, or while a shirt is being dragged, nothing moves. A player the manager has placed stays where he put him.
    const refresh = () => { snap = liveSnapshot(team, opp, key); draw(); };
    clearInterval(world.liveTimer);
    world.liveTimer = setInterval(() => {
      if (!lh.isConnected || world.view !== 'match' || world.tab !== tab) { clearInterval(world.liveTimer); return; }
      if (world.running && !drag) refresh();
    }, 1000);
  }
  function renderBoardTab(team, tab) {
    // In a match, Defending is the same two pages as in the preparation (pressing their build-up, and defending your third), each just the positions.
    const inDef = world.view === 'match' && tab === 'organised', defKey = inDef ? (world.defSubM === 'organised' ? 'without' : 'press') : null;
    const host = el('tabBody'), key = defKey || BOARD_KEY[tab], isShape = key === 'shape';
    const formationTitle = FM.formationName ? FM.formationName(team) : team.formationKey;
    const formationOptions = Object.keys(FM.FORMATIONS).map((k) => `<option value="${k}"${!team.formationLabel && k === team.formationKey ? ' selected' : ''}>${k}</option>`).join('');
    const bench = team.bench.map((p) => `
      <button class="chip${world.selBench === p ? ' sel' : ''}${world.match && p._offMatch === world.match ? ' off' : ''}" data-bench="${p.id}"${world.match && p._offMatch === world.match ? ' title="Substituted off: cannot return"' : ''}>
        <span class="num" style="${KITNUM(team)}">${p.number}</span><span>${p.natural} ${esc(shortName(p))}</span><span class="meta ${FM.isInjured(p) ? 'out' : FM.conditionOf(p) < 0.6 ? 'low' : ''}">${FM.ratingText(p)} · ${world.match && p._offMatch === world.match ? 'subbed off' : FM.isInjured(p) ? outWhy(p) : Math.round(100 * FM.conditionOf(p)) + '%'}</span>
      </button>`).join('');
    const pair = inDef ? null : BOARD_PAIRS[tab];
    host.innerHTML = `
      <div class="tb-grid${pair ? ' tb-pair' : ''}${isShape ? ' tb-shape' : ''}">
        <aside class="tb-controls">
          ${isShape ? `<label>Formation<select id="formSel">${team.formationLabel ? `<option value="__custom" selected disabled>Current shape: ${esc(formationTitle)}</option>` : ''}${formationOptions}</select></label>${world.view === 'match' ? '' : '<button type="button" class="primary" id="useFormationDefaults">Use default tactics with this formation</button>' + (world.undoDefaults ? '<button type="button" id="undoFormationDefaults" title="Put back everything the default tactics replaced">Undo</button>' : '')}` : ((world.oppMoved && world.oppMoved[key] && Object.keys(world.oppMoved[key]).length) ? '<button class="phase-report-reset" id="oppReset">Reset their shirts to the scouted positions</button>' : '')}
          <div id="phaseSliders"></div>
          ${key === 'press' ? '<div id="pressDetail"></div>' : ''}
          ${['build', 'midfield', 'final', 'press', 'without'].indexOf(key) >= 0 ? '<div id="simCard"></div>' : ''}
        </aside>
        <div class="tb-left">
          ${inDef ? '<div class="def-sub" role="tablist"><button data-msub="press" class="' + (key === 'press' ? 'on' : '') + '">Pressing their build-up</button><button data-msub="organised" class="' + (key === 'without' ? 'on' : '') + '">Defending your third</button></div>' : ''}
          <h2>${isShape ? 'Formation: ' + esc(formationTitle) : inDef ? (key === 'press' ? 'Pressing their build-up' : 'Defending your third') : (PAIR_TITLE[tab] || FM.PHASE_NAMES[key])}</h2>
          ${pair ? '<div id="pairHost"></div>' : '<div id="board"></div>'}
          ${pair ? '' : `<div class="row"><button id="resetPhase">${isShape ? 'Reset the shape to the formation' : 'Reset this phase to its default positions'}</button></div>`}
          <p class="err" id="subErr"></p>
        </div>
        <div class="tb-right">
          ${isShape ? '' : '<div id="phaseInstr"></div>'}
          ${isShape ? '<div id="rolePanel"></div>' : ''}
          ${isShape ? `<div><h2 style="margin-bottom:8px">Bench</h2><div class="bench" id="bench">${bench}</div><p class="note" style="margin-top:8px">To substitute, click a bench player and the shirt he replaces, in either order.</p></div>` : ''}
          <div id="playerPanel"></div>
          <div id="warnPanel"></div>
        </div>
      </div>`;
    const board = host.querySelector('#board') || host.querySelector('#pairHost');
    if (pair) mountPair(host.querySelector('#pairHost'), team, tab, { hooks: { save: saveSoon, opp: nextOpponent }, stage: key });
    else {
      // On the squad page the pitch fills the left of the screen and follows its width.
      drawBoard(board, team, key, isShape ? { fit: true } : undefined);
      if (isShape) world.redrawBoards = () => { if (board.isConnected) drawBoard(board, team, key, { fit: true }); };
    }
    host.querySelectorAll('[data-msub]').forEach((b) => b.addEventListener('click', () => { world.defSubM = b.dataset.msub; renderTactics(); }));
    const oppReset = host.querySelector('#oppReset');
    if (oppReset) oppReset.addEventListener('click', () => { delete world.oppMoved[key]; renderTactics(); });
    if (SLIDER_TABS[tab]) renderSliderTab(team, SLIDER_TABS[tab], host.querySelector('#phaseSliders'));
    if (key === 'press') renderPressDetail(team, host.querySelector('#pressDetail'));
    if (host.querySelector('#simCard')) renderSimCard(team, host.querySelector('#simCard'), key);
    if (!isShape) {
      const hooks = { save: saveSoon, opp: nextOpponent };
    }
    const err = (msg) => { host.querySelector('#subErr').textContent = msg || ''; };
    if (isShape) host.querySelector('#formSel').addEventListener('change', (e) => { FM.setFormation(team, e.target.value); world.selSlot = null; saveSoon(); renderTactics(); });
    const defaultsBtn = host.querySelector('#useFormationDefaults');
    if (defaultsBtn) defaultsBtn.addEventListener('click', () => {
      // everything the defaults replace is kept, so one press of Undo puts it all back
      { const keep = ['scenarios', 'defScenarios', 'scenarioEnd', 'scenarioInfo', 'scenarioBall', 'scenarioEvidence', 'scenarioDefEvidence'];
        world.undoDefaults = { plan: capturePlan(team, 'before defaults'), extra: JSON.parse(JSON.stringify(keep.reduce((o, k) => { o[k] = team[k]; return o; }, {}))), prep: { max: world.league.prepPhaseMax, step: world.league.prepStep }, testing: world.testing, tab: world.tab }; }
      team.tactics = FM.defaultTactics();
      team.phasePos = {}; team.phaseBall = {}; team.pages = {}; team.pageDefaults = {};
      team.scenarios = []; team.defScenarios = []; team.scenarioEnd = {}; team.scenarioInfo = {}; team.scenarioBall = {}; team.scenarioEvidence = {}; team.scenarioDefEvidence = {};
      team.rules = [];
      if (FM.inferShapeTactics) FM.inferShapeTactics(team);
      world.league.prepPhaseMax = PREP_TABS.length;
      world.league.prepStep = Math.max(world.league.prepStep || 0, 2);
      world.testing = true; world.tab = 'build'; world.selSlot = null;
      saveSoon(); renderTactics(); renderPrepFlow(); window.scrollTo(0, 0);
    });
    const undoBtn = host.querySelector('#undoFormationDefaults');
    if (undoBtn) undoBtn.addEventListener('click', () => undoDefaultTactics(team));
    const resetBtn = host.querySelector('#resetPhase');
    if (resetBtn) resetBtn.addEventListener('click', () => { FM.clearPhase(team, key); saveSoon(); renderTactics(); });

    const slotPlayer = (i) => team.players.find((p) => p.index === i);
    function doSub(outP, inP) {
      const msg = FM.substitute(team, outP, inP, world.match);
      if (msg) { err(msg); return; }
      if (inLive()) world.running = false; // a substitution pauses play, press Play to continue
      world.selBench = null; world.selSlot = inP; saveSoon(); renderTactics();
    }
    board.addEventListener('sub', (e) => { const inP = team.bench.find((p) => p.id === e.detail.id); if (inP) doSub(slotPlayer(e.detail.idx), inP); });
    host.querySelectorAll('[data-bench]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = team.bench.find((x) => x.id === b.dataset.bench);
        const armed = world.subArmed && team.players.includes(world.subArmed) ? world.subArmed : null;
        world.subArmed = null;
        if (armed && p) { doSub(armed, p); return; }          // shirt first, then the substitute
        world.selBench = world.selBench === p ? null : p; renderTactics();
      });
    });
    renderPlayerPanel(team);
    renderWarnPanel(team);
  }

  // Only the injury note is left here. The positions the manager draws are what he *wants*: nothing is pulled back or refused, and in the match each player simply
  // goes as far towards his place as he can (his speed, the offside line and the other rules of the game decide how far that is).
  function renderWarnPanel(team) {
    const host = el('warnPanel');
    if (!host) return;
    const hurt = team.players.filter(FM.isInjured);
    host.innerHTML = hurt.length && !inLive() ? `<p class="note warnnote">${outList(hurt)}. Substitute ${hurt.length > 1 ? 'them' : 'him'} here, or the best available replacement will start at kick-off.</p>` : '';
  }

  // A player's profile: where he is from, his ratings as bars, his condition, and what he has done this season.
  const RATING_ROWS = [['pace', 'Pace'], ['dribbling', 'Dribbling'], ['passing', 'Passing'], ['finishing', 'Finishing'], ['tackling', 'Tackling'], ['heading', 'Heading'], ['composure', 'Composure'], ['stamina', 'Stamina']];
  function profileHtml(p, playingAs) {
    const r = p.ratings, rows = RATING_ROWS.concat(p.natural === 'GK' ? [['gk', 'Goalkeeping']] : []);
    const bars = rows.map(([k, l]) => `<div class="rrow"><span>${l}</span><span class="rbar"><i style="width:${Math.max(0, Math.min(100, FM.shown(r[k] || 0)))}%"></i></span><b>${r[k] != null ? FM.shown(r[k]) : '-'}</b></div>`).join('');
    const st = p.stats || { apps: 0, goals: 0, shots: 0, yellows: 0, reds: 0 };
    const cond = FM.isInjured(p) ? `<span class="out">${p.injury && p.injury.suspended ? '' : 'injured: '}${esc(injuryText(p))}</span>` : `condition ${Math.round(100 * FM.conditionOf(p))}%${FM.formLabel && FM.formLabel(p) ? ', ' + FM.formLabel(p) : ''}`;
    return `<p class="note">${esc(p.nation)} · natural position ${p.natural}${playingAs ? ', playing ' + playingAs : ''} · ${FM.FOOT_TEXT[p.foot] || ''}, ${p.height || '?'} cm · <b>rated ${FM.ratingText(p)}</b>${p.group && p.group !== p.natural ? ' (' + FM.ratingText(p, p.group) + ' as a ' + p.group + ')' : ''} · ${cond}</p>
      <div class="ratings">${bars}</div>
      <p class="note">This season: ${st.apps} appearance${st.apps === 1 ? '' : 's'}, ${st.goals} goal${st.goals === 1 ? '' : 's'}, ${st.shots} shot${st.shots === 1 ? '' : 's'}, ${st.yellows} yellow card${st.yellows === 1 ? '' : 's'}, ${st.reds} red.</p>`;
  }

  // Put a player on the transfer list (or take him off): after the next game a club makes an offer for him, which turns up in Recruitment.
  function transferListHtml(p) {
    if (DEMO_MODE || !FM.isListed || (world.league && world.league.mp)) return '';
    const on = FM.isListed(world.league, p);
    return `<div class="row" style="flex-wrap:wrap;align-items:center;gap:8px"><button type="button" id="listBtn" class="${on ? '' : 'primary'}">${on ? 'Take him off the transfer list' : 'Add him to the transfer list'}</button><span class="note" id="listNote">${on && world.listMsg && world.listMsg.id === p.id ? esc(world.listMsg.text) : ''}</span></div>`;
  }
  function wireTransferList(host, p, after) {
    const btn = host.querySelector('#listBtn'); if (!btn) return;
    btn.addEventListener('click', () => {
      const on = FM.isListed(world.league, p), r = FM.setListed(world.league, p, !on);
      if (!r.ok) { host.querySelector('#listNote').textContent = r.text; return; }
      world.listMsg = !on ? { id: p.id, text: r.made && r.made.length ? `${p.name} is on the transfer list and ${r.made.length === 1 ? 'an offer has' : r.made.length + ' offers have'} come in already, from ${r.made.join(' and ')}. Open Recruitment, then Offers and deals, to accept, reject or counter.` : `${p.name} is on the transfer list, but no club can afford him at the moment.` } : null;
      saveSoon(); if (after) after(); else renderPlayerPanel(userTeam());
    });
  }
  // His role and instructions, above everything else on the squad page; it goes when it is closed or when he is no longer the one chosen.
  function renderRolePanel(team) {
    const rp = el('rolePanel'); if (!rp) return;
    const player = world.tab === 'squad' && world.selSlot && team.players.includes(world.selSlot) ? world.selSlot : null;
    if (!player || !FM.planPlayerPanel) { rp.innerHTML = ''; return; }
    FM.planPlayerPanel(rp, team, player, { save: saveSoon, close: () => { world.selSlot = null; afterBoardChange(team); }, changed: () => { if (world.redrawBoards) { try { world.redrawBoards(); } catch (e) { /* the page is redrawn on the next change */ } } } });
  }
  // The press in detail (this phase only): who sets it off, who goes, and which way he shows the man. 'The same on the other side' makes a right-back trigger work on the left too.
  function renderPressDetail(team, host) {
    if (!host) return;
    const cfg = team.pressCfg = Object.assign({ on: { gk: true, cb: false, rb: true, lb: false }, engage: 'forward', force: 'wide', mirror: true }, team.pressCfg || {});
    cfg.on = Object.assign({ gk: false, cb: false, rb: false, lb: false }, cfg.on || {});
    const ck = (k, label) => `<label class="pd-ck"><input type="checkbox" data-on="${k}"${cfg.on[k] ? ' checked' : ''}> ${label}</label>`;
    const opt = (v, label, cur) => `<option value="${v}"${cur === v ? ' selected' : ''}>${label}</option>`;
    host.innerHTML = `<div class="group pd"><h3>Press triggers and shape</h3>
      <p class="desc">When does the press start, who goes, and which way does he show the man?</p>
      <div class="pd-row"><b>The press starts when the ball goes to their</b><div class="pd-checks">${ck('gk', 'goalkeeper')}${ck('cb', 'centre-backs')}${ck('rb', 'right-back')}${ck('lb', 'left-back')}</div></div>
      <div class="pd-row"><b>Who engages</b><select data-f="engage">${opt('forward', 'The centre-forward', cfg.engage)}${opt('wing', 'The winger on that side', cfg.engage)}${opt('am', 'The attacking midfielder', cfg.engage)}${opt('cm', 'A central midfielder', cfg.engage)}</select></div>
      <div class="pd-row"><b>He shows the man</b><select data-f="force">${opt('wide', 'Out wide, towards the full-back', cfg.force)}${opt('inside', 'Inside, away from the touchline', cfg.force)}${opt('none', 'No particular way', cfg.force)}</select></div>
      <label class="pd-ck"><input type="checkbox" data-f="mirror"${cfg.mirror ? ' checked' : ''}> The same on the other side (a right-back trigger works for the left-back too)</label></div>`;
    host.querySelectorAll('[data-on]').forEach((c) => c.addEventListener('change', () => { cfg.on[c.dataset.on] = c.checked; saveSoon(); }));
    host.querySelectorAll('select[data-f]').forEach((s) => s.addEventListener('change', () => { cfg[s.dataset.f] = s.value; saveSoon(); }));
    const mi = host.querySelector('input[data-f="mirror"]'); if (mi) mi.addEventListener('change', () => { cfg.mirror = mi.checked; saveSoon(); });
  }
  // Under a phase's planning page: the press in detail (the pressing page only) and the simulation of the phase. They sit outside the planning page, which redraws itself, and follow it when it
  // changes between "Defending your third" and "Pressing their build-up".
  function mountPhaseExtras(team, tab) {
    if (world.phaseObs) { try { world.phaseObs.disconnect(); } catch (e) { /* none */ } world.phaseObs = null; }
    const body = el('tabBody'); if (!body) return;
    let ex = el('phaseExtras'); if (!ex) { ex = document.createElement('div'); ex.id = 'phaseExtras'; ex.className = 'phase-extras'; body.insertAdjacentElement('afterend', ex); }
    let shown = '';
    const draw = () => {
      let key = tab;
      if (tab === 'organised') { const on = body.querySelector('.pl-sub button.on, .def-sub button.on, [data-msub].on'); key = on && /pressing/i.test(on.textContent) ? 'press' : 'without'; }
      else if (['build', 'midfield', 'final'].indexOf(tab) < 0) key = '';
      if (key === shown) return; shown = key; ex.innerHTML = '';
      if (!key) return;
      if (key === 'press') { const pd = document.createElement('div'); pd.id = 'pressDetail'; pd.className = 'card'; ex.appendChild(pd); renderPressDetail(team, pd); }
      const sc = document.createElement('div'); sc.id = 'simCard'; sc.className = 'card'; ex.appendChild(sc); renderSimCard(team, sc, key);
    };
    draw();
    let t = 0; world.phaseObs = new MutationObserver(() => { clearTimeout(t); t = setTimeout(draw, 80); }); world.phaseObs.observe(body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  }
  // A simulation of this phase: the tests of the Test phases page, run quietly (a couple of dozen), and the most typical one of the most likely outcome played back as a video: the ball
  // and every player moving as they would. It is what this setup most probably does, not the best or worst case.
  const SIM_PHASE = { build: 'build', midfield: 'midfield', final: 'final', press: 'press', without: 'organised' };
  const SIM_CACHE = {};
  function renderSimCard(team, host, key) {
    const lg = world.league, opp = nextOpponent(), lp = SIM_PHASE[key];
    if (!host || !lg || !opp || !FM.lab || !FM.labReplay || !lp) { if (host) host.hidden = true; return; }
    const reverse = lp === 'organised' || lp === 'press', attackTest = lp === 'final' || lp === 'organised';
    host.innerHTML = `<div class="group sim"><h3>Simulation</h3><p class="desc">Run this phase against ${esc(opp.name)} and watch what most probably happens.</p><div class="row"><button type="button" class="primary" id="simGo">Start simulation</button></div><div id="simOut"></div></div>`;
    const out = host.querySelector('#simOut'), go = host.querySelector('#simGo');
    const show = (res) => {
      const lost = res.lost.p, beat = res.beat.p, likely = beat >= lost ? 'beat' : 'lost';
      const clip = (res.clips.find((c) => (likely === 'beat' ? c.key === 'beat' : c.key !== 'beat')) || res.clips[0]);
      const said = likely === 'beat' ? `Most likely: the phase works (${Math.round(100 * beat)} in 100 tests).` : `Most likely: the ball is lost (${Math.round(100 * lost)} in 100 tests).`;
      out.innerHTML = `<p class="note">${said} The replay is a typical one.</p><div id="simReplay"></div>`;
      if (clip) FM.labReplay.mount(out.querySelector('#simReplay'), clip.clip, { team: reverse ? opp : team, opp: reverse ? team : opp });
    };
    go.addEventListener('click', async () => {
      go.disabled = true; go.textContent = 'Simulating…';
      try {
        let oppPlan = null; try { oppPlan = await FM.scout.labPlan(lg, team, opp); } catch (e) { oppPlan = FM.scout.plan1(FM.scout.profile(lg)); }
        const res = await FM.lab.run(lg, { n: 24, phase: attackTest ? 'final' : (lp === 'midfield' ? 'midfield' : 'build'), user: reverse ? opp : team, opp: reverse ? team : opp, record: true, oppRules: reverse ? (team.rules || []) : oppPlan.rules, oppNudge: reverse ? {} : oppPlan.tactics }, (d) => { go.textContent = 'Simulating ' + d + '/24'; });
        SIM_CACHE[key] = res; show(res);
      } catch (err) { out.innerHTML = '<p class="err">The simulation could not run.</p>'; }
      go.disabled = false; go.textContent = 'Run again';
    });
  }
  function renderPlayerPanel(team) {
    renderRolePanel(team);
    const host = el('playerPanel');
    if (world.tab !== 'squad') { host.innerHTML = ''; return; }
    // A substitute picked from the bench: show his profile, with how to bring him on.
    if (world.selBench && team.bench.includes(world.selBench)) {
      const b = world.selBench;
      host.innerHTML = `<h2 style="margin-bottom:8px">${esc(b.name)}, number ${b.number} (on the bench)</h2>
        <div style="display:grid;gap:10px">${profileHtml(b, null)}
          ${transferListHtml(b)}
          <p class="note">${FM.isInjured(b) ? (b.injury && b.injury.suspended ? 'He is suspended and cannot be brought on.' : 'He is injured and cannot be brought on.') : 'To bring him on, click one of the shirts on the board, or drag him onto one. Click him again to deselect.'}</p></div>`;
      wireTransferList(host, b);
      return;
    }
    const player = world.selSlot && team.players.includes(world.selSlot) ? world.selSlot : null;
    if (!player) { host.innerHTML = '<p class="note">Click a shirt to see that player.</p>'; return; }
    host.innerHTML = `
      <h2 style="margin-bottom:8px">${esc(player.name)}, number ${player.number}</h2>
      <div style="display:grid;gap:10px">
        ${profileHtml(player, player.slotKey)}
        <div class="row"><button id="resetPlayer">Reset his positions in every phase</button></div>
        ${transferListHtml(player)}
        <label>Your notes on him (these do not change how he plays)<textarea id="playerNote" rows="2">${esc(player.note || '')}</textarea></label>
      </div>`;
    host.querySelector('#resetPlayer').addEventListener('click', () => { FM.clearPlayerPositions(team, player); saveSoon(); renderTactics(); });
    wireTransferList(host, player);
    host.querySelector('#playerNote').addEventListener('input', (e) => { player.note = e.target.value; saveSoon(); });
  }

  // ---------- starting up ----------
  const escapeHtmlNg = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function showNewGame() {
    document.body.dataset.view = 'new';
    VIEWS.forEach((k) => { el('view-' + k).hidden = true; });
    el('tactics').hidden = true; el('nav').hidden = true; el('prepFlow').hidden = true; el('newGame').hidden = false;
    el('topRight').innerHTML = ''; el('subtitle').textContent = '';
    if (DEMO_MODE) {
      const modes = el('newGame').querySelectorAll('.ng-mode');
      modes.forEach((mode, i) => { mode.hidden = i !== 0; });
      el('newGame').querySelector('h2').textContent = 'Play the free first match';
      modes[0].querySelector('h3').textContent = 'Lastmind football demo';
      el('ngStart').textContent = 'Start the demo';
    }
  }
  const openMp = (first) => FM.mpMenu({ start: (league) => { world.league = league; world.match = null; FM.saveLeague(league); if (FM.ensurePreseasonNews) FM.ensurePreseasonNews(league); try { history.replaceState(null, '', cleanUrl()); } catch (e) { /* fine */ } setView('mp'); } }, first);
  const mpGuard = (first) => () => { if (world.hadMp && !window.confirm('You already have a multiplayer game saved. Starting another replaces it (your single-player season is not affected). Continue?')) return; openMp(first); };
  el('ngLeague').addEventListener('click', mpGuard('league'));
  el('ngMatch').addEventListener('click', mpGuard('match'));
  el('ngJoin').addEventListener('click', mpGuard('join'));
  // The club to manage: any of the thirty-two, from the Premier Division to League Two. The small clubs are the harder start, and the longer story.
  (function () {
    const sel = el('ngClub'), note = el('ngClubNote'); if (!sel || !FM.clubChoices) return;
    const groups = FM.clubChoices();
    const LEVEL_NOTE = { 1: 'The top flight: the best squads and the biggest budgets.', 2: 'One promotion from the top flight.', 3: 'A long climb: two promotions to the top flight, and a squad to rebuild on the way.', 4: 'The bottom of the pyramid: the hardest start, and the best story.' };
    // each club's expected finish in its division: where its squad ranks on strength, which is how the board sizes up the job too
    const ord = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10 < 4 ? n % 10 : 0]);
    groups.forEach((g) => { const by = g.clubs.slice().sort((x, y) => (y.strength || 0) - (x.strength || 0)); g.clubs.forEach((c) => { c.exp = by.indexOf(c) + 1; }); });
    // a plain select cannot line text up at its right-hand edge, so the choice is a small list of its own; the select stays (hidden) as the value
    sel.innerHTML = groups.map((g) => '<optgroup label="' + g.name + '">' + g.clubs.map((c) => '<option value="' + escapeHtmlNg(c.name) + '"' + (c.name === (nextClubPref() || 'Ashford Rovers') ? ' selected' : '') + '>' + escapeHtmlNg(c.name) + '</option>').join('') + '</optgroup>').join('');
    sel.style.display = 'none';
    if (!document.getElementById('ngcCss')) { const st = document.createElement('style'); st.id = 'ngcCss'; st.textContent = '.ngc { position: relative; } .ngc-btn, .ngc-row { display: flex; justify-content: space-between; gap: 14px; align-items: center; width: 100%; text-align: left; } .ngc-btn { padding: 12px 14px; background: #3a403e; color: var(--cream, #f4edda); border: 1px solid rgba(255,255,255,.18); font: inherit; cursor: pointer; } .ngc-btn:focus-visible { outline: 2px solid var(--gold, #f2c14e); } .ngc-pos { opacity: .85; font-variant-numeric: tabular-nums; white-space: nowrap; } .ngc-list { position: absolute; z-index: 40; left: 0; right: 0; top: 100%; max-height: 340px; overflow: auto; background: #1b2e25; border: 1px solid rgba(255,255,255,.2); box-shadow: 0 14px 34px rgba(0,0,0,.45); } .ngc-list[hidden] { display: none; } .ngc-h, .ngc-g { display: flex; justify-content: space-between; padding: 8px 14px; font: 700 .72rem var(--sans, sans-serif); letter-spacing: .08em; text-transform: uppercase; opacity: .75; } .ngc-g { background: rgba(255,255,255,.05); opacity: 1; letter-spacing: .02em; text-transform: none; font-size: .95rem; } .ngc-row { padding: 9px 14px 9px 22px; background: transparent; border: 0; color: inherit; font: inherit; cursor: pointer; } .ngc-row:hover, .ngc-row.on { background: rgba(242,193,78,.16); }'; document.head.appendChild(st); }
    const box = document.createElement('div'); box.className = 'ngc'; sel.parentNode.insertBefore(box, sel.nextSibling);
    const allClubs = [].concat.apply([], groups.map((g) => g.clubs));
    const draw = () => {
      const cur = allClubs.find((c) => c.name === sel.value) || allClubs[0];
      box.innerHTML = '<button type="button" class="ngc-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="The club you will manage"><span>' + escapeHtmlNg(cur.name) + '</span><span class="ngc-pos">' + ord(cur.exp) + '</span></button><div class="ngc-list" role="listbox" hidden><div class="ngc-h"><span>Club</span><span>Expected finish</span></div>' + groups.map((g) => '<div class="ngc-g">' + escapeHtmlNg(g.name) + '</div>' + g.clubs.map((c) => '<button type="button" role="option" class="ngc-row' + (c.name === sel.value ? ' on' : '') + '" data-club="' + escapeHtmlNg(c.name) + '"><span>' + escapeHtmlNg(c.name) + '</span><span class="ngc-pos">' + ord(c.exp) + '</span></button>').join('')).join('') + '</div>';
      const btn = box.querySelector('.ngc-btn'), list = box.querySelector('.ngc-list');
      const close = () => { list.hidden = true; if (list.parentNode !== box) box.appendChild(list); btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('mousedown', away); };
      const away = (e) => { if (!box.contains(e.target) && !list.contains(e.target)) close(); };
      const place = () => {   // the list sits on the screen, not inside the card: it is as tall as the room below (or above) the button, so every club can be scrolled to
        const r = btn.getBoundingClientRect(), below = window.innerHeight - r.bottom - 12, above = r.top - 12, up = below < 220 && above > below, room = Math.max(160, up ? above : below);
        if (list.parentNode !== document.body) document.body.appendChild(list);   // out of the card, so nothing in it can clip or shift the list
        list.style.zIndex = '9999'; list.style.position = 'fixed'; list.style.left = r.left + 'px'; list.style.width = r.width + 'px'; list.style.right = 'auto'; list.style.maxHeight = room + 'px';
        if (up) { list.style.top = 'auto'; list.style.bottom = (window.innerHeight - r.top) + 'px'; } else { list.style.bottom = 'auto'; list.style.top = r.bottom + 'px'; }
      };
      window.addEventListener('resize', () => { if (!list.hidden) place(); });
      window.addEventListener('scroll', (e) => { if (!list.hidden && !list.contains(e.target)) place(); }, true);
      btn.addEventListener('click', () => { if (!list.hidden) { close(); return; } list.hidden = false; place(); btn.setAttribute('aria-expanded', 'true'); document.addEventListener('mousedown', away); const on = list.querySelector('.on'); if (on) list.scrollTop = Math.max(0, on.offsetTop - 120); });
      btn.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
      list.querySelectorAll('.ngc-row').forEach((r) => { r.addEventListener('click', () => { sel.value = r.dataset.club; close(); sel.dispatchEvent(new Event('change')); draw(); }); r.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); btn.focus(); } else if (e.key === 'ArrowDown' && r.nextElementSibling) { e.preventDefault(); let n = r.nextElementSibling; if (n && !n.classList.contains('ngc-row')) n = n.nextElementSibling; if (n) n.focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); let n = r.previousElementSibling; if (n && !n.classList.contains('ngc-row')) n = n.previousElementSibling; if (n && n.classList.contains('ngc-row')) n.focus(); } }); });
    };
    draw();
    const show = () => { const g = groups.find((x) => x.clubs.some((c) => c.name === sel.value)), c = g && g.clubs.find((x) => x.name === sel.value); if (note && c) note.textContent = g.name + ': ' + c.tag + '. Expected finish ' + ord(c.exp) + '. ' + LEVEL_NOTE[g.level]; };
    sel.addEventListener('change', show); show();
    if (DEMO_MODE && el('ngClubBox')) el('ngClubBox').hidden = true;
  })();
  let ngSkin = null;
  ngSkin = null;   // the league is always the Westhaven Counties; no other setting is offered
  if (DEMO_MODE && el('ngSkinBox')) el('ngSkinBox').hidden = true;
  if (el('ngRecover')) { if (DEMO_MODE) el('ngRecoverBox').hidden = true; else if (FM.recoveryPanel) FM.recoveryPanel(el('ngRecover')); }
  el('ngStart').addEventListener('click', async () => {
    const btn = el('ngStart'), tier = 'alevel';   // there is one level now
    // a season in progress is never replaced without asking; it is kept as a backup either way, and can be brought back with "Recover an earlier season"
    if (!DEMO_MODE && world.hadSave && (world.hadSave.season * 1000 + world.hadSave.played) >= 1001) {
      if (!window.confirm('You have a single-player season in progress: ' + world.hadSave.club + ', season ' + world.hadSave.season + ', ' + world.hadSave.played + ' of 14 played. A new game is a separate save: that season stays in Your projects and can be resumed or deleted there. Start the new game?')) return;
    }
    // (the new game replaces the account's save: createLeague marks the new league for that, and the server backs the old one up)
    try { localStorage.setItem('lm_football_level', tier); } catch (e) { /* the choice is also in the game */ }
    btn.disabled = true; btn.textContent = 'Setting up the clubs...';
    await new Promise((r) => setTimeout(r, 30));
    // The league is the same each time (clubs, squads, fixtures, last season), but each new game rolls its own dice: injuries and results differ.
    world.league = FM.createLeague({ userIndex: 0, userClub: DEMO_MODE ? null : ((el('ngClub') && el('ngClub').value) || null), tier, runSeed: Math.floor(Math.random() * 1e9) });   // any club can be chosen; the demo is Ashford Rovers
    if (FM.ensurePreseasonNews) FM.ensurePreseasonNews(world.league);
    if (!DEMO_MODE && FM.ensurePreseason) FM.ensurePreseason(world.league);
    { const sk = ngSkin && ngSkin.value(); if (sk) FM.applySkin(world.league, sk); }   // a league setting from a period of history, if one was chosen (the stories already written are renamed)
    if (FM.transfer) FM.transfer(world.league);   // the opening offers are made now and saved with the game, not when a screen first asks
    if (!world.league.mp) { try { FM.ensurePrior(world.league); } catch (e) { console.error('Last season could not be loaded:', e); } }   // last season is already there: it is handed over, not played   // the season before this one: the records recruitment is judged on
    if (FM.announceBacking) { try { FM.announceBacking(world.league); } catch (e) { /* no news this time */ } }   // the clubs with new owners, in debt or banned from signing players
    if (FM.biz) { FM.biz(world.league); FM.bizSyncBudget(world.league); }
    FM.saveLeague(world.league);
    btn.disabled = false; btn.textContent = DEMO_MODE ? 'Start the demo' : 'Start the season';
    try { history.replaceState(null, '', cleanUrl()); } catch (e) { /* fine */ }
    setView('squad');
  });

  // The football game is private: the server says whether this account may open it (the demo included), and the game's own AI and
  // multiplayer routes refuse everyone else whatever this page does.
  {
    let allowed = false, unreachable = false;
    document.body.style.visibility = 'hidden';
    if (FM.api) {
      try { const r = await FM.api('/projects/access', { project: 'football' }); allowed = !!r && r.allowed === true; }
      catch (e) { unreachable = !(e && ['NO_SESSION', '401', '402', '403', 'PROJECT_PRIVATE'].indexOf(e.code) >= 0); }
    }
    if (!allowed) {
      if (unreachable) { document.body.innerHTML = '<p style="padding:40px 24px;font:16px/1.6 sans-serif;text-align:center">LastMind could not be reached just now. <a href="">Try again</a> or <a href="/learn/">go back to LastMind</a>.</p>'; document.body.style.visibility = ''; return; }
      location.replace('/learn/'); return;
    }
    document.body.style.visibility = '';
  }
  window.FM_WORLD = world; // debug handle for the console
  // another device saved a newer game while this page was in the background: reload to take it, unless a match is being played right now
  FM.remoteNewer = () => { const m = world.match; if (m && m.phase !== 'fulltime') return; flushSave(); setTimeout(() => location.reload(), 300); };
  window.addEventListener('resize', resize);
  // the account's saved game, when it is further on than this browser's. If the account cannot be reached, a new game is NOT offered: it
  // could replace a season that is saved there.
  if (FM.pullCloud) {
    const pulled = await FM.pullCloud();
    if (pulled === 'error') {
      const card = document.createElement('section');
      card.className = 'card'; card.style.cssText = 'max-width:560px;margin:40px auto';
      card.innerHTML = '<h2>Loading your season</h2><p class="desc">LastMind could not reach your account just now, so your saved season has not loaded. Nothing has been lost. This usually means the server is waking up.</p><div class="row"><button class="primary" id="cloudRetry">Try again</button></div>';
      document.body.appendChild(card);
      card.querySelector('#cloudRetry').addEventListener('click', () => location.reload());
      el('newGame').hidden = true;
      return;
    }
  }
  { const wantSave = (location.search.match(/[?&]save=([A-Za-z0-9-]+)/) || [])[1]; if (wantSave && FM.openSave) await FM.openSave(wantSave); }   // a particular saved game, chosen in Your projects
  const wantGame = (location.search.match(/[?&]game=(solo|mp)\b/) || [])[1];
  world.league = FM.loadLeague(wantGame);
  if (world.league && !DEMO_MODE && FM.ensurePreseason) FM.ensurePreseason(world.league);
  if (world.league && !(world.league.mp && world.league.mp.kind === 'match') && FM.biz) { FM.biz(world.league); FM.bizSyncBudget(world.league); }   // the club's books
  // "New project" comes here with ?new=1: the set-up choices, even when a game is saved (resuming is what Your projects is for)
  const wantsNew = /[?&]new=1/.test(location.search);
  if (wantsNew && !DEMO_MODE && FM.savedGames) {
    const games = await FM.savedGames();
    world.hadMp = games.mp;
    world.hadSave = games.solo ? { season: games.solo.season, played: games.solo.played, club: games.solo.club } : null;   // only a single-player season is replaced by a new single-player game
    const rows = [];
    if (games.solo) rows.push('<a class="ng-resume" href="/create/football/?game=solo">Resume your single-player season: ' + escapeHtmlNg(games.solo.club) + ', season ' + games.solo.season + ' →</a>');
    if (games.mp) rows.push('<a class="ng-resume" href="/create/football/?game=mp">Resume your multiplayer ' + (games.mp.mpKind === 'match' ? 'match' : 'league') + ': ' + escapeHtmlNg(games.mp.club) + ' →</a>');
    if (rows.length) { el('ngResume').innerHTML = rows.join('<br>'); el('ngResume').hidden = false; }
    world.league = null; showNewGame(); requestAnimationFrame(frame); return;
  }
  if (world.league && wantsNew) { world.hadSave = { season: world.league.season || 1, played: world.league.fixtures.filter((f) => f.played && (f.homeId === world.league.userId || f.awayId === world.league.userId)).length, club: userTeam().name }; el('ngResume').hidden = false; world.league = null; showNewGame(); requestAnimationFrame(frame); return; }
  if (world.league && world.league.biz && world.league.biz.conf && world.league.biz.conf.dismissed) { boardVerdict(world.league, () => {}); requestAnimationFrame(frame); return; }
  if (world.league) setTimeout(() => showWelcome(world.league), 400);
  // a game that was saved before the board kept its tally: it is worked out as if it had been kept from the start of the season, and a final warning that has been earned shows now
  if (world.league && FM.bizBoardCatchUp) { try { FM.bizBoardCatchUp(world.league); } catch (e) { console.error('The board catch-up:', e); } }
  { const cc = world.league && world.league.biz && world.league.biz.conf; if (cc && cc.ult && !cc.ult.seen && !cc.dismissed) setTimeout(() => boardVerdict(world.league, () => { FM.saveLeague(world.league); }), 600); }
  if (world.league) {
    if (FM.transfer) FM.transfer(world.league);
    if (FM.ensurePreseasonNews) { FM.ensurePreseasonNews(world.league); }
    FM.saveLeague(world.league);
    setView('home');
    if (demoMatchPlayed()) { showDemoComplete(); requestAnimationFrame(frame); return; }
    // a game saved before friendlies existed: play them now so the reports have something to read
    if (FM.ensureFriendlies(world.league)) {
      const lg = world.league, redraw = () => { if (['reports', 'home', 'league'].indexOf(world.view) >= 0) setView(world.view); };
      lg.frProgress = { i: 0, n: lg.friendlies.filter((f) => !f.played).length };
      redraw();
      FM.playFriendlies(lg, (i, n) => { lg.frProgress = { i, n }; if (world.view === 'reports') redraw(); }).then(() => { lg.frProgress = null; FM.saveLeague(lg); redraw(); });
    }
  } else showNewGame();
  requestAnimationFrame(frame);
})();
