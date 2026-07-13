// WonderBrush — js/sound.js
// Agent B: WB.sound — pure Web Audio synthesis, zero audio files.
// Soft, warm, toy-like sounds. Everything defensive: if AudioContext is
// unavailable, or anything throws, every method silently no-ops.

window.WB = window.WB || {};

WB.sound = (function () {

  var ctx = null;
  var masterGain = null;
  var compressor = null;
  var muted = false;
  var initialized = false;

  // Continuous "drawing shimmer" loop state (startDraw/stopDraw)
  var drawLoop = null; // { nodes: [...], gain, stopping: bool }

  // ---------- helpers ----------

  function safe(fn) {
    try { return fn(); } catch (e) { return undefined; }
  }

  function now() {
    return ctx ? ctx.currentTime : 0;
  }

  // ±10% random pitch multiplier so repeats feel alive
  function jitter() {
    return 1 + (Math.random() * 0.2 - 0.1);
  }

  function makeMaster() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.35;

    compressor = ctx.createDynamicsCompressor();
    // gentle, toy-like compression — smooths peaks, never pumpy
    safe(function () {
      compressor.threshold.setValueAtTime(-24, ctx.currentTime);
      compressor.knee.setValueAtTime(30, ctx.currentTime);
      compressor.ratio.setValueAtTime(3, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.25, ctx.currentTime);
    });

    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    // Auto-resume if the context drifts back to suspended
    // (backgrounding, OS interruptions, iOS quirks).
    safe(function () {
      ctx.addEventListener('statechange', function () {
        if (ctx && ctx.state === 'suspended') {
          safe(function () { ctx.resume(); });
        }
      });
    });
    safe(function () {
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden && ctx && ctx.state === 'suspended') {
          safe(function () { ctx.resume(); });
        }
      });
    });
  }

  // Master output node that individual voices should connect to.
  // Returns null if audio isn't available/muted so callers can bail early.
  function outputNode() {
    if (!ctx || !masterGain) return null;
    if (muted) return null;
    return masterGain;
  }

  // Creates a short noise buffer (white noise), cached per-duration-bucket.
  var noiseBufferCache = {};
  function getNoiseBuffer(duration) {
    if (!ctx) return null;
    var key = Math.ceil(duration * 100); // bucket to avoid unbounded cache growth
    if (noiseBufferCache[key]) return noiseBufferCache[key];
    var len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBufferCache[key] = buf;
    return buf;
  }

  // Generic gain-envelope helper: exponential ramps only, never hard stops,
  // so there's never an audible click. Schedules disconnect after release.
  function envGain(gainNode, t0, attack, sustainLevel, releaseStart, releaseEnd, peak) {
    var g = gainNode.gain;
    var floor = 0.0001;
    g.cancelScheduledValues(t0);
    g.setValueAtTime(floor, t0);
    g.exponentialRampToValueAtTime(Math.max(peak, floor), t0 + attack);
    if (releaseStart > t0 + attack) {
      g.setValueAtTime(Math.max(sustainLevel, floor), releaseStart);
    }
    g.exponentialRampToValueAtTime(floor, releaseEnd);
  }

  // Schedule a node for stop+disconnect once it's done playing (belt & suspenders
  // in addition to onended, in case a node type has no onended, e.g. plain GainNode).
  function cleanupAt(t, nodes) {
    var delayMs = Math.max(0, (t - now())) * 1000 + 30;
    setTimeout(function () {
      for (var i = 0; i < nodes.length; i++) {
        safe(function (n) {
          return function () {
            if (n.stop) safe(function () { n.stop(); });
            n.disconnect();
          };
        }(nodes[i]));
      }
    }, delayMs);
  }

  // ---------- init ----------

  function init() {
    safe(function () {
      if (!ctx) {
        makeMaster();
      }
      if (ctx && ctx.state === 'suspended') {
        safe(function () { ctx.resume(); });
      }
      initialized = !!ctx;
    });
    return initialized;
  }

  // ---------- individual sound designs ----------
  // Each function assumes ctx/masterGain exist and muted === false
  // (checked by play() before dispatch).

  function sfxClick() {
    var t0 = now();
    var out = outputNode();
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'triangle';
    var base = 900 * jitter();
    osc.frequency.setValueAtTime(base, t0);
    osc.frequency.exponentialRampToValueAtTime(base * 0.6, t0 + 0.05);

    envGain(gain, t0, 0.004, 0.15, t0 + 0.01, t0 + 0.09, 0.5);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t0);
    osc.stop(t0 + 0.1);
    osc.onended = function () { safe(function () { osc.disconnect(); gain.disconnect(); }); };
    cleanupAt(t0 + 0.1, [osc, gain]);
  }

  function sfxPop() {
    var t0 = now();
    var out = outputNode();
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    var base = 420 * jitter();
    osc.frequency.setValueAtTime(base, t0);
    osc.frequency.exponentialRampToValueAtTime(base * 2.4, t0 + 0.12);

    envGain(gain, t0, 0.01, 0.3, t0 + 0.08, t0 + 0.18, 0.6);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t0);
    osc.stop(t0 + 0.2);
    cleanupAt(t0 + 0.2, [osc, gain]);
  }

  function sfxStamp() {
    // cartoon boing — pitch-bent triangle
    var t0 = now();
    var out = outputNode();
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'triangle';
    var base = 260 * jitter();
    osc.frequency.setValueAtTime(base * 0.6, t0);
    osc.frequency.exponentialRampToValueAtTime(base * 1.8, t0 + 0.09);
    osc.frequency.exponentialRampToValueAtTime(base * 0.9, t0 + 0.24);

    envGain(gain, t0, 0.015, 0.35, t0 + 0.15, t0 + 0.28, 0.6);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t0);
    osc.stop(t0 + 0.3);
    cleanupAt(t0 + 0.3, [osc, gain]);
  }

  function sfxSparkle() {
    // tiny 3-note bell arpeggio, high sine/triangle with shimmer
    var t0 = now();
    var out = outputNode();
    var baseFreq = 1400 * jitter();
    var ratios = [1, 1.26, 1.5]; // approx major-ish steps
    var nodes = [];
    ratios.forEach(function (r, i) {
      var start = t0 + i * 0.07;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = i === 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * r, start);

      // shimmer: quick upward vibrato via a fast tiny pitch tick
      osc.frequency.exponentialRampToValueAtTime(baseFreq * r * 1.03, start + 0.05);

      envGain(gain, start, 0.006, 0.2, start + 0.05, start + 0.22, 0.35);

      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.24);
      nodes.push(osc, gain);
    });
    cleanupAt(t0 + 0.3, nodes);
  }

  function sfxUndo() {
    // quick descending whoop
    var t0 = now();
    var out = outputNode();
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    var base = 700 * jitter();
    osc.frequency.setValueAtTime(base, t0);
    osc.frequency.exponentialRampToValueAtTime(base * 0.45, t0 + 0.18);

    envGain(gain, t0, 0.008, 0.28, t0 + 0.1, t0 + 0.2, 0.55);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t0);
    osc.stop(t0 + 0.22);
    cleanupAt(t0 + 0.22, [osc, gain]);
  }

  function sfxClear() {
    // soft downward sweep with filtered noise
    var t0 = now();
    var out = outputNode();
    var dur = 0.35;
    var noiseBuf = getNoiseBuffer(dur);
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    var baseFreq = 1800 * jitter();
    filter.frequency.setValueAtTime(baseFreq, t0);
    filter.frequency.exponentialRampToValueAtTime(200, t0 + dur);
    filter.Q.value = 0.7;

    var gain = ctx.createGain();
    envGain(gain, t0, 0.02, 0.25, t0 + dur * 0.4, t0 + dur, 0.4);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(t0);
    src.stop(t0 + dur);
    cleanupAt(t0 + dur, [src, filter, gain]);
  }

  function sfxWhoosh() {
    // band-passed noise swell
    var t0 = now();
    var out = outputNode();
    var dur = 0.4;
    var noiseBuf = getNoiseBuffer(dur);
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    var baseFreq = 500 * jitter();
    filter.frequency.setValueAtTime(baseFreq, t0);
    filter.frequency.exponentialRampToValueAtTime(baseFreq * 4, t0 + dur * 0.6);
    filter.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, t0 + dur);
    filter.Q.value = 1.2;

    var gain = ctx.createGain();
    envGain(gain, t0, 0.06, 0.3, t0 + dur * 0.55, t0 + dur, 0.45);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(t0);
    src.stop(t0 + dur);
    cleanupAt(t0 + dur, [src, filter, gain]);
  }

  function sfxBubble() {
    // filtered sine bloop with pitch rise
    var t0 = now();
    var out = outputNode();
    var osc = ctx.createOscillator();
    var filter = ctx.createBiquadFilter();
    var gain = ctx.createGain();
    osc.type = 'sine';
    var base = 320 * jitter();
    osc.frequency.setValueAtTime(base, t0);
    osc.frequency.exponentialRampToValueAtTime(base * 1.8, t0 + 0.14);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, t0);
    filter.Q.value = 2;

    envGain(gain, t0, 0.01, 0.25, t0 + 0.08, t0 + 0.18, 0.45);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(t0);
    osc.stop(t0 + 0.2);
    cleanupAt(t0 + 0.2, [osc, filter, gain]);
  }

  function sfxFirework() {
    // noise whoosh up then crackle burst of short noise ticks
    var t0 = now();
    var out = outputNode();
    var nodes = [];

    // whoosh up
    var whooshDur = 0.35;
    var noiseBuf = getNoiseBuffer(whooshDur);
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    var baseFreq = 400 * jitter();
    filter.frequency.setValueAtTime(baseFreq, t0);
    filter.frequency.exponentialRampToValueAtTime(baseFreq * 6, t0 + whooshDur);
    filter.Q.value = 1;
    var gain = ctx.createGain();
    envGain(gain, t0, 0.05, 0.25, t0 + whooshDur * 0.7, t0 + whooshDur, 0.35);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(t0);
    src.stop(t0 + whooshDur);
    nodes.push(src, filter, gain);

    // crackle burst: several very short filtered noise ticks
    var crackleStart = t0 + whooshDur * 0.75;
    var tickCount = 6;
    for (var i = 0; i < tickCount; i++) {
      var tickT = crackleStart + Math.random() * 0.3;
      var tickDur = 0.03 + Math.random() * 0.03;
      var tBuf = getNoiseBuffer(tickDur);
      var tSrc = ctx.createBufferSource();
      tSrc.buffer = tBuf;
      var tFilter = ctx.createBiquadFilter();
      tFilter.type = 'highpass';
      tFilter.frequency.value = 2000 + Math.random() * 2000;
      var tGain = ctx.createGain();
      envGain(tGain, tickT, 0.002, 0.2, tickT + tickDur * 0.3, tickT + tickDur, 0.3);
      tSrc.connect(tFilter);
      tFilter.connect(tGain);
      tGain.connect(out);
      tSrc.start(tickT);
      tSrc.stop(tickT + tickDur);
      nodes.push(tSrc, tFilter, tGain);
    }

    cleanupAt(crackleStart + 0.4, nodes);
  }

  function sfxTada() {
    // ~1.2s major-chord fanfare: stacked detuned triangles arpeggiating
    // C-E-G-C with a sparkle on top — the reward moment.
    var t0 = now();
    var out = outputNode();
    var nodes = [];
    var rootFreq = 523.25 * jitter(); // C5-ish
    var ratios = [1, 1.25, 1.5, 2]; // C E G C (major chord, root-relative)
    var noteGap = 0.11;

    ratios.forEach(function (r, i) {
      var start = t0 + i * noteGap;
      var freq = rootFreq * r;
      // two slightly detuned triangle oscillators per note for a warm, rich chorus
      [-4, 4].forEach(function (detune) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        osc.detune.setValueAtTime(detune, start);

        var noteDur = 0.9; // notes ring and overlap for fullness
        envGain(gain, start, 0.02, 0.22, start + 0.5, start + noteDur, 0.28);

        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + noteDur + 0.05);
        nodes.push(osc, gain);
      });
    });

    // final held chord swell underneath (root+third+fifth) for fullness
    var chordStart = t0 + ratios.length * noteGap;
    [1, 1.5, 2].forEach(function (r) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(rootFreq * r, chordStart);
      var dur = 0.55;
      envGain(gain, chordStart, 0.02, 0.18, chordStart + 0.25, chordStart + dur, 0.22);
      osc.connect(gain);
      gain.connect(out);
      osc.start(chordStart);
      osc.stop(chordStart + dur + 0.05);
      nodes.push(osc, gain);
    });

    // sparkle on top near the end
    var sparkleStart = t0 + 0.55;
    var sparkleRatios = [2, 2.5, 3];
    sparkleRatios.forEach(function (r, i) {
      var start = sparkleStart + i * 0.09;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(rootFreq * r, start);
      var dur = 0.3;
      envGain(gain, start, 0.008, 0.15, start + 0.12, start + dur, 0.25);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + dur + 0.05);
      nodes.push(osc, gain);
    });

    cleanupAt(t0 + 1.25, nodes);
  }

  var SOUND_MAP = {
    click: sfxClick,
    pop: sfxPop,
    stamp: sfxStamp,
    sparkle: sfxSparkle,
    undo: sfxUndo,
    clear: sfxClear,
    whoosh: sfxWhoosh,
    tada: sfxTada,
    bubble: sfxBubble,
    firework: sfxFirework
  };

  function play(name) {
    safe(function () {
      if (muted) return;
      if (!ctx || !masterGain) return; // not initialized — silent no-op
      var fn = SOUND_MAP[name];
      if (!fn) return; // unknown name: no-op
      if (ctx.state === 'suspended') {
        // best-effort resume; if it fails silently continue (may be silent
        // until a real user gesture calls init())
        safe(function () { ctx.resume(); });
      }
      fn();
    });
  }

  // ---------- startDraw / stopDraw: quiet continuous shimmer ----------

  function buildDrawLoop(brushId) {
    var t0 = now();
    var out = outputNode();
    if (!out) return null;

    var master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, t0);
    master.gain.exponentialRampToValueAtTime(0.03, t0 + 0.08); // fade in ~80ms

    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    var lfo = ctx.createOscillator();
    var lfoGain = ctx.createGain();
    lfo.type = 'sine';

    var nodes = [master, filter, lfo, lfoGain];
    var source; // either BufferSource (noise, looping) or Oscillator

    var character = brushId || 'default';

    if (character === 'crayon') {
      // scratchier noise
      var buf = getNoiseBuffer(1.0);
      var noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buf;
      noiseSrc.loop = true;
      filter.frequency.value = 1400;
      filter.Q.value = 0.5;
      lfo.frequency.value = 7; // fast subtle flutter
      lfoGain.gain.value = 300;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      noiseSrc.connect(filter);
      filter.connect(master);
      master.connect(out);
      noiseSrc.start(t0);
      lfo.start(t0);
      source = noiseSrc;
    } else if (character === 'neon') {
      // faint electric hum: detuned sine pair through lowpass
      var oscA = ctx.createOscillator();
      var oscB = ctx.createOscillator();
      oscA.type = 'sine';
      oscB.type = 'sine';
      oscA.frequency.value = 220;
      oscB.frequency.value = 220;
      oscB.detune.value = 12;
      filter.frequency.value = 900;
      filter.Q.value = 1;
      lfo.frequency.value = 5;
      lfoGain.gain.value = 40;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(master);
      master.connect(out);
      oscA.start(t0);
      oscB.start(t0);
      lfo.start(t0);
      nodes.push(oscA, oscB);
      source = oscA;
    } else if (character === 'sparkle') {
      // higher/brighter filtered noise shimmer
      var buf2 = getNoiseBuffer(1.0);
      var noiseSrc2 = ctx.createBufferSource();
      noiseSrc2.buffer = buf2;
      noiseSrc2.loop = true;
      filter.frequency.value = 4200;
      filter.Q.value = 0.8;
      lfo.frequency.value = 4;
      lfoGain.gain.value = 600;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      noiseSrc2.connect(filter);
      filter.connect(master);
      master.connect(out);
      noiseSrc2.start(t0);
      lfo.start(t0);
      source = noiseSrc2;
    } else {
      // default: gentle filtered noise pad
      var buf3 = getNoiseBuffer(1.0);
      var noiseSrc3 = ctx.createBufferSource();
      noiseSrc3.buffer = buf3;
      noiseSrc3.loop = true;
      filter.frequency.value = 2200;
      filter.Q.value = 0.6;
      lfo.frequency.value = 3.5;
      lfoGain.gain.value = 350;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      noiseSrc3.connect(filter);
      filter.connect(master);
      master.connect(out);
      noiseSrc3.start(t0);
      lfo.start(t0);
      source = noiseSrc3;
    }

    nodes.push(source);

    return {
      nodes: nodes,
      master: master,
      stopping: false
    };
  }

  function stopDrawLoopImmediate(loop) {
    if (!loop) return;
    for (var i = 0; i < loop.nodes.length; i++) {
      safe(function (n) {
        return function () {
          if (n.stop) safe(function () { n.stop(); });
          n.disconnect();
        };
      }(loop.nodes[i]));
    }
  }

  function startDraw(brushId) {
    safe(function () {
      if (muted) return;
      if (!ctx || !masterGain) return; // not initialized — no-op
      // Calling startDraw twice without stopDraw must not stack loops:
      // tear down any existing loop first (immediately, no fade — this is
      // an internal state-correction, not a user-facing stop).
      if (drawLoop) {
        stopDrawLoopImmediate(drawLoop);
        drawLoop = null;
      }
      drawLoop = buildDrawLoop(brushId);
    });
  }

  function stopDraw() {
    safe(function () {
      if (!drawLoop) return;
      var loop = drawLoop;
      drawLoop = null; // clear reference immediately so a fresh startDraw can't collide

      if (loop.stopping) return;
      loop.stopping = true;

      var t0 = now();
      var g = loop.master.gain;
      safe(function () {
        g.cancelScheduledValues(t0);
        var current = g.value;
        g.setValueAtTime(Math.max(current, 0.0001), t0);
        g.exponentialRampToValueAtTime(0.0001, t0 + 0.08); // fade out ~80ms
      });

      // fully silence + clean up after fade completes, no matter what
      setTimeout(function () {
        stopDrawLoopImmediate(loop);
      }, 120);
    });
  }

  // ---------- mute ----------

  function toggleMute() {
    muted = !muted;
    WB.sound.muted = muted;

    safe(function () {
      if (muted && drawLoop) {
        // immediately silence any active shimmer when muted
        stopDraw();
      }
      if (masterGain && ctx) {
        // Reflect mute at the master gain too, as a safety net for any
        // in-flight envelopes (belt & suspenders on top of outputNode()
        // gating new sounds).
        var t0 = now();
        masterGain.gain.cancelScheduledValues(t0);
        masterGain.gain.setValueAtTime(masterGain.gain.value, t0);
        masterGain.gain.linearRampToValueAtTime(muted ? 0 : 0.35, t0 + 0.05);
      }
    });

    return muted;
  }

  return {
    init: init,
    play: play,
    startDraw: startDraw,
    stopDraw: stopDraw,
    toggleMute: toggleMute,
    muted: false
  };

})();
