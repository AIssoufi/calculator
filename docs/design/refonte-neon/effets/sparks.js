/* Étincelle : moteur de particules de référence (canvas, fusion additive).
   Couleurs, durées et quantités viennent des variables CSS des jetons (tokens.css),
   lues une fois au démarrage : une seule source pour le CSS et le script.
   Les vitesses, tailles et frottements restent des constantes du moteur : ce sont des
   réglages de rendu, pas des choix de design.
   API : burst, ring, lineClear(rect, { vertical }), dissolve, shards, trail, wave, ambient([n]),
   setIntensity(0 | 0.4 | 1), destroy(). */
function Sparks(canvas, opts) {
  opts = opts || {};
  var ctx = canvas.getContext('2d');
  var parts = [], dust = [], waves = [], sweeps = [];
  var self = this, running = false, raf = 0, dead = false;
  var cs = getComputedStyle(document.documentElement);
  function v(name, fb) { var x = cs.getPropertyValue('--' + name).trim(); return x || fb; }
  function num(name, fb) { var x = parseFloat(v(name, '')); return isNaN(x) ? fb : x; }
  var MAX = opts.max || num('particle-max-live', 900);
  var dpr = Math.min(window.devicePixelRatio || 1, num('particle-max-dpr', 2));
  var C = { cyan: v('neon-cyan', '#2ef2ff'), magenta: v('neon-magenta', '#ff5ad4'), amber: v('neon-amber', '#ffc83d'), ink: v('ink', '#eef1ff'), red: v('neon-red', '#ff4d5e'), lime: v('neon-lime', '#9dff4a') };
  self.colors = C;
  self.life = { digit: num('life-digit', 520), fn: num('life-function', 420), op: num('life-operator', 700), eq: num('life-equals', 1100), dissolve: num('life-dissolve', 1200), shards: num('life-shards', 900), trail: num('life-trail', 500) };
  var CLEAR_MAX = num('particle-clear-max', 420), STEP = num('sample-step', 3), ARC = num('trail-arc', 60), DELAY_DISSOLVE = num('delay-dissolve', 220), DELAY_TRAIL = num('delay-trail', 260);
  self.count = { digit: num('particle-digit', 14), fn: num('particle-function', 10), op: num('particle-operator', 26), eq: num('particle-equals', 120), error: num('particle-error', 44), trail: num('particle-trail', 28) };
  var WAVE_R = num('wave-radius', 600), WAVE_T = num('dur-wave', 900), SWEEP_T = num('dur-sweep', 320);
  var dustCount = 0;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var userSet = opts.intensity != null;
  self.intensity = userSet ? opts.intensity : 1;
  if (!userSet && mq && mq.matches && opts.respectReducedMotion !== false) self.intensity = 0;
  function onMotion() { if (!userSet && opts.respectReducedMotion !== false) self.setIntensity(mq.matches ? 0 : 1, true); }
  if (mq && mq.addEventListener) mq.addEventListener('change', onMotion);

  function resize() {
    var r = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, r.width * dpr); canvas.height = Math.max(1, r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    self.w = r.width; self.h = r.height;
  }
  resize();
  var ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(canvas); else window.addEventListener('resize', resize);

  function add(p) { if (parts.length >= MAX) parts.shift(); parts.push(p); }
  function n(c) { return Math.round(c * self.intensity); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  /* Sans argument : particle-ambient, ou particle-ambient-mobile sous bp-compact. */
  self.ambient = function (count) {
    if (count == null) count = self.w < num('bp-compact', 600) ? num('particle-ambient-mobile', 60) : num('particle-ambient', 140);
    dustCount = count; dust = [];
    if (!self.intensity) return;
    for (var i = 0; i < count; i++) dust.push({ x: Math.random() * self.w, y: Math.random() * self.h, vx: (Math.random() - .5) * .15, vy: (Math.random() - .5) * .15 - .05, r: Math.random() * 1.4 + .3, a: Math.random() * .5 + .15, c: pick([C.cyan, C.magenta, C.ink, C.ink, C.amber]) });
    kick();
  };
  self.wave = function (x, y, color) { if (!self.intensity) return; waves.push({ x: x, y: y, r: 0, life: WAVE_T, t: 0, c: color || C.cyan }); kick(); };

  self.burst = function (x, y, o) {
    o = o || {}; if (!self.intensity) return; var count = n(o.count || self.count.digit), cols = o.colors || [C.cyan];
    for (var i = 0; i < count; i++) {
      var ang = o.cone ? (-Math.PI / 2 + (Math.random() - .5) * o.cone) : Math.random() * Math.PI * 2;
      var sp = (o.speed || 3) * (.35 + Math.random() * .9);
      add({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: o.gravity || 0, life: (o.life || self.life.digit) * (.6 + Math.random() * .5), t: 0, r: (o.size || 1.8) * (.6 + Math.random() * .8), c: pick(cols), drag: o.drag || .94, streak: o.streak });
    }
    kick();
  };
  self.ring = function (x, y, o) {
    o = o || {}; if (!self.intensity) return; var count = n(o.count || self.count.op), cols = o.colors || [C.magenta];
    for (var i = 0; i < count; i++) {
      var ang = (i / count) * Math.PI * 2, sp = (o.speed || 4);
      add({ x: x + Math.cos(ang) * 6, y: y + Math.sin(ang) * 6, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 0, life: o.life || self.life.op, t: 0, r: 2, c: pick(cols), drag: .93, streak: true });
    }
    kick();
  };
  self.lineClear = function (rect, o) {
    o = o || {};
    if (!self.intensity) return;
    sweeps.push({ x: rect.x, y: rect.y, w: rect.w, h: rect.h, vertical: !!o.vertical, t: 0, life: o.sweep || SWEEP_T, done: false, count: o.count || self.count.eq, cols: o.colors || [C.amber, C.amber, C.cyan, C.magenta, C.ink] });
    kick();
  };
  self.dissolve = function (rect, text, font, color) {
    if (self.intensity < .9) return;
    var off = document.createElement('canvas'); off.width = Math.ceil(rect.w); off.height = Math.ceil(rect.h);
    var o = off.getContext('2d'); o.font = font; o.fillStyle = '#fff'; o.textAlign = 'right'; o.textBaseline = 'alphabetic';
    o.fillText(text, off.width, off.height * .82);
    var d = o.getImageData(0, 0, off.width, off.height).data, pts = [];
    for (var y = 0; y < off.height; y += STEP) for (var x = 0; x < off.width; x += STEP) if (d[(y * off.width + x) * 4 + 3] > 128) pts.push([x, y]);
    var step = Math.max(1, Math.ceil(pts.length / CLEAR_MAX));
    for (var i = 0; i < pts.length; i += step) add({ x: rect.x + pts[i][0], y: rect.y + pts[i][1], vx: (Math.random() - .5) * .8, vy: -Math.random() * .6, g: .06, life: self.life.dissolve * (.6 + Math.random() * .4), t: 0, r: 1.3, c: color || C.ink, drag: .985, delay: (pts[i][0] / off.width) * DELAY_DISSOLVE });
    kick();
  };
  self.shards = function (x, y) { self.burst(x, y, { count: self.count.error, colors: [C.red, C.red, C.ink], speed: 4.5, gravity: .14, life: self.life.shards, size: 2.2, streak: true }); };
  self.trail = function (x1, y1, x2, y2, color) {
    if (!self.intensity) return;
    var steps = n(self.count.trail);
    for (var i = 0; i < steps; i++) { var k = i / steps; add({ x: x1 + (x2 - x1) * k, y: y1 + (y2 - y1) * k - Math.sin(k * Math.PI) * ARC, vx: 0, vy: 0, g: 0, life: self.life.trail, t: 0, delay: k * DELAY_TRAIL, r: 2.2 - k, c: color || C.amber, drag: 1 }); }
    kick();
  };

  function dot(x, y, r, c, a) {
    ctx.globalAlpha = a * .22; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r * 4, 0, 6.283); ctx.fill();
    ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  }
  var last = 0;
  function frame(now) {
    var dt = Math.min(32, now - (last || now)); last = now; var f = dt / 16.67;
    ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, self.w, self.h);
    ctx.globalCompositeOperation = 'lighter';
    for (var w = waves.length - 1; w >= 0; w--) {
      var wv = waves[w]; wv.t += dt; var k = wv.t / wv.life; wv.r = WAVE_R * (1 - Math.pow(1 - k, 3));
      ctx.globalAlpha = (1 - k) * .25; ctx.strokeStyle = wv.c; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(wv.x, wv.y, wv.r, 0, 6.283); ctx.stroke();
      if (k >= 1) waves.splice(w, 1);
    }
    for (var i = 0; i < dust.length; i++) {
      var p = dust[i];
      for (var j = 0; j < waves.length; j++) { var dx = p.x - waves[j].x, dy = p.y - waves[j].y, dd = Math.sqrt(dx * dx + dy * dy) || 1; if (Math.abs(dd - waves[j].r) < 40) { p.vx += dx / dd * .5; p.vy += dy / dd * .5; } }
      p.vx *= .97; p.vy *= .97; p.vx += (Math.random() - .5) * .01; p.vy += (Math.random() - .5) * .01 - .001;
      p.x += p.vx * f + .05; p.y += p.vy * f;
      if (p.x < -10) p.x = self.w + 10; if (p.x > self.w + 10) p.x = -10; if (p.y < -10) p.y = self.h + 10; if (p.y > self.h + 10) p.y = -10;
      dot(p.x, p.y, p.r, p.c, p.a);
    }
    for (var s = sweeps.length - 1; s >= 0; s--) {
      var sw = sweeps[s]; sw.t += dt; var q = Math.min(1, sw.t / sw.life);
      ctx.globalAlpha = 1 - q * .6; ctx.fillStyle = C.amber;
      var grow = Math.min(1, q * 1.6), cnt, m, ang, sp;
      if (!sw.vertical) {
        var yy = sw.y + sw.h * .5, x0 = sw.x, x1 = sw.x + sw.w * grow;
        ctx.fillRect(x0, yy - 1.5, x1 - x0, 3);
        ctx.globalAlpha = (1 - q) * .35; ctx.fillRect(x0, yy - 14, x1 - x0, 28);
      } else {
        /* Paysage : la jonction écran/clavier est verticale, balayée de haut en bas ; les particules partent vers le clavier, à droite. */
        var xx = sw.x + sw.w * .5, y0 = sw.y, y1 = sw.y + sw.h * grow;
        ctx.fillRect(xx - 1.5, y0, 3, y1 - y0);
        ctx.globalAlpha = (1 - q) * .35; ctx.fillRect(xx - 14, y0, 28, y1 - y0);
      }
      if (q >= .55 && !sw.done) {
        sw.done = true; cnt = n(sw.count);
        for (m = 0; m < cnt; m++) {
          ang = Math.random() * 6.283; sp = 1 + Math.random() * 5;
          var base = { vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1.2, g: .03, life: self.life.eq * (.65 + Math.random() * .45), t: 0, r: 1.2 + Math.random() * 1.8, c: sw.cols[(Math.random() * sw.cols.length) | 0], drag: .955, streak: Math.random() < .4 };
          if (!sw.vertical) { base.x = sw.x + Math.random() * sw.w; base.y = sw.y + sw.h * .5 + (Math.random() - .5) * 10; }
          else { base.x = sw.x + sw.w * .5 + (Math.random() - .5) * 10; base.y = sw.y + Math.random() * sw.h; base.vx = Math.abs(base.vx); }
          add(base);
        }
      }
      if (q >= 1) sweeps.splice(s, 1);
    }
    for (var a = parts.length - 1; a >= 0; a--) {
      var pp = parts[a];
      if (pp.delay > 0) { pp.delay -= dt; continue; }
      pp.t += dt; var life = 1 - pp.t / pp.life;
      if (life <= 0) { parts.splice(a, 1); continue; }
      pp.vx *= Math.pow(pp.drag, f); pp.vy = pp.vy * Math.pow(pp.drag, f) + pp.g * f;
      pp.x += pp.vx * f; pp.y += pp.vy * f;
      if (pp.streak) { ctx.globalAlpha = life * .8; ctx.strokeStyle = pp.c; ctx.lineWidth = pp.r; ctx.beginPath(); ctx.moveTo(pp.x, pp.y); ctx.lineTo(pp.x - pp.vx * 3, pp.y - pp.vy * 3); ctx.stroke(); }
      dot(pp.x, pp.y, pp.r, pp.c, life);
    }
    ctx.globalAlpha = 1;
    if (!dead && (parts.length || waves.length || sweeps.length || dust.length) && !document.hidden) raf = requestAnimationFrame(frame);
    else running = false;
  }
  function kick() { if (!running && !dead) { running = true; last = 0; raf = requestAnimationFrame(frame); } }
  function onVis() { if (!document.hidden) kick(); }
  document.addEventListener('visibilitychange', onVis);

  /* Plein = 1, Doux = 0.4, Désactivés = 0 : à 0, plus de poussière ni de boucle. */
  self.setIntensity = function (k, fromSystem) {
    if (!fromSystem) userSet = true;
    self.intensity = k;
    if (!k) { parts = []; dust = []; waves = []; sweeps = []; ctx.clearRect(0, 0, self.w, self.h); }
    else if (dustCount && !dust.length) self.ambient(dustCount);
  };
  self.destroy = function () {
    dead = true; cancelAnimationFrame(raf); running = false;
    parts = []; dust = []; waves = []; sweeps = [];
    document.removeEventListener('visibilitychange', onVis);
    if (mq && mq.removeEventListener) mq.removeEventListener('change', onMotion);
    if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
    ctx.clearRect(0, 0, self.w, self.h);
  };
}
