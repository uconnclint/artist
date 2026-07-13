/* ============================================================
   WonderBrush — Magic Art Studio
   Agent D · ui.js  ·  exposes WB.ui.init()
   Toolbar population, selection management, save & celebrate.
   All cross-module WB.* calls are guarded (call time only).
   ============================================================ */
(function () {
  'use strict';

  var WB = window.WB = window.WB || {};

  // ---- small helpers ---------------------------------------
  function $(id) { return document.getElementById(id); }

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function sound(name) {
    try { if (WB.sound && WB.sound.play) WB.sound.play(name); } catch (e) {}
  }

  // Select exactly one item within a container group.
  function selectOne(container, node) {
    if (!container) return;
    var kids = container.querySelectorAll('.selected');
    for (var i = 0; i < kids.length; i++) kids[i].classList.remove('selected');
    if (node) {
      // re-trigger wiggle animation
      node.classList.remove('selected');
      void node.offsetWidth;
      node.classList.add('selected');
    }
  }

  // Fallback rosters if a sibling module failed to load — keeps UI alive.
  var FALLBACK_BRUSHES = [
    { id: 'marker', emoji: '🖊️', name: 'Marker' },
    { id: 'rainbow', emoji: '🌈', name: 'Rainbow' },
    { id: 'sparkle', emoji: '✨', name: 'Sparkle' },
    { id: 'neon', emoji: '💡', name: 'Neon' },
    { id: 'bubbles', emoji: '🫧', name: 'Bubbles' },
    { id: 'galaxy', emoji: '🌌', name: 'Galaxy' },
    { id: 'crayon', emoji: '🖍️', name: 'Crayon' },
    { id: 'splatter', emoji: '🎨', name: 'Splatter' },
    { id: 'firework', emoji: '🎆', name: 'Firework' },
    { id: 'eraser', emoji: '🧼', name: 'Eraser' }
  ];
  var FALLBACK_STAMPS = [
    { id: 'star', emoji: '⭐', name: 'Star' },
    { id: 'heart', emoji: '❤️', name: 'Heart' },
    { id: 'rainbow', emoji: '🌈', name: 'Rainbow' },
    { id: 'butterfly', emoji: '🦋', name: 'Butterfly' },
    { id: 'blossom', emoji: '🌸', name: 'Blossom' },
    { id: 'rocket', emoji: '🚀', name: 'Rocket' },
    { id: 'cat', emoji: '🐱', name: 'Cat' },
    { id: 'dino', emoji: '🦖', name: 'Dino' },
    { id: 'sun', emoji: '☀️', name: 'Sun' },
    { id: 'unicorn', emoji: '🦄', name: 'Unicorn' },
    { id: 'icecream', emoji: '🍦', name: 'Ice Cream' },
    { id: 'ball', emoji: '⚽', name: 'Ball' }
  ];
  var FALLBACK_BGS = [
    { id: 'paper', emoji: '📄', name: 'Paper' },
    { id: 'night', emoji: '🌙', name: 'Night' },
    { id: 'meadow', emoji: '🌄', name: 'Meadow' },
    { id: 'ocean', emoji: '🌊', name: 'Ocean' },
    { id: 'space', emoji: '🪐', name: 'Space' },
    { id: 'sunset', emoji: '🌅', name: 'Sunset' },
    { id: 'chalkboard', emoji: '🖤', name: 'Chalkboard' }
  ];

  var PALETTE = [
    '#FF6B6B', '#FF9F45', '#FFD93D', '#6BCB77',
    '#4D96FF', '#9B5DE5', '#F15BB5', '#8B5A2B',
    '#3A2E39', '#FFFFFF', '#9AD0EC', '#B5E48C'
  ];

  var SIZES = ['S', 'M', 'L'];

  var SYMMETRY = [
    { n: 1,  emoji: '✏️' },
    { n: 2,  emoji: '🪞' },
    { n: 6,  emoji: '❄️' },
    { n: 12, emoji: '🌸' }
  ];

  // ============================================================
  //  BUILDERS
  // ============================================================

  function buildLogo() {
    var logo = $('logo');
    if (!logo) return;
    logo.innerHTML = '';
    var text = 'WonderBrush 🖌️';
    var idx = 0;
    // Split into grapheme-ish units; treat the brush emoji as one unit.
    var units = ['W','o','n','d','e','r','B','r','u','s','h',' ','🖌️'];
    for (var i = 0; i < units.length; i++) {
      var ch = units[i];
      var span = document.createElement('span');
      if (ch === ' ') {
        span.className = 'logo-letter logo-space';
        span.innerHTML = '&nbsp;';
      } else {
        span.className = 'logo-letter';
        span.textContent = ch;
      }
      span.style.animationDelay = (idx * 0.09) + 's';
      logo.appendChild(span);
      idx++;
    }
  }

  function buildBrushes() {
    var host = $('brush-list');
    if (!host) return;
    host.innerHTML = '';
    var list = (WB.brushes && WB.brushes.list && WB.brushes.list.length)
      ? WB.brushes.list : FALLBACK_BRUSHES;

    list.forEach(function (b) {
      var btn = el('button', 'tool-btn');
      btn.type = 'button';
      btn.dataset.id = b.id;
      btn.title = b.name || b.id;
      btn.appendChild(el('span', 'tb-emoji', null)).textContent = b.emoji || '🖊️';
      btn.appendChild(el('span', 'tb-name', null)).textContent = b.name || b.id;
      btn.addEventListener('click', function () {
        selectOne(host, btn);
        try { if (WB.engine) { WB.engine.setTool && WB.engine.setTool('brush'); WB.engine.setBrush && WB.engine.setBrush(b.id); } } catch (e) {}
        sound('click');
      });
      host.appendChild(btn);
    });
  }

  function buildStamps() {
    var host = $('stamp-list');
    if (!host) return;
    host.innerHTML = '';
    var list = (WB.stamps && WB.stamps.list && WB.stamps.list.length)
      ? WB.stamps.list : FALLBACK_STAMPS;

    list.forEach(function (s) {
      var btn = el('button', 'tool-btn');
      btn.type = 'button';
      btn.dataset.id = s.id;
      btn.title = s.name || s.id;
      btn.appendChild(el('span', 'tb-emoji', null)).textContent = s.emoji || '⭐';
      btn.appendChild(el('span', 'tb-name', null)).textContent = s.name || s.id;
      btn.addEventListener('click', function () {
        // Stamps and brushes are mutually exclusive selection groups visually,
        // but only ONE tool is active. Clear brush selection when a stamp is chosen.
        var brushHost = $('brush-list');
        if (brushHost) { var sel = brushHost.querySelector('.selected'); if (sel) sel.classList.remove('selected'); }
        selectOne(host, btn);
        try { if (WB.engine) { WB.engine.setTool && WB.engine.setTool('stamp'); WB.engine.setStamp && WB.engine.setStamp(s.id); } } catch (e) {}
        sound('pop');
      });
      host.appendChild(btn);
    });
  }

  // When a brush is re-selected, drop any stamp selection too.
  function clearStampSelectionOnBrush() {
    var brushHost = $('brush-list');
    if (!brushHost) return;
    brushHost.addEventListener('click', function (ev) {
      var t = ev.target.closest && ev.target.closest('.tool-btn');
      if (!t) return;
      var stampHost = $('stamp-list');
      if (stampHost) { var sel = stampHost.querySelector('.selected'); if (sel) sel.classList.remove('selected'); }
    }, true);
  }

  function buildBackgrounds() {
    var host = $('bg-picker');
    if (!host) return;
    host.innerHTML = '';
    var list = (WB.stamps && WB.stamps.backgrounds && WB.stamps.backgrounds.length)
      ? WB.stamps.backgrounds : FALLBACK_BGS;

    list.forEach(function (bg) {
      var chip = el('button', 'bg-chip');
      chip.type = 'button';
      chip.dataset.id = bg.id;
      chip.title = bg.name || bg.id;
      chip.textContent = bg.emoji || '📄';
      chip.addEventListener('click', function () {
        selectOne(host, chip);
        try { if (WB.engine && WB.engine.setBackground) WB.engine.setBackground(bg.id); } catch (e) {}
        sound('whoosh');
      });
      host.appendChild(chip);
    });
  }

  function buildColors() {
    var host = $('color-palette');
    if (!host) return;
    host.innerHTML = '';
    PALETTE.forEach(function (hex) {
      var sw = el('button', 'color-swatch');
      sw.type = 'button';
      sw.dataset.color = hex;
      sw.title = hex;
      sw.style.background = hex;
      sw.addEventListener('click', function () {
        selectOne(host, sw);
        try { if (WB.engine && WB.engine.setColor) WB.engine.setColor(hex); } catch (e) {}
        sound('click');
      });
      host.appendChild(sw);
    });

    // ---- Custom color picker: a rainbow swatch wrapping a native
    // <input type="color">. Works on iPad Safari & Chromebooks and gives
    // kids the whole spectrum. The swatch fills with the chosen color.
    var pick = el('label', 'color-swatch color-swatch--custom');
    pick.title = 'Pick any color!';
    var input = document.createElement('input');
    input.type = 'color';
    input.className = 'color-input';
    input.value = '#FF6B6B';
    pick.appendChild(input);
    function applyCustom() {
      var hex = (input.value || '').toUpperCase();
      pick.dataset.color = hex;                 // so markSelected can track it
      pick.style.setProperty('--picked', hex);  // ring reflects current pick
      selectOne(host, pick);
      try { if (WB.engine && WB.engine.setColor) WB.engine.setColor(hex); } catch (e) {}
    }
    // 'input' fires live as the wheel moves; 'change' on commit.
    input.addEventListener('input', applyCustom);
    input.addEventListener('change', function () { applyCustom(); sound('pop'); });
    host.appendChild(pick);
  }

  function buildSizes() {
    var host = $('size-picker');
    if (!host) return;
    host.innerHTML = '';
    SIZES.forEach(function (sz) {
      var dot = el('button', 'size-dot');
      dot.type = 'button';
      dot.dataset.size = sz;
      dot.title = 'Size ' + sz;
      dot.appendChild(el('span', 'dot-core'));
      dot.addEventListener('click', function () {
        selectOne(host, dot);
        try { if (WB.engine && WB.engine.setSize) WB.engine.setSize(sz); } catch (e) {}
        sound('click');
      });
      host.appendChild(dot);
    });
  }

  function buildSymmetry() {
    var host = $('symmetry-picker');
    if (!host) return;
    host.innerHTML = '';
    SYMMETRY.forEach(function (s) {
      var chip = el('button', 'sym-chip');
      chip.type = 'button';
      chip.dataset.n = String(s.n);
      chip.title = 'Symmetry ' + s.n;
      chip.appendChild(el('span', 'sym-emoji', null)).textContent = s.emoji;
      var lbl = el('span', 'sym-num', null); lbl.textContent = s.n; chip.appendChild(lbl);
      chip.addEventListener('click', function () {
        selectOne(host, chip);
        try { if (WB.engine && WB.engine.setSymmetry) WB.engine.setSymmetry(s.n); } catch (e) {}
        sound('sparkle');
      });
      host.appendChild(chip);
    });
  }

  // ============================================================
  //  Sync initial selected states with engine defaults
  //  (main.js sets defaults on the engine; reflect them here.)
  // ============================================================
  function markSelected(container, predicate) {
    if (!container) return;
    var kids = container.children;
    for (var i = 0; i < kids.length; i++) {
      if (predicate(kids[i])) { kids[i].classList.add('selected'); return kids[i]; }
    }
    return null;
  }

  function applyDefaults(defaults) {
    defaults = defaults || {};
    var brush = defaults.brush || 'marker';
    var color = (defaults.color || '#FF6B6B').toUpperCase();
    var size  = defaults.size || 'M';
    var sym   = defaults.symmetry || 1;
    var bg    = defaults.background || 'paper';

    markSelected($('brush-list'), function (n) { return n.dataset.id === brush; });
    markSelected($('color-palette'), function (n) { return (n.dataset.color || '').toUpperCase() === color; });
    markSelected($('size-picker'), function (n) { return n.dataset.size === size; });
    markSelected($('symmetry-picker'), function (n) { return n.dataset.n === String(sym); });
    markSelected($('bg-picker'), function (n) { return n.dataset.id === bg; });
  }

  // ============================================================
  //  TOP-BAR ACTIONS
  // ============================================================

  function wireUndo() {
    var btn = $('btn-undo');
    if (!btn) return;
    btn.addEventListener('click', function () {
      btn.classList.remove('spin');
      void btn.offsetWidth;
      btn.classList.add('spin');
      try { if (WB.engine && WB.engine.undo) WB.engine.undo(); } catch (e) {}
      sound('undo');
    });
    btn.addEventListener('animationend', function () { btn.classList.remove('spin'); });
  }

  function wireClear() {
    var btn = $('btn-clear');
    if (!btn) return;
    var armed = false;
    var timer = null;
    var ORIGINAL = '🗑️';

    function disarm() {
      armed = false;
      if (timer) { clearTimeout(timer); timer = null; }
      btn.classList.remove('confirm');
      btn.textContent = ORIGINAL;
    }

    btn.addEventListener('click', function () {
      if (!armed) {
        armed = true;
        btn.textContent = '❗️';
        btn.classList.add('confirm');
        sound('click');
        timer = setTimeout(disarm, 3000);
      } else {
        disarm();
        try { if (WB.engine && WB.engine.clearArt) WB.engine.clearArt(); } catch (e) {}
        sound('clear');
      }
    });
  }

  function wireMute() {
    var btn = $('btn-mute');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var muted = false;
      try { if (WB.sound && WB.sound.toggleMute) muted = WB.sound.toggleMute(); } catch (e) {}
      btn.textContent = muted ? '🔇' : '🔊';
      // play click only if not muted (after unmute)
      if (!muted) sound('click');
    });
  }

  // ---- SAVE modal -----------------------------------------
  function wireSave() {
    var btn = $('btn-save');
    var modal = $('save-modal');
    var img = $('save-image');
    var dl = $('btn-download');
    var close = $('btn-close-modal');

    function openModal() {
      var url = '';
      try { if (WB.engine && WB.engine.toDataURL) url = WB.engine.toDataURL(); } catch (e) {}
      if (img && url) img.src = url;
      if (dl && url) dl.href = url;
      if (modal) modal.classList.remove('hidden');
      sound('pop');
    }
    function closeModal() {
      if (modal) modal.classList.add('hidden');
    }

    if (btn) btn.addEventListener('click', openModal);
    if (close) close.addEventListener('click', function () { closeModal(); sound('click'); });
    if (dl) dl.addEventListener('click', function () { sound('sparkle'); });
    // Close on backdrop tap (but not when tapping the card).
    if (modal) modal.addEventListener('click', function (ev) {
      if (ev.target === modal) { closeModal(); sound('click'); }
    });
    // Escape closes too (Chromebook keyboards).
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && modal && !modal.classList.contains('hidden')) closeModal();
    });
  }

  // ---- TA-DA celebration ----------------------------------
  var CONFETTI_COLORS = [
    '#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF',
    '#9B5DE5', '#F15BB5', '#FF9F45', '#9AD0EC'
  ];

  function celebrate() {
    var layer = $('celebrate-layer');
    sound('tada');

    // ~80 confetti pieces
    if (layer) {
      var frag = document.createDocumentFragment();
      var pieces = [];
      for (var i = 0; i < 80; i++) {
        var p = document.createElement('div');
        p.className = 'confetti';
        var c = CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0];
        p.style.background = c;
        p.style.left = (Math.random() * 100) + 'vw';
        var dur = 2 + Math.random() * 1.4;         // 2.0 – 3.4s
        var delay = Math.random() * 0.6;
        p.style.animationDuration = dur + 's';
        p.style.animationDelay = delay + 's';
        p.style.transform = 'rotate(' + ((Math.random() * 360) | 0) + 'deg)';
        var w = 8 + (Math.random() * 10) | 0;
        p.style.width = w + 'px';
        p.style.height = (w + 6) + 'px';
        if (Math.random() < 0.35) p.style.borderRadius = '50%';
        frag.appendChild(p);
        pieces.push(p);
      }
      layer.appendChild(frag);

      // Banner
      var banner = document.createElement('div');
      banner.className = 'celebrate-banner';
      banner.textContent = 'Amazing!! 🎉';
      layer.appendChild(banner);

      // fx bursts over the canvas
      burstOverCanvas();

      // cleanup
      setTimeout(function () {
        for (var j = 0; j < pieces.length; j++) {
          if (pieces[j] && pieces[j].parentNode) pieces[j].parentNode.removeChild(pieces[j]);
        }
        if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
      }, 3400);
    }
  }

  function burstOverCanvas() {
    var stage = $('stage');
    if (!stage || !(WB.fx && WB.fx.burst)) return;
    var r = stage.getBoundingClientRect();
    var kinds = ['confetti', 'firework', 'sparkle', 'pop'];
    var shots = 5;
    for (var i = 0; i < shots; i++) {
      (function (i) {
        setTimeout(function () {
          try {
            var x = r.width * (0.2 + Math.random() * 0.6);
            var y = r.height * (0.2 + Math.random() * 0.5);
            WB.fx.burst(x, y, {
              kind: kinds[(Math.random() * kinds.length) | 0],
              color: CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0],
              count: 24
            });
          } catch (e) {}
        }, i * 260);
      })(i);
    }
  }

  function wireTada() {
    var btn = $('btn-tada');
    if (!btn) return;
    btn.addEventListener('click', celebrate);
  }

  // ---- global gestures ------------------------------------
  function wireGlobalGestures() {
    // First pointerdown anywhere → init sound (once).
    var soundInited = false;
    function firstGesture() {
      if (soundInited) return;
      soundInited = true;
      try { if (WB.sound && WB.sound.init) WB.sound.init(); } catch (e) {}
      window.removeEventListener('pointerdown', firstGesture, true);
    }
    window.addEventListener('pointerdown', firstGesture, true);

    // Prevent context menu inside the app (long-press menus / right-click).
    var app = $('app');
    if (app) app.addEventListener('contextmenu', function (ev) {
      // Allow long-press "Save Image" on the modal picture.
      if (ev.target && ev.target.id === 'save-image') return;
      ev.preventDefault();
    });

    // Belt-and-braces: block pull-to-refresh / rubber-banding via gesture events.
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  }

  // ============================================================
  //  PUBLIC INIT
  // ============================================================
  WB.ui = {
    init: function (opts) {
      buildLogo();
      buildBrushes();
      buildStamps();
      buildBackgrounds();
      buildColors();
      buildSizes();
      buildSymmetry();

      clearStampSelectionOnBrush();

      wireUndo();
      wireClear();
      wireMute();
      wireSave();
      wireTada();
      wireGlobalGestures();

      // Reflect defaults chosen in main.js as selected states.
      applyDefaults(opts && opts.defaults);
    },
    // exposed so main.js can push its exact defaults for selection sync
    applyDefaults: applyDefaults,
    celebrate: celebrate
  };

})();
