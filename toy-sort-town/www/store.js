/* Sharing behind a grown-up sum, the 3-step tutorial, the how-to-play card and Android Back. The game works without this file. */
(function () {
  'use strict';
  var G = window.ToyTown, S = window.ShareKit, K = window.TutorialKit, NAME = 'Toy Sort Town', FONT = 'Fredoka,ui-rounded,system-ui,sans-serif';
  var $ = function (q) { return document.querySelector(q); };
  var PRIVACY = 'https://sbonholo.github.io/formigo/toy-sort-town/privacy.html';

  /* ---- sharing: the player's own town, nothing tracked, no reward ---- */
  S.init({ gate: true, title: NAME, url: 'https://sbonholo.github.io/ArboriumApp/get/toy-sort-town/', lang: 'en', family: FONT, accent: '#ffc530', accentInk: '#3a2a55', pillBg: '#fff6e2', pillInk: '#4a2c22' });
  function share() {
    var n = G.builtCount(), g = G.goldCount(), what = n + (n === 1 ? ' building' : ' buildings');
    S.share({
      name: 'toy-sort-town', text: n < 2 ? 'Sort the toys and build a little town. Play ' + NAME + ' with me!' : 'My toy town has ' + what + (g ? ' and ' + g + (g === 1 ? ' gold star' : ' gold stars') : '') + '! Come and build yours in ' + NAME + '.',
      image: S.card({ bg: ['#4fb0ff', '#3a2a8a'], ink: '#fff', accent: '#ffd23f', muted: '#e6f0ff', family: FONT, artH: 800, title: NAME, big: n < 2 ? 'Build a town!' : what.replace(/^./, function (c) { return c.toUpperCase(); }), line: 'Every level you finish adds a building.', draw: function (c, w, h) { c.drawImage(G.photo(w, h), 0, 0); } })
    });
  }
  $('#btn-share').innerHTML = S.ICON + ' Share'; $('#btn-share').onclick = share;

  /* ---- first level: three steps, done by playing ---- */
  K.init({ key: 'toy-sort-town.tutorial', lang: 'en', theme: { font: FONT, bg: 'linear-gradient(#fffdf6,#fff1d8)', ink: '#4a2c22', accent: '#35a85a', on: '#fff', radius: '26px', line: '5px solid #c98a52', dim: 'rgba(42,16,8,.6)' }, sfx: function (k) { window.Kit.chord(k === 'done' ? [659, 784, 1047] : [784, 988], 0.15); } });
  function teach() {
    if (G.save.level !== 1 || K.active() || !K.isNew(G.save.level > 1)) return;
    var at = function (i) { return function () { var b = G.box(i); return { x: b.x, y: b.y + b.h * 0.35, w: b.w, h: b.h * 0.3 }; }; }, ok = function () { return G.state === 'play' && (G.ready || G.moves > 0); };
    K.run([
      { text: 'Tap a jar to pick up the toys on top.', at: at(0), side: 'top', gap: 84, ready: ok, done: function () { return G.sel !== null || G.moves > 0; } },
      { text: 'Now tap the empty jar to drop them in.', at: at(2), side: 'top', gap: 84, ready: ok, done: function () { return G.moves > 0; } },
      { text: 'Toys go in an empty jar or on a matching toy. Give every jar one kind!', side: 'top', gap: 84, ready: ok, done: function () { return G.state !== 'play'; }, wait: 8 }
    ]);
  }
  G.on(function (what) {
    if (what === 'play') teach();
    if (what === 'won') { var b = document.createElement('button'); b.className = 'btn alt'; b.id = 'btn-win-share'; b.innerHTML = S.ICON + ' Share'; b.onclick = share; var p = $('#win-share'); if (p) p.replaceWith(b); }
  });

  /* ---- how to play again, as cards ---- */
  function face(t, x, y) { return '<image href="' + G.portrait(t) + '" x="' + (x - 23) + '" y="' + (y - 23) + '" width="46" height="46"/>'; }
  function jar(x, toys, open) { /* toys: numbers from the bottom up */
    return '<rect x="' + x + '" y="38" width="50" height="126" rx="10" fill="#fff" fill-opacity=".42" stroke="#fff" stroke-width="3"/><rect x="' + (x + 6) + '" y="52" width="5" height="60" rx="2.5" fill="#fff" fill-opacity=".8"/>' + toys.map(function (t, i) { return face(t, x + 25, 144 - i * 29); }).join('') + (open == null ? '' : face(open, x + 25, 18));
  }
  function art(a, b, c, up, more) { return function () { return '<svg viewBox="0 0 260 180" style="background:linear-gradient(#edd3b2,#cfa67e);width:100%"><rect x="8" y="164" width="244" height="12" rx="5" fill="#c98a52"/>' + jar(34, a, up) + jar(105, b) + jar(176, c) + (more || '') + '</svg>'; }; }
  var CARDS = [
    { title: 'Pick up', text: 'Tap a jar to pick up the toys on top.', art: art([3, 3, 2], [2, 2, 3], [], 2) },
    { title: 'Drop', text: 'Tap an empty jar, or one that ends in the same toy.', art: art([3, 3, 2], [2, 2, 3], [2], null, '<path d="M62 24C104-4 164-4 196 24" fill="none" stroke="#35b558" stroke-width="7" stroke-linecap="round"/><path d="M203 36l-17-6 15-13z" fill="#35b558"/>') },
    { title: 'Fill every jar', text: 'Give each jar one kind of toy, and your town gets a new building.', art: art([3, 3, 3, 3], [2, 2, 2, 2], [0, 0, 0, 0]) }
  ];
  $('#btn-info').onclick = function () {
    var m = window.Kit.modal('<h2>' + NAME + '</h2><p>Tap toys from jar to jar until every jar holds one kind. Each level you finish adds to your town.</p><div class="row"><button class="btn green" id="i-how">Show me how</button></div><div class="row"><button class="btn alt" id="i-close">Close</button></div><a href="' + PRIVACY + '" target="_blank" rel="noopener">Privacy policy</a>');
    m.id = 'info'; $('#i-close').onclick = function () { m.remove(); }; $('#i-how').onclick = function () { m.remove(); K.run(CARDS, { replay: true }); };
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
  };

  /* ---- Android Back: closes what is open, then goes to the town; only there does the app leave ---- */
  window.toyBack = function () {
    if (K.back()) return true; var g = $('.sharekit-gate'); if (g) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; }
    if ($('#info')) $('#info').remove(); else if ($('#won')) $('#look').click(); else if (G.state === 'play') G.toTown(); else return G.state !== 'home';
    return true;
  };
})();
