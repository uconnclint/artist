/* WonderBrush — engine.js
 * Agent A deliverable: WB.engine — canvas layers, pointer input, symmetry,
 * undo, save, rAF loop.
 * Plain script, no modules. Attaches to window.WB.
 * All public coordinates are CSS pixels. ONLY this file multiplies by DPR:
 * each ctx is set with setTransform(dpr,0,0,dpr,0,0) so brush code stays in
 * CSS pixels.
 * Cross-module references (WB.brushes, WB.fx, WB.stamps, WB.sound) only inside
 * function bodies, guarded.
 */
(function (WB) {
  'use strict';

  var UNDO_MAX = 25;

  var engine = {};

  // ---- internal state ----------------------------------------------
  var stageEl = null;
  var bgCanvas, paintCanvas, fxCanvas;
  var bgCtx, paintCtx, fxCtx;

  var dpr = 1;
  var cssW = 0, cssH = 0; // CSS-pixel logical size

  var tool = 'brush';       // 'brush' | 'stamp'
  var brushId = 'marker';
  var color = '#FF6B6B';
  var sizeId = 'M';
  var stampId = 'star';
  var symmetry = 1;         // 1 | 2 | 6 | 12
  var backgroundId = 'paper';

  var SIZE_PX = { S: 6, M: 14, L: 28 };
  var STAMP_PX = { S: 48, M: 80, L: 120 };

  // active pointer tracking (single-finger logic)
  var activePointerId = null;
  var drawing = false;
  // strokeIds for the current gesture, one per symmetry copy
  var activeStrokeIds = null;

  // offscreen cache of paint layer (CSS-pixel sized) for resize restore
  var paintCache = document.createElement('canvas');
  var paintCacheCtx = paintCache.getContext('2d');

  // undo stack of offscreen canvases (paint layer snapshots, CSS sized)
  var undoStack = [];

  // rAF
  var rafId = null;
  var lastT = 0;

  var strokeSeq = 0;

  // ------------------------------------------------------------------
  // setup
  // ------------------------------------------------------------------
  engine.init = function (el) {
    stageEl = el || document.getElementById('stage');
    if (!stageEl) return;
    bgCanvas = document.getElementById('bg-canvas');
    paintCanvas = document.getElementById('paint-canvas');
    fxCanvas = document.getElementById('fx-canvas');
    if (!bgCanvas || !paintCanvas || !fxCanvas) return;

    bgCtx = bgCanvas.getContext('2d');
    paintCtx = paintCanvas.getContext('2d');
    fxCtx = fxCanvas.getContext('2d');

    // CSS ensures these fill the stage; set touch-action defensively too.
    stageEl.style.touchAction = 'none';

    sizeCanvases();

    // paint initial background
    redrawBackground();

    attachPointerListeners();
    attachResizeListeners();

    startLoop();
  };

  function computeDpr() {
    var d = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
    return Math.min(d, 2);
  }

  // size backing stores from stage CSS size, apply DPR transform
  function sizeCanvases() {
    dpr = computeDpr();
    var rect = stageEl.getBoundingClientRect();
    cssW = Math.max(1, Math.round(rect.width));
    cssH = Math.max(1, Math.round(rect.height));

    var bw = Math.round(cssW * dpr);
    var bh = Math.round(cssH * dpr);

    [bgCanvas, paintCanvas, fxCanvas].forEach(function (c) {
      c.width = bw;
      c.height = bh;
      c.style.width = cssW + 'px';
      c.style.height = cssH + 'px';
    });

    applyTransforms();
  }

  function applyTransforms() {
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ------------------------------------------------------------------
  // background
  // ------------------------------------------------------------------
  function redrawBackground() {
    // clear in device space then draw in CSS space
    bgCtx.save();
    bgCtx.setTransform(1, 0, 0, 1, 0, 0);
    bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    bgCtx.restore();
    if (WB.stamps && typeof WB.stamps.drawBackground === 'function') {
      WB.stamps.drawBackground(bgCtx, backgroundId, cssW, cssH);
    } else {
      // fallback: soft cream fill so we never show transparent
      bgCtx.save();
      bgCtx.fillStyle = '#FFF6E9';
      bgCtx.fillRect(0, 0, cssW, cssH);
      bgCtx.restore();
    }
  }

  engine.setBackground = function (id) {
    backgroundId = id;
    redrawBackground();
  };

  // ------------------------------------------------------------------
  // tool / brush setters
  // ------------------------------------------------------------------
  engine.setTool = function (t) { tool = (t === 'stamp') ? 'stamp' : 'brush'; };
  engine.setBrush = function (id) { brushId = id; tool = 'brush'; };
  engine.setColor = function (hex) { color = hex; };
  engine.setSize = function (id) { if (SIZE_PX[id]) sizeId = id; };
  engine.setStamp = function (id) { stampId = id; tool = 'stamp'; };
  engine.setSymmetry = function (n) {
    n = n | 0;
    if (n === 1 || n === 2 || n === 6 || n === 12) symmetry = n;
  };

  function brushPx() { return SIZE_PX[sizeId] || 14; }
  function stampPx() { return STAMP_PX[sizeId] || 80; }

  // ------------------------------------------------------------------
  // symmetry: rotate a CSS-pixel point about canvas center
  // ------------------------------------------------------------------
  function symmetryPoints(x, y) {
    var pts = [];
    var cx = cssW / 2, cy = cssH / 2;
    var dx = x - cx, dy = y - cy;
    for (var i = 0; i < symmetry; i++) {
      var a = (Math.PI * 2 / symmetry) * i;
      var ca = Math.cos(a), sa = Math.sin(a);
      pts.push({
        x: cx + dx * ca - dy * sa,
        y: cy + dx * sa + dy * ca
      });
    }
    return pts;
  }

  // ------------------------------------------------------------------
  // pointer input
  // ------------------------------------------------------------------
  // Input binds to the STAGE container, not a canvas layer. The stage always
  // receives pointer input regardless of which canvas is topmost or how any
  // canvas's `pointer-events` CSS resolves — bulletproof against layering bugs.
  var inputEl = null;
  function attachPointerListeners() {
    inputEl = stageEl || fxCanvas;
    inputEl.addEventListener('pointerdown', onPointerDown, { passive: false });
    inputEl.addEventListener('pointermove', onPointerMove, { passive: false });
    inputEl.addEventListener('pointerup', onPointerUp, { passive: false });
    inputEl.addEventListener('pointercancel', onPointerCancel, { passive: false });
    inputEl.addEventListener('pointerleave', onPointerUp, { passive: false });
  }

  function localPoint(e) {
    var rect = (inputEl || fxCanvas).getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  function brushOpts() {
    return { color: color, size: brushPx(), ctx: paintCtx, w: cssW, h: cssH };
  }

  function onPointerDown(e) {
    e.preventDefault();
    if (activePointerId !== null) return; // ignore extra fingers
    activePointerId = e.pointerId;
    if (inputEl && inputEl.setPointerCapture) {
      try { inputEl.setPointerCapture(e.pointerId); } catch (err) {}
    }
    var p = localPoint(e);

    if (tool === 'stamp') {
      doStamp(p.x, p.y);
      // stamp is a single-tap action; keep capture until up but no stroke.
      drawing = false;
      return;
    }

    // brush stroke
    drawing = true;
    activeStrokeIds = [];
    var pts = symmetryPoints(p.x, p.y);
    var opts = brushOpts();
    for (var i = 0; i < pts.length; i++) {
      var sid = ++strokeSeq;
      activeStrokeIds.push(sid);
      if (WB.brushes && WB.brushes.strokeStart) {
        WB.brushes.strokeStart(sid, brushId, pts[i].x, pts[i].y, opts);
      }
    }
    if (WB.sound && typeof WB.sound.startDraw === 'function') WB.sound.startDraw(brushId);
  }

  function onPointerMove(e) {
    if (e.pointerId !== activePointerId) return;
    e.preventDefault();
    if (!drawing || !activeStrokeIds) return;

    var opts = brushOpts();
    var events = (typeof e.getCoalescedEvents === 'function') ? e.getCoalescedEvents() : null;
    if (events && events.length) {
      for (var k = 0; k < events.length; k++) {
        feedPoint(events[k], opts);
      }
    } else {
      feedPoint(e, opts);
    }
  }

  function feedPoint(e, opts) {
    var rect = (inputEl || fxCanvas).getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;
    var pts = symmetryPoints(x, y);
    for (var i = 0; i < pts.length && i < activeStrokeIds.length; i++) {
      if (WB.brushes && WB.brushes.strokePoint) {
        WB.brushes.strokePoint(activeStrokeIds[i], pts[i].x, pts[i].y, opts);
      }
    }
  }

  function endStroke() {
    if (activeStrokeIds) {
      var opts = brushOpts();
      for (var i = 0; i < activeStrokeIds.length; i++) {
        if (WB.brushes && WB.brushes.strokeEnd) {
          WB.brushes.strokeEnd(activeStrokeIds[i], opts);
        }
      }
    }
    activeStrokeIds = null;
    if (WB.sound && typeof WB.sound.stopDraw === 'function') WB.sound.stopDraw();
    // snapshot for undo — one step per stroke
    pushUndo();
    cachePaint();
  }

  function onPointerUp(e) {
    if (e.pointerId !== activePointerId) return;
    if (e.preventDefault) e.preventDefault();
    if (inputEl && inputEl.releasePointerCapture) {
      try { inputEl.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    if (drawing) {
      drawing = false;
      endStroke();
    }
    activePointerId = null;
  }

  function onPointerCancel(e) {
    if (e.pointerId !== activePointerId) return;
    if (drawing) {
      drawing = false;
      endStroke();
    }
    activePointerId = null;
  }

  // ------------------------------------------------------------------
  // stamp tool
  // ------------------------------------------------------------------
  function doStamp(x, y) {
    var size = stampPx();
    var pts = symmetryPoints(x, y);
    for (var i = 0; i < pts.length; i++) {
      var tilt = (Math.random() - 0.5) * 0.5; // slight random tilt
      if (WB.stamps && typeof WB.stamps.draw === 'function') {
        WB.stamps.draw(paintCtx, stampId, pts[i].x, pts[i].y, size, tilt);
      }
    }
    if (WB.fx && typeof WB.fx.burst === 'function') {
      WB.fx.burst(x, y, { kind: 'confetti', count: 14 });
    }
    if (WB.sound && typeof WB.sound.play === 'function') WB.sound.play('stamp');
    pushUndo();
    cachePaint();
  }

  // ------------------------------------------------------------------
  // undo / cache
  // ------------------------------------------------------------------
  function snapshotPaint() {
    var c = document.createElement('canvas');
    c.width = cssW;
    c.height = cssH;
    var cx = c.getContext('2d');
    // paintCanvas backing is DPR-scaled; draw down to CSS size
    cx.drawImage(paintCanvas, 0, 0, paintCanvas.width, paintCanvas.height, 0, 0, cssW, cssH);
    return c;
  }

  function pushUndo() {
    undoStack.push(snapshotPaint());
    if (undoStack.length > UNDO_MAX) undoStack.shift();
  }

  function cachePaint() {
    paintCache.width = cssW;
    paintCache.height = cssH;
    paintCacheCtx.setTransform(1, 0, 0, 1, 0, 0);
    paintCacheCtx.clearRect(0, 0, cssW, cssH);
    paintCacheCtx.drawImage(paintCanvas, 0, 0, paintCanvas.width, paintCanvas.height, 0, 0, cssW, cssH);
  }

  function clearPaintLayer() {
    paintCtx.save();
    paintCtx.setTransform(1, 0, 0, 1, 0, 0);
    paintCtx.clearRect(0, 0, paintCanvas.width, paintCanvas.height);
    paintCtx.restore();
  }

  function restorePaintFrom(canvas) {
    clearPaintLayer();
    if (canvas && canvas.width && canvas.height) {
      // canvas is CSS-sized; ctx is DPR-scaled so draw in CSS coords
      paintCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, cssW, cssH);
    }
  }

  engine.undo = function () {
    if (!undoStack.length) return;
    undoStack.pop(); // remove current state
    var prev = undoStack.length ? undoStack[undoStack.length - 1] : null;
    restorePaintFrom(prev);
    cachePaint();
    if (WB.sound && typeof WB.sound.play === 'function') WB.sound.play('undo');
  };

  engine.canUndo = function () { return undoStack.length > 0; };

  engine.clearArt = function () {
    clearPaintLayer();
    if (WB.fx && typeof WB.fx.clearAll === 'function') WB.fx.clearAll();
    undoStack.length = 0;
    cachePaint();
    if (WB.sound && typeof WB.sound.play === 'function') WB.sound.play('clear');
  };

  // ------------------------------------------------------------------
  // save — merged bg + paint on white fallback
  // ------------------------------------------------------------------
  engine.toDataURL = function () {
    var out = document.createElement('canvas');
    out.width = Math.round(cssW * dpr);
    out.height = Math.round(cssH * dpr);
    var octx = out.getContext('2d');
    // white fallback beneath everything
    octx.fillStyle = '#FFFFFF';
    octx.fillRect(0, 0, out.width, out.height);
    // bg then paint (both device-sized backing stores)
    octx.drawImage(bgCanvas, 0, 0);
    octx.drawImage(paintCanvas, 0, 0);
    try {
      return out.toDataURL('image/png');
    } catch (err) {
      return '';
    }
  };

  // ------------------------------------------------------------------
  // resize / orientation — preserve artwork
  // ------------------------------------------------------------------
  function attachResizeListeners() {
    var t = null;
    function handler() {
      if (t) clearTimeout(t);
      t = setTimeout(doResize, 120);
    }
    window.addEventListener('resize', handler);
    window.addEventListener('orientationchange', handler);
  }

  function doResize() {
    if (!stageEl) return;
    var rect = stageEl.getBoundingClientRect();
    var newW = Math.max(1, Math.round(rect.width));
    var newH = Math.max(1, Math.round(rect.height));
    if (newW === cssW && newH === cssH && computeDpr() === dpr) return;

    // cached copy is CSS-sized from before resize
    var cached = paintCache;
    var oldW = cssW, oldH = cssH;

    sizeCanvases();
    redrawBackground();

    // restore artwork scaled into the new size (never lose kid art)
    clearPaintLayer();
    if (cached && cached.width && cached.height) {
      paintCtx.drawImage(cached, 0, 0, cached.width, cached.height, 0, 0, cssW, cssH);
    }
    cachePaint();
  }

  // ------------------------------------------------------------------
  // rAF loop
  // ------------------------------------------------------------------
  function startLoop() {
    if (rafId !== null) return;
    lastT = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    rafId = requestAnimationFrame(frame);
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    if (document.hidden) { lastT = now; return; } // pause work when hidden

    var dt = (now - lastT) / 1000;
    if (dt < 0) dt = 0;
    lastT = now;

    if (WB.fx) {
      if (typeof WB.fx.update === 'function') WB.fx.update(dt);
      // clear fx layer (device space) then render in CSS space
      fxCtx.save();
      fxCtx.setTransform(1, 0, 0, 1, 0, 0);
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      fxCtx.restore();
      if (typeof WB.fx.render === 'function') WB.fx.render(fxCtx);
    }
  }

  // pause/resume cleanly on visibility change (loop keeps running but skips work)
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      lastT = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    }
  });

  WB.engine = engine;

})(window.WB = window.WB || {});
