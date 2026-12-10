/* Conversion Run: an original endless runner for the Savaro site.
   You are the founder. Jump what stops a brand, collect conversions, watch your ROAS. */
(function () {
  'use strict';
  var root = document.querySelector('#play .game');
  if (!root) return;
  var canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  var W, H, B = 12, GROUND;
  var touch = window.matchMedia('(pointer: coarse)').matches;
  function fit() {
    var narrow = root.clientWidth < 700;
    var w = narrow ? 600 : 960, h = narrow ? 420 : 300;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    W = canvas.width; H = canvas.height; GROUND = H - 48;
    if (runner && runner.onGround) runner.y = GROUND - runner.h;
  }
  fit();
  var INK = '#FFFCFA', MUTED = '#A8A29A', DOT = '#6E6E6E', LINE = '#2E2E2E', BLUE = '#5B7BFA', BLUE_ALT = '#A9BAFF', AMBER = '#E8A33D';
  var PIX = '"Jersey 10", monospace';
  var el = function (s) { return root.querySelector(s); };
  var convEl = el('[data-g-conv]'), roasEl = el('[data-g-roas]'), bestEl = el('[data-g-best]');
  var over = el('.game__over'), finalEl = el('[data-g-final]'), reasonEl = el('[data-g-reason]'), subEl = el('[data-g-sub]');
  var pad = function (n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; };

  var BLOCKERS = ['AD FATIGUE', 'CPM SPIKE', 'GHOSTING', 'BROKEN PIXEL', 'iOS UPDATE', 'BAD CREATIVE', 'NO TRACKING', 'SPIN'];
  var AOV = 2000, SPEND_PER_SEC = 450;

  var best = 0;
  try { best = parseInt(localStorage.getItem('savaro-run-best') || '0', 10) || 0; } catch (e) {}
  bestEl.textContent = 'BEST ' + pad(best, 4);

  var state = 'idle', runner, obstacles, coins, speed, dist, conv, spend, nextObs, nextCoin, frame, holding = false, last = 0, runs = 0, pops;

  function reset() {
    runner = { x: 96, y: GROUND - 60, vy: 0, w: 36, h: 60, onGround: true };
    obstacles = []; coins = []; pops = [];
    speed = 6; dist = 0; conv = 0; spend = 0; nextObs = 40; nextCoin = 20; frame = 0;
  }

  function roas() { return spend > 0 ? (conv * AOV) / spend : 0; }

  function hud() {
    convEl.textContent = 'CONVERSIONS ' + pad(conv, 4);
    roasEl.textContent = 'ROAS ' + roas().toFixed(2);
  }

  function jump() {
    if (state === 'idle' || state === 'over') { start(); return; }
    if (runner.onGround) { runner.vy = -15.5; runner.onGround = false; }
  }

  function start() {
    reset(); state = 'run'; runs++; over.classList.remove('is-on'); hud();
    last = performance.now();
    requestAnimationFrame(loop);
  }

  function end(reason) {
    state = 'over';
    var r = roas();
    if (conv > best) { best = conv; try { localStorage.setItem('savaro-run-best', String(best)); } catch (e) {} }
    bestEl.textContent = 'BEST ' + pad(best, 4);
    reasonEl.textContent = reason;
    finalEl.textContent = pad(conv, 4);
    subEl.textContent = 'CONVERSIONS · ROAS ' + r.toFixed(2);
    over.classList.add('is-on');
    if (window.savaroXP) window.savaroXP(conv * 5);
    var t = document.querySelector('.toast');
    if (t && r >= 4) {
      t.querySelector('.toast__t').textContent = 'ROAS ' + r.toFixed(2) + ' · Go';
      t.querySelector('.toast__b').textContent = 'That one would get more budget. Want numbers like that in your real account?';
      t.classList.add('is-on'); setTimeout(function () { t.classList.remove('is-on'); }, 3600);
    }
  }

  function spawnObstacle() {
    var hBlocks = 2 + Math.floor(Math.random() * 3), wBlocks = 1 + Math.floor(Math.random() * 2);
    if (dist > 4000 && Math.random() < 0.25) wBlocks = 3;
    obstacles.push({ x: W + 10, w: wBlocks * B * 2, h: hBlocks * B * 1.5, label: BLOCKERS[Math.floor(Math.random() * BLOCKERS.length)] });
    var gap = Math.max(48, 110 - speed * 4) + Math.random() * 70;
    nextObs = gap;
  }

  function spawnCoins() {
    var n = 1 + Math.floor(Math.random() * 3), baseY = GROUND - 40 - Math.floor(Math.random() * 5) * 24;
    for (var i = 0; i < n; i++) coins.push({ x: W + 10 + i * 36, y: baseY - (n === 3 && i === 1 ? 24 : 0), s: 18 });
    nextCoin = 40 + Math.random() * 60;
  }

  function hit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

  function update(dt) {
    frame++;
    var k = dt / (1000 / 60);
    speed = Math.min(15, 6 + dist / 1800);
    dist += speed * k;
    spend += SPEND_PER_SEC * dt / 1000;

    // runner physics: hold to float a little higher
    var g = (holding && runner.vy < 0) ? 0.55 : 0.95;
    runner.vy += g * k; runner.y += runner.vy * k;
    if (runner.y >= GROUND - runner.h) { runner.y = GROUND - runner.h; runner.vy = 0; runner.onGround = true; }

    nextObs -= speed * k / 6; if (nextObs <= 0) spawnObstacle();
    nextCoin -= speed * k / 6; if (nextCoin <= 0) spawnCoins();

    var box = { x: runner.x + 4, y: runner.y + 4, w: runner.w - 8, h: runner.h - 6 };
    for (var i = obstacles.length - 1; i >= 0; i--) {
      var o = obstacles[i]; o.x -= speed * k;
      if (o.x + o.w < -10) { obstacles.splice(i, 1); continue; }
      if (hit(box, { x: o.x, y: GROUND - o.h, w: o.w, h: o.h })) { end(o.label); return; }
    }
    for (var j = coins.length - 1; j >= 0; j--) {
      var c = coins[j]; c.x -= speed * k;
      if (c.x + c.s < -10) { coins.splice(j, 1); continue; }
      if (hit({ x: runner.x, y: runner.y, w: runner.w, h: runner.h }, { x: c.x, y: c.y, w: c.s, h: c.s })) {
        coins.splice(j, 1); conv++; pops.push({ x: c.x, y: c.y, t: 0 });
      }
    }
    for (var p = pops.length - 1; p >= 0; p--) { pops[p].t += dt; if (pops[p].t > 480) pops.splice(p, 1); }
    if (frame % 6 === 0) hud();
  }

  var snap = function (v) { return Math.round(v / 4) * 4; };

  function drawRunner(x, y, legFrame) {
    x = snap(x); y = snap(y);
    // head
    ctx.fillStyle = INK; ctx.fillRect(x + 6, y, 24, 18);
    // block sunglasses, the founder's trademark
    ctx.fillStyle = '#000'; ctx.fillRect(x + 6, y + 6, 24, 6);
    ctx.fillStyle = INK; ctx.fillRect(x + 16, y + 6, 4, 3);
    // body
    ctx.fillStyle = BLUE; ctx.fillRect(x + 3, y + 20, 30, 22);
    ctx.fillStyle = INK;
    // arms swing in two steps
    if (legFrame) { ctx.fillRect(x - 3, y + 22, 6, 12); ctx.fillRect(x + 33, y + 28, 6, 12); }
    else { ctx.fillRect(x - 3, y + 28, 6, 12); ctx.fillRect(x + 33, y + 22, 6, 12); }
    // legs
    if (!runner || runner.onGround) {
      if (legFrame) { ctx.fillRect(x + 6, y + 44, 9, 16); ctx.fillRect(x + 21, y + 44, 9, 10); }
      else { ctx.fillRect(x + 6, y + 44, 9, 10); ctx.fillRect(x + 21, y + 44, 9, 16); }
    } else { ctx.fillRect(x + 6, y + 44, 9, 12); ctx.fillRect(x + 21, y + 44, 9, 12); }
  }

  function drawObstacle(o) {
    var x = snap(o.x), top = GROUND - o.h, cols = Math.round(o.w / 24), rows = Math.round(o.h / 18);
    ctx.fillStyle = DOT;
    for (var c = 0; c < cols; c++) for (var r = 0; r < rows; r++) ctx.fillRect(x + c * 24 + 1, top + r * 18 + 1, 22, 16);
    ctx.fillStyle = MUTED; ctx.font = '16px ' + PIX; ctx.textAlign = 'center';
    ctx.fillText(o.label, x + o.w / 2, top - 8);
  }

  function drawGround() {
    ctx.fillStyle = LINE; ctx.fillRect(0, GROUND, W, 2);
    ctx.fillStyle = DOT;
    var off = Math.floor(dist) % 24;
    for (var x = -off; x < W; x += 24) ctx.fillRect(x + 10, GROUND + 18, 3, 3);
  }

  function draw() {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    drawGround();
    ctx.font = '16px ' + PIX; ctx.textAlign = 'left'; ctx.fillStyle = MUTED;
    if (state !== 'idle') ctx.fillText('SPEND ₹' + Math.floor(spend).toLocaleString('en-IN') + '   REVENUE ₹' + (conv * AOV).toLocaleString('en-IN'), 16, 28);
    obstacles && obstacles.forEach(drawObstacle);
    coins && coins.forEach(function (c) { ctx.fillStyle = BLUE; ctx.fillRect(snap(c.x), snap(c.y), c.s, c.s); ctx.fillStyle = BLUE_ALT; ctx.fillRect(snap(c.x) + 4, snap(c.y) + 4, 6, 6); });
    pops && pops.forEach(function (p) { ctx.fillStyle = BLUE_ALT; ctx.font = '18px ' + PIX; ctx.textAlign = 'left'; ctx.fillText('+1 ORDER', snap(p.x), snap(p.y - 8 - Math.floor(p.t / 120) * 8)); });
    var legFrame = Math.floor(frame / 6) % 2 === 0;
    drawRunner(runner ? runner.x : 96, runner ? runner.y : GROUND - 60, state === 'run' ? legFrame : true);
    if (state === 'idle') {
      ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = '32px ' + PIX;
      ctx.fillText(touch ? 'TAP TO RUN' : 'PRESS SPACE OR TAP TO RUN', W / 2, H / 2 - 16);
      ctx.fillStyle = AMBER; ctx.font = '18px ' + PIX;
      ctx.fillText('LEVEL 07 · BONUS', W / 2, H / 2 + 16);
    }
  }

  function loop(now) {
    if (state !== 'run') { draw(); return; }
    var dt = Math.min(48, now - last); last = now;
    update(dt);
    draw();
    if (state === 'run') requestAnimationFrame(loop);
  }

  // Input
  function inField(t) { return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); }
  function gameInView() { var r = root.getBoundingClientRect(); return r.top < window.innerHeight * 0.75 && r.bottom > window.innerHeight * 0.25; }
  window.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' && e.code !== 'ArrowUp' && e.code !== 'KeyW') return;
    if (inField(e.target)) return;
    if (state === 'run' || document.activeElement === canvas || (gameInView() && e.code === 'Space')) {
      e.preventDefault(); holding = true;
      if (!e.repeat) jump();
    }
  });
  window.addEventListener('keyup', function (e) { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') holding = false; });
  canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); holding = true; jump(); });
  window.addEventListener('pointerup', function () { holding = false; });
  el('[data-g-again]').addEventListener('click', function () { start(); canvas.focus({ preventScroll: true }); });

  window.addEventListener('resize', function () { var w = canvas.width; fit(); if (canvas.width !== w) { if (state === 'run') end('RESIZED'); reset(); draw(); } });
  reset();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw); else draw();
  draw();
})();
