/* Savaro Marketing site behaviour.
   Motion follows the brand rule: pieces move in whole blocks, stepped, 80ms a block. No fades. */
(function () {
  'use strict';
  var STEP = 80;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var pad = function (n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; };

  /* ---------- Toast (achievements) ---------- */
  var toastEl = $('.toast'), toastTimer;
  function toast(title, body) {
    if (!toastEl) return;
    $('.toast__t', toastEl).textContent = title;
    $('.toast__b', toastEl).textContent = body;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3600);
  }

  /* ---------- XP ---------- */
  var xp = 0, xpEl = $('.hud__xp');
  function addXP(n) {
    xp += n;
    if (xpEl) xpEl.textContent = 'XP ' + pad(xp, 4);
  }
  window.savaroXP = addXP;

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('.menu-btn'), nav = $('#nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); }); });
  }

  /* ---------- Testimonials link only when the section is live ---------- */
  var testi = $('#testimonials');
  if (testi && !testi.hidden) $$('[data-testimonials-link]').forEach(function (a) { a.hidden = false; });

  /* ---------- Stepped reveals ---------- */
  var revealIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -10% 0px' }) : null;
  $$('[data-reveal],[data-drop]').forEach(function (el) {
    if (revealIO && !reduce) revealIO.observe(el); else el.classList.add('is-in');
  });

  /* ---------- Figures: find each piece's cells so we can draw the dots ---------- */
  var BLOCK = 24, PAD = 24;
  function cellsOf(path) {
    var b = path.getBBox(), out = [];
    var x0 = Math.floor(b.x / BLOCK), y0 = Math.floor(b.y / BLOCK);
    var x1 = Math.ceil((b.x + b.width) / BLOCK), y1 = Math.ceil((b.y + b.height) / BLOCK);
    for (var cx = x0; cx < x1; cx++) for (var cy = y0; cy < y1; cy++) {
      var pt = path.ownerSVGElement.createSVGPoint(); pt.x = cx * BLOCK + 6; pt.y = cy * BLOCK + 6;
      var pt2 = path.ownerSVGElement.createSVGPoint(); pt2.x = cx * BLOCK + 18; pt2.y = cy * BLOCK + 18;
      if (path.isPointInFill(pt) || path.isPointInFill(pt2)) out.push([cx, cy]);
    }
    return out;
  }
  function prepFigure(svg) {
    var g = svg.querySelector('g');
    var pieces = $$('path', g);
    var slots = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    slots.setAttribute('class', 'slots');
    g.insertBefore(slots, g.firstChild);
    var data = pieces.map(function (p) {
      var dots = cellsOf(p).map(function (c) {
        var d = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        d.setAttribute('cx', c[0] * BLOCK + 12); d.setAttribute('cy', c[1] * BLOCK + 12); d.setAttribute('r', 3);
        d.setAttribute('class', 'slot'); slots.appendChild(d);
        return d;
      });
      return { el: p, dots: dots, amber: p.classList.contains('p-m') };
    });
    // Build order: bottom rows first, amber last.
    data.sort(function (a, b) {
      if (a.amber !== b.amber) return a.amber ? 1 : -1;
      var ab = a.el.getBBox(), bb = b.el.getBBox();
      return (bb.y + bb.height) - (ab.y + ab.height) || ab.x - bb.x;
    });
    return data;
  }
  function setPiece(p, state) { // state: 'left' | 'hang' | 'placed'
    p.el.classList.toggle('is-hidden', state === 'left');
    p.el.classList.toggle('is-up', state !== 'placed');
    p.dots.forEach(function (d) { d.style.visibility = state === 'placed' ? 'hidden' : 'visible'; });
  }

  /* Hero camel: builds itself on load, piece by piece. Click to rebuild. */
  var heroSvg = $('svg[data-build="load"]');
  if (heroSvg) {
    var hero = prepFigure(heroSvg), counter = $('[data-build-count]'), timer = null;
    var total = hero.length;
    function count(n) { if (counter) counter.textContent = pad(n, 2) + ' / ' + total + ' PIECES PLACED'; }
    function build() {
      clearTimeout(timer);
      hero.forEach(function (p) { p.el.style.setProperty('--n', 4); setPiece(p, 'left'); });
      count(0);
      if (reduce) { hero.forEach(function (p) { setPiece(p, 'placed'); }); count(total); return; }
      var i = 0;
      (function next() {
        if (i >= total) return;
        var p = hero[i];
        setPiece(p, 'hang');
        // force a frame so the piece starts above its slot, then drop it in whole blocks
        requestAnimationFrame(function () { requestAnimationFrame(function () { setPiece(p, 'placed'); }); });
        i++;
        timer = setTimeout(function () { count(i); next(); }, STEP * (p.amber ? 6 : 3));
      })();
    }
    timer = setTimeout(build, 500);
    var btn = $('[data-rebuild]');
    if (btn) btn.addEventListener('click', function () { build(); addXP(10); });
  }

  /* Peacock: brief -> in test -> fitted as you scroll through the four steps. */
  var peacockSvg = $('svg[data-build="scroll"]');
  if (peacockSvg) {
    var pc = prepFigure(peacockSvg), steps = $$('.loop__step'), stateTag = $('[data-peacock-state]'), pcount = $('[data-peacock-count]');
    var nonAmber = pc.filter(function (p) { return !p.amber; }), amber = pc.filter(function (p) { return p.amber; })[0];
    pc.forEach(function (p) { p.el.style.setProperty('--n', 2); });
    var last = -1;
    function renderPeacock(progress) {
      var placed = Math.round(Math.min(1, progress / 0.8) * nonAmber.length);
      var fitted = progress >= 0.95;
      var key = placed + (fitted ? 100 : 0);
      if (key === last) return; last = key;
      nonAmber.forEach(function (p, i) { setPiece(p, i < placed ? 'placed' : 'left'); });
      if (amber) setPiece(amber, fitted ? 'placed' : (placed >= nonAmber.length * 0.5 ? 'hang' : 'left'));
      var n = placed + (fitted ? 1 : 0);
      if (pcount) pcount.textContent = pad(n, 2) + ' / ' + pc.length + ' PIECES PLACED';
      if (stateTag) {
        stateTag.textContent = fitted ? 'Fitted' : (placed === 0 ? 'The brief' : 'In test');
        stateTag.className = 'tag' + (fitted ? ' tag--go' : (placed === 0 ? '' : ' tag--move'));
      }
    }
    if (reduce) renderPeacock(1);
    else {
      var onScroll = function () {
        var box = $('.loop__steps').getBoundingClientRect(), vh = window.innerHeight;
        var p = (vh * 0.55 - box.top) / Math.max(1, box.height - vh * 0.45);
        renderPeacock(Math.max(0, Math.min(1, p)));
        steps.forEach(function (s) { var r = s.getBoundingClientRect(); s.classList.toggle('is-on', r.top < vh * 0.6); });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  /* Static figures elsewhere: drop pieces in when scrolled into view. */
  $$('svg.fig:not([data-build])').forEach(function (svg) {
    var pieces = prepFigure(svg);
    if (reduce || !revealIO) { pieces.forEach(function (p) { setPiece(p, 'placed'); }); return; }
    pieces.forEach(function (p) { p.el.style.setProperty('--n', 3); setPiece(p, 'left'); });
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      pieces.forEach(function (p, i) {
        setTimeout(function () {
          setPiece(p, 'hang');
          requestAnimationFrame(function () { requestAnimationFrame(function () { setPiece(p, 'placed'); }); });
        }, i * STEP * 1.5);
      });
    }, { threshold: 0.3 });
    io.observe(svg);
  });

  /* ---------- Hero dot field: dots are work left; your cursor places blocks ---------- */
  var field = $('.dotfield');
  if (field && !reduce) {
    var ctx = field.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), cells = {}, W, H;
    var heroSec = field.parentElement;
    function size() {
      W = heroSec.offsetWidth; H = heroSec.offsetHeight;
      field.width = W * dpr; field.height = H * dpr; field.style.width = W + 'px'; field.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var now = Date.now();
      for (var x = 12; x < W; x += 24) for (var y = 12; y < H; y += 24) {
        var k = x + ',' + y, t = cells[k];
        if (t && now - t < 900) { ctx.fillStyle = '#5B7BFA'; ctx.fillRect(x - 8, y - 8, 16, 16); }
        else { if (t) delete cells[k]; ctx.fillStyle = '#D9D2C8'; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); }
      }
    }
    heroSec.addEventListener('pointermove', function (e) {
      var r = heroSec.getBoundingClientRect();
      var x = Math.floor((e.clientX - r.left) / 24) * 24 + 12, y = Math.floor((e.clientY - r.top) / 24) * 24 + 12;
      cells[x + ',' + y] = Date.now();
    });
    var tickTimer = setInterval(function () { if (Object.keys(cells).length) draw(); }, STEP);
    window.addEventListener('resize', size);
    size();
  }

  /* ---------- Problem cards: strike out what the last agency did ---------- */
  var probs = $$('.problem'), struck = 0, strikeCount = $('[data-strike-count]');
  probs.forEach(function (b) {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () {
      var on = b.classList.toggle('is-struck');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      struck += on ? 1 : -1;
      if (strikeCount) strikeCount.textContent = pad(struck, 2) + ' / 06';
      if (on) addXP(25);
      if (struck === probs.length) toast('6 / 6 struck', 'Every one of those is about speech, not skill. You deserve an agency that talks.');
    });
  });

  /* ---------- Scores tick up like an arcade counter ---------- */
  $$('[data-count]').forEach(function (el) {
    var target = parseFloat(el.getAttribute('data-count')), dec = (el.getAttribute('data-count').split('.')[1] || '').length;
    if (reduce || !revealIO) { el.textContent = target.toFixed(dec); return; }
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; io.disconnect();
      var n = 0, frames = 20;
      var iv = setInterval(function () {
        n++; el.textContent = (target * n / frames).toFixed(dec);
        if (n >= frames) clearInterval(iv);
      }, STEP / 2);
    }, { threshold: 0.6 });
    io.observe(el);
  });

  /* ---------- Levels HUD ---------- */
  var levels = $$('[data-level]').filter(function (s) { return !s.hidden; });
  var hudLvl = $('.hud__lvl'), hudTrail = $('[data-hud-trail]'), seen = {}, links = $$('.nav a');
  function setLevel(i) {
    if (hudLvl) hudLvl.textContent = 'LEVEL ' + pad(i + 1, 2) + ' / ' + pad(levels.length, 2);
    if (hudTrail) {
      hudTrail.innerHTML = '';
      levels.forEach(function (_, j) { var d = document.createElement('i'); d.className = j < i ? 'is-done' : (j === i ? 'is-cursor' : 'is-left'); hudTrail.appendChild(d); });
    }
    if (!seen[i]) {
      seen[i] = true;
      if (i > 0) { addXP(100); }
      if (i === levels.length - 1) toast('Level ' + pad(levels.length, 2) + ' reached', 'You made it to the end. Now say hello.');
    }
    var id = levels[i].id;
    links.forEach(function (a) { a.classList.toggle('is-active', id && a.getAttribute('href') === '/#' + id); });
  }
  if (levels.length && hudLvl) {
    var current = -1;
    var lvlScroll = function () {
      var mid = window.innerHeight * 0.45, idx = 0;
      levels.forEach(function (s, i) { if (s.getBoundingClientRect().top < mid) idx = i; });
      if (idx !== current) { current = idx; setLevel(idx); }
    };
    window.addEventListener('scroll', lvlScroll, { passive: true });
    lvlScroll();
  }

  /* ---------- Petal hunt: five hidden lotus petals ---------- */
  var petalBtns = $$('[data-petal]'), hudPetals = $$('.petals i'), found = 0;
  petalBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.classList.contains('is-found')) return;
      b.classList.add('is-found');
      found++;
      var order = [0, 1, 3, 4, 2]; // centre (amber) petal lands last
      if (hudPetals[order[found - 1]]) hudPetals[order[found - 1]].classList.add('is-on');
      addXP(50);
      if (found < petalBtns.length) toast('Petal ' + pad(found, 2) + ' / 05', 'A lotus petal. Four more are hidden on this page.'.replace('Four', ['Four', 'Three', 'Two', 'One'][found - 1]));
      else toast('Lotus complete', 'You found all five petals. Message us "LOTUS" on WhatsApp and we will know you looked closely.');
    });
  });


  /* ---------- Month tabs on results ---------- */
  var periods = $$('[data-period]');
  periods.forEach(function (b) {
    b.addEventListener('click', function () {
      var key = b.getAttribute('data-period');
      periods.forEach(function (o) { var on = o === b; o.classList.toggle('is-on', on); o.setAttribute('aria-selected', on ? 'true' : 'false'); });
      $$('[data-panel]').forEach(function (p) {
        var show = p.getAttribute('data-panel') === key;
        p.hidden = !show;
        if (show) $$('[data-count]', p).forEach(function (el) { el.textContent = parseFloat(el.getAttribute('data-count')).toFixed((el.getAttribute('data-count').split('.')[1] || '').length); });
      });
    });
  });

  /* ---------- Gallery filters ---------- */
  $$('[data-filter]').forEach(function (group) {
    var gallery = $('[data-gallery="' + group.getAttribute('data-filter') + '"]');
    if (!gallery) return;
    $$('.chip', group).forEach(function (chip) {
      chip.setAttribute('aria-pressed', chip.classList.contains('is-on') ? 'true' : 'false');
      chip.addEventListener('click', function () {
        var kind = chip.getAttribute('data-kind');
        $$('.chip', group).forEach(function (c) { var on = c === chip; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        $$('.tile', gallery).forEach(function (t, i) {
          var show = kind === 'all' || t.getAttribute('data-kind') === kind;
          t.hidden = !show;
          if (show && !reduce) { t.classList.remove('is-in'); t.setAttribute('data-drop', ''); t.style.setProperty('--d', i % 6); requestAnimationFrame(function () { t.classList.add('is-in'); }); }
        });
      });
    });
  });

  /* ---------- Reels play only while on screen, muted ---------- */
  var vids = $$('.tile video');
  if (vids.length && 'IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && !reduce) { var pr = e.target.play(); if (pr && pr.catch) pr.catch(function () {}); } else e.target.pause(); });
    }, { threshold: 0.5 });
    vids.forEach(function (v) { v.muted = true; v.playsInline = true; v.loop = true; vio.observe(v); });
  }

  /* ---------- Lightbox for real images and videos ---------- */
  var lb = $('.lightbox');
  if (lb && lb.showModal) {
    var lbBody = $('.lightbox__body', lb), lbCap = $('.lightbox__cap', lb);
    $$('.tile').forEach(function (t) {
      t.setAttribute('tabindex', '0');
      var open = function () {
        var media = $('img,video', t);
        if (!media) return; // placeholders stay put
        lbBody.innerHTML = '';
        var copy = media.cloneNode(true);
        if (copy.tagName === 'VIDEO') { copy.controls = true; copy.muted = false; copy.autoplay = true; }
        lbBody.appendChild(copy);
        lbCap.textContent = ($('figcaption', t) || {}).textContent || '';
        lb.showModal();
      };
      t.addEventListener('click', open);
      t.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    $('.lightbox__x', lb).addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('close', function () { lbBody.innerHTML = ''; });
  }

  /* ---------- Contact form (Netlify Forms) ---------- */
  var form = $('form.form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      form.classList.remove('is-error');
      var body = new URLSearchParams(new FormData(form)).toString();
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body })
        .then(function (r) { if (!r.ok) throw new Error(r.status); form.classList.add('is-sent'); addXP(500); toast('Form sent', 'Quest complete. Expect a reply within one working day.'); })
        .catch(function () { form.classList.add('is-error'); });
    });
  }
})();
