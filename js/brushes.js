/* WonderBrush — brushes.js
 * Agent A deliverable: WB.brushes (stroke lifecycle) + WB.fx (particle system).
 * Plain script, no modules. Attaches to window.WB.
 * All coordinates are in CSS pixels (engine applies DPR transform on the ctx).
 * Cross-module references (WB.sound, WB.fx) only inside function bodies, guarded.
 */
(function (WB) {
  'use strict';

  // ------------------------------------------------------------------
  // small helpers
  // ------------------------------------------------------------------
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randInt(a, b) { return (a + Math.random() * (b - a + 1)) | 0; }
  // gaussian-ish spread (sum of uniforms), centered ~0, range ~[-1,1]
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function hexToRgb(hex) {
    if (typeof hex !== 'string') return { r: 60, g: 46, b: 57 };
    var h = hex.charAt(0) === '#' ? hex.slice(1) : hex;
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return { r: 60, g: 46, b: 57 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgba(hex, a) { var c = hexToRgb(hex); return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')'; }
  function hslCss(h, s, l, a) {
    return 'hsla(' + ((h % 360 + 360) % 360) + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')';
  }

  // ==================================================================
  // WB.fx — particle system
  // ==================================================================
  var MAX_PARTICLES = 600;

  // Particle: flat object, reused via a free-list pool to avoid GC churn.
  function makeParticle() {
    return {
      alive: false,
      kind: 'sparkle', // 'sparkle','confetti','pop','firework','bubble','rocket'
      x: 0, y: 0, vx: 0, vy: 0,
      ax: 0, ay: 0,
      life: 0, maxLife: 1,
      size: 4, size0: 4,
      rot: 0, vrot: 0,
      hue: 0, color: '#fff',
      grav: 0, drag: 1,
      // rocket-specific
      targetY: 0, exploded: false, burstColor: '#fff', trail: 0,
      // baked flag: firework rockets bake onto paint when exploding
      ctxRef: null, w: 0, h: 0
    };
  }

  var fx = {
    _pool: [],
    _live: [],
    _twinkleT: 0
  };

  // Pre-fill pool
  (function () {
    for (var i = 0; i < MAX_PARTICLES; i++) fx._pool.push(makeParticle());
  })();

  function spawn() {
    var p;
    if (fx._pool.length) {
      p = fx._pool.pop();
    } else if (fx._live.length) {
      // drop oldest
      p = fx._live.shift();
    } else {
      p = makeParticle();
    }
    p.alive = true;
    p.ax = 0; p.ay = 0; p.grav = 0; p.drag = 1;
    p.vrot = 0; p.rot = 0; p.exploded = false; p.trail = 0;
    p.ctxRef = null;
    fx._live.push(p);
    return p;
  }

  function recycle(p) {
    p.alive = false;
    p.ctxRef = null;
    if (fx._pool.length < MAX_PARTICLES) fx._pool.push(p);
  }

  fx.clearAll = function () {
    for (var i = 0; i < fx._live.length; i++) {
      fx._live[i].alive = false;
      if (fx._pool.length < MAX_PARTICLES) fx._pool.push(fx._live[i]);
    }
    fx._live.length = 0;
  };

  // Continuous emitters used by sparkle/bubbles brushes.
  fx.emitSparkle = function (x, y, color) {
    var p = spawn();
    p.kind = 'sparkle';
    p.x = x + gauss() * 6;
    p.y = y + gauss() * 6;
    p.vx = gauss() * 12;
    p.vy = gauss() * 12 - 8;
    p.grav = 0; p.drag = 0.94;
    p.life = 0; p.maxLife = rand(0.8, 1.8);
    p.size = p.size0 = rand(5, 11);
    p.rot = rand(0, Math.PI * 2);
    p.vrot = gauss() * 4;
    p.hue = rand(0, 360);
    p.color = (Math.random() < 0.5 && color) ? color : hslCss(p.hue, 90, 75, 1);
  };

  fx.emitBubble = function (x, y, color, r) {
    var p = spawn();
    p.kind = 'bubble';
    p.x = x;
    p.y = y;
    p.vx = gauss() * 8;
    p.vy = -rand(15, 40);
    p.grav = 0; p.drag = 0.97;
    p.life = 0; p.maxLife = rand(0.5, 1.1);
    p.size = p.size0 = r;
    p.color = color || '#8ecbff';
  };

  // Firework rocket — streaks up from tap point, explodes at target.
  // Tuned snappy for kids: ~0.6–0.9s tap-to-boom (targetY check dominates).
  fx.launchRocket = function (x, y, color, ctx, w, h) {
    var p = spawn();
    p.kind = 'rocket';
    p.x = x;
    p.y = y;
    p.vx = gauss() * 12;
    p.grav = 380;
    p.drag = 1;
    p.life = 0; p.maxLife = 1.6;
    p.size = p.size0 = 5;
    p.exploded = false;
    // explode at targetY, and solve launch speed for an exact snappy
    // flight time T of 0.6–0.9s: R = v0*T - g*T^2/2  =>  v0 = R/T + g*T/2
    p.targetY = Math.max(h * 0.12, y - rand(h * 0.25, h * 0.4));
    var R = Math.max(40, y - p.targetY);
    var T = rand(0.6, 0.9);
    p.vy = -(R / T + p.grav * T * 0.5);
    p.burstColor = color || hslCss(rand(0, 360), 90, 60, 1);
    p.color = p.burstColor;
    p.ctxRef = ctx; p.w = w; p.h = h;
    p.trail = 0;
    if (typeof WB !== 'undefined' && WB.sound && typeof WB.sound.play === 'function') {
      WB.sound.play('firework');
    }
  };

  function explodeRocket(p) {
    p.exploded = true;
    var n = randInt(40, 80);
    var baseHue = rand(0, 360);
    for (var i = 0; i < n; i++) {
      var q = spawn();
      q.kind = 'firework';
      q.x = p.x; q.y = p.y;
      var ang = rand(0, Math.PI * 2);
      var spd = rand(60, 260);
      q.vx = Math.cos(ang) * spd;
      q.vy = Math.sin(ang) * spd;
      q.grav = 220; q.drag = 0.9;
      q.life = 0; q.maxLife = rand(0.7, 1.5);
      q.size = q.size0 = rand(2, 5);
      q.color = Math.random() < 0.6 ? p.burstColor : hslCss(baseHue + rand(-40, 40), 95, 65, 1);
    }
    // Bake a soft radial burst onto the paint layer so saved art keeps fireworks.
    if (p.ctxRef) bakeFireworkBurst(p.ctxRef, p.x, p.y, p.burstColor);
  }

  function bakeFireworkBurst(ctx, x, y, color) {
    ctx.save();
    // soft glow core
    var g = ctx.createRadialGradient(x, y, 0, x, y, 34);
    g.addColorStop(0, rgba(color, 0.55));
    g.addColorStop(0.4, rgba(color, 0.25));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.fill();
    // radial rays of dots
    var rays = 18;
    for (var i = 0; i < rays; i++) {
      var a = (i / rays) * Math.PI * 2 + rand(-0.1, 0.1);
      var len = rand(18, 40);
      var steps = 4;
      for (var s = 1; s <= steps; s++) {
        var t = s / steps;
        var px = x + Math.cos(a) * len * t;
        var py = y + Math.sin(a) * len * t;
        ctx.globalAlpha = 0.7 * (1 - t) + 0.15;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, (1 - t) * 2.6 + 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // Generic burst used by engine (stamps) and celebrate.
  fx.burst = function (x, y, opts) {
    opts = opts || {};
    var kind = opts.kind || 'pop';
    var color = opts.color || null;
    var count = opts.count || 16;
    for (var i = 0; i < count; i++) {
      var p = spawn();
      var ang = rand(0, Math.PI * 2);
      if (kind === 'confetti') {
        p.kind = 'confetti';
        p.x = x; p.y = y;
        p.vx = Math.cos(ang) * rand(40, 220);
        p.vy = Math.sin(ang) * rand(40, 200) - rand(40, 160);
        p.grav = 320; p.drag = 0.98;
        p.life = 0; p.maxLife = rand(1.0, 2.2);
        p.size = p.size0 = rand(6, 12);
        p.rot = rand(0, Math.PI * 2); p.vrot = gauss() * 8;
        p.color = color || hslCss(rand(0, 360), 90, 62, 1);
      } else if (kind === 'firework') {
        p.kind = 'firework';
        p.x = x; p.y = y;
        var spd = rand(60, 240);
        p.vx = Math.cos(ang) * spd; p.vy = Math.sin(ang) * spd;
        p.grav = 200; p.drag = 0.9;
        p.life = 0; p.maxLife = rand(0.7, 1.4);
        p.size = p.size0 = rand(2, 5);
        p.color = color || hslCss(rand(0, 360), 95, 65, 1);
      } else if (kind === 'sparkle') {
        p.kind = 'sparkle';
        p.x = x + gauss() * 8; p.y = y + gauss() * 8;
        p.vx = Math.cos(ang) * rand(20, 90);
        p.vy = Math.sin(ang) * rand(20, 90);
        p.grav = 0; p.drag = 0.92;
        p.life = 0; p.maxLife = rand(0.7, 1.6);
        p.size = p.size0 = rand(6, 12);
        p.rot = rand(0, Math.PI * 2); p.vrot = gauss() * 5;
        p.hue = rand(0, 360);
        p.color = color || hslCss(p.hue, 92, 72, 1);
      } else { // 'pop'
        p.kind = 'pop';
        p.x = x; p.y = y;
        p.vx = Math.cos(ang) * rand(30, 150);
        p.vy = Math.sin(ang) * rand(30, 150);
        p.grav = 60; p.drag = 0.9;
        p.life = 0; p.maxLife = rand(0.4, 0.9);
        p.size = p.size0 = rand(4, 9);
        p.color = color || hslCss(rand(0, 360), 90, 65, 1);
      }
    }
  };

  fx.update = function (dt) {
    // clamp dt so tab-switch or lag doesn't teleport particles
    if (dt > 0.05) dt = 0.05;
    var live = fx._live;
    for (var i = live.length - 1; i >= 0; i--) {
      var p = live[i];
      p.life += dt;

      if (p.kind === 'rocket') {
        p.vy += p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        // explode when apex reached (vy>=0) or passed target height
        if (!p.exploded && (p.vy >= -20 || p.y <= p.targetY)) {
          explodeRocket(p);
          live.splice(i, 1);
          recycle(p);
          continue;
        }
        if (p.life >= p.maxLife) { live.splice(i, 1); recycle(p); }
        continue;
      }

      if (p.grav) p.vy += p.grav * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      if (p.life >= p.maxLife) {
        live.splice(i, 1);
        recycle(p);
      }
    }
  };

  function drawStar(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (var i = 0; i < 5; i++) {
      var a = rot + i * (Math.PI * 2 / 5) - Math.PI / 2;
      var ax = x + Math.cos(a) * r;
      var ay = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(ax, ay); else ctx.lineTo(ax, ay);
      var a2 = a + Math.PI / 5;
      ctx.lineTo(x + Math.cos(a2) * r * 0.42, y + Math.sin(a2) * r * 0.42);
    }
    ctx.closePath();
  }

  fx.render = function (ctx) {
    var live = fx._live;
    ctx.save();
    for (var i = 0; i < live.length; i++) {
      var p = live[i];
      var t = p.life / p.maxLife;
      if (t > 1) t = 1;

      if (p.kind === 'sparkle') {
        var scl = (t < 0.3) ? (t / 0.3) : (1 - (t - 0.3) / 0.7);
        var a = (1 - t);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        drawStar(ctx, p.x, p.y, p.size * (0.6 + scl * 0.8), p.rot);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (p.kind === 'bubble') {
        var a2 = (1 - t) * 0.8;
        ctx.globalAlpha = a2;
        ctx.fillStyle = rgba('#ffffff', 0.12);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = a2 * 0.9;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.32, p.y - p.size * 0.32, p.size * 0.18, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'confetti') {
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        var s = p.size;
        ctx.fillRect(-s / 2, -s / 4, s, s / 2);
        ctx.restore();
      } else if (p.kind === 'firework') {
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - t * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (p.kind === 'rocket') {
        // highly visible streak: colored halo + white-hot core + dense trail
        // wide soft colored halo so it reads on ANY background
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = p.burstColor;
        ctx.shadowColor = p.burstColor;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fill();
        // white-hot core
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        // dense sparkling trail streaking behind the head
        for (var s2 = 1; s2 <= 10; s2++) {
          var tf = 1 - s2 / 11;
          var tx = p.x - p.vx * 0.01 * s2 + rand(-2.5, 2.5);
          var ty = p.y - p.vy * 0.01 * s2 + rand(-2.5, 2.5);
          ctx.globalAlpha = tf * 0.9;
          ctx.fillStyle = (s2 % 2 === 0) ? '#ffffff' : p.burstColor;
          ctx.beginPath();
          ctx.arc(tx, ty, 3.2 * tf + 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      } else { // pop
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - t * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.restore();
  };

  WB.fx = fx;

  // ==================================================================
  // WB.brushes — stroke lifecycle keyed by strokeId
  // ==================================================================
  var brushes = {};

  brushes.list = [
    { id: 'marker',   emoji: '🖊️', name: 'Marker',   usesColor: true },
    { id: 'rainbow',  emoji: '🌈', name: 'Rainbow',  usesColor: false },
    { id: 'sparkle',  emoji: '✨', name: 'Sparkle',  usesColor: true },
    { id: 'neon',     emoji: '💡', name: 'Neon',     usesColor: true },
    { id: 'bubbles',  emoji: '🫧', name: 'Bubbles',  usesColor: true },
    { id: 'galaxy',   emoji: '🌌', name: 'Galaxy',   usesColor: false },
    { id: 'crayon',   emoji: '🖍️', name: 'Crayon',   usesColor: true },
    { id: 'splatter', emoji: '🎨', name: 'Splatter', usesColor: true },
    { id: 'firework', emoji: '🎆', name: 'Firework', usesColor: true },
    { id: 'eraser',   emoji: '🧼', name: 'Eraser',   usesColor: false }
  ];

  // Active stroke states keyed by strokeId.
  var strokes = {};

  function sound(name) {
    if (typeof WB !== 'undefined' && WB.sound && typeof WB.sound.play === 'function') WB.sound.play(name);
  }

  // ==================================================================
  // strokeStart
  // ==================================================================
  brushes.strokeStart = function (strokeId, brushId, x, y, opts) {
    opts = opts || {};
    var st = {
      brush: brushId,
      // lx,ly = current pen position (last midpoint drawn to)
      lx: x, ly: y,
      // px,py = last raw input point (quadratic control anchor)
      px: x, py: y,
      arc: 0,
      color: opts.color || '#3A2E39',
      size: opts.size || 14,
      hue: Math.random() * 360,
      lastFirework: 0
    };
    strokes[strokeId] = st;
    var ctx = opts.ctx;

    if (brushId === 'firework') {
      // Launch immediately on pointerdown from tap point.
      if (ctx) {
        WB.fx.launchRocket(x, y, st.color, ctx, opts.w || 0, opts.h || 0);
        st.lastFirework = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      }
      return;
    }

    // For non-firework brushes, lay down a starting dab so a single tap marks.
    if (ctx) drawDab(st, ctx, x, y, opts);
  };

  // ==================================================================
  // strokePoint
  // ==================================================================
  brushes.strokePoint = function (strokeId, x, y, opts) {
    var st = strokes[strokeId];
    if (!st) return;
    opts = opts || {};
    if (opts.color) st.color = opts.color;
    if (opts.size) st.size = opts.size;
    var ctx = opts.ctx;
    if (!ctx) { st.lx = x; st.ly = y; return; }

    if (st.brush === 'firework') {
      var now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      if (now - st.lastFirework >= 250) {
        WB.fx.launchRocket(x, y, st.color, ctx, opts.w || 0, opts.h || 0);
        st.lastFirework = now;
      }
      st.px = x; st.py = y; st.lx = x; st.ly = y;
      return;
    }

    // Quadratic midpoint smoothing: draw from current pen position (last
    // midpoint) to the midpoint of the previous and current raw points,
    // using the previous raw point as the curve control. Gap-free & smooth.
    var mx = (st.px + x) * 0.5;
    var my = (st.py + y) * 0.5;
    strokeTo(st, ctx, mx, my, st.px, st.py);
    st.px = x; st.py = y;
  };

  // ==================================================================
  // strokeEnd
  // ==================================================================
  brushes.strokeEnd = function (strokeId, opts) {
    var st = strokes[strokeId];
    if (!st) return;
    // finish trailing bit: draw straight from pen to the final raw point.
    var ctx = opts && opts.ctx;
    if (ctx && st.brush !== 'firework') {
      strokeTo(st, ctx, st.px, st.py, st.lx, st.ly);
    }
    delete strokes[strokeId];
  };

  // ------------------------------------------------------------------
  // core drawing dispatch
  // Draws from the current pen position (st.lx,st.ly) to (x,y). For
  // line-based brushes (cx,cy) is a quadratic control point (defaults to
  // straight if omitted). Updates the pen to (x,y) at the end.
  // ------------------------------------------------------------------
  function strokeTo(st, ctx, x, y, cx, cy) {
    var hasCtrl = (cx != null && cy != null);
    if (!hasCtrl) { cx = st.lx; cy = st.ly; }
    st.arc += dist(st.lx, st.ly, x, y);
    var b = st.brush;
    if (b === 'marker') paintLine(st, ctx, x, y, cx, cy, hasCtrl, st.color, st.size, false, 0);
    else if (b === 'rainbow') paintRainbow(st, ctx, x, y, cx, cy, hasCtrl);
    else if (b === 'neon') paintNeon(st, ctx, x, y, cx, cy, hasCtrl);
    else if (b === 'galaxy') paintGalaxy(st, ctx, x, y, cx, cy, hasCtrl);
    else if (b === 'eraser') paintEraser(st, ctx, x, y, cx, cy, hasCtrl);
    else if (b === 'sparkle') paintSparkle(st, ctx, x, y, cx, cy, hasCtrl);
    else if (b === 'bubbles') paintBubbles(st, ctx, x, y);
    else if (b === 'crayon') paintCrayon(st, ctx, x, y, cx, cy, hasCtrl);
    else if (b === 'splatter') paintSplatter(st, ctx, x, y);
    else paintLine(st, ctx, x, y, cx, cy, hasCtrl, st.color, st.size, false, 0);
    st.lx = x; st.ly = y;
  }

  // shared smooth line path (quadratic when control provided)
  function pathTo(ctx, st, x, y, cx, cy, hasCtrl) {
    ctx.beginPath();
    ctx.moveTo(st.lx, st.ly);
    if (hasCtrl) ctx.quadraticCurveTo(cx, cy, x, y);
    else ctx.lineTo(x, y);
  }

  // starting dab for tap marks
  function drawDab(st, ctx, x, y, opts) {
    var b = st.brush;
    var r = st.size / 2;
    ctx.save();
    if (b === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    } else if (b === 'neon') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = st.color; ctx.shadowColor = st.color; ctx.shadowBlur = r * 2;
      ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); ctx.fill();
    } else if (b === 'rainbow') {
      ctx.fillStyle = hslCss(st.hue, 90, 55, 1);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    } else if (b === 'galaxy') {
      ctx.fillStyle = '#6a3fb5';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    } else if (b === 'sparkle' || b === 'bubbles' || b === 'splatter' || b === 'crayon') {
      ctx.fillStyle = st.color;
      ctx.beginPath(); ctx.arc(x, y, r * 0.7, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = st.color;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ---- marker / generic smooth line --------------------------------
  function paintLine(st, ctx, x, y, cx, cy, hasCtrl) {
    ctx.save();
    ctx.strokeStyle = st.color;
    ctx.lineWidth = st.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    pathTo(ctx, st, x, y, cx, cy, hasCtrl);
    ctx.stroke();
    ctx.restore();
  }

  // ---- rainbow ------------------------------------------------------
  function paintRainbow(st, ctx, x, y, cx, cy, hasCtrl) {
    var d = dist(st.lx, st.ly, x, y);
    st.hue += d * 1.6; // hue cycles along arc length
    ctx.save();
    ctx.shadowColor = hslCss(st.hue, 95, 60, 0.9);
    ctx.shadowBlur = st.size * 0.6;
    ctx.strokeStyle = hslCss(st.hue, 95, 58, 1);
    // Very slow, very subtle taper: keeps the per-segment width delta
    // well under a pixel so no round cap ever bulges past its neighbor
    // (the old faster/deeper taper made scalloped bead edges at size L).
    ctx.lineWidth = st.size * (0.93 + Math.sin(st.arc * 0.02) * 0.07);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    pathTo(ctx, st, x, y, cx, cy, hasCtrl);
    ctx.stroke();
    ctx.restore();
  }

  // ---- sparkle ------------------------------------------------------
  function paintSparkle(st, ctx, x, y, cx, cy, hasCtrl) {
    // soft color line
    ctx.save();
    ctx.strokeStyle = rgba(st.color, 0.55);
    ctx.lineWidth = st.size * 0.7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = st.color;
    ctx.shadowBlur = st.size * 0.5;
    pathTo(ctx, st, x, y, cx, cy, hasCtrl);
    ctx.stroke();
    ctx.restore();

    // continuously emit twinkling star particles on fx layer
    var d = dist(st.lx, st.ly, x, y);
    var n = 1 + (d / 12) | 0;
    for (var i = 0; i < n; i++) {
      if (WB.fx) WB.fx.emitSparkle(x, y, st.color);
    }
    // occasionally bake a tiny star onto paint so art keeps sparkle
    if (Math.random() < 0.18) {
      var sx = x + gauss() * st.size;
      var sy = y + gauss() * st.size;
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = Math.random() < 0.5 ? '#ffffff' : hslCss(rand(0, 360), 90, 75, 1);
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 4;
      drawStar(ctx, sx, sy, rand(2.5, 5), rand(0, Math.PI * 2));
      ctx.fill();
      ctx.restore();
    }
  }

  // ---- neon ---------------------------------------------------------
  function paintNeon(st, ctx, x, y, cx, cy, hasCtrl) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // wide low-alpha halo pass
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(st.color, 0.18);
    ctx.lineWidth = st.size * 2.2;
    pathTo(ctx, st, x, y, cx, cy, hasCtrl); ctx.stroke();
    // shadowBlur glow pass
    ctx.strokeStyle = st.color;
    ctx.shadowColor = st.color;
    ctx.shadowBlur = st.size * 1.6;
    ctx.lineWidth = st.size * 0.9;
    pathTo(ctx, st, x, y, cx, cy, hasCtrl); ctx.stroke();
    // bright white-ish core
    ctx.shadowBlur = st.size * 0.4;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = Math.max(1.5, st.size * 0.32);
    pathTo(ctx, st, x, y, cx, cy, hasCtrl); ctx.stroke();
    ctx.restore();
  }

  // ---- bubbles ------------------------------------------------------
  function paintBubbles(st, ctx, x, y) {
    var d = dist(st.lx, st.ly, x, y);
    st._bt = (st._bt || 0) + d;
    var spacing = st.size * 0.8;
    while (st._bt >= spacing) {
      st._bt -= spacing;
      var r = st.size * rand(0.35, 0.8);
      var bx = x + gauss() * st.size * 0.4;
      var by = y + gauss() * st.size * 0.4;
      // fx-layer bubble drifts up then settles; also bake a soft bubble on paint
      if (WB.fx) WB.fx.emitBubble(bx, by, st.color, r);
      bakeBubble(ctx, bx, by, r, st.color);
    }
  }

  function bakeBubble(ctx, x, y, r, color) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    // specular dot
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x - r * 0.33, y - r * 0.33, r * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ---- galaxy -------------------------------------------------------
  // Gradient band palette: deep violet -> blue -> cyan, sampled by arc
  // length so the color flows continuously along the whole stroke
  // (a per-segment gradient made visible "caterpillar" dabs).
  var GALAXY_STOPS = [
    { r: 42, g: 13, b: 84 },    // #2a0d54 deep violet
    { r: 77, g: 59, b: 255 },   // #4d3bff blue
    { r: 63, g: 208, b: 255 }   // #3fd0ff cyan
  ];
  function galaxyColor(arc) {
    // ping-pong 0..1..0 along arc so long strokes keep flowing
    var phase = (arc / 260) % 2;
    var t = phase < 1 ? phase : 2 - phase;
    var seg = t * (GALAXY_STOPS.length - 1);
    var i = Math.min(GALAXY_STOPS.length - 2, seg | 0);
    var f = seg - i;
    var a = GALAXY_STOPS[i], b = GALAXY_STOPS[i + 1];
    return 'rgb(' + Math.round(a.r + (b.r - a.r) * f) + ',' +
                    Math.round(a.g + (b.g - a.g) * f) + ',' +
                    Math.round(a.b + (b.b - a.b) * f) + ')';
  }
  function paintGalaxy(st, ctx, x, y, cx, cy, hasCtrl) {
    ctx.save();
    var col = galaxyColor(st.arc);
    ctx.strokeStyle = col;
    ctx.lineWidth = st.size * 1.15;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = col;
    ctx.shadowBlur = st.size * 0.5;
    pathTo(ctx, st, x, y, cx, cy, hasCtrl); ctx.stroke();
    ctx.shadowBlur = 0;
    // baked white star speckles
    var d = dist(st.lx, st.ly, x, y);
    var n = 1 + (d / 8) | 0;
    for (var i = 0; i < n; i++) {
      if (Math.random() < 0.5) continue;
      var sx = x + gauss() * st.size * 0.6;
      var sy = y + gauss() * st.size * 0.6;
      ctx.globalAlpha = rand(0.5, 1);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, rand(0.5, 1.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- crayon -------------------------------------------------------
  function paintCrayon(st, ctx, x, y, cx, cy, hasCtrl) {
    // Pass jitters are fixed once per stroke so each pass draws one
    // continuous parallel curve; butt caps let translucent segments abut
    // exactly instead of overlapping (round-cap overlap at 0.4 alpha made
    // darker "bead" spots at every segment join).
    if (!st._cj) {
      st._cj = [];
      for (var q = 0; q < 3; q++) {
        st._cj.push([gauss() * st.size * 0.16, gauss() * st.size * 0.16]);
      }
    }
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    // multi-pass jittered strokes (continuous quadratic segments)
    var passes = 3;
    for (var p = 0; p < passes; p++) {
      var j = st._cj[p];
      ctx.strokeStyle = rgba(st.color, 0.4);
      ctx.lineWidth = st.size * (0.5 + p * 0.18);
      ctx.beginPath();
      ctx.moveTo(st.lx + j[0], st.ly + j[1]);
      if (hasCtrl) ctx.quadraticCurveTo(cx + j[0], cy + j[1], x + j[0], y + j[1]);
      else ctx.lineTo(x + j[0], y + j[1]);
      ctx.stroke();
    }
    // grain: random alpha dots for waxy texture
    var d = dist(st.lx, st.ly, x, y);
    var grains = 2 + (d / 3) | 0;
    var nx = (x - st.lx) / (d || 1), ny = (y - st.ly) / (d || 1);
    for (var g = 0; g < grains; g++) {
      var t = Math.random();
      var gx = st.lx + (x - st.lx) * t + (-ny) * gauss() * st.size * 0.5;
      var gy = st.ly + (y - st.ly) * t + (nx) * gauss() * st.size * 0.5;
      ctx.globalAlpha = rand(0.1, 0.4);
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(gx, gy, rand(0.5, 1.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- splatter -----------------------------------------------------
  function paintSplatter(st, ctx, x, y) {
    var d = dist(st.lx, st.ly, x, y);
    var n = 3 + (d / 4) | 0;
    ctx.save();
    for (var i = 0; i < n; i++) {
      var t = Math.random();
      var cx = st.lx + (x - st.lx) * t;
      var cy = st.ly + (y - st.ly) * t;
      var spread = st.size * 1.4;
      var px = cx + gauss() * spread;
      var py = cy + gauss() * spread;
      var r = Math.abs(gauss()) * st.size * 0.5 + st.size * 0.08;
      ctx.globalAlpha = rand(0.5, 1);
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- eraser -------------------------------------------------------
  function paintEraser(st, ctx, x, y, cx, cy, hasCtrl) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.lineWidth = st.size * 1.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    pathTo(ctx, st, x, y, cx, cy, hasCtrl);
    ctx.stroke();
    ctx.restore();
  }

  WB.brushes = brushes;

})(window.WB = window.WB || {});
