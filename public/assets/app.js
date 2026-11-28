/* SiegeCraft — landing */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SPR = 'assets/sprites2/';
  var SIZES = window.SC_SIZES || {}, UNITS = window.SC_UNITS || {};

  function sprite(id, scale, alt) {
    var img = new Image(), s = SIZES[id] || [80, 100];
    img.src = SPR + id + '.webp'; img.alt = alt || ''; img.loading = 'lazy'; img.decoding = 'async';
    img.width = Math.round(s[0] * scale); img.height = Math.round(s[1] * scale);
    return img;
  }
  function onVisible(el, cb, opts) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, opts || { threshold: 0.05 }).observe(el);
  }

  /* ---------- dane ---------- */
  var KIER = { w: 'Wojownik', l: 'Łowca', m: 'Mag', d: 'Dowódca' };
  var SUB = { w: 'Obrońca · Szaleniec', l: 'Tropiciel · Cień', m: 'Zaklinacz burzy · Przywoływacz duchów', d: 'Znachor · Mistrz Oblężeń' };
  var BELIEFS = [
    { id: 'Slavic', name: 'Słowiańskie', c: '#7fb069', rule: 'Pora dnia',
      text: 'Dzień i noc zmieniają się co dwie fale. Za dnia regeneracja, nocą mocniejsze ciosy.',
      gods: [['perun', 'Perun'], ['dziewanna', 'Dziewanna'], ['weles', 'Weles'], ['swietowit', 'Świętowit']] },
    { id: 'Romanian', name: 'Rumuńskie', c: '#c4434f', rule: 'Krew',
      text: 'Piją krew wrogów, a zabici przez nich wstają po ich stronie.',
      gods: [['gebeleizis', 'Gebeleizis'], ['bendis', 'Bendis'], ['zalmoxis', 'Zalmoxis'], ['heros', 'Heros Tracki']] },
    { id: 'Celtic', name: 'Celtyckie', c: '#3fa58f', rule: 'Przysięga',
      text: 'Każde zabójstwo na stałe wzmacnia linię, z której walczy Celt.',
      gods: [['morrigan', 'Morrígan'], ['cernunnos', 'Cernunnos'], ['brigid', 'Brigid'], ['lugh', 'Lugh']] },
    { id: 'Germanic', name: 'Germańskie', c: '#9b8bd1', rule: 'Dziki Gon',
      text: 'Co falę widmowy orszak przejeżdża linię, na której wróg jest najbliżej zamku.',
      gods: [['ziu', 'Ziu'], ['gauden', 'Frau Gauden'], ['holda', 'Holda'], ['irmin', 'Irmin']] },
    { id: 'Norse', name: 'Nordyckie', c: '#6fa3d8', rule: 'Chwała',
      text: 'Każdy poległy Nord wzmacnia następnych.',
      gods: [['thor', 'Thor'], ['skadi', 'Skaði'], ['freyja', 'Freyja'], ['odyn', 'Odyn']] },
    { id: 'FarEast', name: 'Dalekowschodnie', c: '#e0a33a', rule: 'Równowaga',
      text: 'Premia, gdy w składzie jest tylu walczących wręcz, ilu z dystansu.',
      gods: [['raiko', 'Minamoto no Raikō'], ['houyi', 'Hou Yi'], ['seimei', 'Abe no Seimei'], ['yu', 'Yu Wielki']] },
    { id: 'Mesoamerican', name: 'Mezoamerykańskie', c: '#e06a3a', rule: 'Kalendarz',
      text: 'Co falę inny znak: Jaguar, Orzeł, Wąż, Krzemień.',
      gods: [['huitzilopochtli', 'Huitzilopochtli'], ['mixcoatl', 'Mixcoatl'], ['tezcatlipoca', 'Tezcatlipoca'], ['quetzalcoatl', 'Quetzalcoatl']] }
  ];
  var KORDER = ['w', 'l', 'm', 'd'];

  /* ---------- nav ---------- */
  var nav = $('#nav');
  function navBg() { nav.classList.toggle('solid', window.scrollY > 40); }
  navBg(); window.addEventListener('scroll', navBg, { passive: true });
  $$('.nav-links a').forEach(function (a, _, links) {
    var sec = $(a.getAttribute('href'));
    if (sec) onVisible(sec, function (v) { if (v) links.forEach(function (l) { l.classList.toggle('on', l === a); }); }, { rootMargin: '-45% 0px -50% 0px' });
  });

  /* ---------- reveal ---------- */
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    $$('.sec-head, .player, .beliefs, .step, .hero-copy, .hero-stage, .duel-copy, .duel-steps li, .journey, .mode').forEach(function (el, i) {
      el.classList.add('rv'); el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el);
    });
  }

  /* ---------- hero video + embers ---------- */
  var hero = $('.hero'), heroVid = $('#heroVideo'), vidBtn = $('#heroPause'), userPaused = false;
  function vidState() { vidBtn.classList.toggle('is-paused', heroVid.paused); vidBtn.setAttribute('aria-label', heroVid.paused ? 'Odtwórz tło wideo' : 'Zatrzymaj tło wideo'); }
  vidBtn.addEventListener('click', function () { userPaused = !heroVid.paused; if (userPaused) heroVid.pause(); else heroVid.play(); });
  heroVid.addEventListener('play', vidState); heroVid.addEventListener('pause', vidState);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { userPaused = true; heroVid.pause(); heroVid.removeAttribute('autoplay'); }

  var cv = $('#embers'), cx = cv.getContext('2d'), embers = [], emberOn = true, eW = 0, eH = 0;
  function emberSize() { var d = Math.min(window.devicePixelRatio || 1, 2); eW = cv.clientWidth; eH = cv.clientHeight; cv.width = eW * d; cv.height = eH * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  function newEmber(init) { return { x: Math.random() * eW, y: init ? Math.random() * eH : eH + 10, v: 14 + Math.random() * 30, s: 1 + Math.random() * 2.2, w: Math.random() * 6.28, a: .35 + Math.random() * .6 }; }
  emberSize(); for (var k = 0; k < 60; k++) embers.push(newEmber(true));
  window.addEventListener('resize', emberSize);
  var lastT = 0;
  function emberLoop(t) {
    var dt = Math.min(.05, (t - lastT) / 1000 || 0); lastT = t;
    cx.clearRect(0, 0, eW, eH);
    embers.forEach(function (p, i) {
      p.y -= p.v * dt; p.w += dt * 1.6; p.x += Math.sin(p.w) * 12 * dt;
      if (p.y < -10) embers[i] = newEmber(false);
      cx.globalAlpha = p.a * Math.min(1, p.y / (eH * .5));
      cx.fillStyle = p.s > 2 ? '#ffd24a' : '#ff8a3a';
      cx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
    });
    if (emberOn) requestAnimationFrame(emberLoop);
  }
  onVisible(hero, function (v) {
    var was = emberOn; emberOn = v && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (emberOn && !was) requestAnimationFrame(emberLoop);
    if (v && !userPaused) { var p = heroVid.play(); if (p && p.catch) p.catch(function () {}); } else if (!v) heroVid.pause();
  });
  if (emberOn) requestAnimationFrame(emberLoop);

  /* ---------- zwiastun: 7 rozdziałów jako osobne pliki, grane po kolei ---------- */
  var tr = $('#trailer'), frame = tr.parentNode, chapBtns = $$('#chapters button'), chap = 1, started = false;
  function markChap() { chapBtns.forEach(function (b, i) { b.classList.toggle('on', started && i === chap - 1); }); }
  function playChap(n) {
    chap = n; started = true;
    tr.src = 'assets/video/zwiastun-' + n + '.mp4';
    var p = tr.play(); if (p && p.catch) p.catch(function () {});
    markChap();
  }
  $('#trailerPlay').addEventListener('click', function () { if (started) tr.play(); else playChap(1); });
  tr.addEventListener('play', function () { if (!started) { started = true; markChap(); } frame.classList.add('playing'); heroVid.pause(); });
  tr.addEventListener('pause', function () { if (!tr.ended) frame.classList.remove('playing'); });
  tr.addEventListener('ended', function () {
    if (chap < 7) playChap(chap + 1);
    else { frame.classList.remove('playing'); started = false; chap = 1; tr.src = 'assets/video/zwiastun-1.mp4'; markChap(); }
  });
  chapBtns.forEach(function (b) { b.addEventListener('click', function () { playChap(+b.dataset.c); }); });
  $$('[data-play]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      $('#zwiastun').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      playChap(1);
    });
  });

  /* ---------- wierzenia ---------- */
  var tabs = $('#beliefTabs'), panel = $('#beliefPanel');
  function showBelief(i) {
    var b = BELIEFS[i];
    $$('button', tabs).forEach(function (t, j) { t.setAttribute('aria-selected', j === i ? 'true' : 'false'); t.tabIndex = j === i ? 0 : -1; });
    panel.style.setProperty('--c', b.c);
    panel.setAttribute('aria-labelledby', 'bt-' + b.id);
    $('#bpName').textContent = b.name;
    $('#bpRule').textContent = b.rule;
    $('#bpText').textContent = b.text;
    var ul = $('#bpUnits'); ul.textContent = '';
    (UNITS[b.id] || []).forEach(function (u) {
      var li = document.createElement('li'); li.className = 'creature';
      var pad = document.createElement('div'); pad.className = 'pad';
      li.appendChild(pad); ul.appendChild(li);
      var s = SIZES[u[0]] || [80, 100], sc = Math.min(1.45, (pad.clientHeight - 8) / s[1], (li.clientWidth - 12) / s[0]);
      pad.appendChild(sprite(u[0], sc, u[1]));
      var tier = '<span class="tier" aria-label="Poziom ' + u[2] + ' z 5">';
      for (var t = 1; t <= 5; t++) tier += '<i class="' + (t <= u[2] ? 'on' : '') + '"></i>';
      tier += '</span>';
      li.insertAdjacentHTML('beforeend', '<b>' + u[1] + '</b>' + tier + '<small>' + u[3] + ' · ' + u[4].join(', ') + '</small>');
    });
    var gl = $('#bpGods'); gl.textContent = '';
    b.gods.forEach(function (g, j) {
      var li = document.createElement('li'); li.className = 'god';
      li.innerHTML = '<b>' + g[1] + '</b><small>' + KIER[KORDER[j]] + '</small>';
      var pad = document.createElement('div'); pad.className = 'gpad';
      li.appendChild(pad); gl.appendChild(li);
      var s = SIZES[g[0]] || [90, 120], sc = Math.min(1.3, pad.clientHeight / s[1], pad.clientWidth / s[0]);
      pad.appendChild(sprite(g[0], sc, g[1]));
    });
  }
  BELIEFS.forEach(function (b, i) {
    var t = document.createElement('button');
    t.type = 'button'; t.id = 'bt-' + b.id; t.setAttribute('role', 'tab'); t.style.setProperty('--c', b.c);
    t.innerHTML = '<i></i>' + b.name;
    t.addEventListener('click', function () { showBelief(i); });
    tabs.appendChild(t);
  });
  tabs.addEventListener('keydown', function (e) {
    var cur = $$('button', tabs).findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; });
    var d = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 0;
    if (!d) return; e.preventDefault();
    var n = (cur + d + BELIEFS.length) % BELIEFS.length; showBelief(n); $$('button', tabs)[n].focus();
  });
  showBelief(0);

  /* ---------- bohater ---------- */
  var kier = 'w', oathI = 0, oath = $('#oath');
  function setImg(img, id, scale, alt) {
    var s = SIZES[id] || [80, 100];
    img.src = SPR + id + '.webp'; img.alt = alt;
    img.width = Math.round(s[0] * scale); img.height = Math.round(s[1] * scale);
  }
  function showEvo() {
    var b = BELIEFS[oathI], g = b.gods[KORDER.indexOf(kier)];
    var ws = SIZES['wanderer_' + kier] || [60, 100], gs = SIZES[g[0]] || [90, 120];
    var ep = $('.evo-pad'), ph = ep.clientHeight, pw = ep.clientWidth;
    setImg($('#evoWanderer'), 'wanderer_' + kier, Math.min(2.2, (ph - 20) / ws[1], pw / ws[0]), 'Wędrowiec – ' + KIER[kier]);
    setImg($('#evoGod'), g[0], Math.min(2.2, ph / gs[1], pw / gs[0]), g[1]);
    $('#evoSub').textContent = KIER[kier] + ': ' + SUB[kier];
    $('#evoGodName').innerHTML = g[1] + '<small>' + b.name + '</small>';
    $$('#kierunek button').forEach(function (x) { x.classList.toggle('on', x.dataset.k === kier); });
    $$('button', oath).forEach(function (x, j) { x.classList.toggle('on', j === oathI); x.setAttribute('aria-pressed', j === oathI ? 'true' : 'false'); });
  }
  $$('#kierunek button').forEach(function (x) { x.addEventListener('click', function () { kier = x.dataset.k; showEvo(); }); });
  BELIEFS.forEach(function (b, i) {
    var li = document.createElement('li'), t = document.createElement('button');
    t.type = 'button'; t.style.setProperty('--c', b.c); t.innerHTML = '<i></i>' + b.name.replace('Mezoamerykańskie', 'Mezoamer.').replace('Dalekowschodnie', 'Dalekowsch.');
    t.title = b.name;
    t.addEventListener('click', function () { oathI = i; showEvo(); });
    li.appendChild(t); oath.appendChild(li);
  });
  showEvo();
  var rt, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return; lastW = window.innerWidth;
    clearTimeout(rt);
    rt = setTimeout(function () {
      showEvo();
      var cur = $$('button', tabs).findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; });
      showBelief(Math.max(0, cur));
    }, 200);
  });

  /* ---------- Droga Wędrowca: szlak, po którym idzie Wędrowiec ---------- */
  (function journey() {
    var svg = $('#jmSvg'), box = svg.parentNode, walker = $('#jmWalker'), godImg = $('#jmGod');
    var NS = 'http://www.w3.org/2000/svg', VW = 340;
    var KIND = {
      town: ['Gród', 'Bitwa z załogą grodu. Słabsze mury wroga.', 'M-5 6V-1h2v-3h2v3h2v-3h2v3h2V6z'],
      fort: ['Warownia', 'Trudniejsza bitwa: mocniejsza załoga i mury, więcej Wot.', 'M-6 6V-5h3v2h2v-2h2v2h2v-2h3V6h-4V2h-4v4z'],
      shrine: ['Chram', 'Odpoczynek. Zamek odzyskuje część murów.', 'M0-6C3-2 5 1 3 4 2 6-2 6-3 4-5 1-3-2 0-6z'],
      cross: ['Rozstaje', 'Wybierasz jedną z dwóch umów.', 'M-1-6h2v12h-2zM-5-4h7l2 2-2 2h-7z'],
      capital: ['Stolica', '', 'M-6 4V-4l3 3 3-5 3 5 3-3V4z']
    };
    var N = [[24, 105, 'town'], [112, 46, 'fort'], [112, 164, 'town'], [192, 105, 'cross'], [270, 50, 'shrine'], [270, 160, 'fort'], [318, 105, 'capital']];
    var E = { 0: [1, 2], 1: [3], 2: [3], 3: [4, 5], 4: [6], 5: [6], 6: [] };
    var BOSS = [['perun', 'Perun', 'Słowiańskie'], ['zalmoxis', 'Zalmoxis', 'Rumuńskie'], ['morrigan', 'Morrígan', 'Celtyckie']];
    var paths = {}, nodes = [], act = 0, cur = 0, busy = false, timer = 0, on = false, hold = 0;
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; }
    var roads = el('g', { 'class': 'jm-roads' });
    Object.keys(E).forEach(function (a) {
      E[a].forEach(function (b) {
        var p = N[a], q = N[b], mx = (p[0] + q[0]) / 2;
        paths[a + '-' + b] = el('path', { d: 'M' + p[0] + ' ' + p[1] + ' C' + mx + ' ' + p[1] + ' ' + mx + ' ' + q[1] + ' ' + q[0] + ' ' + q[1], 'class': 'jm-road' }, roads);
      });
    });
    N.forEach(function (n, i) {
      var g = el('g', { 'class': 'jm-node jm-' + n[2], transform: 'translate(' + n[0] + ' ' + n[1] + ')', tabindex: '0', role: 'button', 'aria-label': KIND[n[2]][0] });
      el('circle', { r: n[2] === 'capital' ? 13 : 11 }, g);
      el('path', { d: KIND[n[2]][2], 'class': 'jm-ico' }, g);
      g.addEventListener('click', function () { pick(i); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } });
      nodes.push(g);
    });

    function scale() { return box.clientWidth / VW; }
    function place(img, x, y) {
      var s = scale(), w = img.width, h = img.height;
      img.style.transform = 'translate(' + (x * s - w / 2) + 'px,' + (y * s - h + 4) + 'px)';
    }
    function sizeImgs() {
      var s = scale(), ws = SIZES.wanderer_base || [39, 73];
      walker.width = Math.round(ws[0] * s * .62); walker.height = Math.round(ws[1] * s * .62);
      var b = BOSS[act], gs = SIZES[b[0]] || [90, 120], gk = Math.min(s * .75, 70 * s / gs[1] * 1.4);
      godImg.src = SPR + b[0] + '.webp'; godImg.width = Math.round(gs[0] * gk); godImg.height = Math.round(gs[1] * gk);
      place(godImg, N[6][0] - 8, N[6][1] - 9);
    }
    function show(i) {
      var k = KIND[N[i][2]];
      $('#jmAct').textContent = 'Akt ' + (act + 1) + ' z 3';
      $('#jmTitle').textContent = k[0];
      $('#jmText').textContent = N[i][2] === 'capital'
        ? 'Oblężenie stolicy. Broni jej ' + BOSS[act][1] + ', bóg wierzenia ' + BOSS[act][2].replace(/ie$/, 'ego') + '. Zwycięstwo otwiera następny akt.'
        : k[1];
      nodes.forEach(function (g, j) { g.classList.toggle('cur', j === i); });
    }
    function setAt(i) { cur = i; var n = N[i]; place(walker, n[0], n[1] - 6); show(i); nodes[i].classList.add('done'); }
    function walk(to, done) {
      var path = paths[cur + '-' + to];
      if (!path || reduce) { setAt(to); if (done) done(); return; }
      busy = true; var L = path.getTotalLength(), t0 = 0, dur = 1500;
      function step(t) {
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        var pt = path.getPointAtLength(L * e); place(walker, pt.x, pt.y - 6);
        if (k < 1) requestAnimationFrame(step); else { busy = false; setAt(to); if (done) done(); }
      }
      requestAnimationFrame(step);
    }
    function newAct() {
      act = (act + 1) % 3; nodes.forEach(function (g) { g.classList.remove('done'); });
      box.classList.add('fade');
      setTimeout(function () { sizeImgs(); setAt(0); box.classList.remove('fade'); }, 450);
    }
    function tick() {
      clearTimeout(timer);
      if (!on) return;
      timer = setTimeout(function () {
        if (!on || busy) return tick();
        if (Date.now() < hold) return tick();
        if (cur === 6) { newAct(); return tick(); }
        var nx = E[cur]; walk(nx[Math.random() < .5 ? 0 : nx.length - 1], tick);
      }, cur === 6 ? 3200 : 1900);
    }
    function pick(i) {
      if (busy) return;
      hold = Date.now() + 5000;
      if (E[cur].indexOf(i) >= 0) walk(i, tick);
      else { show(i); }
    }
    sizeImgs(); setAt(0);
    window.addEventListener('resize', function () { sizeImgs(); place(walker, N[cur][0], N[cur][1] - 6); });
    onVisible(box, function (v) { on = v; if (v) tick(); else clearTimeout(timer); }, { threshold: 0.3 });
  })();
})();
