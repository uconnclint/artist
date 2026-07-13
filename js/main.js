/* ============================================================
   WonderBrush — Magic Art Studio
   Agent D · main.js  ·  boot sequence
   DOMContentLoaded → engine.init → defaults → ui.init
   Every cross-module call is guarded so one broken module
   never blanks the whole app.
   ============================================================ */
(function () {
  'use strict';

  var WB = window.WB = window.WB || {};

  var DEFAULTS = {
    tool: 'brush',
    brush: 'marker',
    color: '#FF6B6B',
    size: 'M',
    symmetry: 1,
    background: 'paper'
  };

  function safe(fn) {
    try { fn(); } catch (e) {
      // Swallow so a single failing module can't halt boot.
      if (window.console && console.warn) console.warn('[WonderBrush]', e);
    }
  }

  function boot() {
    var stage = document.getElementById('stage');

    // 1. Engine — set up canvases + rAF loop.
    safe(function () {
      if (WB.engine && WB.engine.init && stage) WB.engine.init(stage);
    });

    // 2. Defaults — tool/brush, color, size, symmetry, background.
    safe(function () { if (WB.engine && WB.engine.setTool)       WB.engine.setTool(DEFAULTS.tool); });
    safe(function () { if (WB.engine && WB.engine.setBrush)      WB.engine.setBrush(DEFAULTS.brush); });
    safe(function () { if (WB.engine && WB.engine.setColor)      WB.engine.setColor(DEFAULTS.color); });
    safe(function () { if (WB.engine && WB.engine.setSize)       WB.engine.setSize(DEFAULTS.size); });
    safe(function () { if (WB.engine && WB.engine.setSymmetry)   WB.engine.setSymmetry(DEFAULTS.symmetry); });
    safe(function () { if (WB.engine && WB.engine.setBackground) WB.engine.setBackground(DEFAULTS.background); });

    // 3. UI — populate rails/pickers, wire buttons, reflect defaults.
    safe(function () {
      if (WB.ui && WB.ui.init) WB.ui.init({ defaults: DEFAULTS });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

})();
