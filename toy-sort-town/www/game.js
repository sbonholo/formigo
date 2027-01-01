/* Toy Sort Town: the puzzle, the town and the flow between them. Rules are in solver.js, puzzles in levels.js, shapes in models.js. */
(function () {
'use strict';
const { THREE, Kit, ToyShelf, ToyTownScene, ToyRules: R, TOY_LEVELS } = window;
const { $, stage, loop, tween, wait, ease, damp, lerp, rand, rng, fmt, store, boot, toast, toScreen, modal, I, coin, beep, sfx, chord, soundBtn, G, mesh, Burst, CONFETTI, moving } = Kit;
const { TCOL } = ToyShelf, { TOWN, SLOT } = ToyTownScene, day = (n) => ['morning', 'sunset', 'evening'][Math.floor((n - 1) / 5) % 3]; // the light changes every five levels

const save = store('toy-sort-town-v1', { level: 1, coins: 30, cur: null });
const CAP = R.CAP, HINT = 15, JAR = 40, B = TOWN.length, LIFT = 4.3;
const extra = []; // small hooks for store.js: called with 'won' | 'play' | 'home'
const tell = (what) => extra.forEach((f) => { try { f(what); } catch (e) { console.error(e); } });

// ---------- levels ----------
function level(n) { // { jars, best, gift }; after the last made level the harder half comes back with other toys
  let i = n - 1, mix = null; const L = TOY_LEVELS.length, from = 60;
  if (i >= L) { mix = rng(n * 7919); i = from + ((i - L) % (L - from)); }
  const [a, b] = TOY_LEVELS[i].split(':'); let jars = a.split(' ').map((j) => [...j].map(Number)), gift = b.endsWith('g');
  if (mix) { const k = [0, 1, 2, 3, 4, 5, 6, 7, 8]; for (const l of [k, jars]) for (let x = l.length - 1; x > 0; x--) { const y = (mix() * (x + 1)) | 0; [l[x], l[y]] = [l[y], l[x]]; } jars = jars.map((j) => j.map((t) => k[t])); }
  jars.push([]); if (jars.length > 3) jars.push([]);
  return { jars, best: parseInt(b, 10), gift };
}

// ---------- puzzle scene ----------
const S = stage({ fov: 40, far: 400, exposure: 1 }), { camera } = S, TH = Math.tan((40 * Math.PI) / 360);
const P = new THREE.Scene(), T = new THREE.Scene(); let scene = T;
const shelf = new ToyShelf.Shelf(S.renderer, P), fxP = new Burst(P, 200, G.ico(0.5, 0));
const from = mesh(G.tor(0.74, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffb800, toneMapped: false }), [0, 0, 0], P), into = mesh(THREE.mergeGeometries([G.cone(0.42, 0.55, 20).rotateX(Math.PI), G.cyl(0.15, 0.15, 0.5, 14).translate(0, 0.45, 0)]), new THREE.MeshBasicMaterial({ color: 0x8a5cf0, toneMapped: false }), [0, 0, 0], P);
from.rotation.x = Math.PI / 2; from.visible = into.visible = from.castShadow = into.castShadow = false;
const WHITE = 0xffffff, GO = 0x49d17c;

const makeToy = (t, hid) => shelf.toy(t, hid);
let L = null, jars = [], hist = [], count = 0, sel = null, todo = [], state = 'home', ready = false, extraJar = false, hint = null, stuck = false, perRow = 4, gapX = 1.62, rowH = 5.25;
const pcam = { c: new THREE.Vector3(), d: 20 };
const toyY = (i) => 0.5 + i * 0.86, flying = () => jars.some((j) => j.fly), snapshot = () => jars.map((j) => j.toys.map((m) => m.userData.t));
/* the matching toys a player can see on top of a jar */
function topRun(j) { const a = j.toys, n = a.length; if (!n || j.done) return 0; const t = a[n - 1].userData.t; let c = 1; while (c < n && a[n - 1 - c].userData.t === t && !a[n - 1 - c].userData.hid) c++; return c; }
function fits(a, b) { const A = jars[a], Bj = jars[b]; if (a === b || !topRun(A) || Bj.toys.length >= CAP) return 0; if (Bj.toys.length && Bj.toys[Bj.toys.length - 1].userData.t !== A.toys[A.toys.length - 1].userData.t) return 0; return Math.min(topRun(A), CAP - Bj.toys.length); }

/* the space between the top buttons and the tools, in pixels */
function room() { const a = ui.top.getBoundingClientRect(), b = ui.tools.getBoundingClientRect(); return { y0: a.bottom + 6, y1: (ui.tools.hidden ? S.h - 90 : b.top) - 12 }; }
function layout(animate) {
  const n = jars.length, { y0, y1 } = room(), h = Math.max(120, y1 - y0), w = S.w - 20; let best = 0;
  for (let p = Math.min(3, n); p <= n; p++) { const rows = Math.ceil(n / p), k = Math.min(w / (p * 1.43 + 0.55), h / ((rows - 1) * 4.95 + 5.4)); if (k > best * 1.02) { best = k; perRow = p; } }
  const rows = Math.ceil(n / perRow); gapX = Math.min(2.15, Math.max(1.43, (w / best - 0.55) / perRow)); rowH = rows > 1 ? Math.min(6, Math.max(4.95, (h / best - 5.4) / (rows - 1))) : 4.95;
  shelf.clear(); for (let r = 0; r < rows; r++) shelf.board(perRow * gapX + 0.4, -r * rowH);
  jars.forEach((j, i) => { const r = Math.floor(i / perRow), inRow = r === rows - 1 ? n - r * perRow : perRow, p = new THREE.Vector3((i - r * perRow - (inRow - 1) / 2) * gapX, -r * rowH, 0); if (animate) { const p0 = j.g.position.clone(); tween(0.4, (k) => j.g.position.lerpVectors(p0, p, k)); } else j.g.position.copy(p); });
  const top = 5.05, bot = -(rows - 1) * rowH - 0.4, H = top - bot, W = perRow * gapX + 0.55;
  pcam.d = Math.max((H * S.h) / (h * 2 * TH), W / ((w / S.w) * 2 * TH * camera.aspect)) + 0.6; pcam.c.set(0, (top + bot) / 2 + (((y0 + y1) / 2 - S.h / 2) / S.h) * 2 * TH * pcam.d, 0); shelf.aim(pcam.c, 2 * TH * pcam.d * camera.aspect, 2 * TH * pcam.d);
}
function makeJar(list, hid) {
  const a = shelf.jar(), g = a.g, j = { g, rim: a.rim, glow: a.glow, toys: [], done: false, lid: null, fly: 0 }; P.add(g);
  list.forEach((t, i) => { const m = makeToy(t, hid && hid[i]); m.position.y = toyY(i); m.rotation.y = rand(-0.3, 0.3); g.add(m); j.toys.push(m); });
  return j;
}
function buildLevel(c) { // c: a saved game, or null for a fresh start
  for (const j of jars) { P.remove(j.g); j.rim.material.dispose(); j.glow.material.dispose(); if (j.lid) j.lid.userData.mat.dispose(); } L = level(save.level); shelf.setDay(day(save.level));
  const data = c ? c.jars : L.jars, hid = c ? c.hid : L.gift ? L.jars.map((j) => j.map((_, i) => (i < j.length - 1 ? 1 : 0))) : null;
  jars = data.map((l, i) => makeJar(l, hid && hid[i])); hist = c ? c.hist : []; count = c ? c.count : 0; sel = null; todo = []; hint = null; stuck = false; ready = false; extraJar = c ? c.extra : false;
  if (!c && keepJar) { jars.push(makeJar([])); extraJar = true; } keepJar = false;
  hud(); layout(false); jars.forEach((j, i) => { check(j, true); j.g.scale.setScalar(0.001); tween(0.45, (k) => j.g.scale.setScalar(Math.max(0.001, k)), { e: ease.back, delay: 0.2 + i * 0.04 }); });
  wait(0.5 + jars.length * 0.04).then(() => { ready = true; look(); });
}
let keepJar = false; // a jar you paid for stays when you start the level again
function persist() { save.cur = { level: save.level, jars: snapshot(), hid: jars.map((j) => j.toys.map((m) => (m.userData.hid ? 1 : 0))), hist, count, extra: extraJar }; save.save(); }
function unwrap(m) { if (!m.userData.hid) return; m.userData.hid = false; const w = new THREE.Vector3(); m.getWorldPosition(w); fxP.emit({ x: w.x, y: w.y, z: 0.6 }, 10, { colors: [0x7b5cf0, 0xffd23f, WHITE], speed: 3, up: 1, life: 0.5, size: 0.12 }); beep(1046, 0.08, 'triangle', 0.06); shelf.show(m); tween(0.28, (k) => m.scale.setScalar(lerp(0.5, 1, k)), { e: ease.back }); }
function check(j, quiet) {
  const full = R.full(j.toys.map((m) => m.userData.t)); if (full) j.toys.forEach(unwrap); else if (j.toys.length) unwrap(j.toys[j.toys.length - 1]);
  if (full === j.done) return; j.done = full; if (!full) { if (j.lid) { j.g.remove(j.lid); j.lid.userData.mat.dispose(); j.lid = null; j.rim.visible = true; j.glow.material.opacity = 0; } return; }
  const c = TCOL[j.toys[0].userData.t], lid = shelf.lid(c); j.g.add(lid); j.lid = lid; lid.position.y = quiet ? 3.64 : 6.4; j.rim.visible = false; if (quiet) { j.glow.material.opacity = 0.3; return; }
  tween(1.1, (k) => { j.glow.material.opacity = k < 0.3 ? k * 2.6 : lerp(0.78, 0.3, (k - 0.3) / 0.7); }, { e: ease.lin, delay: 0.2 });
  tween(0.36, (k) => { lid.position.y = lerp(6.4, 3.64, k); lid.rotation.y = (1 - k) * 5; }, { e: ease.bounce }).then(() => { fxP.emit({ x: j.g.position.x, y: j.g.position.y + 3.8, z: 0.5 }, 22, { colors: [c, WHITE, 0xffd23f], speed: 4, up: 2, life: 0.8, size: 0.14 }); }); chord([659, 880, 1175], 0.2, 'triangle', 0.09, 0.06); j.toys.forEach((m, i) => { const r = m.rotation.y; tween(0.6, (k, q) => { m.position.y = toyY(i) + Math.sin(q * Math.PI) * 0.2; m.rotation.y = lerp(r, Math.PI * 2, k); m.rotation.z = 0; }, { delay: i * 0.06 }).then(() => { m.rotation.y = 0; }); });
}
function rims() { jars.forEach((j, i) => j.rim.material.color.set(sel !== null && fits(sel, i) ? GO : WHITE)); }
function select(i) { sel = i; const m = jars[i].toys[jars[i].toys.length - 1], y0 = m.position.y; m.userData.up = false; tween(0.14, (k, raw) => { if (sel !== i || m.userData.fly) return; m.position.y = lerp(y0, LIFT, k); m.position.z = k * 1.1; if (raw === 1) m.userData.up = true; }, { e: ease.back }); beep(620, 0.06, 'triangle', 0.09); rims(); }
function drop() { if (sel === null) return; const j = jars[sel], i = j.toys.length - 1, m = j.toys[i], y0 = m.position.y; sel = null; rims(); tween(0.2, (k, raw) => { if (!m.userData.fly && !(sel !== null && jars[sel] === j)) { m.position.y = lerp(y0, toyY(i), k); m.position.z = Math.max(0, 1.1 * (1 - raw * 2)); } }, { e: ease.bounce }); }
/* The jars change at once and the toys fly after, so a quick player never waits. */
async function move(a, b, n, undo) {
  const A = jars[a], Bj = jars[b], shift = A.g.position.clone().sub(Bj.g.position); sel = null; hint = null; Bj.fly++; if (undo && A.done) { A.done = false; A.glow.material.opacity = 0; A.rim.visible = true; if (A.lid) { A.g.remove(A.lid); A.lid = null; } }
  if (!undo) { hist.push([a, b, n]); count++; } if (plan && (undo || !(plan[0] && plan[0][0] === a && plan[0][1] === b))) plan = null; else if (plan) { if (plan[0][2] === n) plan.shift(); else plan = null; }
  const go = []; for (let k = 0; k < n; k++) { const m = A.toys.pop(), at = Bj.toys.length; A.g.remove(m); m.position.add(shift); Bj.g.add(m); Bj.toys.push(m); m.userData.fly = true; go.push(fly(m, at, k, A.g.position.y - Bj.g.position.y)); }
  persist(); hud(); rims(); sfx.whoosh(); if (A.toys.length && !undo) { const t = A.toys[A.toys.length - 1]; if (t.userData.hid) wait(0.12).then(() => unwrap(t)); }
  await Promise.all(go); Bj.fly--; check(A); check(Bj); persist();
  if (state !== 'play') return; if (R.done(snapshot()) && !flying()) { win(); return; } look(); const q = todo; todo = []; q.forEach(tapJar);
}
async function fly(m, at, k, dy) {
  const y0 = m.position.y, up = dy + LIFT; if (k) await wait(k * 0.07); if (y0 < up - 0.1) await tween(0.08 + k * 0.02, (q) => { m.position.y = lerp(y0, up, q); });
  const s = m.position.clone(), top = new THREE.Vector3(0, LIFT, 0), dist = s.distanceTo(top), r0 = m.rotation.y; m.rotation.z = 0;
  await tween(0.12 + dist * 0.016, (q) => { m.position.lerpVectors(s, top, q); m.position.y += Math.sin(q * Math.PI) * (0.4 + dist * 0.06); m.position.z = lerp(s.z, 0.35, q) + Math.sin(q * Math.PI) * 0.8; m.rotation.y = r0 + q * Math.PI * 2; }, { e: ease.io });
  await tween(0.2, (q) => { m.position.y = lerp(LIFT, toyY(at), q); m.position.z = Math.max(0, 0.35 * (1 - q * 2)); }, { e: ease.bounce }); m.position.set(0, toyY(at), 0); m.rotation.y = rand(-0.3, 0.3); m.userData.fly = false; sfx.pop(); nudge(m.parent, at); fxP.emit({ x: m.parent.position.x, y: m.parent.position.y + toyY(at) - 0.35, z: 0.55 }, 5, { colors: [WHITE, 0xffe9b0], speed: 1.6, up: 0.9, life: 0.4, size: 0.08, g: 4 }); tween(0.18, (q) => m.scale.set(lerp(1.2, 1, q), lerp(0.8, 1, q), lerp(1.2, 1, q)), { e: ease.back });
}
/* the toys underneath feel the landing */
function nudge(g, at) { const j = jars.find((x) => x.g === g); if (j) j.toys.slice(0, at).forEach((m, i) => { if (m.userData.fly) return; tween(0.26, (k, q) => { const s = Math.sin(q * Math.PI) * 0.07 * (1 - (at - 1 - i) * 0.25); m.scale.set(1 + s * 0.7, 1 - s, 1 + s * 0.7); }, { e: ease.lin, delay: (at - 1 - i) * 0.03 }); }); }
function tapJar(i) {
  if (state !== 'play' || !ready) return; const j = jars[i];
  if (todo.length || j.fly || (sel !== null && jars[sel].fly)) { if (todo.length < 4) todo.push(i); return; } // the jar is still filling: do it right after
  if (sel === null) { if (!j.toys.length) return; if (j.done) { sfx.tap(); return; } select(i); return; }
  if (sel === i) { drop(); sfx.tap(); return; }
  const n = fits(sel, i); if (n) { move(sel, i, n); return; }
  sfx.bad(); const x = j.g.position.x; tween(0.3, (k) => { j.g.position.x = x + Math.sin(k * Math.PI * 5) * 0.08 * (1 - k); }, { e: ease.lin }); if (j.toys.length && !j.done) { drop(); select(i); }
}

// ---------- help ----------
let plan = null;
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
/* nothing can move any more: say so, and make the two ways out stand out */
function look() {
  const now = ready && state === 'play' && !flying() && !R.done(snapshot()) && !jars.some((_, a) => jars.some((_, b) => { const n = fits(a, b); return n && !(jars[b].toys.length === 0 && n === jars[a].toys.length); }));
  if (now && !stuck) toast(extraJar ? 'No moves left. Undo a few and try another way.' : 'No moves left. Undo a few, or add a jar.', 3600); if (now !== stuck) { stuck = now; hud(); }
}
function showHint() {
  if (!ready || flying()) return; if (hint) return; // the one on screen is already paid for
  drop(); if (!plan || !plan.length) { const r = R.solve(snapshot(), 3, 20000); plan = r.path && r.path.length ? r.path : null; }
  if (!plan) { let s = snapshot(), back = 0; for (let i = hist.length - 1; i >= 0 && !back; i--) { s = R.apply(s, [hist[i][1], hist[i][0], hist[i][2]]); if (R.solve(s, 3, 20000).path) back = hist.length - i; } pulse('#btn-undo'); toast(back ? `There's no way from here. Undo ${plural(back, 'move')} and there is.` : 'There\'s no way from here. Undo a few, or add a jar.', 3600); return; }
  if (save.coins < HINT) { sfx.bad(); toast('Not enough coins. Finish levels to earn more.'); return; }
  save.coins -= HINT; save.save(); hint = plan[0]; beep(880, 0.15, 'triangle', 0.1); hud();
}
function pulse(q) { const b = $(q); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
function addJar() {
  if (!ready || extraJar || flying()) return; const free = stuck && save.coins < JAR; if (save.coins < JAR && !free) { sfx.bad(); toast('Not enough coins. Finish levels to earn more.'); return; }
  if (!free) save.coins -= JAR; extraJar = true; plan = hint = null; drop(); const j = makeJar([]); jars.push(j); j.g.position.set(0, 8, 0); layout(true); sfx.win(); persist(); look(); hud(); if (free) toast('This jar is on us!');
}

// ---------- town ----------
const town = new ToyTownScene.Town(S.renderer, T), fxT = town.fx; town.setDay(day(save.level));
let tAng = 0.6, tR = 30, tFocus = null, drag = null, spinV = 0.12; const tLook = new THREE.Vector3(0, 1, 0);
const builtCount = () => Math.min(B, save.level), goldCount = () => Math.max(0, Math.min(B, save.level - B)); // level 1 starts with the fountain, level 35 finishes the town, 36 to 70 add the stars
for (let i = 0; i < builtCount(); i++) town.add(i); for (let i = 0; i < goldCount(); i++) town.gold(i);
const showTown = () => { scene = T; town.setDay(day(save.level)); town.lit(); }; town.lit();

// ---------- flow ----------
const ui = { top: $('#top'), lvl: $('#lvl'), coins: $('#coins'), home: $('#home'), hometop: $('#home-top'), tools: $('#tools'), town: $('#btn-town'), fade: $('#fade'), built: $('#built') };
ui.town.innerHTML = I.home; $('#btn-undo').innerHTML = I.undo; $('#btn-reset').innerHTML = I.redo; soundBtn($('#snd'));
function hud() {
  ui.lvl.textContent = 'Level ' + save.level; ui.coins.innerHTML = coin + fmt(save.coins);
  const home = state === 'home'; ui.home.hidden = ui.hometop.hidden = !home; ui.tools.hidden = state !== 'play'; ui.town.hidden = state !== 'play'; document.body.classList.toggle('playing', state === 'play');
  if (home) { const n = builtCount(), g = goldCount(); ui.built.textContent = n < B ? `Town: ${n} of ${B} built. Next: ${TOWN[n][0]}` : g < B ? `Your town is built! Gold stars: ${g} of ${B}` : 'Every building has its gold star!'; $('#btn-play').textContent = 'Play level ' + save.level; }
  $('#btn-undo').disabled = !hist.length; $('#btn-hint').innerHTML = `Hint <small>${coin}${HINT}</small>`; $('#btn-jar').innerHTML = `+ Jar <small>${coin}${stuck && save.coins < JAR ? 0 : JAR}</small>`; $('#btn-jar').disabled = extraJar;
  $('#btn-undo').classList.toggle('pulse', stuck); $('#btn-jar').classList.toggle('pulse', stuck && !extraJar);
}
async function fadeTo(fn) { ui.fade.classList.add('on'); await wait(0.28); fn(); S.onResize(); await wait(0.05); ui.fade.classList.remove('on'); }
function play() {
  if (state !== 'home') return; state = 'going'; sfx.win(); const c = save.cur, go = c && c.level === save.level && c.hist && !R.done(c.jars) ? c : null;
  fadeTo(() => { scene = P; state = 'play'; buildLevel(go); tell('play'); if (L.gift && !go && save.level === 12) toast('Presents! Reach each one to see the toy inside.', 4200); });
}
function toTown() { if (state !== 'play') return; state = 'going'; todo = []; sel = null; fadeTo(() => { showTown(); state = 'home'; tFocus = null; hud(); tell('home'); }); }
async function win() {
  state = 'won'; ready = false; const lv = save.level, over = extraJar ? 1 : count <= Math.ceil(L.best * (L.gift ? 1.6 : 1.3)) + 1 ? 3 : count <= L.best * 2 + 2 ? 2 : 1, earn = 10 + Math.min(lv, 20) + (over - 1) * 5, idx = lv < B ? lv : -1, gold = lv >= B && lv < B * 2 ? lv - B : -1, at = idx >= 0 ? idx : gold; sfx.win();
  for (const j of jars) fxP.emit({ x: j.g.position.x, y: j.g.position.y + 2, z: 1 }, 14, { colors: CONFETTI, speed: 6, up: 3, life: 1.1, size: 0.16 });
  save.level++; save.coins += earn; save.cur = null; save.save(); hist = []; hud(); await wait(1.0);
  await fadeTo(() => { showTown(); state = 'town'; hud(); if (at >= 0) { const [x, z] = SLOT[at]; tFocus = new THREE.Vector3(x, 1, z); tLook.copy(tFocus); tR = 16; } });
  if (idx >= 0) {
    await wait(0.4); const g = town.add(idx), s = g.scale.x; g.position.y = 14; await tween(0.7, (k) => { g.position.y = lerp(14, 0, k); }, { e: ease.bounce });
    sfx.thud(); chord([523, 659, 784, 1047], 0.3); fxT.emit({ x: g.position.x, y: 0.3, z: g.position.z }, 18, { color: 0xf3e3c3, speed: 3, up: 1, life: 0.6, size: 0.25 }); fxT.emit({ x: g.position.x, y: 2.5, z: g.position.z }, 50, { colors: CONFETTI, speed: 6, up: 4, life: 1.4, size: 0.2 });
    tween(0.4, (k) => g.scale.set(s * (1 + (1 - k) * 0.2), s * (1 - (1 - k) * 0.25), s * (1 + (1 - k) * 0.2)), { e: ease.out }); await wait(0.8);
  } else if (gold >= 0) {
    await wait(0.4); const m = town.gold(gold), y = m.position.y; await tween(0.7, (k) => { m.position.y = lerp(y + 8, y, k); m.scale.setScalar(lerp(3, 1, k)); }, { e: ease.bounce }); chord([784, 988, 1175, 1568], 0.3); fxT.emit({ x: town.built[gold].position.x, y: y, z: town.built[gold].position.z }, 40, { colors: [0xffd23f, 0xfff3a0, WHITE], speed: 5, up: 3, life: 1.2, size: 0.18 }); await wait(0.7);
  } else for (let i = 0; i < 4; i++) { fxT.emit({ x: rand(-6, 6), y: rand(5, 8), z: rand(-6, 6) }, 50, { colors: CONFETTI, speed: 7, up: 2, life: 1.3, size: 0.2, g: 5 }); sfx.pop(); await wait(0.25); }
  const news = idx >= 0 ? (idx === B - 1 ? `Last one: ${TOWN[idx][0]}. Your town is built!` : `New in town: ${TOWN[idx][0]}`) : gold >= 0 ? `Gold star for the ${TOWN[gold][0]}` : 'The whole town is cheering!', star = (k) => (k < over ? I.star : `<span class="off">${I.star}</span>`);
  const m = modal(`<h2>Level ${lv} done!</h2><div class="stars" role="img" aria-label="${over} of 3 stars">${[0, 1, 2].map(star).join('')}</div><p class="new">${news}</p><p>${coin} +${earn} coins · ${plural(count, 'move')}</p><div class="row"><button class="btn big green" id="next">Next level</button></div><div class="row wrap"><button class="btn alt" id="look">My town</button><span id="win-share"></span></div>`, 'low');
  m.id = 'won'; const leave = () => { m.remove(); state = 'home'; tFocus = null; hud(); tell('home'); }; $('#next', m).onclick = () => { leave(); play(); }; $('#look', m).onclick = leave; tell('won');
}
$('#btn-play').onclick = play; ui.town.onclick = toTown;
$('#btn-undo').onclick = () => { if (!ready || flying() || !hist.length) return; drop(); todo = []; const [a, b, n] = hist.pop(); count--; move(b, a, n, true); };
$('#btn-reset').onclick = () => { if (!ready || flying()) return; sfx.tap(); if (!hist.length) return; plan = null; keepJar = extraJar; buildLevel(null); persist(); };
$('#btn-hint').onclick = showHint; $('#btn-jar').onclick = addJar;
const v0 = new THREE.Vector3(), box = (j) => { const p = j.g.position, a = toScreen(v0.set(p.x - gapX / 2, p.y + 4.95, 0), camera), b = toScreen(v0.set(p.x + gapX / 2, p.y - 0.35, 0), camera); return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; };
S.canvas.addEventListener('pointerdown', (e) => {
  if (scene === T) { drag = { id: e.pointerId, x: e.clientX, a: tAng }; return; }
  const i = jars.findIndex((j) => { const r = box(j); return e.clientX >= r.x && e.clientX < r.x + r.w && e.clientY >= r.y && e.clientY < r.y + r.h; }); if (i >= 0) tapJar(i);
});
addEventListener('pointermove', (e) => { if (drag && drag.id === e.pointerId) { tAng = drag.a - (e.clientX - drag.x) * 0.008; spinV = 0; if (state === 'home') tFocus = null; } });
['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, () => { drag = null; }));
S.onResize = () => { calm = tick; if (scene === P && jars.length) layout(false); };

const tv = new THREE.Vector3(), cl = new THREE.Vector3(0, 1, 0);
const TF = 46, TT = Math.tan((TF * Math.PI) / 360); // the town is seen a little wider, with the horizon just under the top edge
function townCam(dt, aspect) {
  const n = builtCount(), fr = tFocus ? 6 : n < 7 ? 6.6 : n < 19 ? 9.9 : 12.4, need = Math.max(fr / (TT * aspect), (fr * 0.8) / TT) * 0.95, up = tFocus ? 0.6 : 0.53, tall = Math.min(1, 0.75 / aspect);
  tR = damp(tR, need, 2.5, dt); tLook.lerp(tFocus || cl, 1 - Math.exp(-3 * dt)); camera.fov = TF; camera.aspect = aspect; camera.updateProjectionMatrix(); camera.position.set(tLook.x + Math.sin(tAng) * tR * Math.cos(up), 1 + tR * Math.sin(up), tLook.z + Math.cos(tAng) * tR * Math.cos(up)); camera.lookAt(tLook); camera.rotateX(tFocus ? -0.06 : 0.055 * tall);
}
let tick = 0, calm = 0, idleAt = 4;
function frame(dt, t) {
  if (scene === P) {
    if (camera.fov !== 40) { camera.fov = 40; camera.updateProjectionMatrix(); } camera.position.set(pcam.c.x, pcam.c.y + 1.1, pcam.d); camera.lookAt(pcam.c);
    jars.forEach((j, ji) => j.toys.forEach((m, i) => { const u = m.userData; if (u.fly) return; if (sel === ji && i === j.toys.length - 1) { m.rotation.y = Math.sin(t * 2.6) * 0.45; if (u.up) m.position.y = LIFT + Math.sin(t * 5) * 0.06; } }));
    if (ready && t > idleAt) { idleAt = t + rand(2.2, 4.5); const j = jars[(Math.random() * jars.length) | 0], i = j.toys.length - 1, m = j.toys[i]; if (m && !j.done && !j.fly && sel === null && !m.userData.hid) tween(0.7, (k, q) => { if (m.userData.fly || (sel !== null && jars[sel] === j)) return; m.rotation.z = Math.sin(q * Math.PI * 4) * 0.13 * (1 - q); m.position.y = toyY(i) + Math.abs(Math.sin(q * Math.PI * 2)) * 0.07 * (1 - q); }, { e: ease.lin }); } // now and then one of them fidgets
    from.visible = into.visible = !!hint && !flying(); if (hint) { const a = jars[hint[0]].g.position, b = jars[hint[1]].g.position; from.position.set(a.x, a.y + 3.75, 0); from.scale.setScalar(1 + Math.sin(t * 6) * 0.08); into.position.set(b.x, b.y + 3.95 + Math.abs(Math.sin(t * 4)) * 0.3, 1.25); }
    shelf.tick(t); fxP.update(dt);
  } else {
    if (!drag) { spinV = damp(spinV, tFocus ? 0.05 : 0.12, 1, dt); tAng += spinV * dt; } townCam(dt, camera.aspect); const n = builtCount();
    town.tick(dt, t, tAng, tLook, n);
  }
  tick++; S.renderer.shadowMap.needsUpdate = scene === P ? moving() || sel !== null || tick - calm < 4 : tick % (quality ? 3 : 2) === 0 || tick - calm < 4; if (scene === P && (moving() || sel !== null)) calm = tick;
  S.renderer.render(scene, camera);
}
S.renderer.shadowMap.autoUpdate = false; // shadows are redrawn only when something moves
/* a slow phone gets a slightly softer picture, then no shadows, never a slow game */
let quality = 0; function ease3d() { quality++; const r = S.renderer; if (quality <= 2) { r.setPixelRatio(Math.min(devicePixelRatio || 1, quality === 1 ? 1.5 : 1.1)); S.fit(); } else if (quality === 3) shelf.sun.castShadow = town.sun.castShadow = false; }
/* one toy as a small picture, for the how-to cards */
const faces = {}; function portrait(t) {
  if (faces[t]) return faces[t]; const r = S.renderer, s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, 1, 0.1, 20), sun = new THREE.DirectionalLight(0xfff1dc, 2.8), rt = new THREE.WebGLRenderTarget(128, 128, { samples: 4, colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(128 * 128 * 4); sun.position.set(-3, 5, 6); s.add(sun, shelf.toy(t)); s.environment = P.environment || T.environment; s.environmentIntensity = 0.9; c.position.z = 3; const a = r.getClearAlpha(); r.setClearAlpha(0); r.setRenderTarget(rt); r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, 128, 128, px); r.setRenderTarget(null); r.setClearAlpha(a); rt.dispose();
  const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d'), d = x.createImageData(128, 128), g = (v) => Math.min(255, 255 * Math.pow(v / 255, 1 / 2.2)); for (let y = 0; y < 128; y++) for (let i = 0; i < 128; i++) { const p = (y * 128 + i) * 4, q = ((127 - y) * 128 + i) * 4; for (let n = 0; n < 3; n++) d.data[p + n] = g(px[q + n]); d.data[p + 3] = px[q + 3]; } x.putImageData(d, 0, 0); return (faces[t] = k.toDataURL());
}
/* the town as a picture, for sharing */
function photo(w, h) { const a = camera.aspect, k = [tAng, tR, tLook.clone(), tFocus], c = document.createElement('canvas'), r = S.renderer, pr = r.getPixelRatio(); c.width = w; c.height = h; r.setPixelRatio(1); r.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); tFocus = null; tLook.copy(cl); tR = 0; townCam(9, w / h); r.render(T, camera); c.getContext('2d').drawImage(r.domElement, 0, 0, w, h); [tAng, tR, , tFocus] = k; tLook.copy(k[2]); camera.aspect = a; r.setPixelRatio(pr); S.fit(); return c; }
/* get the shelf ready while the town is on screen, so the first level opens without a hitch */
function warmUp() { shelf.setDay(day(save.level)); town.lit(); const a = shelf.jar(), l = shelf.lid(WHITE); a.g.add(l, shelf.toy(0), shelf.toy(3)); shelf.board(3, 0); P.add(a.g); const off = () => { P.remove(a.g); a.rim.material.dispose(); a.glow.material.dispose(); l.userData.mat.dispose(); if (scene === T) shelf.clear(); }; (S.renderer.compileAsync ? S.renderer.compileAsync(P, camera) : Promise.resolve()).then(off, off); }
/* the splash picture stays up until the town has been drawn */
function curtain() { const b = $('#boot'); if (!b) return; if (tick < 2) return requestAnimationFrame(curtain); b.classList.add('off'); setTimeout(() => b.remove(), 500); }
try { for (let n = Math.min(3, +sessionStorage.getItem('toy-sort-town-ease') || 0); n > 0; n--) ease3d(); } catch (e) { /* a phone that lost the picture starts again with a lighter one */ }
boot(() => { hud(); loop(frame, ease3d); curtain(); setTimeout(warmUp, 700); });
window.ToyTown = { save, stage: S, on: (f) => extra.push(f), play, toTown, photo, portrait, tapJar, buildings: B, builtCount, goldCount, box: (i) => box(jars[i]), get jars() { return jars; }, get state() { return state; }, get ready() { return ready && !flying(); }, get sel() { return sel; }, get moves() { return count; }, get level() { return L; }, get stuck() { return stuck; }, get hint() { return hint; }, get quality() { return quality; }, snapshot };
})();
