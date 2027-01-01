(function () {
  'use strict';

  /* ---------- mobile menu ---------- */
  var burger = document.getElementById('burger');
  var links = document.getElementById('navlinks');
  burger.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
  });
  links.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      links.classList.remove('open');
      burger.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---------- image/video fallbacks & coastal placeholders ---------- */
  function placeholder(el) {
    var path = (el.getAttribute('src') || '').split('#')[0];
    var box = document.createElement('div');
    box.className = 'placeholder ' + el.className.replace(/\b(tilt|sm|in)\b/g, '').trim();
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'Placeholder for ' + path);
    box.innerHTML = '<small>add your file</small><span>' + path + '</span>';
    el.replaceWith(box);
  }
  document.querySelectorAll('img').forEach(function (img) {
    function onFail() {
      var fb = img.dataset.fallback;
      if (fb && img.getAttribute('src') !== fb) { img.src = fb; return; }
      if (img.classList.contains('sticker') || img.classList.contains('accent-inline')) { img.style.display = 'none'; return; }
      placeholder(img);
    }
    img.addEventListener('error', onFail);
    if (img.complete && img.naturalWidth === 0) onFail();
  });
  document.querySelectorAll('video').forEach(function (v) {
    v.addEventListener('error', function () { placeholder(v); });
  });

  /* ---------- seamless Instagram-style carousels (.carousel) ---------- */
  document.querySelectorAll('.carousel').forEach(function (root) {
    var track = root.querySelector('.ig__track');
    var count = root.querySelector('.ig__count');
    var dotsBox = root.querySelector('.ig__dots');
    var prev = root.querySelector('.ig__arrow--prev');
    var next = root.querySelector('.ig__arrow--next');
    var total = track.children.length;
    var dots = [];
    for (var i = 0; i < total; i++) {
      (function (n) {
        var d = document.createElement('button');
        d.type = 'button';
        d.setAttribute('aria-label', 'Go to slide ' + (n + 1));
        d.addEventListener('click', function () { goTo(n); });
        dotsBox.appendChild(d); dots.push(d);
      })(i);
    }
    function current() { return Math.max(0, Math.min(total - 1, Math.round(track.scrollLeft / track.clientWidth))); }
    function goTo(n) { track.scrollTo({ left: n * track.clientWidth, behavior: 'smooth' }); }
    function update() {
      var c = current();
      count.textContent = (c + 1) + '/' + total;
      dots.forEach(function (d, i) { d.classList.toggle('on', i === c); });
      prev.disabled = c === 0; next.disabled = c === total - 1;
      Array.prototype.forEach.call(track.children, function (s, i) {
        var v = s.querySelector('video');
        if (!v) return;
        if (i === c) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.pause();
      });
    }
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    prev.addEventListener('click', function () { goTo(current() - 1); });
    next.addEventListener('click', function () { goTo(current() + 1); });
    track.tabIndex = 0;
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') goTo(current() + 1);
      if (e.key === 'ArrowLeft') goTo(current() - 1);
    });
    var down = false, startX = 0, startLeft = 0;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.target.tagName === 'VIDEO') return;
      down = true; startX = e.clientX; startLeft = track.scrollLeft;
      track.classList.add('drag');
    });
    window.addEventListener('pointermove', function (e) {
      if (down) track.scrollLeft = startLeft - (e.clientX - startX);
    });
    window.addEventListener('pointerup', function (e) {
      if (!down) return;
      down = false;
      var dx = e.clientX - startX, c = Math.round(startLeft / track.clientWidth);
      if (dx < -40) c++; else if (dx > 40) c--;
      track.classList.remove('drag');
      goTo(Math.max(0, Math.min(total - 1, c)));
    });
    update();
  });

  /* ---------- Instagram Stories viewer (3 stories in one phone) ---------- */
  (function () {
    var stage = document.getElementById('storyStage');
    if (!stage) return;
    var bars = document.querySelectorAll('#storyBars i');
    var total = bars.length, idx = 0;
    function show(n) {
      idx = Math.max(0, Math.min(total - 1, n));
      Array.prototype.forEach.call(stage.children, function (s, i) { s.classList.toggle('on', i === idx); });
      bars.forEach(function (b, i) { b.classList.toggle('done', i < idx); b.classList.toggle('now', i === idx); });
      document.getElementById('storyPrevA').disabled = idx === 0;
      document.getElementById('storyNextA').disabled = idx === total - 1;
    }
    function step(d) { show(idx + d); }
    ['storyPrev', 'storyPrevA'].forEach(function (id) { document.getElementById(id).addEventListener('click', function () { step(-1); }); });
    ['storyNext', 'storyNextA'].forEach(function (id) { document.getElementById(id).addEventListener('click', function () { step(1); }); });
    bars.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
    var sx = null, box = document.getElementById('stories');
    box.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
      sx = null;
    }, { passive: true });
    show(0);
  })();

  /* ---------- stop-motion entrances (once per element, threshold .15) ---------- */
  var items = document.querySelectorAll('.sm');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || reduce) {
    items.forEach(function (t) { t.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty('--d', (n++ * 120) + 'ms');
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    items.forEach(function (t) { io.observe(t); });
  }

  /* ---------- Carol × Karim scroll-walk mascots + fireworks finale ---------- */
  (function () {
    var karim = document.getElementById('karim');      // Karim: black hoodie, starts FAR LEFT, walks RIGHT
    var carol = document.getElementById('carol');      // Carol: green top, starts FAR RIGHT, walks LEFT
    var karimImg = document.getElementById('karimImg');
    var carolImg = document.getElementById('carolImg');
    var meet = document.getElementById('meet');
    var meetUi = document.getElementById('meetUi');
    var video = document.getElementById('meetVideo');
    var soundPill = document.getElementById('soundPill');
    var replayPill = document.getElementById('replayPill');
    var canvas = document.getElementById('fireworks');
    var glow = document.getElementById('glow');
    if (!karim || !carol || !video) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var SRC = {
      karim: { stand: 'Visuals/mascot_black_stand.png', walk: 'Visuals/mascot_black_walk.png' },
      carol: { stand: 'Visuals/mascot_green_stand.png', walk: 'Visuals/mascot_green_walk.png' }
    };
    var lastScroll = 0, walking = false, walkTimer = null;
    var triggered = false;   // finale is triggered ONCE per visit
    var inFinale = false;

    function progress() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    }

    function setWalking(on) {
      if (on === walking) return;
      walking = on;
      karimImg.src = on ? SRC.karim.walk : SRC.karim.stand;
      carolImg.src = on ? SRC.carol.walk : SRC.carol.stand;
      karim.classList.toggle('walking', on);
      carol.classList.toggle('walking', on);
    }
    function onScrollWalk() {
      lastScroll = Date.now();
      setWalking(true);
      if (!walkTimer) {
        walkTimer = setInterval(function () {
          if (Date.now() - lastScroll > 180) { setWalking(false); clearInterval(walkTimer); walkTimer = null; }
        }, 60);
      }
    }

    function layout() {
      var p = progress();
      if (p > 0.72 && video.preload !== 'auto') video.preload = 'auto';
      if (p >= 0.94) { enterFinale(); return; }
      leaveFinale();
      var vw = window.innerWidth;
      var w = karim.offsetWidth || 72;
      var start = vw * 0.02;
      var end = vw / 2 - w - 6;
      var t = p / 0.94;
      karim.style.left = (start + (end - start) * t) + 'px';
      carol.style.right = (start + (end - start) * t) + 'px';
    }

    /* ----- fireworks ----- */
    var ctx = canvas.getContext('2d');
    var parts = [], fxOn = false, raf = null, lastBurst = 0, lastT = 0;
    var COLORS = ['#2575D8', '#B8E0F6', '#FFD23F', '#FF6F61', '#FF4FA3', '#45E0A0', '#8E6BFF', '#FFFFFF'];
    function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
    window.addEventListener('resize', resize); resize();
    function burst() {
      var cx = canvas.width * (0.1 + Math.random() * 0.8);
      var cy = canvas.height * (0.12 + Math.random() * 0.4);
      var c1 = COLORS[(Math.random() * COLORS.length) | 0], c2 = COLORS[(Math.random() * COLORS.length) | 0];
      var n = 46;
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2, s = 1.5 + Math.random() * 4.2;
        parts.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, decay: 0.008 + Math.random() * 0.012, c: i % 2 ? c1 : c2, s: 3 + ((Math.random() * 3) | 0) });
      }
    }
    function frame(now) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (fxOn) {
        var t = video.currentTime || 0;
        // burst rate (per second) peaks around 5s, when Carol & Karim shake hands
        var rate = 0.8 + 6.5 * Math.exp(-Math.pow((t - 5) / 1.8, 2));
        if (now - lastBurst > 1000 / rate) { burst(); lastBurst = now; }
      }
      for (var i = parts.length - 1; i >= 0; i--) {
        var q = parts[i];
        q.x += q.vx; q.y += q.vy; q.vy += 0.06; q.vx *= 0.985; q.life -= q.decay;
        if (q.life <= 0) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, q.life);
        ctx.fillStyle = q.c;
        ctx.fillRect(Math.round(q.x / 3) * 3, Math.round(q.y / 3) * 3, q.s, q.s);   // chunky pixel sparks
      }
      ctx.globalAlpha = 1;
      if (fxOn || parts.length) raf = requestAnimationFrame(frame); else raf = null;
    }
    function startFX() {
      if (reduce) return;
      fxOn = true;
      canvas.classList.remove('fade'); canvas.classList.add('on');
      glow.classList.add('on');
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function stopFX(instant) {
      fxOn = false;
      glow.classList.remove('on');
      canvas.classList.add('fade');   // CSS fades it out smoothly
      if (instant) { parts.length = 0; canvas.classList.remove('on'); }
    }

    /* ----- finale video ----- */
    function playFromStart() {
      video.currentTime = 0;
      video.muted = false;   // keep the ORIGINAL 8-bit audio
      var pr = video.play();
      if (pr && pr.then) {
        pr.then(function () { startFX(); }).catch(function () {
          // autoplay with sound blocked: play visually and offer a tap-for-sound pill
          video.muted = true;
          var p2 = video.play(); if (p2 && p2.catch) p2.catch(function () {});
          soundPill.hidden = false;
          startFX();
        });
      } else startFX();
    }
    function enterFinale() {
      if (inFinale) return;
      inFinale = true;
      karim.style.display = 'none'; carol.style.display = 'none';
      meet.classList.add('show'); meetUi.classList.add('show');
      if (!triggered) {
        triggered = true;
        playFromStart();
      } else if (video.ended) {
        replayPill.hidden = false;
      } else {
        var pr = video.play(); if (pr && pr.catch) pr.catch(function () {});
        startFX();
      }
    }
    function leaveFinale() {
      if (!inFinale) return;
      inFinale = false;
      meet.classList.remove('show'); meetUi.classList.remove('show');
      video.pause();
      soundPill.hidden = true; replayPill.hidden = true;
      stopFX(true);
      karim.style.display = ''; carol.style.display = '';
    }
    video.addEventListener('ended', function () {
      soundPill.hidden = true;
      stopFX(false);
      replayPill.hidden = false;   // video stays frozen on its final happy frame
    });
    soundPill.addEventListener('click', function () {
      soundPill.hidden = true;
      playFromStart();
    });
    replayPill.addEventListener('click', function () {
      replayPill.hidden = true;
      playFromStart();
    });
    // first click/tap anywhere unlocks audio if the finale is already playing muted
    function unlock() {
      if (!video.paused && !video.ended && video.muted) { video.muted = false; soundPill.hidden = true; }
    }
    ['click', 'touchend', 'keydown'].forEach(function (ev) { window.addEventListener(ev, unlock, { once: false, passive: true }); });

    window.addEventListener('scroll', function () { onScrollWalk(); layout(); }, { passive: true });
    window.addEventListener('resize', layout);
    layout();
  })();

  document.getElementById('year').textContent = new Date().getFullYear();
})();
