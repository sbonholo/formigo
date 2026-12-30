// Store version only: sharing, the 3-step tutorial and Android Back. The game itself is in index.html and works without this file.
(function () {
  'use strict';
  var NAME = 'Route 9 Zombies', FONT = '"Barlow Condensed","Arial Narrow",system-ui,sans-serif', HOT = '#e2531a', INK = '#e9e4d6';
  var $ = function (id) { return document.getElementById(id); }, S = window.ShareKit, K = window.TutorialKit;
  var game = function () { return window.__dm; }, open = function (id) { var e = $(id); return !!e && !e.hidden; };

  /* ---- sharing: only the player's own result, nothing tracked, no reward ---- */
  if (S) {
    S.init({ title: NAME, url: 'https://sbonholo.github.io/ArboriumApp/get/route-9-zombies/', lang: 'en', family: FONT, accent: HOT, accentInk: '#fff' });
    $('mShare').addEventListener('click', function () { S.share({ text: 'Forty miles of road, one night, and the dead are walking. Try ' + NAME + '.' }); });
    $('cardShare').addEventListener('click', function () {
      var v = [].map.call($('cardS').querySelectorAll('b'), function (b) { return b.textContent; }), mile = parseInt($('cardM').textContent.replace(/\D+/, ''), 10) || 0, last = /back to title/i.test($('cardGo').textContent);
      var place = $('cardN').textContent.replace(/ is behind you$/, ''), n = v[0] || '0', what = n + (n === '1' ? ' zombie' : ' zombies') + ' stopped';
      S.share({
        name: 'route-9-zombies',
        text: last ? 'I made it to Signal Hill: all 40 miles, ' + what + ' in the last one. Can you?' : place + ' is behind me: ' + what + '. How far up Route 9 can you get?',
        image: S.card({ bg: ['#0d1626', '#050608'], ink: INK, accent: HOT, muted: '#b9b4a6', family: FONT, artH: 760, title: 'ROUTE 9 ZOMBIES', big: last ? 'I MADE IT' : place.toUpperCase(), line: what + ', ' + (v[1] || 0) + ' head shots, ' + (v[3] || '') + ' on the clock', draw: road(last ? 40 : mile) })
      });
    });
    new MutationObserver(function () { $('cardShare').hidden = $('cardS').hidden; }).observe($('cardS'), { attributes: true, childList: true });
  } else $('mShare').hidden = true;

  /* the picture: a road at night and the mile sign */
  function road(mile) {
    return function (c, w, h) {
      var hz = h * .56, g = c.createLinearGradient(0, 0, 0, hz), i, x;
      g.addColorStop(0, '#0a1120'); g.addColorStop(1, '#5a2c22'); c.fillStyle = g; c.fillRect(0, 0, w, hz);
      g = c.createLinearGradient(0, hz, 0, h); g.addColorStop(0, '#14100f'); g.addColorStop(1, '#07080b'); c.fillStyle = g; c.fillRect(0, hz, w, h - hz);
      c.fillStyle = '#0a0b0e'; for (i = 0; i < 46; i++) { x = i / 45 * w; var t = 60 + (i * 7919 % 97) * 1.5, d = Math.abs(x - w / 2) / w; t *= .5 + d * 1.6; c.beginPath(); c.moveTo(x - 26, hz + 6); c.lineTo(x, hz - t); c.lineTo(x + 26, hz + 6); c.fill(); }
      c.fillStyle = '#1b1c20'; c.beginPath(); c.moveTo(w / 2 - 16, hz); c.lineTo(w / 2 + 16, hz); c.lineTo(w * .95, h); c.lineTo(w * .05, h); c.fill();
      c.fillStyle = '#b8902c'; for (i = 0; i < 6; i++) { var a = i / 6, b = a + .09, y0 = hz + (h - hz) * a * a, y1 = hz + (h - hz) * b * b, p0 = 1 + a * a * 11, p1 = 1 + b * b * 11; c.beginPath(); c.moveTo(w / 2 - p0, y0); c.lineTo(w / 2 + p0, y0); c.lineTo(w / 2 + p1, y1); c.lineTo(w / 2 - p1, y1); c.fill(); }
      [-150, -88, 84, 158, 232].forEach(function (o, k) { figure(c, w / 2 + o * 1.25, hz + 14 + (k % 3) * 22, 150 + (k % 3) * 44, k); });
      c.fillStyle = '#3c3f41'; c.fillRect(w * .77, h * .36, 14, h * .64); c.fillStyle = '#1d5a3a'; c.fillRect(w * .62, h * .16, w * .32, h * .25); c.strokeStyle = '#dfe5dc'; c.lineWidth = 6; c.strokeRect(w * .62 + 10, h * .16 + 10, w * .32 - 20, h * .25 - 20);
      c.fillStyle = '#eef2ea'; c.textAlign = 'center'; c.font = '700 58px ' + FONT; c.fillText('ROUTE 9', w * .78, h * .16 + 82); c.font = '800 78px ' + FONT; c.fillText('MILE ' + mile, w * .78, h * .16 + 158);
    };
  }
  function figure(c, x, y, s, k) { /* a shambling shape against the glow */
    c.save(); c.translate(x, y); c.rotate((k % 2 ? 1 : -1) * .07); c.strokeStyle = c.fillStyle = '#060608'; c.lineCap = 'round'; c.lineWidth = s * .12;
    c.beginPath(); c.arc(s * .05, -s * .92, s * .09, 0, 7); c.fill();
    c.beginPath(); c.moveTo(0, -s * .78); c.lineTo(0, -s * .42); c.lineTo(-s * .12, 0); c.moveTo(0, -s * .42); c.lineTo(s * .14, -s * .02); c.stroke();
    c.lineWidth = s * .07; c.beginPath(); c.moveTo(0, -s * .72); c.lineTo(s * .22, -s * (k % 2 ? .6 : .5)); c.moveTo(0, -s * .72); c.lineTo(-s * .16, -s * .4); c.stroke(); c.restore();
  }

  /* ---- the first chapter teaches itself in three steps ---- */
  var replay = false, asked = false, fresh = isFresh();
  function isFresh() { var s = game() && game().save, c = s && s.cur; return !!s && !s.open && !s.done && (!c || c.ch === 0 && c.step < 2); }
  if (K) K.init({ key: 'route-9-zombies.tutorial', lang: 'en', theme: { font: FONT, bg: 'rgba(8,9,11,.94)', ink: INK, accent: HOT, on: '#fff', line: '1px solid rgba(233,228,214,.3)', radius: '4px' } });
  else $('setTut').hidden = true;
  function steps() {
    var d = game(), G = d.G, P = d.P, I = d.I, x0 = P.x, z0 = P.z, yaw0 = P.yaw, moved = false, looked = false, touch = I.touch, kills = G.stats.kills, shots = G.stats.shots;
    var playing = function () { return game().mode === 'play'; }, step = function (o) { o.side = 'top'; o.gap = 12; o.ready = o.ready || playing; return o; };
    return [
      step({ text: touch ? 'Slide your left thumb to walk. Slide your right thumb to look around.' : 'W A S D to walk. Move the mouse to look around.', wait: 14, done: function () { moved = moved || Math.hypot(P.x - x0, P.z - z0) > 1.5; looked = looked || Math.abs(P.yaw - yaw0) > .15; return moved && looked || !!P.cur; } }),
      step({ text: 'Follow the orange mark to your truck. Walk over the pistol to take it.', wait: 25, done: function () { return !!P.cur; } }),
      step({ text: touch ? 'Tap AIM, put the cross on its head, then tap FIRE. If one gets close, tap PUSH.' : 'Hold the right button to aim at its head, click to fire. Space pushes them back.', at: touch ? '#bFire' : null, gesture: 'tap', wait: 20, done: function () { return G.stats.kills > kills && G.stats.shots > shots; } })
    ];
  }
  function teach() {
    var d = game(); asked = true; var again = replay; replay = false;
    if (!K || K.active() || !(again || fresh && K.isNew(false))) return;
    document.body.classList.add('tut');
    K.run(steps(), { replay: again, onDone: function () { document.body.classList.remove('tut'); } });
  }
  setInterval(function () { /* the game starts by itself; this only watches for the first chapter to open */
    var d = game(); if (!d) return;
    if (d.mode === 'title') { asked = false; fresh = isFresh(); if (!fresh && K) K.isNew(true); }
    if (d.mode === 'play' && !asked) { if (d.G.ch === 0 && d.G.step < 2) teach(); else asked = true; }
  }, 250);
  $('setTut').addEventListener('click', function () { replay = true; $('pQuit').click(); setTimeout(function () { asked = false; $('mNew').click(); }, 400); });

  /* ---- Android Back: closes what is open, pauses the game; only on the title does the app leave ---- */
  window.r9Back = function () {
    if (K && K.back()) return true;
    if (open('set')) $('setBack').click(); else if (open('chap')) $('chapBack').click(); else if (open('pause')) $('pRes').click();
    else if (open('dead')) $('dQuit').click(); else if (open('card')) $('pQuit').click(); else if (game() && game().mode === 'play') game().I.pause = true;
    else return !open('title') && !open('load');
    return true;
  };
})();
