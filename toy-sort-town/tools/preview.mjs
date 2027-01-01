// A private page for trying the game: the real files, plus a first card that picks where to start. node tools/preview.mjs <out folder>
import fs from 'fs'; import path from 'path'; const W = new URL('../www/', import.meta.url).pathname, O = process.argv[2];
fs.cpSync(W, O, { recursive: true }); let h = fs.readFileSync(path.join(O, 'index.html'), 'utf8');
h = h.replace('<title>Toy Sort Town</title>', `<title>Toy Sort Town, new look</title>
<meta name="claude:search" content="A playable 3D puzzle game. Tap glass jars on a wooden shelf to sort toys such as ducks, bears, rockets and robots until each jar holds one kind. Every level adds a building to a small toy town on an island. A colour sorting game, like ball sort or water sort.">`);
h = h.replace('<script src="game.js"></script>\n', '').replace('<script src="share-kit.js"></script>\n<script src="tutorial-kit.js"></script>\n<script src="store.js"></script>', '<script src="start.js"></script>');
h = h.replace('<div id="boot"><img src="bear.webp" alt=""></div>\n', ''); fs.writeFileSync(path.join(O, 'index.html'), h);
const s = path.join(O, 'store.js'); fs.writeFileSync(s, fs.readFileSync(s, 'utf8').replace(/<a href="' \+ PRIVACY \+ '"[^>]*>Privacy policy<\/a>/, ''));
fs.writeFileSync(path.join(O, 'start.js'), `/* Only in the private preview: choose a level first, then load the game. */
(function () {
  var KEY = 'toy-sort-town-v1', old = null, ui = document.getElementById('ui'); try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* nothing saved */ }
  ui.style.visibility = 'hidden'; document.body.style.background = 'linear-gradient(#ffdca6,#e98f5f)';
  var rows = [[1, 'The start', 'A new island and two kinds of toys'], [14, 'Evening', 'Lamps lit, a third of the town built'], [36, 'The whole town', 'All 35 buildings, and wrapped toys']];
  var m = Kit.modal('<h2>Where do you want to start?</h2><p>Reload the page to choose again.</p>' + (old && old.level ? '<div class="row"><button class="btn big green" data-l="0">Go on at level ' + (+old.level || 1) + '</button></div>' : '') + rows.map(function (r) { return '<div class="row"><button class="btn alt pick" data-l="' + r[0] + '"><b>Level ' + r[0] + ': ' + r[1] + '</b><small>' + r[2] + '</small></button></div>'; }).join(''));
  m.style.background = 'linear-gradient(#ffdca6,#e98f5f)'; var c = document.createElement('style'); c.textContent = '.pick{display:block;width:100%;height:auto;padding:12px 14px;text-align:center}.pick b,.pick small{display:block}.pick small{font-size:14px;font-weight:600;margin-top:2px}'; document.head.appendChild(c);
  m.onclick = function (e) {
    var b = e.target.closest('[data-l]'); if (!b) return; var l = +b.dataset.l;
    if (l) try { localStorage.setItem(KEY, JSON.stringify({ level: l, coins: l > 1 ? 200 : 30, cur: null })); if (l === 1) localStorage.removeItem('toy-sort-town.tutorial'); } catch (x) { /* plays from level 1 */ }
    m.onclick = null; m.querySelector('.card').innerHTML = '<h2>Opening the town...</h2>'; var list = ['game.js', 'share-kit.js', 'tutorial-kit.js', 'store.js'];
    setTimeout(function next() { if (!list.length) { ui.style.visibility = ''; m.remove(); return; } var s = document.createElement('script'); s.src = list.shift(); s.onload = next; document.body.appendChild(s); }, 60);
  };
})();
`);
