// WonderBrush — js/stamps.js
// Owner: Agent C
// Emoji stamps + painted background scenes. Plain script, no modules.
// Attaches to window.WB. Never references other WB modules.

window.WB = window.WB || {};

(function () {
  'use strict';

  // ---------------------------------------------------------------------
  // Seeded PRNG (mulberry32) — deterministic per-scene "randomness" so a
  // resize/redraw produces pixel-identical scenes every time.
  // ---------------------------------------------------------------------
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------------------------------------------------------------------
  // Stamps
  // ---------------------------------------------------------------------
  var STAMP_LIST = [
    { id: 'star',      emoji: '⭐',  name: 'Star' },
    { id: 'heart',     emoji: '❤️',  name: 'Heart' },
    { id: 'rainbow',   emoji: '🌈',  name: 'Rainbow' },
    { id: 'butterfly', emoji: '🦋',  name: 'Butterfly' },
    { id: 'flower',    emoji: '🌸',  name: 'Flower' },
    { id: 'rocket',    emoji: '🚀',  name: 'Rocket' },
    { id: 'cat',       emoji: '🐱',  name: 'Cat' },
    { id: 'dino',      emoji: '🦖',  name: 'Dino' },
    { id: 'sun',       emoji: '☀️',  name: 'Sun' },
    { id: 'unicorn',   emoji: '🦄',  name: 'Unicorn' },
    { id: 'icecream',  emoji: '🍦',  name: 'Ice Cream' },
    { id: 'ball',      emoji: '⚽',  name: 'Ball' }
  ];

  var STAMP_BY_ID = {};
  for (var i = 0; i < STAMP_LIST.length; i++) {
    STAMP_BY_ID[STAMP_LIST[i].id] = STAMP_LIST[i];
  }

  function drawStamp(ctx, id, x, y, size, rotation) {
    var entry = STAMP_BY_ID[id] || STAMP_BY_ID.star;
    var s = size || 60;
    var rot = rotation || 0;

    ctx.save();
    try {
      ctx.translate(x, y);
      ctx.rotate(rot);

      ctx.shadowColor = 'rgba(58,46,57,0.35)';
      ctx.shadowBlur = s * 0.12;
      ctx.shadowOffsetX = s * 0.05;
      ctx.shadowOffsetY = s * 0.05;

      ctx.font = s + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Emoji glyphs typically render a bit smaller than the numeric font
      // size implies relative to their em box; nudge up slightly so the
      // visual glyph height fills `size` px.
      ctx.fillText(entry.emoji, 0, s * 0.04);
    } finally {
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------------
  // Backgrounds
  // ---------------------------------------------------------------------
  var BG_LIST = [
    { id: 'paper',      emoji: '📄', name: 'Paper' },
    { id: 'night',      emoji: '🌙', name: 'Night' },
    { id: 'meadow',     emoji: '🌄', name: 'Meadow' },
    { id: 'ocean',      emoji: '🌊', name: 'Ocean' },
    { id: 'space',      emoji: '🪐', name: 'Space' },
    { id: 'sunset',     emoji: '🌅', name: 'Sunset' },
    { id: 'chalkboard', emoji: '🖤', name: 'Chalkboard' }
  ];

  // Fixed per-scene seeds so each background's "randomness" is stable
  // across calls/resizes but different from its siblings.
  var SEEDS = {
    paper: 1001,
    night: 2002,
    meadow: 3003,
    ocean: 4004,
    space: 5005,
    sunset: 6006,
    chalkboard: 7007
  };

  function resetCtx(ctx) {
    ctx.shadowColor = 'rgba(0,0,0,0)';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---- paper ----------------------------------------------------------
  function drawPaper(ctx, w, h, rand) {
    ctx.save();
    resetCtx(ctx);

    ctx.fillStyle = '#FFFEF8';
    ctx.fillRect(0, 0, w, h);

    // extremely subtle scattered grain
    var dotCount = Math.round((w * h) / 1800);
    dotCount = Math.max(60, Math.min(dotCount, 900));
    for (var i = 0; i < dotCount; i++) {
      var x = rand() * w;
      var y = rand() * h;
      var r = 0.4 + rand() * 0.9;
      var shade = rand() < 0.5 ? 0 : 1; // warm fleck vs faint tan fleck
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      if (shade === 0) {
        ctx.fillStyle = 'rgba(58,46,57,' + (0.02 + rand() * 0.03) + ')';
      } else {
        ctx.fillStyle = 'rgba(200,170,120,' + (0.03 + rand() * 0.03) + ')';
      }
      ctx.fill();
    }

    ctx.restore();
    resetCtx(ctx);
  }

  // ---- night ------------------------------------------------------------
  function drawNight(ctx, w, h, rand) {
    ctx.save();
    resetCtx(ctx);

    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0B1033');
    sky.addColorStop(0.55, '#171A4A');
    sky.addColorStop(1, '#2B2560');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // moon glow halo
    var mx = w * 0.78, my = h * 0.22, mr = Math.min(w, h) * 0.11;
    var halo = ctx.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 4.5);
    halo.addColorStop(0, 'rgba(255,250,220,0.55)');
    halo.addColorStop(0.4, 'rgba(255,250,220,0.16)');
    halo.addColorStop(1, 'rgba(255,250,220,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 4.5, 0, Math.PI * 2);
    ctx.fill();

    // full glowing moon disc with gentle radial shading
    var moonGrad = ctx.createRadialGradient(
      mx - mr * 0.3, my - mr * 0.3, mr * 0.1,
      mx, my, mr
    );
    moonGrad.addColorStop(0, '#FFFDF0');
    moonGrad.addColorStop(0.7, '#FFF7DE');
    moonGrad.addColorStop(1, '#F0E0B4');
    ctx.beginPath();
    ctx.fillStyle = moonGrad;
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();

    // 3 subtle craters, clipped inside the disc so nothing spills onto sky
    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.clip();
    var craters = [
      [mx - mr * 0.30, my - mr * 0.12, mr * 0.20],
      [mx + mr * 0.28, my + mr * 0.32, mr * 0.14],
      [mx + mr * 0.18, my - mr * 0.45, mr * 0.10]
    ];
    for (var ci = 0; ci < craters.length; ci++) {
      var crx = craters[ci][0], cry = craters[ci][1], crr = craters[ci][2];
      ctx.beginPath();
      ctx.fillStyle = 'rgba(200,178,128,0.45)';
      ctx.arc(crx, cry, crr, 0, Math.PI * 2);
      ctx.fill();
      // soft inner highlight so craters read as gentle dimples
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,251,232,0.35)';
      ctx.arc(crx - crr * 0.2, cry - crr * 0.2, crr * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // stars: many small varied, plus a few bigger 4-point twinkles
    var starCount = 60 + Math.round(rand() * 40);
    for (var i = 0; i < starCount; i++) {
      var sx = rand() * w;
      var sy = rand() * h * 0.85;
      var r = 0.6 + rand() * 1.6;
      var a = 0.3 + rand() * 0.6;
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    var bigStars = 5 + Math.round(rand() * 3);
    for (var j = 0; j < bigStars; j++) {
      var bx = rand() * w;
      var by = rand() * h * 0.75;
      var blen = Math.min(w, h) * (0.012 + rand() * 0.012);
      drawTwinkleStar(ctx, bx, by, blen, 'rgba(255,255,255,0.9)');
    }

    ctx.restore();
    resetCtx(ctx);
  }

  function drawTwinkleStar(ctx, x, y, len, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, len * 0.12);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - len, y);
    ctx.lineTo(x + len, y);
    ctx.moveTo(x, y - len);
    ctx.lineTo(x, y + len);
    ctx.stroke();
    // small diagonal sparkle cross too, shorter
    ctx.lineWidth = Math.max(1, len * 0.08);
    ctx.beginPath();
    ctx.moveTo(x - len * 0.5, y - len * 0.5);
    ctx.lineTo(x + len * 0.5, y + len * 0.5);
    ctx.moveTo(x - len * 0.5, y + len * 0.5);
    ctx.lineTo(x + len * 0.5, y - len * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  // ---- meadow -------------------------------------------------------
  function drawMeadow(ctx, w, h, rand) {
    ctx.save();
    resetCtx(ctx);

    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#4D96FF');
    sky.addColorStop(0.6, '#9FD3F5');
    sky.addColorStop(1, '#E6F6FF');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // fluffy clouds (draw before hills so hills sit in front)
    var cloudCount = 4 + Math.round(rand() * 2);
    for (var c = 0; c < cloudCount; c++) {
      var cx = rand() * w;
      var cy = h * (0.12 + rand() * 0.28);
      var cs = Math.min(w, h) * (0.05 + rand() * 0.05);
      drawCloud(ctx, cx, cy, cs, rand);
    }

    // rolling hills — 3 layers, darker/further greens behind, lighter close
    var hillLayers = [
      { baseY: h * 0.62, amp: h * 0.05, color: '#BFE38A' },
      { baseY: h * 0.74, amp: h * 0.06, color: '#8FCB5C' },
      { baseY: h * 0.88, amp: h * 0.07, color: '#5FAE44' }
    ];
    for (var l = 0; l < hillLayers.length; l++) {
      drawHillLayer(ctx, w, h, hillLayers[l].baseY, hillLayers[l].amp, hillLayers[l].color, rand);
    }

    ctx.restore();
    resetCtx(ctx);
  }

  function drawCloud(ctx, x, y, s, rand) {
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = '#FFFFFF';
    var puffs = 4 + Math.floor(rand() * 2);
    for (var i = 0; i < puffs; i++) {
      var ox = (i - puffs / 2) * s * 0.55 + rand() * s * 0.1;
      var oy = Math.sin(i * 1.3) * s * 0.12;
      var r = s * (0.45 + rand() * 0.25);
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHillLayer(ctx, w, h, baseY, amp, color, rand) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, baseY);
    var segments = 5;
    var segW = w / segments;
    var prevX = 0, prevY = baseY;
    for (var i = 1; i <= segments; i++) {
      var x = i * segW;
      var y = baseY - amp * (0.4 + rand() * 0.6) * (i % 2 === 0 ? 1 : 0.5);
      var cpX = prevX + segW / 2;
      var cpY = baseY - amp * (0.6 + rand() * 0.8);
      ctx.quadraticCurveTo(cpX, cpY, x, y);
      prevX = x; prevY = y;
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ---- ocean ----------------------------------------------------------
  function drawOcean(ctx, w, h, rand) {
    ctx.save();
    resetCtx(ctx);

    var sea = ctx.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, '#1FA8A0');
    sea.addColorStop(0.5, '#136B9E');
    sea.addColorStop(1, '#093B66');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, w, h);

    // diagonal light rays from top
    ctx.save();
    ctx.globalAlpha = 1;
    var rayCount = 5;
    for (var i = 0; i < rayCount; i++) {
      var rx = (i / rayCount) * w + rand() * w * 0.1 - w * 0.05;
      var topWidth = w * (0.04 + rand() * 0.03);
      var bottomWidth = w * (0.14 + rand() * 0.06);
      var skew = w * 0.18 * (rand() - 0.3);
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + topWidth, 0);
      ctx.lineTo(rx + bottomWidth + skew, h);
      ctx.lineTo(rx + skew, h);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.05 + rand() * 0.04) + ')';
      ctx.fill();
    }
    ctx.restore();

    // sea floor band (subtle darker band at bottom)
    var floor = ctx.createLinearGradient(0, h * 0.88, 0, h);
    floor.addColorStop(0, 'rgba(4,20,36,0)');
    floor.addColorStop(1, 'rgba(4,20,36,0.55)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.88, w, h * 0.12);

    // rising bubbles, varied sizes, faint rim highlight
    var bubbleCount = 26 + Math.round(rand() * 14);
    for (var b = 0; b < bubbleCount; b++) {
      var bx = rand() * w;
      var by = rand() * h;
      var br = Math.min(w, h) * (0.006 + rand() * 0.02);
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.06 + rand() * 0.08) + ')';
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.15 + rand() * 0.15) + ')';
      ctx.lineWidth = Math.max(0.6, br * 0.18);
      ctx.arc(bx - br * 0.25, by - br * 0.25, br * 0.55, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
    resetCtx(ctx);
  }

  // ---- space ------------------------------------------------------------
  function drawSpace(ctx, w, h, rand) {
    ctx.save();
    resetCtx(ctx);

    ctx.fillStyle = '#05040D';
    ctx.fillRect(0, 0, w, h);

    // nebula wisps, additive blend for glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var nebulae = [
      { color: 'rgba(210,60,200,0.30)' },
      { color: 'rgba(60,200,220,0.24)' },
      { color: 'rgba(140,80,230,0.26)' }
    ];
    for (var n = 0; n < nebulae.length; n++) {
      var nx = rand() * w;
      var ny = rand() * h;
      var nr = Math.min(w, h) * (0.35 + rand() * 0.25);
      var grad = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
      grad.addColorStop(0, nebulae[n].color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(nx, ny, nr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // dense starfield, some colored
    var starColors = ['rgba(255,255,255,', 'rgba(255,230,240,', 'rgba(200,230,255,'];
    var starCount = 150;
    for (var i = 0; i < starCount; i++) {
      var sx = rand() * w;
      var sy = rand() * h;
      var r = 0.5 + rand() * 1.5;
      var a = 0.3 + rand() * 0.7;
      var col = starColors[Math.floor(rand() * starColors.length)];
      ctx.beginPath();
      ctx.fillStyle = col + a + ')';
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // ringed planet
    var px = w * 0.22, py = h * 0.72, pr = Math.min(w, h) * 0.09;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.35);
    // ring behind
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = '#D7B98E';
    ctx.lineWidth = pr * 0.16;
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 1.9, pr * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // planet body
    var pgrad = ctx.createRadialGradient(-pr * 0.3, -pr * 0.3, pr * 0.1, 0, 0, pr);
    pgrad.addColorStop(0, '#F3D9A6');
    pgrad.addColorStop(1, '#C98A4B');
    ctx.beginPath();
    ctx.fillStyle = pgrad;
    ctx.arc(0, 0, pr, 0, Math.PI * 2);
    ctx.fill();
    // ring front (over planet bottom half)
    ctx.save();
    ctx.beginPath();
    ctx.rect(-pr * 2, 0, pr * 4, pr * 2);
    ctx.clip();
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = '#EAD3A6';
    ctx.lineWidth = pr * 0.16;
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 1.9, pr * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    ctx.restore();
    resetCtx(ctx);
  }

  // ---- sunset -------------------------------------------------------
  function drawSunset(ctx, w, h, rand) {
    ctx.save();
    resetCtx(ctx);

    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#FF9A3C');
    sky.addColorStop(0.45, '#FF6B81');
    sky.addColorStop(0.75, '#D46BC4');
    sky.addColorStop(1, '#6B4FA0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // sun disc low in frame with halo
    var sx = w * 0.5, sy = h * 0.62, sr = Math.min(w, h) * 0.14;
    var halo = ctx.createRadialGradient(sx, sy, sr * 0.3, sx, sy, sr * 3.2);
    halo.addColorStop(0, 'rgba(255,235,180,0.65)');
    halo.addColorStop(0.5, 'rgba(255,200,140,0.25)');
    halo.addColorStop(1, 'rgba(255,200,140,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 3.2, 0, Math.PI * 2);
    ctx.fill();

    var sunGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    sunGrad.addColorStop(0, '#FFF4D6');
    sunGrad.addColorStop(1, '#FFC93C');
    ctx.beginPath();
    ctx.fillStyle = sunGrad;
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();

    // silhouette rolling hills at bottom
    var hillColors = ['rgba(60,30,60,0.55)', 'rgba(35,18,45,0.75)', 'rgba(20,10,30,0.92)'];
    var baseYs = [h * 0.78, h * 0.86, h * 0.94];
    var amps = [h * 0.05, h * 0.05, h * 0.05];
    for (var l = 0; l < 3; l++) {
      drawHillLayer(ctx, w, h, baseYs[l], amps[l], hillColors[l], rand);
    }

    ctx.restore();
    resetCtx(ctx);
  }

  // ---- chalkboard ---------------------------------------------------
  function drawChalkboard(ctx, w, h, rand) {
    ctx.save();
    resetCtx(ctx);

    ctx.fillStyle = '#2A3B33';
    ctx.fillRect(0, 0, w, h);

    // subtle chalk-dust specks
    var speckCount = Math.round((w * h) / 2200);
    speckCount = Math.max(80, Math.min(speckCount, 1200));
    for (var i = 0; i < speckCount; i++) {
      var x = rand() * w;
      var y = rand() * h;
      var r = 0.4 + rand() * 0.8;
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.03 + rand() * 0.05) + ')';
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // faint lighter vignette border, like an eraser wiped it
    var vign = ctx.createRadialGradient(
      w * 0.5, h * 0.5, Math.min(w, h) * 0.2,
      w * 0.5, h * 0.5, Math.max(w, h) * 0.75
    );
    vign.addColorStop(0, 'rgba(255,255,255,0)');
    vign.addColorStop(1, 'rgba(255,255,255,0.05)');
    ctx.fillStyle = vign;
    ctx.fillRect(0, 0, w, h);

    // slightly brighter smudge frame near edges
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.min(w, h) * 0.05;
    ctx.strokeRect(
      ctx.lineWidth / 2, ctx.lineWidth / 2,
      w - ctx.lineWidth, h - ctx.lineWidth
    );
    ctx.restore();

    ctx.restore();
    resetCtx(ctx);
  }

  var BG_DRAWERS = {
    paper: drawPaper,
    night: drawNight,
    meadow: drawMeadow,
    ocean: drawOcean,
    space: drawSpace,
    sunset: drawSunset,
    chalkboard: drawChalkboard
  };

  function drawBackground(ctx, id, w, h) {
    var drawer = BG_DRAWERS[id] || BG_DRAWERS.paper;
    var seed = SEEDS[id] || 1;
    var rand = mulberry32(seed);
    drawer(ctx, w, h, rand);
    // Ensure caller always receives a fully reset ctx regardless of drawer.
    resetCtx(ctx);
  }

  // ---------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------
  window.WB.stamps = {
    list: STAMP_LIST,
    draw: drawStamp,
    backgrounds: BG_LIST,
    drawBackground: drawBackground
  };
})();
