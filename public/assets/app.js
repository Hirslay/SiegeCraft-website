/* SiegeCraft — landing: interakcje */
(function () {
  'use strict';
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function onVisible(el, cb, opts) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, opts || { threshold: 0.05 }).observe(el);
  }
  function loadImg(src) { var i = new Image(); i.src = src; return i; }
  var SPR = 'assets/sprites/';

  /* ------------------------------------------------------------------
     NAV: tło po przewinięciu + aktywna sekcja
  ------------------------------------------------------------------ */
  var nav = $('#nav');
  function navBg() { nav.classList.toggle('solid', window.scrollY > 40); }
  navBg(); window.addEventListener('scroll', navBg, { passive: true });
  var links = $$('.nav-links a');
  links.forEach(function (a) {
    var sec = $(a.getAttribute('href'));
    if (sec) onVisible(sec, function (v) { if (v) { links.forEach(function (l) { l.classList.toggle('on', l === a); }); } }, { rootMargin: '-45% 0px -50% 0px' });
  });

  /* ------------------------------------------------------------------
     REVEAL
  ------------------------------------------------------------------ */
  if (!REDUCED && 'IntersectionObserver' in window) {
    var rv = $$('.sec-head, .battle-copy, .battle-map, .loop, .shop-copy, .shop-demo, .town, .tcard, .shot, .mode, .finale-inner');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    rv.forEach(function (el, i) {
      el.classList.add('rv');
      if (el.matches('.tcard, .shot, .mode')) el.style.transitionDelay = ((i % 4) * 80) + 'ms';
      io.observe(el);
    });
  }

  /* ------------------------------------------------------------------
     HERO: wideo w tle + iskry
  ------------------------------------------------------------------ */
  var heroVid = $('#heroVideo');
  var vidBtn = $('#heroPause'), userPaused = false;
  function vidState() { vidBtn.classList.toggle('is-paused', heroVid.paused); vidBtn.setAttribute('aria-label', heroVid.paused ? 'Odtwórz tło wideo' : 'Zatrzymaj tło wideo'); }
  vidBtn.addEventListener('click', function () { userPaused = !heroVid.paused; if (userPaused) heroVid.pause(); else heroVid.play(); });
  heroVid.addEventListener('play', vidState); heroVid.addEventListener('pause', vidState);
  var hero = $('.hero');
  var cv = $('#embers'), cx = cv.getContext('2d'), embers = [], emberOn = true, eW = 0, eH = 0;
  function emberSize() {
    var d = Math.min(window.devicePixelRatio || 1, 2);
    eW = cv.clientWidth; eH = cv.clientHeight; cv.width = eW * d; cv.height = eH * d; cx.setTransform(d, 0, 0, d, 0, 0);
  }
  function newEmber(init) {
    return { x: Math.random() * eW, y: init ? Math.random() * eH : eH + 10, s: 1 + Math.random() * 2.6, vy: 14 + Math.random() * 36,
      vx: -6 + Math.random() * 12, ph: Math.random() * 6.28, life: 0.5 + Math.random() * 0.5 };
  }
  emberSize(); for (var k = 0; k < 70; k++) embers.push(newEmber(true));
  window.addEventListener('resize', emberSize);
  var eLast = performance.now();
  function emberLoop(t) {
    var dt = Math.min(0.05, (t - eLast) / 1000); eLast = t;
    if (emberOn) {
      cx.clearRect(0, 0, eW, eH);
      embers.forEach(function (p, i) {
        p.y -= p.vy * dt; p.x += (p.vx + Math.sin(t / 700 + p.ph) * 10) * dt;
        if (p.y < -10) embers[i] = newEmber(false);
        var a = Math.max(0, Math.min(1, p.y / eH)) * p.life;
        cx.fillStyle = 'rgba(255,' + (140 + (p.s * 30 | 0)) + ',60,' + a.toFixed(3) + ')';
        cx.shadowColor = 'rgba(255,140,40,.9)'; cx.shadowBlur = 8;
        cx.fillRect(p.x | 0, p.y | 0, p.s, p.s);
      });
    }
    requestAnimationFrame(emberLoop);
  }
  if (!REDUCED) requestAnimationFrame(emberLoop);
  onVisible(hero, function (v) {
    emberOn = v;
    if (v && !userPaused) { var p = heroVid.play(); if (p && p.catch) p.catch(function () {}); } else if (!v) heroVid.pause();
  });

  /* ------------------------------------------------------------------
     POLE BITWY — symulacja na pergaminie
  ------------------------------------------------------------------ */
  (function battle() {
    var box = $('#mapBox'), canvas = $('#battle'), g = canvas.getContext('2d');
    var img = {
      cb: loadImg(SPR + 'castle_b3.png'), cr: loadImg(SPR + 'castle_red.png'),
      mine: loadImg(SPR + 'b_mine.png'), wood: loadImg(SPR + 'b_wood.png'),
      minion: loadImg(SPR + 'minion.png'), minionr: loadImg(SPR + 'minionranged.png'),
      squire: loadImg(SPR + 'squire.png'), crossbow: loadImg(SPR + 'crossbow.png'),
      gladiator: loadImg(SPR + 'gladiator.png'), musketeer: loadImg(SPR + 'musketeer.png'),
      hero: loadImg(SPR + 'paladin.png')
    };
    var W = 0, H = 0, S = 1, bg = null, lanes = [], dpr = 1;
    var BLUE = '#3f7fd8', RED = '#cf3f30', INK = '#4b3220', INK2 = '#7a5636';

    // trasy linii w układzie 0..1 (t: 0 = Twój zamek na dole, 1 = zamek wroga u góry)
    var LANE_DEF = [
      [[0.43, 0.835], [0.04, 0.76], [0.04, 0.27], [0.43, 0.205]],
      [[0.50, 0.80], [0.50, 0.62], [0.50, 0.40], [0.50, 0.235]],
      [[0.57, 0.835], [0.96, 0.76], [0.96, 0.27], [0.57, 0.205]]
    ];
    var LANE_NAME = ['Lewo', 'Środek', 'Prawo'];
    function bez(p, t) {
      var u = 1 - t;
      return [u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0],
              u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1]];
    }
    function buildLanes() {
      lanes = LANE_DEF.map(function (def) {
        var pts = [], len = 0, prev = null;
        for (var i = 0; i <= 240; i++) {
          var q = bez(def, i / 240), x = q[0] * W, y = q[1] * H;
          if (prev) len += Math.hypot(x - prev[0], y - prev[1]);
          pts.push([x, y, len]); prev = [x, y];
        }
        return { pts: pts, L: len };
      });
    }
    function at(lane, d) { // punkt i normalna dla odległości d wzdłuż linii
      var ln = lanes[lane], pts = ln.pts, lo = 0, hi = pts.length - 1;
      d = Math.max(0, Math.min(ln.L, d));
      while (hi - lo > 1) { var m = (lo + hi) >> 1; if (pts[m][2] < d) lo = m; else hi = m; }
      var a = pts[lo], b = pts[hi], f = (d - a[2]) / Math.max(0.0001, b[2] - a[2]);
      var dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
      return { x: a[0] + dx * f, y: a[1] + dy * f, nx: -dy / n, ny: dx / n };
    }

    // ---------- tło pergaminu (rysowane raz) ----------
    function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
    function paintBg() {
      bg = document.createElement('canvas'); bg.width = W * dpr; bg.height = H * dpr;
      var c = bg.getContext('2d'); c.scale(dpr, dpr);
      var r = rnd(7);
      var grd = c.createRadialGradient(W * .5, H * .45, W * .1, W * .5, H * .5, W * .85);
      grd.addColorStop(0, '#f4e6c3'); grd.addColorStop(.6, '#ead5a6'); grd.addColorStop(1, '#c9a66c');
      c.fillStyle = grd; c.fillRect(0, 0, W, H);
      for (var i = 0; i < 1600; i++) { c.fillStyle = 'rgba(110,70,30,' + (r() * .06).toFixed(3) + ')'; c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
      for (i = 0; i < 26; i++) { var sx = r() * W, sy = r() * H, sr = 10 + r() * 60; var st = c.createRadialGradient(sx, sy, 0, sx, sy, sr); st.addColorStop(0, 'rgba(140,90,40,.07)'); st.addColorStop(1, 'rgba(140,90,40,0)'); c.fillStyle = st; c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2); }
      // zagięcia
      c.strokeStyle = 'rgba(120,80,40,.12)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2 + 4, H); c.moveTo(0, H / 2); c.lineTo(W, H / 2 - 3); c.stroke();
      // drzewka (unikamy dróg)
      function nearLane(x, y) {
        for (var l = 0; l < 3; l++) { var p = lanes[l].pts; for (var j = 0; j < p.length; j += 6) if (Math.hypot(p[j][0] - x, p[j][1] - y) < 28 * S) return true; }
        return false;
      }
      c.strokeStyle = INK2; c.fillStyle = 'rgba(122,86,54,.18)'; c.lineWidth = 1.2 * S;
      for (i = 0; i < 260; i++) {
        var tx = W * (.04 + r() * .92), ty = H * (.13 + r() * .8);
        if (nearLane(tx, ty) || Math.hypot(tx - W * .5, ty - H * .86) < 70 * S || Math.hypot(tx - W * .5, ty - H * .17) < 70 * S) continue;
        var ts = (5 + r() * 4) * S;
        c.beginPath(); c.moveTo(tx, ty - ts); c.lineTo(tx - ts * .7, ty + ts * .5); c.lineTo(tx + ts * .7, ty + ts * .5); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(tx, ty + ts * .5); c.lineTo(tx, ty + ts * .9); c.stroke();
      }
      // drogi
      for (var l = 0; l < 3; l++) {
        var p = lanes[l].pts;
        c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); p.forEach(function (q, j) { if (j) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
        c.strokeStyle = 'rgba(75,50,32,.55)'; c.lineWidth = 22 * S; c.stroke();
        c.strokeStyle = '#d9bd86'; c.lineWidth = 18 * S; c.stroke();
        c.setLineDash([2 * S, 7 * S]); c.strokeStyle = 'rgba(75,50,32,.35)'; c.lineWidth = 1.4 * S; c.stroke(); c.setLineDash([]);
      }
      // nazwy linii
      c.fillStyle = INK; c.font = 'italic 600 ' + Math.round(13 * S) + 'px Cinzel, Georgia, serif'; c.textAlign = 'center';
      [[0, .5, -22], [1, .5, 0], [2, .5, 22]].forEach(function (o) {
        var q = at(o[0], lanes[o[0]].L * o[1]);
        var x = q.x + o[2] * S * 2.2, y = q.y;
        if (o[0] === 1) { x = q.x + 34 * S; }
        c.save(); c.translate(x, y); c.rotate(o[0] === 1 ? 0 : 0); c.fillText(LANE_NAME[o[0]], 0, 0); c.restore();
      });
      // róża wiatrów
      var rx = W * .9, ry = H * .91, rr = 22 * S;
      c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 1.2 * S;
      c.beginPath(); c.arc(rx, ry, rr * .55, 0, 6.283); c.stroke();
      for (i = 0; i < 4; i++) { var a = i * Math.PI / 2; c.beginPath(); c.moveTo(rx + Math.cos(a) * rr, ry + Math.sin(a) * rr); c.lineTo(rx + Math.cos(a + .35) * rr * .3, ry + Math.sin(a + .35) * rr * .3); c.lineTo(rx + Math.cos(a - .35) * rr * .3, ry + Math.sin(a - .35) * rr * .3); c.closePath(); if (i === 3) c.fill(); else c.stroke(); }
      c.font = '700 ' + Math.round(10 * S) + 'px Cinzel, Georgia, serif'; c.fillText('N', rx, ry - rr - 4 * S);
      // ramka + przypalone brzegi
      var vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .42, W / 2, H / 2, Math.max(W, H) * .78);
      vg.addColorStop(0, 'rgba(90,50,20,0)'); vg.addColorStop(1, 'rgba(90,50,20,.45)');
      c.fillStyle = vg; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(75,50,32,.5)'; c.lineWidth = 1; c.strokeRect(8 * S, 8 * S, W - 16 * S, H - 16 * S);
      c.strokeRect(12 * S, 12 * S, W - 24 * S, H - 24 * S);
    }

    // ---------- stan gry ----------
    var TYPES = {
      minion:   { hp: 46, dmg: 6,  rng: 13, cd: 1.0, spd: 26, img: 'minion', h: 23 },
      minionr:  { hp: 30, dmg: 5,  rng: 55, cd: 1.2, spd: 26, img: 'minionr', h: 23, ranged: true },
      squire:   { hp: 80, dmg: 9,  rng: 13, cd: 0.9, spd: 24, img: 'squire', h: 26 },
      crossbow: { hp: 48, dmg: 9,  rng: 64, cd: 1.3, spd: 24, img: 'crossbow', h: 26, ranged: true },
      gladiator:{ hp: 80, dmg: 9,  rng: 13, cd: 0.9, spd: 24, img: 'gladiator', h: 26 },
      musketeer:{ hp: 48, dmg: 9,  rng: 64, cd: 1.3, spd: 24, img: 'musketeer', h: 26, ranged: true },
      hero:     { hp: 320, dmg: 20, rng: 15, cd: 0.8, spd: 25, img: 'hero', h: 34 }
    };
    var WAVE = 6, CASTLE_HP = 420, WALL_HP = 150;
    var st, uid = 0, heroLane = 1, running = false, visible = false, last = 0;
    function reset() {
      st = {
        units: [], fx: [], shots: [], wave: 0, next: 1.2, over: 0,
        castle: [CASTLE_HP, CASTLE_HP],
        walls: [[WALL_HP, WALL_HP], [WALL_HP, WALL_HP], [WALL_HP, WALL_HP]], // [lane][side]
        front: [0.5, 0.5, 0.5], heroAlive: false, cdC: [0, 0], cdW: [[0, 0], [0, 0], [0, 0]]
      };
      $('#mapBanner').hidden = true;
    }
    function spawn(side, lane, type, delay) {
      var T = TYPES[type];
      st.units.push({ id: uid++, side: side, lane: lane, type: type, T: T, hp: T.hp, d: side === 0 ? -delay : lanes[lane].L + delay,
        off: (Math.random() - .5) * 10, cd: Math.random() * .5, hit: 0, ph: Math.random() * 6 });
    }
    function sendWave() {
      st.wave++;
      for (var l = 0; l < 3; l++) {
        var gap = 7;
        // miniony
        spawn(0, l, 'minion', 0); spawn(0, l, 'minionr', gap);
        spawn(1, l, 'minion', 0); spawn(1, l, 'minionr', gap);
        // spawnery gracza i wroga (wróg ma lekko losową siłę)
        spawn(0, l, 'squire', gap * 2); spawn(0, l, 'crossbow', gap * 3);
        spawn(1, l, 'gladiator', gap * 2); spawn(1, l, 'musketeer', gap * 3);
        if (Math.random() < .35) spawn(1, l, Math.random() < .5 ? 'gladiator' : 'musketeer', gap * 4);
        if (Math.random() < .25) spawn(0, l, Math.random() < .5 ? 'squire' : 'crossbow', gap * 4);
      }
      if (heroLane >= 0 && !st.heroAlive) {
        spawn(0, heroLane, 'hero', -4); st.heroAlive = true;
      }
    }
    function laneEnd(side, lane) { return side === 0 ? lanes[lane].L : 0; }
    function wallD(lane, side) { return side === 0 ? lanes[lane].L * .14 : lanes[lane].L * .86; }

    function step(dt) {
      if (st.over > 0) { st.over -= dt; if (st.over <= 0) reset(); return; }
      st.next -= dt;
      if (st.next <= 0) { sendWave(); st.next = WAVE; }
      var U = st.units, i, j;
      for (i = 0; i < U.length; i++) {
        var u = U[i], T = u.T, dir = u.side === 0 ? 1 : -1, eside = 1 - u.side;
        u.cd -= dt; u.hit = Math.max(0, u.hit - dt);
        if (u.d < 0 && u.side === 0) { u.d += T.spd * S * dt; continue; }
        if (u.d > lanes[u.lane].L && u.side === 1) { u.d -= T.spd * S * dt; continue; }
        // najbliższy wróg przed nami
        var best = null, bd = 1e9;
        for (j = 0; j < U.length; j++) {
          var e = U[j]; if (e.side === u.side || e.lane !== u.lane) continue;
          var dd = (e.d - u.d) * dir; if (dd < -6) continue;
          if (dd < bd) { bd = dd; best = e; }
        }
        var rng = T.rng * S;
        if (best && bd <= rng) { attack(u, best); continue; }
        // mur wroga
        var wd = wallD(u.lane, eside), wHp = st.walls[u.lane][eside];
        var toWall = (wd - u.d) * dir;
        if (wHp > 0 && toWall <= rng + 4 * S && toWall > -8 * S) { attackWall(u, u.lane, eside, wd); continue; }
        // zamek wroga
        var endD = laneEnd(u.side, u.lane), toEnd = (endD - u.d) * dir;
        if (toEnd <= rng + 14 * S) { attackCastle(u, eside); continue; }
        // ruch (nie wchodzimy na wroga)
        var mv = T.spd * S * dt;
        if (best) mv = Math.min(mv, Math.max(0, bd - rng * .9));
        if (wHp > 0) mv = Math.min(mv, Math.max(0, toWall - rng * .8));
        u.d += mv * dir;
      }
      // mury i zamki strzelają
      for (var l = 0; l < 3; l++) for (var s = 0; s < 2; s++) {
        if (st.walls[l][s] <= 0) continue;
        st.cdW[l][s] -= dt; if (st.cdW[l][s] > 0) continue;
        var t = nearestEnemy(s, l, wallD(l, s), 58 * S); if (t) { st.cdW[l][s] = 1.1; t.hp -= 4; t.hit = .15; shoot(at(l, wallD(l, s)), t, '#5b3a1e'); }
      }
      for (s = 0; s < 2; s++) {
        st.cdC[s] -= dt; if (st.cdC[s] > 0) continue;
        var garrison = s === 0 && heroLane < 0;
        var cpos = castlePos(s), tgt = null, td = (garrison ? 95 : 75) * S;
        U.forEach(function (e) { if (e.side === s) return; var p = unitPos(e), dd = Math.hypot(p.x - cpos.x, p.y - cpos.y); if (dd < td) { td = dd; tgt = e; } });
        if (tgt) { st.cdC[s] = garrison ? .55 : 1; tgt.hp -= garrison ? 9 : 6; tgt.hit = .15; shoot(cpos, tgt, garrison ? '#b07a10' : '#5b3a1e'); }
      }
      // naprawa murów (robotnicy) gdy brak wrogów w pobliżu
      for (l = 0; l < 3; l++) for (s = 0; s < 2; s++) {
        var w = st.walls[l][s];
        if (w > 0 && w < WALL_HP && !nearestEnemy(s, l, wallD(l, s), 70 * S)) st.walls[l][s] = Math.min(WALL_HP, w + (s === 0 && heroLane < 0 ? 9 : 5) * dt);
      }
      // śmierć
      for (i = U.length - 1; i >= 0; i--) if (U[i].hp <= 0) {
        var p = unitPos(U[i]); puff(p.x, p.y, U[i].type === 'hero');
        if (U[i].type === 'hero') st.heroAlive = false;
        U.splice(i, 1);
      }
      // front i kopalnie
      for (l = 0; l < 3; l++) {
        var fb = -1, fr = 1e9;
        U.forEach(function (u) { if (u.lane !== l) return; if (u.side === 0) fb = Math.max(fb, u.d); else fr = Math.min(fr, u.d); });
        var L = lanes[l].L, target = st.front[l];
        if (fb >= 0 && fr < 1e9) target = ((fb + fr) / 2) / L;
        else if (fb >= 0) target = Math.max(st.front[l], fb / L);
        else if (fr < 1e9) target = Math.min(st.front[l], fr / L);
        st.front[l] += (target - st.front[l]) * Math.min(1, dt * 1.5);
      }
      st.fx = st.fx.filter(function (f) { f.t += dt; return f.t < f.life; });
      st.shots = st.shots.filter(function (f) { f.t += dt; return f.t < f.life; });
      // koniec meczu
      if (st.castle[1] <= 0 || st.castle[0] <= 0) {
        var win = st.castle[1] <= 0;
        var b = $('#mapBanner'); b.textContent = win ? 'Zwycięstwo!' : 'Twój zamek padł'; b.hidden = false;
        b.style.background = win ? INK : '#7a1f14';
        st.over = 3.8;
      }
    }
    function nearestEnemy(side, lane, d, range) {
      var best = null, bd = range;
      st.units.forEach(function (e) { if (e.side === side || e.lane !== lane) return; var dd = Math.abs(e.d - d); if (dd < bd) { bd = dd; best = e; } });
      return best;
    }
    function attack(u, e) {
      if (u.cd > 0) return; u.cd = u.T.cd;
      e.hp -= u.T.dmg; e.hit = .15;
      var a = unitPos(u), b = unitPos(e);
      if (u.T.ranged) shoot(a, e, u.side === 0 ? '#244f8f' : '#8f2418');
      else st.fx.push({ k: 'slash', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, t: 0, life: .22 });
    }
    function attackWall(u, lane, side, wd) {
      if (u.cd > 0) return; u.cd = u.T.cd;
      st.walls[lane][side] = Math.max(0, st.walls[lane][side] - u.T.dmg * (u.type === 'hero' ? 1.3 : 1));
      var p = at(lane, wd); st.fx.push({ k: 'dust', x: p.x + (Math.random() - .5) * 10 * S, y: p.y, t: 0, life: .4 });
      if (st.walls[lane][side] <= 0) for (var i = 0; i < 6; i++) st.fx.push({ k: 'dust', x: p.x + (Math.random() - .5) * 26 * S, y: p.y + (Math.random() - .5) * 10 * S, t: -i * .05, life: .8 });
    }
    function attackCastle(u, side) {
      if (u.cd > 0) return; u.cd = u.T.cd;
      st.castle[side] = Math.max(0, st.castle[side] - u.T.dmg * .55);
      var p = castlePos(side); st.fx.push({ k: 'fire', x: p.x + (Math.random() - .5) * 40 * S, y: p.y + (Math.random() - .3) * 26 * S, t: 0, life: .7 });
    }
    function shoot(from, e, col) { var p = unitPos(e); st.shots.push({ x0: from.x, y0: from.y - 6 * S, e: e, ex: p.x, ey: p.y - 8 * S, col: col, t: 0, life: .28 }); }
    function puff(x, y, big) { for (var i = 0; i < (big ? 10 : 5); i++) st.fx.push({ k: 'puff', x: x + (Math.random() - .5) * 10 * S, y: y + (Math.random() - .5) * 8 * S, t: -Math.random() * .1, life: .6 }); }
    function unitPos(u) {
      var p = at(u.lane, Math.max(0, Math.min(lanes[u.lane].L, u.d)));
      return { x: p.x + p.nx * u.off * S, y: p.y + p.ny * u.off * S };
    }
    function castlePos(side) { return side === 0 ? { x: W * .5, y: H * .865 } : { x: W * .5, y: H * .175 }; }

    // ---------- rysowanie ----------
    function drawSprite(im, x, y, h, flip, alpha) {
      if (!im.complete || !im.naturalWidth) return;
      var w = h * im.naturalWidth / im.naturalHeight;
      g.save(); g.globalAlpha = alpha == null ? 1 : alpha; g.translate(x, y); if (flip) g.scale(-1, 1);
      g.drawImage(im, -w / 2, -h, w, h); g.restore();
    }
    function drawWall(lane, side) {
      var d = wallD(lane, side), p = at(lane, d), hp = st.walls[lane][side];
      var len = 17 * S, th = 5 * S, ax = p.nx * len, ay = p.ny * len;
      g.save(); g.lineCap = 'butt';
      if (hp <= 0) {
        g.fillStyle = 'rgba(75,50,32,.6)';
        for (var i = -4; i <= 4; i++) g.fillRect(p.x + ax * i / 4 - 1.5 * S, p.y + ay * i / 4 + ((i * 7) % 3) * S - 1.5 * S, 3 * S, 3 * S);
      } else {
        g.strokeStyle = INK; g.lineWidth = th + 2.4 * S;
        g.beginPath(); g.moveTo(p.x - ax, p.y - ay); g.lineTo(p.x + ax, p.y + ay); g.stroke();
        g.strokeStyle = side === 0 ? '#9fb9e3' : '#e3a79f'; g.lineWidth = th;
        g.beginPath(); g.moveTo(p.x - ax, p.y - ay); g.lineTo(p.x + ax, p.y + ay); g.stroke();
        var f = hp / WALL_HP;
        g.strokeStyle = side === 0 ? BLUE : RED;
        g.beginPath(); g.moveTo(p.x - ax, p.y - ay); g.lineTo(p.x - ax + ax * 2 * f, p.y - ay + ay * 2 * f); g.stroke();
        g.fillStyle = INK; // baszty
        [-1, 1].forEach(function (k) { g.fillRect(p.x + ax * k - 3.2 * S, p.y + ay * k - 3.2 * S, 6.4 * S, 6.4 * S); });
      }
      g.restore();
    }
    function drawMine(lane, frac, kind) {
      var L = lanes[lane].L, p = at(lane, L * frac), side = lane === 0 ? -1 : 1;
      var x = p.x + side * 26 * S * (lane === 0 ? -1 : -1) * -1, y = p.y;
      x = p.x + (lane === 0 ? 24 : -24) * S;
      var owner = st.front[lane] > frac ? 0 : 1;
      drawSprite(kind === 'g' ? img.mine : img.wood, x, y + 8 * S, 20 * S, false, .95);
      // chorągiewka właściciela
      g.strokeStyle = INK; g.lineWidth = 1.2 * S;
      g.beginPath(); g.moveTo(x + 9 * S, y + 6 * S); g.lineTo(x + 9 * S, y - 12 * S); g.stroke();
      g.fillStyle = owner === 0 ? BLUE : RED;
      g.beginPath(); g.moveTo(x + 9 * S, y - 12 * S); g.lineTo(x + 18 * S, y - 9 * S); g.lineTo(x + 9 * S, y - 6 * S); g.fill();
    }
    function draw(time) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.imageSmoothingEnabled = false;
      if (bg) g.drawImage(bg, 0, 0, W, H);
      // pas frontu
      for (var l = 0; l < 3; l++) {
        var fp = at(l, lanes[l].L * st.front[l]);
        g.save(); g.globalAlpha = .55; g.strokeStyle = '#b5321f'; g.lineWidth = 2 * S; g.setLineDash([3 * S, 3 * S]);
        g.beginPath(); g.moveTo(fp.x - fp.nx * 14 * S, fp.y - fp.ny * 14 * S); g.lineTo(fp.x + fp.nx * 14 * S, fp.y + fp.ny * 14 * S); g.stroke(); g.restore();
      }
      // kopalnie na liniach bocznych
      [0, 2].forEach(function (l) { drawMine(l, .3, 'g'); drawMine(l, .43, 'w'); drawMine(l, .57, 'w'); drawMine(l, .7, 'g'); });
      for (l = 0; l < 3; l++) { drawWall(l, 0); drawWall(l, 1); }
      // zamki
      var cr = castlePos(1), cb = castlePos(0), shake;
      shake = st.castle[1] < CASTLE_HP && st.fx.some(function (f) { return f.k === 'fire' && f.y < H / 2 && f.t < .1; }) ? (Math.random() - .5) * 2 : 0;
      drawSprite(img.cr, cr.x + shake, cr.y + 30 * S, 84 * S, false, st.castle[1] > 0 ? 1 : .35);
      shake = st.fx.some(function (f) { return f.k === 'fire' && f.y > H / 2 && f.t < .1; }) ? (Math.random() - .5) * 2 : 0;
      drawSprite(img.cb, cb.x + shake, cb.y + 30 * S, 84 * S, false, st.castle[0] > 0 ? 1 : .35);
      // jednostki (sortowane po y)
      var list = st.units.map(function (u) { var p = unitPos(u); return { u: u, x: p.x, y: p.y }; }).sort(function (a, b) { return a.y - b.y; });
      list.forEach(function (o) {
        var u = o.u, T = u.T, moving = u.cd <= 0 || u.cd > T.cd * .7, bob = moving && !REDUCED ? Math.round(Math.sin(time * 9 + u.ph)) * S : 0;
        var hgt = T.h * S, isHero = u.type === 'hero';
        g.fillStyle = isHero ? 'rgba(255,200,40,.85)' : (u.side === 0 ? 'rgba(63,127,216,.85)' : 'rgba(207,63,48,.85)');
        g.beginPath(); g.ellipse(o.x, o.y, (isHero ? 10 : 7) * S, (isHero ? 4 : 3) * S, 0, 0, 6.283); g.fill();
        if (isHero) { g.strokeStyle = 'rgba(255,230,120,.9)'; g.lineWidth = 1.2 * S; g.beginPath(); g.ellipse(o.x, o.y, 13 * S, 5.5 * S, 0, 0, 6.283); g.stroke(); }
        drawSprite(img[T.img], o.x, o.y + 1 * S + bob, hgt, u.side === 1, 1);
        if (u.hit > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5; drawSprite(img[T.img], o.x, o.y + 1 * S + bob, hgt, u.side === 1, 1); g.restore(); }
        if (u.hp < T.hp) {
          var bw = (isHero ? 22 : 14) * S, f = Math.max(0, u.hp / T.hp);
          g.fillStyle = 'rgba(40,25,15,.75)'; g.fillRect(o.x - bw / 2, o.y - hgt - 5 * S, bw, 3 * S);
          g.fillStyle = isHero ? '#f2b233' : (u.side === 0 ? '#5fd06a' : '#e0503a'); g.fillRect(o.x - bw / 2, o.y - hgt - 5 * S, bw * f, 3 * S);
        }
      });
      // pociski
      st.shots.forEach(function (s) {
        var tp = s.e.hp > 0 ? unitPos(s.e) : { x: s.ex, y: s.ey }; s.ex = tp.x; s.ey = tp.y - 8 * S;
        var f = s.t / s.life, x = s.x0 + (s.ex - s.x0) * f, y = s.y0 + (s.ey - s.y0) * f - Math.sin(f * Math.PI) * 10 * S;
        var px = s.x0 + (s.ex - s.x0) * Math.max(0, f - .12), py = s.y0 + (s.ey - s.y0) * Math.max(0, f - .12) - Math.sin(Math.max(0, f - .12) * Math.PI) * 10 * S;
        g.strokeStyle = s.col; g.lineWidth = 1.6 * S; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
      });
      // efekty
      st.fx.forEach(function (f) {
        if (f.t < 0) return; var k = f.t / f.life;
        if (f.k === 'slash') { g.strokeStyle = 'rgba(255,250,220,' + (1 - k) + ')'; g.lineWidth = 2 * S; g.beginPath(); g.arc(f.x, f.y - 10 * S, 6 * S, -1 + k, .6 + k); g.stroke(); }
        else if (f.k === 'puff') { g.fillStyle = 'rgba(90,70,50,' + (.5 * (1 - k)) + ')'; g.beginPath(); g.arc(f.x, f.y - 8 * S - k * 10 * S, (3 + k * 6) * S, 0, 6.283); g.fill(); }
        else if (f.k === 'dust') { g.fillStyle = 'rgba(110,85,60,' + (.6 * (1 - k)) + ')'; g.fillRect(f.x - 2 * S, f.y - k * 12 * S, 4 * S, 4 * S); }
        else if (f.k === 'fire') { g.fillStyle = 'rgba(255,' + (120 + k * 100 | 0) + ',30,' + (1 - k) + ')'; g.beginPath(); g.arc(f.x, f.y - k * 16 * S, (5 - k * 3) * S, 0, 6.283); g.fill(); }
      });
      // HUD
      $('#hpRed').style.width = (st.castle[1] / CASTLE_HP * 100) + '%';
      $('#hpBlue').style.width = (st.castle[0] / CASTLE_HP * 100) + '%';
      $('#waveNo').textContent = 'Fala ' + Math.max(1, st.wave);
      $('#waveIn').textContent = st.over > 0 ? 'nowy mecz…' : 'następna za ' + Math.ceil(st.next) + ' s';
    }

    // ---------- pinezki ----------
    var PINS = [
      { at: function () { var p = castlePos(0); return [p.x + 42 * S, p.y - 18 * S]; }, t: 'Twój zamek', img: 'assets/img/osada.jpg',
        d: 'Serce osady. Ulepszasz go za drewno – wyższy poziom to lepsze jednostki w sklepie, więcej robotników i budynków. Gdy padnie, przegrywasz.' },
      { at: function () { var p = at(1, wallD(1, 0)); return [p.x + 30 * S, p.y]; }, t: 'Mur z bramą', img: 'assets/img/mury.jpg',
        d: 'Każda linia ma przy bazie mur. Wrogowie muszą go zburzyć, Twoje wojska przechodzą bramą. Robotnicy go naprawiają albo strzelają z blanków.' },
      { at: function () { var p = at(0, lanes[0].L * .3); return [p.x + 30 * S, p.y + 4 * S]; }, t: 'Kopalnie na linii', img: 'assets/img/kopalnie.jpg',
        d: 'Złoto bliżej zamku, drewno dalej. Kopalnia należy do tego, czyje wojska przepchną się za nią – chorągiewka pokazuje właściciela.' },
      { at: function () { var p = at(1, lanes[1].L * .5); return [p.x - 26 * S, p.y]; }, t: 'Fale i front', img: 'assets/img/bitwa-pod-zamkiem.jpg',
        d: 'Co falę każda jednostka na linii wystawia oddział, a obok niego wychodzą darmowe miniony. Przerywana kreska to aktualny front.' },
      { at: function () { var p = castlePos(1); return [p.x + 44 * S, p.y + 6 * S]; }, t: 'Zamek wroga', img: 'assets/img/oblezenie.jpg',
        d: 'Cel meczu. Przełam mur na którejkolwiek linii i oblegaj zamek. Za zadawane mu obrażenia dostajesz łup w złocie.' }
    ];
    var pinBox = $('#pins'), pinEls = [];
    PINS.forEach(function (p, i) {
      var b = document.createElement('button'); b.className = 'pin'; b.textContent = i + 1; b.setAttribute('aria-label', p.t);
      b.addEventListener('click', function () { selectPin(i); });
      pinBox.appendChild(b); pinEls.push(b);
    });
    function placePins() { PINS.forEach(function (p, i) { var q = p.at(); pinEls[i].style.left = (q[0] / W * 100) + '%'; pinEls[i].style.top = (q[1] / H * 100) + '%'; }); }
    function selectPin(i) {
      var p = PINS[i]; pinEls.forEach(function (b, j) { b.classList.toggle('on', j === i); });
      $('#pinNum').textContent = 'Punkt ' + (i + 1) + ' z ' + PINS.length;
      $('#pinTitle').textContent = p.t; $('#pinText').textContent = p.d;
      var im = $('#pinImg'); im.src = p.img; im.alt = p.t;
      var card = $('#pinInfo'); card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
    }

    // ---------- bohater ----------
    var HINTS = {
      '0': 'Bohater wychodzi z falą na lewą flankę i wzmacnia tę linię.',
      '1': 'Bohater wychodzi z falą na środek i wzmacnia tę linię.',
      '2': 'Bohater wychodzi z falą na prawą flankę i wzmacnia tę linię.',
      '-1': 'Bohater zostaje w garnizonie: zamek strzela mocniej, a robotnicy szybciej łatają mury.'
    };
    $$('#heroLane button').forEach(function (b) {
      b.addEventListener('click', function () {
        heroLane = +b.dataset.lane;
        $$('#heroLane button').forEach(function (x) { x.classList.toggle('on', x === b); });
        $('#heroHint').textContent = HINTS[b.dataset.lane];
        // bohater w polu wraca do zamku (jak przywołanie) i wyjdzie z następną falą
        st.units.forEach(function (u) { if (u.type === 'hero') { u.hp = 0; } });
        st.heroAlive = false;
        if (heroLane >= 0) { spawn(0, heroLane, 'hero', 0); st.heroAlive = true; }
      });
    });

    // ---------- pętla ----------
    function resize() {
      var r = box.getBoundingClientRect();
      W = box.clientWidth; H = box.clientHeight; if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      S = W / 560;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      var old = lanes.map(function (l) { return l.L; });
      buildLanes();
      if (st && old.length) st.units.forEach(function (u) { u.d = u.d / old[u.lane] * lanes[u.lane].L; });
      paintBg(); placePins();
    }
    function frame(t) {
      if (!visible) { running = false; return; }
      var dt = Math.min(0.05, (t - last) / 1000); last = t;
      step(dt); draw(t / 1000);
      requestAnimationFrame(frame);
    }
    reset();
    resize();
    selectPin(0);
    if (location.hash === '#debug-sim') window.__battle = { step: step, state: function () { return st; }, setHero: function (l) { heroLane = l; } };
    window.addEventListener('resize', function () { resize(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { resize(); });
    onVisible(box, function (v) {
      visible = v;
      if (visible && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    });
    // rysunek startowy, zanim sprite'y się wczytają
    var pending = Object.keys(img).length;
    Object.keys(img).forEach(function (k) { img[k].onload = function () { if (--pending === 0 && !running) draw(0); }; });
  })();

  /* ------------------------------------------------------------------
     PĘTLA MECZU (stepper)
  ------------------------------------------------------------------ */
  (function loop() {
    var root = $('#loop'), tabs = $$('[role=tab]', root), imgs = $$('.lv-img', root);
    var DATA = [
      { src: 'assets/img/kopalnie.jpg', alt: 'Kopalnia złota i drewno przy linii', cap: 'Kopalnie przy linii należą do tego, kto przepchnie za nie front.' },
      { src: 'assets/img/osada.jpg', alt: 'Zamek, trzy linie i sklep na dole ekranu', cap: 'Na dole: trzy linie, ławka i sklep. Losowanie nowych kart kosztuje 2 złota.' },
      { src: 'assets/img/bitwa-pod-zamkiem.jpg', alt: 'Jednostki walczą pod zamkiem', cap: 'Kolorowe kręgi pod jednostkami to aktywne synergie na linii.' },
      { src: 'assets/img/mury.jpg', alt: 'Mur i okno jego ulepszeń', cap: 'Każdy mur ulepszasz osobno: strzały, grubość albo katapulta.' },
      { src: 'assets/img/bohater.jpg', alt: 'Bohater z młotem na polu bitwy – kadr ze zwiastuna', cap: 'Bohater wybiera klasę na 3. poziomie, podklasę na 6., a na 10. – Apoteozę.' },
      { src: 'assets/img/oblezenie.jpg', alt: 'Armia pod płonącym zamkiem wroga – kadr ze zwiastuna', cap: 'Mur pada, zamek płonie. Za obrażenia zadane zamkowi dostajesz łup.' }
    ];
    DATA.forEach(function (d) { loadImg(d.src); });
    var cur = 0, front = 0, timer = null, DUR = 7000, inView = false, hover = false;
    function show(i, user) {
      cur = (i + DATA.length) % DATA.length;
      tabs.forEach(function (t, j) { t.setAttribute('aria-selected', j === cur ? 'true' : 'false'); t.tabIndex = j === cur ? 0 : -1; });
      // restart paska
      var bar = $('.ls-bar', tabs[cur]); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
      var back = imgs[1 - front], d = DATA[cur];
      back.src = d.src; back.alt = d.alt;
      back.classList.add('on'); imgs[front].classList.remove('on'); front = 1 - front;
      $('#lvCount').textContent = ('0' + (cur + 1)).slice(-2) + ' / 0' + DATA.length;
      $('#lvCap').textContent = d.cap;
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (inView && !hover) timer = setTimeout(function () { show(cur + 1); }, DUR);
    }
    root.style.setProperty('--dur', DUR + 'ms');
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(i, true); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1); tabs[cur].focus(); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); tabs[cur].focus(); }
      });
    });
    $('#lvPrev').addEventListener('click', function () { show(cur - 1); });
    $('#lvNext').addEventListener('click', function () { show(cur + 1); });
    root.addEventListener('mouseenter', function () { hover = true; root.classList.add('paused'); clearTimeout(timer); });
    root.addEventListener('mouseleave', function () { hover = false; root.classList.remove('paused'); show(cur); });
    onVisible(root, function (v) { inView = v; if (v) show(cur); else clearTimeout(timer); }, { threshold: .35 });
  })();

  /* ------------------------------------------------------------------
     SKLEP: kup i połącz
  ------------------------------------------------------------------ */
  (function shop() {
    var UNITS = {
      squire:    { n: 'Giermek', tier: 1 },
      crossbow:  { n: 'Kusznik Królewski', tier: 1 },
      musketeer: { n: 'Muszkieter', tier: 2 },
      gladiator: { n: 'Cesarski Gladiator', tier: 4 },
      paladin:   { n: 'Paladyn', tier: 5 }
    };
    var COST = [3, 5, 8, 12, 18], ROLL = 2, SLOTS = 8, MAXG = 40;
    var gold, bench, cards, busy = false;
    var shopEl = $('#shopCards'), benchEl = $('#bench'), goldEl = $('#gold'), msgEl = $('#shopMsg'), rollBtn = $('#reroll');
    function cost(id) { return COST[UNITS[id].tier - 1]; }
    function pick() {
      var r = Math.random();
      if (r < .42) return 'squire'; if (r < .66) return 'crossbow'; if (r < .86) return 'musketeer'; if (r < .96) return 'gladiator'; return 'paladin';
    }
    function init() {
      gold = 12; bench = [{ id: 'squire', s: 1 }, { id: 'squire', s: 1 }, { id: 'crossbow', s: 1 }];
      cards = ['squire', 'crossbow', 'musketeer', 'squire', 'gladiator'];
      msg('Kup trzeciego Giermka'); render();
    }
    function msg(t) { msgEl.textContent = t; }
    function setGold(v) { gold = v; goldEl.textContent = gold; var p = goldEl.parentNode; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); updateCards(); }
    function render() { renderCards(); renderBench(); goldEl.textContent = gold; }
    function renderCards() {
      shopEl.innerHTML = '';
      cards.forEach(function (id, i) {
        var b = document.createElement('button');
        if (!id) { b.className = 'card empty'; b.disabled = true; b.setAttribute('aria-hidden', 'true'); shopEl.appendChild(b); return; }
        var u = UNITS[id];
        b.className = 'card t' + u.tier; b.dataset.i = i;
        b.innerHTML = '<img class="px" src="' + SPR + id + '.png" alt=""><b>' + u.n + '</b><small><i class="coin"></i>' + cost(id) + ' · T' + u.tier + '</small>';
        b.setAttribute('aria-label', 'Kup: ' + u.n + ', ' + cost(id) + ' złota');
        b.addEventListener('click', function () { buy(i, b); });
        shopEl.appendChild(b);
      });
      updateCards();
    }
    function updateCards() {
      $$('.card', shopEl).forEach(function (b) { var id = cards[+b.dataset.i]; if (id) b.disabled = gold < cost(id); });
      rollBtn.disabled = gold < ROLL;
    }
    function renderBench(mergedAt, popAt) {
      benchEl.innerHTML = '';
      for (var i = 0; i < SLOTS; i++) {
        var u = bench[i], d = document.createElement('div');
        d.className = 'slot';
        if (u) {
          d.className += ' filled s' + u.s;
          d.innerHTML = '<span class="stars">' + '★★★'.slice(0, u.s) + '</span><img class="px" src="' + SPR + u.id + '.png" alt="' + UNITS[u.id].n + ' ' + u.s + '★">';
          d.title = UNITS[u.id].n + ' ' + '★★★'.slice(0, u.s) + ' – kliknij, by sprzedać';
          (function (idx) { d.addEventListener('click', function () { sell(idx); }); })(i);
          if (i === mergedAt) d.classList.add('merge');
          if (i === popAt) d.classList.add('pop');
        }
        benchEl.appendChild(d);
      }
    }
    function wouldMerge(id) { return bench.filter(function (u) { return u && u.id === id && u.s === 1; }).length >= 2; }
    function buy(i, el) {
      var id = cards[i]; if (!id || busy) return;
      if (gold < cost(id)) { msg('Za mało złota – robotnicy zaraz coś przyniosą'); return; }
      var free = bench.length < SLOTS;
      if (!free && !wouldMerge(id)) { msg('Ławka pełna – sprzedaj coś'); return; }
      setGold(gold - cost(id));
      el.classList.add('sold'); cards[i] = null;
      bench.push({ id: id, s: 1 });
      renderBench(-1, bench.length - 1);
      setTimeout(function () { renderCards(); }, 250);
      checkMerge();
    }
    function checkMerge() {
      for (var s = 1; s <= 2; s++) {
        for (var id in UNITS) {
          var idx = []; bench.forEach(function (u, j) { if (u.id === id && u.s === s) idx.push(j); });
          if (idx.length >= 3) {
            busy = true;
            var slots = benchEl.children;
            idx.slice(1, 3).forEach(function (j) { slots[j] && slots[j].classList.add('gone'); });
            (function (id, s, idx) {
              setTimeout(function () {
                var keep = idx[0];
                bench[keep] = { id: id, s: s + 1 };
                bench = bench.filter(function (u, j) { return j !== idx[1] && j !== idx[2]; });
                var at = bench.indexOf(bench.filter(function (u) { return u.id === id && u.s === s + 1; })[0]);
                renderBench(at);
                msg(s + 1 === 3 ? 'Legenda! ' + UNITS[id].n + ' ★★★' : UNITS[id].n + ' ★★ – trzy stały się jednym');
                busy = false;
                checkMerge();
              }, 380);
            })(id, s, idx);
            return;
          }
        }
      }
    }
    function sell(i) {
      if (busy || !bench[i]) return;
      var u = bench[i], val = Math.max(1, Math.round(cost(u.id) * Math.pow(3, u.s - 1) * .7));
      bench.splice(i, 1); renderBench(); setGold(Math.min(99, gold + val));
      msg('Sprzedano ' + UNITS[u.id].n + ' – kopie wracają na rynek');
    }
    rollBtn.addEventListener('click', function () {
      if (gold < ROLL) return;
      setGold(gold - ROLL);
      cards = [pick(), pick(), pick(), pick(), pick()];
      renderCards(); msg('Nowe karty w sklepie');
      $$('.card', shopEl).forEach(function (c, k) { c.animate && c.animate([{ transform: 'rotateY(90deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: k * 50, easing: 'ease-out', fill: 'backwards' }); });
    });
    $('#shopReset').addEventListener('click', init);
    // robotnicy przynoszą złoto, gdy sekcja jest widoczna
    var on = false;
    onVisible($('#shop'), function (v) { on = v; });
    setInterval(function () { if (on && gold < MAXG) { setGold(gold + 1); } }, 1800);
    init();
  })();

  /* ------------------------------------------------------------------
     OSADA: budynki
  ------------------------------------------------------------------ */
  (function town() {
    var B = [
      { id: 'b_tower', n: 'Wieża Strażnicza', sz: .62, d: 'Ostrzeliwuje wrogów na linii działki.', u: 'Pociski spowalniające albo obrażenia obszarowe.' },
      { id: 'b_forge', n: 'Kuźnia', sz: .8, d: '+25% obrażeń jednostek na linii działki.', u: 'Trafienia krytyczne albo przebicie pancerza.' },
      { id: 'b_barracks', n: 'Koszary', sz: .92, d: '+30% HP jednostek na linii działki.', u: 'Regeneracja poza walką albo dodatkowy slot spawnera.' },
      { id: 'b_mageguild', n: 'Gildia Magów', sz: .9, d: 'Co 30 s zaklęcie na linię: +30% szybkości ataku.', u: 'Deszcz meteorów albo fala lecząca.' },
      { id: 'b_fortress', n: 'Twierdza', sz: 1, d: '+50% HP zamku i dwa działa na linii działki.', u: 'Golem na linii co 3 fale.' },
      { id: 'b_shrine', n: 'Kapliczka', sz: .62, d: '+15% szybkości ataku na linii działki.', u: 'Działa na wszystkie linie albo +10% szybkości ruchu.' },
      { id: 'b_mint', n: 'Mennica', sz: .8, d: 'Więcej złota z każdego kursu robotnika.', u: 'Jeszcze więcej złota albo złoto za zabicia.' },
      { id: 'b_sawmill', n: 'Tartak', sz: .85, d: '+50% drewna z każdego kursu.', u: 'Darmowi robotnicy albo tańsze budynki.' }
    ];
    var strip = $('#town'), els = [];
    B.forEach(function (b, i) {
      var el = document.createElement('button'); el.className = 'bld';
      el.innerHTML = '<img class="px" src="' + SPR + b.id + '.png" alt="" style="width:' + (b.sz * 100) + '%"><span>' + b.n + '</span>';
      el.setAttribute('aria-label', b.n);
      el.addEventListener('mouseenter', function () { sel(i); });
      el.addEventListener('focus', function () { sel(i); });
      el.addEventListener('click', function () { sel(i); });
      strip.appendChild(el); els.push(el);
    });
    function sel(i) {
      var b = B[i]; els.forEach(function (e, j) { e.classList.toggle('on', j === i); });
      $('#ttName').textContent = b.n; $('#ttText').textContent = b.d; $('#ttUp').textContent = 'Ulepszenie: ' + b.u;
    }
    sel(1);
  })();

  /* ------------------------------------------------------------------
     GALERIA + LIGHTBOX
  ------------------------------------------------------------------ */
  (function gallery() {
    var shots = $$('.shot'), lb = $('#lightbox'), im = $('#lbImg'), cap = $('#lbCap'), cur = 0;
    function open(i) {
      cur = (i + shots.length) % shots.length;
      var s = shots[cur], si = $('img', s);
      im.src = si.src; im.alt = si.alt; cap.textContent = $('span', s).textContent + '  ·  ' + (cur + 1) + ' / ' + shots.length;
      if (!lb.open) { if (lb.showModal) lb.showModal(); else window.open(si.src, '_blank'); }
    }
    shots.forEach(function (s, i) { s.addEventListener('click', function () { open(i); }); });
    lb.addEventListener('click', function (e) {
      var a = e.target.closest('[data-lb]');
      if (a) { var k = a.dataset.lb; if (k === 'close') lb.close(); else open(cur + (k === 'next' ? 1 : -1)); return; }
      if (e.target === lb) lb.close();
    });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') open(cur + 1); if (e.key === 'ArrowLeft') open(cur - 1); });
    var sx = null;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) open(cur + (dx < 0 ? 1 : -1)); sx = null; });
  })();
})();
