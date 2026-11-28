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
      text: 'Dzień i noc zmieniają się co dwie fale. Za dnia Słowianie się regenerują, nocą biją mocniej. Na szczycie: Noc Kupały.',
      gods: [['perun', 'Perun'], ['dziewanna', 'Dziewanna'], ['weles', 'Weles'], ['swietowit', 'Świętowit']] },
    { id: 'Romanian', name: 'Rumuńskie', c: '#c4434f', rule: 'Krew',
      text: 'Rumuni piją krew wrogów, a zabici przez nich wrogowie wstają i walczą po ich stronie.',
      gods: [['gebeleizis', 'Gebeleizis'], ['bendis', 'Bendis'], ['zalmoxis', 'Zalmoxis'], ['heros', 'Heros Tracki']] },
    { id: 'Celtic', name: 'Celtyckie', c: '#3fa58f', rule: 'Przysięga',
      text: 'Każde zabójstwo trwale wzmacnia spawner Celta: kolejne jednostki z niego są silniejsze aż do końca meczu.',
      gods: [['morrigan', 'Morrígan'], ['cernunnos', 'Cernunnos'], ['brigid', 'Brigid'], ['lugh', 'Lugh']] },
    { id: 'Germanic', name: 'Germańskie', c: '#9b8bd1', rule: 'Dziki Gon',
      text: 'Co falę widmowy orszak przejeżdża linię, na której wróg podszedł najbliżej Twojego zamku.',
      gods: [['ziu', 'Ziu'], ['gauden', 'Frau Gauden'], ['holda', 'Holda'], ['irmin', 'Irmin']] },
    { id: 'Norse', name: 'Nordyckie', c: '#6fa3d8', rule: 'Chwała',
      text: 'Śmierć każdego Norda wzmacnia kolejnych, do końca meczu. Na szczycie: Ragnarök.',
      gods: [['thor', 'Thor'], ['skadi', 'Skaði'], ['freyja', 'Freyja'], ['odyn', 'Odyn']] },
    { id: 'FarEast', name: 'Dalekowschodnie', c: '#e0a33a', rule: 'Równowaga',
      text: 'Premia, gdy walczących wręcz i z dystansu jest tyle samo. Na wyższych progach obejmuje cały skład.',
      gods: [['raiko', 'Minamoto no Raikō'], ['houyi', 'Hou Yi'], ['seimei', 'Abe no Seimei'], ['yu', 'Yu Wielki']] },
    { id: 'Mesoamerican', name: 'Mezoamerykańskie', c: '#e06a3a', rule: 'Kalendarz',
      text: 'Co falę znak przesuwa się: Jaguar, Orzeł, Wąż, Krzemień. Na szczycie: Piąte Słońce, wszystkie znaki naraz.',
      gods: [['huitzilopochtli', 'Huitzilopochtli'], ['mixcoatl', 'Mixcoatl'], ['tezcatlipoca', 'Tezcatlipoca'], ['quetzalcoatl', 'Quetzalcoatl']] }
  ];
  var KORDER = ['w', 'l', 'm', 'd'];
  var CLANS = [
    ['Wodnicy', 'przemoczenie i spowolnienie'], ['Ogniści', 'podpalenie'], ['Zimowi', 'chłód, który zamraża'],
    ['Nieumarli', 'wstają po śmierci'], ['Zjawy', 'ukrycie i cios z cienia'], ['Skrzydlaci', 'skok na tyły'],
    ['Zwiastuni', 'naznaczają i dobijają'], ['Smoki', 'rosną od skarbu'], ['Olbrzymy', 'odporni na odrzut'],
    ['Leśni', 'regeneracja i korzenie'], ['Zmiennokształtni', 'przemiana w bestię'], ['Ogary', 'polują stadem'],
    ['Wiedźmy', 'klątwy i naznaczenie'], ['Skrzaty', 'kradną złoto'], ['Pogromcy', 'biją potwory najmocniej']
  ];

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
    $$('.sec-head, .player, .beliefs, .clans, .step, .hero-copy, .hero-stage, .duel-copy, .duel-steps li, .journey, .mode').forEach(function (el, i) {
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

  /* ---------- zwiastun ---------- */
  var tr = $('#trailer'), frame = tr.parentNode, chapBtns = $$('#chapters button');
  function playFrom(t) {
    if (tr.preload === 'none') tr.preload = 'auto';
    var go = function () { try { if (t != null) tr.currentTime = t; } catch (e) {} var p = tr.play(); if (p && p.catch) p.catch(function () {}); };
    if (tr.readyState >= 1) go(); else { tr.addEventListener('loadedmetadata', go, { once: true }); tr.load(); }
  }
  $('#trailerPlay').addEventListener('click', function () { playFrom(null); });
  tr.addEventListener('play', function () { frame.classList.add('playing'); heroVid.pause(); });
  tr.addEventListener('pause', function () { frame.classList.remove('playing'); });
  chapBtns.forEach(function (b) { b.addEventListener('click', function () { playFrom(+b.dataset.t); }); });
  tr.addEventListener('timeupdate', function () {
    var idx = Math.min(6, Math.floor(tr.currentTime / 12));
    chapBtns.forEach(function (b, i) { b.classList.toggle('on', i === idx); });
  });
  $$('[data-play]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      $('#zwiastun').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      playFrom(null);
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
      var pad = document.createElement('div'); pad.className = 'gpad';
      var img = sprite(g[0], 1, g[1]); img.removeAttribute('width'); img.removeAttribute('height');
      pad.appendChild(img); li.appendChild(pad);
      li.insertAdjacentHTML('beforeend', '<span><b>' + g[1] + '</b><small>' + KIER[KORDER[j]] + '</small></span>');
      gl.appendChild(li);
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
  var cl = $('#clanList');
  CLANS.forEach(function (c) { var li = document.createElement('li'); li.innerHTML = '<b>' + c[0] + '</b>' + c[1]; cl.appendChild(li); });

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

  /* ---------- finał: panteon ---------- */
  var pan = $('#pantheon');
  var row = ['wanderer_base', 'perun', 'zalmoxis', 'morrigan', 'thor', 'huitzilopochtli', 'seimei', 'holda', 'odyn', 'wanderer_w'];
  onVisible(pan, function (v) {
    if (!v || pan.childElementCount) return;
    row.forEach(function (id) {
      var s = SIZES[id] || [80, 100], sc = Math.min(1.5, (pan.clientHeight * .7) / s[1]);
      pan.appendChild(sprite(id, sc, ''));
    });
  }, { rootMargin: '200px' });
})();
