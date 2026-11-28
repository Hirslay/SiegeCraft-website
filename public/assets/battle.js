/* SiegeCraft — mapa bitwy (symulacja) i pętla meczu ze zrzutami z gry */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function onVisible(el, cb, opts) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, opts || { threshold: 0.05 }).observe(el);
  }
  function loadImg(src) { var i = new Image(); i.src = src; return i; }
  var MAP = 'assets/map/', SHOT = 'assets/img/gra/';

  /* ------------------------------------------------------------------
     POLE BITWY: pergaminowa mapa z trzema liniami
  ------------------------------------------------------------------ */
  (function battle() {
    var box = $('#mapBox'), canvas = $('#battle');
    if (!box || !canvas) return;
    var g = canvas.getContext('2d');
    // paski animacji chodu: [klatki, szerokość klatki, wysokość, stopy od góry]
    var STRIP = { b_mel: [8, 39, 84, 76], b_rng: [8, 32, 73, 65], b_u1: [8, 52, 132, 122], b_u2: [8, 64, 61, 82], b_hero: [8, 44, 94, 85],
                  r_mel: [8, 39, 79, 66], r_rng: [8, 32, 64, 51], r_u1: [8, 41, 57, 38], r_u2: [8, 26, 45, 40] };
    var img = { cb: loadImg(MAP + 'castle_b3.png'), cr: loadImg(MAP + 'castle_red.png'), mine: loadImg(MAP + 'b_mine.png') };
    Object.keys(STRIP).forEach(function (k) { img[k] = loadImg(MAP + k + '.png'); });
    var W = 0, H = 0, S = 1, bg = null, lanes = [], dpr = 1;
    var BLUE = '#3f7fd8', RED = '#cf3f30', INK = '#4b3220', INK2 = '#7a5636';

    // trasy linii w układzie 0..1 (t: 0 = Twój zamek na dole, 1 = zamek wroga u góry)
    var LANE_DEF = [
      [[0.43, 0.835], [0.04, 0.76], [0.04, 0.27], [0.43, 0.205]],
      [[0.50, 0.80], [0.50, 0.62], [0.50, 0.40], [0.50, 0.235]],
      [[0.57, 0.835], [0.96, 0.76], [0.96, 0.27], [0.57, 0.205]]
    ];
    var LANE_NAME = ['Zachód', 'Centrum', 'Wschód'];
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
    function at(lane, d) {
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
      c.strokeStyle = 'rgba(120,80,40,.12)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2 + 4, H); c.moveTo(0, H / 2); c.lineTo(W, H / 2 - 3); c.stroke();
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
      [0, 1, 2].forEach(function (l) {
        var q = at(l, lanes[l].L * .5);
        var x = l === 1 ? q.x + 38 * S : q.x + (l === 0 ? 42 : -42) * S;
        c.fillText(LANE_NAME[l], x, q.y + 4 * S);
      });
      // róża wiatrów
      var rx = W * .9, ry = H * .91, rr = 22 * S;
      c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 1.2 * S;
      c.beginPath(); c.arc(rx, ry, rr * .55, 0, 6.283); c.stroke();
      for (i = 0; i < 4; i++) { var a = i * Math.PI / 2; c.beginPath(); c.moveTo(rx + Math.cos(a) * rr, ry + Math.sin(a) * rr); c.lineTo(rx + Math.cos(a + .35) * rr * .3, ry + Math.sin(a + .35) * rr * .3); c.lineTo(rx + Math.cos(a - .35) * rr * .3, ry + Math.sin(a - .35) * rr * .3); c.closePath(); if (i === 3) c.fill(); else c.stroke(); }
      c.font = '700 ' + Math.round(10 * S) + 'px Cinzel, Georgia, serif'; c.fillText('N', rx, ry - rr - 4 * S);
      var vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .42, W / 2, H / 2, Math.max(W, H) * .78);
      vg.addColorStop(0, 'rgba(90,50,20,0)'); vg.addColorStop(1, 'rgba(90,50,20,.45)');
      c.fillStyle = vg; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(75,50,32,.5)'; c.lineWidth = 1; c.strokeRect(8 * S, 8 * S, W - 16 * S, H - 16 * S);
      c.strokeRect(12 * S, 12 * S, W - 24 * S, H - 24 * S);
    }

    // ---------- stan gry ----------
    var TYPES = {
      mel:  { hp: 46, dmg: 6,  rng: 13, cd: 1.0, spd: 26, img: ['b_mel', 'r_mel'] },
      rng:  { hp: 30, dmg: 5,  rng: 55, cd: 1.2, spd: 26, img: ['b_rng', 'r_rng'], ranged: true },
      u1:   { hp: 80, dmg: 9,  rng: 13, cd: 0.9, spd: 24, img: ['b_u1', 'r_u1'] },
      u2:   { hp: 48, dmg: 9,  rng: 64, cd: 1.3, spd: 24, img: ['b_u2', 'r_u2'], ranged: true },
      hero: { hp: 320, dmg: 20, rng: 15, cd: 0.8, spd: 25, img: ['b_hero', 'b_hero'] }
    };
    var WAVE = 6, CASTLE_HP = 420, WALL_HP = 150, PX = 0.4;
    var st, uid = 0, heroLane = 1, running = false, visible = false, last = 0;
    function reset() {
      st = {
        units: [], fx: [], shots: [], wave: 0, next: 1.2, over: 0,
        castle: [CASTLE_HP, CASTLE_HP],
        walls: [[WALL_HP, WALL_HP], [WALL_HP, WALL_HP], [WALL_HP, WALL_HP]],
        front: [0.5, 0.5, 0.5], heroAlive: false, cdC: [0, 0], cdW: [[0, 0], [0, 0], [0, 0]]
      };
      $('#mapBanner').hidden = true;
    }
    function spawn(side, lane, type, delay) {
      var T = TYPES[type];
      st.units.push({ id: uid++, side: side, lane: lane, type: type, T: T, hp: T.hp, d: side === 0 ? -delay : lanes[lane].L + delay,
        off: (Math.random() - .5) * 10, cd: Math.random() * .5, hit: 0, ph: Math.random() * 8 });
    }
    function sendWave() {
      st.wave++;
      for (var l = 0; l < 3; l++) {
        var gap = 7;
        spawn(0, l, 'mel', 0); spawn(0, l, 'rng', gap);
        spawn(1, l, 'mel', 0); spawn(1, l, 'rng', gap);
        spawn(0, l, 'u1', gap * 2); spawn(0, l, 'u2', gap * 3);
        spawn(1, l, 'u1', gap * 2); spawn(1, l, 'u2', gap * 3);
        if (Math.random() < .35) spawn(1, l, Math.random() < .5 ? 'u1' : 'u2', gap * 4);
        if (Math.random() < .25) spawn(0, l, Math.random() < .5 ? 'u1' : 'u2', gap * 4);
      }
      if (heroLane >= 0 && !st.heroAlive) { spawn(0, heroLane, 'hero', -4); st.heroAlive = true; }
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
        u.cd -= dt; u.hit = Math.max(0, u.hit - dt); u.moving = false;
        if (u.d < 0 && u.side === 0) { u.d += T.spd * S * dt; u.moving = true; continue; }
        if (u.d > lanes[u.lane].L && u.side === 1) { u.d -= T.spd * S * dt; u.moving = true; continue; }
        var best = null, bd = 1e9;
        for (j = 0; j < U.length; j++) {
          var e = U[j]; if (e.side === u.side || e.lane !== u.lane) continue;
          var dd = (e.d - u.d) * dir; if (dd < -6) continue;
          if (dd < bd) { bd = dd; best = e; }
        }
        var rng = T.rng * S;
        if (best && bd <= rng) { attack(u, best); continue; }
        var wd = wallD(u.lane, eside), wHp = st.walls[u.lane][eside];
        var toWall = (wd - u.d) * dir;
        if (wHp > 0 && toWall <= rng + 4 * S && toWall > -8 * S) { attackWall(u, u.lane, eside, wd); continue; }
        var endD = laneEnd(u.side, u.lane), toEnd = (endD - u.d) * dir;
        if (toEnd <= rng + 14 * S) { attackCastle(u, eside); continue; }
        var mv = T.spd * S * dt;
        if (best) mv = Math.min(mv, Math.max(0, bd - rng * .9));
        if (wHp > 0) mv = Math.min(mv, Math.max(0, toWall - rng * .8));
        u.d += mv * dir; u.moving = mv > 0.01;
      }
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
      for (l = 0; l < 3; l++) for (s = 0; s < 2; s++) {
        var w = st.walls[l][s];
        if (w > 0 && w < WALL_HP && !nearestEnemy(s, l, wallD(l, s), 70 * S)) st.walls[l][s] = Math.min(WALL_HP, w + (s === 0 && heroLane < 0 ? 9 : 5) * dt);
      }
      for (i = U.length - 1; i >= 0; i--) if (U[i].hp <= 0) {
        var p = unitPos(U[i]); puff(p.x, p.y, U[i].type === 'hero');
        if (U[i].type === 'hero') st.heroAlive = false;
        U.splice(i, 1);
      }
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
    function drawSprite(im, x, y, h, alpha) {
      if (!im.complete || !im.naturalWidth) return;
      var w = h * im.naturalWidth / im.naturalHeight;
      g.save(); g.globalAlpha = alpha == null ? 1 : alpha;
      g.drawImage(im, x - w / 2, y - h, w, h); g.restore();
    }
    function drawStrip(key, x, y, frame, light) {
      var im = img[key], s = STRIP[key]; if (!im.complete || !im.naturalWidth) return;
      var k = PX * S, f = frame % s[0];
      var dw = s[1] * k, dh = s[2] * k;
      g.drawImage(im, f * s[1], 0, s[1], s[2], x - dw / 2, y - s[3] * k, dw, dh);
      if (light) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .45; g.drawImage(im, f * s[1], 0, s[1], s[2], x - dw / 2, y - s[3] * k, dw, dh); g.restore(); }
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
        g.fillStyle = INK;
        [-1, 1].forEach(function (k) { g.fillRect(p.x + ax * k - 3.2 * S, p.y + ay * k - 3.2 * S, 6.4 * S, 6.4 * S); });
      }
      g.restore();
    }
    function drawMine(lane, frac) {
      var p = at(lane, lanes[lane].L * frac), x = p.x + (lane === 0 ? 24 : -24) * S, y = p.y;
      var owner = st.front[lane] > frac ? 0 : 1;
      drawSprite(img.mine, x, y + 8 * S, 20 * S, .95);
      g.strokeStyle = INK; g.lineWidth = 1.2 * S;
      g.beginPath(); g.moveTo(x + 9 * S, y + 6 * S); g.lineTo(x + 9 * S, y - 12 * S); g.stroke();
      g.fillStyle = owner === 0 ? BLUE : RED;
      g.beginPath(); g.moveTo(x + 9 * S, y - 12 * S); g.lineTo(x + 18 * S, y - 9 * S); g.lineTo(x + 9 * S, y - 6 * S); g.fill();
    }
    function draw(time) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.imageSmoothingEnabled = false;
      if (bg) g.drawImage(bg, 0, 0, W, H);
      for (var l = 0; l < 3; l++) {
        var fp = at(l, lanes[l].L * st.front[l]);
        g.save(); g.globalAlpha = .55; g.strokeStyle = '#b5321f'; g.lineWidth = 2 * S; g.setLineDash([3 * S, 3 * S]);
        g.beginPath(); g.moveTo(fp.x - fp.nx * 14 * S, fp.y - fp.ny * 14 * S); g.lineTo(fp.x + fp.nx * 14 * S, fp.y + fp.ny * 14 * S); g.stroke(); g.restore();
      }
      [0, 2].forEach(function (l) { drawMine(l, .3); drawMine(l, .43); drawMine(l, .57); drawMine(l, .7); });
      for (l = 0; l < 3; l++) { drawWall(l, 0); drawWall(l, 1); }
      var cr = castlePos(1), cb = castlePos(0), shake;
      shake = st.castle[1] < CASTLE_HP && st.fx.some(function (f) { return f.k === 'fire' && f.y < H / 2 && f.t < .1; }) ? (Math.random() - .5) * 2 : 0;
      drawSprite(img.cr, cr.x + shake, cr.y + 30 * S, 84 * S, st.castle[1] > 0 ? 1 : .35);
      shake = st.fx.some(function (f) { return f.k === 'fire' && f.y > H / 2 && f.t < .1; }) ? (Math.random() - .5) * 2 : 0;
      drawSprite(img.cb, cb.x + shake, cb.y + 30 * S, 84 * S, st.castle[0] > 0 ? 1 : .35);
      var list = st.units.map(function (u) { var p = unitPos(u); return { u: u, x: p.x, y: p.y }; }).sort(function (a, b) { return a.y - b.y; });
      list.forEach(function (o) {
        var u = o.u, T = u.T, isHero = u.type === 'hero', key = T.img[u.side];
        var frame = u.moving && !REDUCED ? Math.floor(time * 10 + u.ph) : 0;
        g.fillStyle = isHero ? 'rgba(255,200,40,.85)' : (u.side === 0 ? 'rgba(63,127,216,.85)' : 'rgba(207,63,48,.85)');
        g.beginPath(); g.ellipse(o.x, o.y, (isHero ? 10 : 7) * S, (isHero ? 4 : 3) * S, 0, 0, 6.283); g.fill();
        if (isHero) { g.strokeStyle = 'rgba(255,230,120,.9)'; g.lineWidth = 1.2 * S; g.beginPath(); g.ellipse(o.x, o.y, 13 * S, 5.5 * S, 0, 0, 6.283); g.stroke(); }
        drawStrip(key, o.x, o.y + 1 * S, frame, u.hit > 0);
        if (u.hp < T.hp) {
          var hgt = STRIP[key][3] * PX * S, bw = (isHero ? 22 : 14) * S, f = Math.max(0, u.hp / T.hp);
          g.fillStyle = 'rgba(40,25,15,.75)'; g.fillRect(o.x - bw / 2, o.y - hgt - 4 * S, bw, 3 * S);
          g.fillStyle = isHero ? '#f2b233' : (u.side === 0 ? '#5fd06a' : '#e0503a'); g.fillRect(o.x - bw / 2, o.y - hgt - 4 * S, bw * f, 3 * S);
        }
      });
      st.shots.forEach(function (s) {
        var tp = s.e.hp > 0 ? unitPos(s.e) : { x: s.ex, y: s.ey }; s.ex = tp.x; s.ey = tp.y - 8 * S;
        var f = s.t / s.life, x = s.x0 + (s.ex - s.x0) * f, y = s.y0 + (s.ey - s.y0) * f - Math.sin(f * Math.PI) * 10 * S;
        var px = s.x0 + (s.ex - s.x0) * Math.max(0, f - .12), py = s.y0 + (s.ey - s.y0) * Math.max(0, f - .12) - Math.sin(Math.max(0, f - .12) * Math.PI) * 10 * S;
        g.strokeStyle = s.col; g.lineWidth = 1.6 * S; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
      });
      st.fx.forEach(function (f) {
        if (f.t < 0) return; var k = f.t / f.life;
        if (f.k === 'slash') { g.strokeStyle = 'rgba(255,250,220,' + (1 - k) + ')'; g.lineWidth = 2 * S; g.beginPath(); g.arc(f.x, f.y - 10 * S, 6 * S, -1 + k, .6 + k); g.stroke(); }
        else if (f.k === 'puff') { g.fillStyle = 'rgba(90,70,50,' + (.5 * (1 - k)) + ')'; g.beginPath(); g.arc(f.x, f.y - 8 * S - k * 10 * S, (3 + k * 6) * S, 0, 6.283); g.fill(); }
        else if (f.k === 'dust') { g.fillStyle = 'rgba(110,85,60,' + (.6 * (1 - k)) + ')'; g.fillRect(f.x - 2 * S, f.y - k * 12 * S, 4 * S, 4 * S); }
        else if (f.k === 'fire') { g.fillStyle = 'rgba(255,' + (120 + k * 100 | 0) + ',30,' + (1 - k) + ')'; g.beginPath(); g.arc(f.x, f.y - k * 16 * S, (5 - k * 3) * S, 0, 6.283); g.fill(); }
      });
      $('#hpRed').style.width = (st.castle[1] / CASTLE_HP * 100) + '%';
      $('#hpBlue').style.width = (st.castle[0] / CASTLE_HP * 100) + '%';
      $('#waveNo').textContent = 'Fala ' + Math.max(1, st.wave);
      $('#waveIn').textContent = st.over > 0 ? 'nowy mecz…' : 'następna za ' + Math.ceil(st.next) + ' s';
    }

    // ---------- pinezki ----------
    var PINS = [
      { at: function () { var p = castlePos(0); return [p.x + 42 * S, p.y - 18 * S]; }, t: 'Twój zamek', img: SHOT + 'osada.jpg',
        d: 'Serce osady. Ulepszasz go za złoto: wyższy poziom to lepsze stwory w sklepie i więcej miejsca na budynki. Gdy padnie, przegrywasz.' },
      { at: function () { var p = at(1, wallD(1, 0)); return [p.x + 30 * S, p.y]; }, t: 'Mur z bramą', img: SHOT + 'mur.jpg',
        d: 'Każda linia ma przy zamku mur. Wróg musi go rozbić, Twoje wojska przechodzą bramą. Robotnicy łatają wyrwy.' },
      { at: function () { var p = at(0, lanes[0].L * .3); return [p.x + 30 * S, p.y + 4 * S]; }, t: 'Kopalnie złota', img: SHOT + 'kopalnia.jpg',
        d: 'Robotnicy noszą z nich złoto do zamku. Kopalnia należy do tego, czyje wojska przepchną się za nią: chorągiewka pokazuje właściciela.' },
      { at: function () { var p = at(1, lanes[1].L * .5); return [p.x - 26 * S, p.y]; }, t: 'Fale i front', img: SHOT + 'starcie.jpg',
        d: 'Co falę każdy stwór na linii wystawia oddział, a obok niego wychodzą darmowe miniony. Przerywana kreska to front.' },
      { at: function () { var p = castlePos(1); return [p.x + 44 * S, p.y + 6 * S]; }, t: 'Zamek wroga', img: SHOT + 'oblezenie.jpg',
        d: 'Cel meczu. Przełam mur na dowolnej linii i obleż zamek. Wygrywa ostatni stojący.' }
    ];
    var pinBox = $('#pins'), pinEls = [];
    PINS.forEach(function (p, i) {
      loadImg(p.img);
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
      '0': 'Wędrowiec wychodzi z falą na zachodnią flankę i wzmacnia tę linię.',
      '1': 'Wędrowiec wychodzi z falą do centrum i wzmacnia tę linię.',
      '2': 'Wędrowiec wychodzi z falą na wschodnią flankę i wzmacnia tę linię.',
      '-1': 'Wędrowiec zostaje w zamku: zamek strzela mocniej, a robotnicy szybciej łatają mury.'
    };
    $$('#heroLane button').forEach(function (b) {
      b.addEventListener('click', function () {
        heroLane = +b.dataset.lane;
        $$('#heroLane button').forEach(function (x) { x.classList.toggle('on', x === b); });
        $('#heroHint').textContent = HINTS[b.dataset.lane];
        st.units.forEach(function (u) { if (u.type === 'hero') { u.hp = 0; } });
        st.heroAlive = false;
        if (heroLane >= 0) { spawn(0, heroLane, 'hero', 0); st.heroAlive = true; }
      });
    });

    // ---------- pętla ----------
    function resize() {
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
    if (location.hash === '#debug-sim') window.__battle = { step: step, draw: draw, state: function () { return st; } };
    window.addEventListener('resize', function () { resize(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { resize(); });
    onVisible(box, function (v) {
      visible = v;
      if (visible && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    });
    var pending = Object.keys(img).length;
    Object.keys(img).forEach(function (k) { img[k].onload = function () { if (--pending === 0 && !running) draw(0); }; });
  })();

  /* ------------------------------------------------------------------
     ROZGRYWKA: 6 kroków z prawdziwymi kadrami z gry
  ------------------------------------------------------------------ */
  (function loop() {
    var root = $('#loop'); if (!root) return;
    var tabs = $$('[role=tab]', root), imgs = $$('.lv-img', root);
    var DATA = [
      { src: SHOT + 'kopalnia.jpg', alt: 'Robotnicy przy kopalni złota', cap: 'Robotnicy kursują między kopalnią a zamkiem. Każdy kolejny kosztuje trochę więcej.' },
      { src: SHOT + 'osada.jpg', alt: 'Zamek, trzy linie i sklep na dole ekranu', cap: 'Na dole trzy linie, ławka i sklep. Losowanie nowej oferty kosztuje złoto.' },
      { src: SHOT + 'starcie.jpg', alt: 'Stwory walczą na linii', cap: 'Ikony nad stworami pokazują aktywne słowa kluczowe i synergie.' },
      { src: SHOT + 'mur.jpg', alt: 'Mur z bramą na linii', cap: 'Mur zatrzymuje wroga przy zamku. Każdą linię ulepszasz osobno.' },
      { src: SHOT + 'bohater.jpg', alt: 'Wędrowiec na polu bitwy', cap: 'Wędrowiec rośnie do 10. poziomu i staje się bogiem wierzenia, któremu przysiągł.' },
      { src: SHOT + 'oblezenie.jpg', alt: 'Armia pod zamkiem wroga', cap: 'Mur pada, zamek płonie. Wygrywa ten, kto stoi ostatni.' }
    ];
    var cur = 0, front = 0, timer = null, DUR = 7000, inView = false, hover = false;
    function show(i) {
      cur = (i + DATA.length) % DATA.length;
      tabs.forEach(function (t, j) { t.setAttribute('aria-selected', j === cur ? 'true' : 'false'); t.tabIndex = j === cur ? 0 : -1; });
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
      t.addEventListener('click', function () { show(i); });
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
})();
