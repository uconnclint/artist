# WonderBrush — Magic Art Studio (SPEC)

A AAA-quality art creation web game for elementary kids (ages 5–10) on iPads and Chromebooks.

## Non-negotiables

- **Plain script tags, NO ES modules, NO build step.** Must work when `index.html` is double-clicked from disk (`file://`). Each file attaches to the global namespace `window.WB` (already initialized in index.html).
- **Touch-first.** Use Pointer Events only (`pointerdown/move/up/cancel` + `setPointerCapture`). Never mouse/touch events directly.
- **No external assets or network requests** except the Google Fonts link already in index.html (must degrade gracefully offline via fallback stack).
- **60fps on a baseline Chromebook.** Cap particle counts, cap `devicePixelRatio` at 2, avoid per-frame allocations where easy.
- **No text the kids must read to play.** Emoji + shape + color communicate everything. Tooltips/labels are decorative.

## Design language (all agents)

Tone: **candy toy-box** — like a premium Toca Boca / Duolingo app.
- Font: `'Fredoka', 'Baloo 2', ui-rounded, 'Comic Sans MS', sans-serif` (linked in index.html).
- App chrome: warm cream `#FFF6E9` with soft sky gradient accents; canvas area is the star.
- Buttons: BIG (min 56×56px touch targets), fully rounded, chunky "pressable" 3D look (solid bottom border 4–6px darker shade, translateY on :active). Bouncy transitions (`cubic-bezier(0.34, 1.56, 0.64, 1)`).
- Palette (CSS vars in style.css): coral `#FF6B6B`, sunshine `#FFD93D`, mint `#6BCB77`, sky `#4D96FF`, grape `#9B5DE5`, bubblegum `#F15BB5`, cream `#FFF6E9`, ink `#3A2E39`.
- Selected state: item scales up ~1.15, gets a thick ink outline + wiggle keyframe. Unmistakable at a glance.

## Files & ownership

| File | Owner | Purpose |
|---|---|---|
| `index.html` | ALREADY WRITTEN — do not restructure; you may not rename ids | DOM skeleton, script load order |
| `js/engine.js` | Agent A | canvas layers, pointer input, symmetry, undo, save, rAF loop |
| `js/brushes.js` | Agent A | all brush rendering + `WB.fx` particle system |
| `js/sound.js` | Agent B | Web Audio synth sounds, no audio files |
| `js/stamps.js` | Agent C | emoji stamps + painted background scenes |
| `css/style.css` + `js/ui.js` + `js/main.js` | Agent D | all styling, toolbar population, wiring, save/celebrate flows |

Script load order (already in index.html): `sound.js → stamps.js → brushes.js → engine.js → ui.js → main.js`.
Each file must be defensive: reference other WB modules only inside function bodies (call time), never at top level (load time), except where noted.

## Canvas architecture (Agent A implements)

Inside `#stage` (a `position:relative` div sized by CSS):

- `canvas#bg-canvas` — background scene (drawn by `WB.stamps.drawBackground`)
- `canvas#paint-canvas` — persistent artwork
- `canvas#fx-canvas` — particles/sparkles, cleared+redrawn every rAF frame

All three: absolutely positioned, fill the stage, backing store scaled by `min(devicePixelRatio, 2)`. On window resize/orientation change: resize backing stores, restore painting from latest snapshot (drawImage a cached offscreen copy — never lose kid art on rotate!).

### WB.engine API (engine.js)

```js
WB.engine = {
  init(stageEl),                    // set up canvases, listeners, rAF loop
  setTool(tool),                    // 'brush' | 'stamp'
  setBrush(id), setColor(hex), setSize(sizeId),   // sizeId: 'S'|'M'|'L' → brush px ~6/14/28
  setStamp(id),                     // stamp tool draws WB.stamps.draw() on tap
  setSymmetry(n),                   // 1 | 2 | 6 | 12 — rotational symmetry about canvas center
  setBackground(id),                // repaints bg-canvas via WB.stamps.drawBackground
  undo(), canUndo(), clearArt(),    // undo = snapshot stack (dataURL or offscreen canvas), max 25
  toDataURL(),                      // merged bg+paint PNG for saving
}
```

Behavior details:
- **Symmetry**: each input point becomes N points rotated about canvas center; each symmetric copy is an independent virtual stroke (brushes track per-stroke state via a strokeId). Symmetry=1 is normal painting.
- **Stamp tool**: on `pointerdown`, call `WB.stamps.draw(paintCtx, stampId, x, y, size, randomTiltRadians)` (apply symmetry copies too — 6 butterflies at once = WHOA), spawn a small `WB.fx.burst`, play `WB.sound.play('stamp')`. Snapshot for undo after.
- **Brush strokes**: snapshot for undo on stroke END (one undo step per stroke/stamp). Also `startDraw`/`stopDraw` sound hooks.
- **Stage**: `touch-action: none` (set in CSS too), `preventDefault` on pointer events, ignore multi-touch beyond first pointer (but don't crash — track by pointerId). Coalesced events (`getCoalescedEvents`) when available for smooth fast strokes.
- rAF loop calls `WB.fx.update(dt)` + `WB.fx.render(fxCtx)` and any ambient twinkle. Pause loop when `document.hidden`.

### WB.brushes + WB.fx API (brushes.js)

```js
WB.brushes.list = [ { id, emoji, name, usesColor } ]  // see roster below
// Stroke lifecycle — engine calls with CSS-pixel coords:
WB.brushes.strokeStart(strokeId, brushId, x, y, opts)
WB.brushes.strokePoint(strokeId, x, y, opts)   // opts: {color, size, ctx, w, h}
WB.brushes.strokeEnd(strokeId, opts)

WB.fx = {
  update(dt), render(ctx),
  burst(x, y, {kind, color, count}),   // kinds: 'sparkle','confetti','pop','firework'
  clearAll(),
}
```

**Brush roster** (this is the WOW core — make every one feel magical):
1. `marker` 🖊️ — smooth round marker, the reliable default (usesColor: true)
2. `rainbow` 🌈 — hue cycles along the stroke, slight width taper, soft glow
3. `sparkle` ✨ — draws soft color line AND continuously spawns twinkling star particles that live 1–2s on fx layer; some sparkles persist subtly baked onto paint layer
4. `neon` 💡 — bright core + heavy same-color shadowBlur halo, looks electric especially on dark scenes
5. `bubbles` 🫧 — trail of translucent circles with white rim highlight, varied sizes, gentle upward drift on fx layer before "settling" onto paint
6. `galaxy` 🌌 — dark-to-violet-to-cyan gradient band with white star speckles baked in
7. `crayon` 🖍️ — textured, slightly jittered multi-pass line, waxy paper feel
8. `splatter` 🎨 — Jackson-Pollock dots scattered around the path, size-varied
9. `firework` 🎆 — tap-to-launch: rocket streaks up from tap point on fx layer, explodes into a color burst; final burst pattern bakes lightly onto paint layer. Drag = multiple launches (throttled).
10. `eraser` 🧼 — destination-out round eraser

All brushes must interpolate between move points (no gaps on fast strokes) and be size-scaled by opts.size.

### WB.sound API (sound.js — Agent B)

Pure Web Audio synthesis (one shared AudioContext, master gain, gentle compressor). Cheerful, soft, toy-like — NEVER harsh/loud. All ≤ 400ms except tada.

```js
WB.sound = {
  init(),                 // safe to call repeatedly; call/resume on first user gesture
  play(name),             // 'click','pop','stamp','sparkle','undo','clear','whoosh','tada','bubble','firework'
  startDraw(brushId), stopDraw(),   // very quiet airy shimmer loop while drawing (LFO'd filtered noise); distinct feel per brush is a bonus
  toggleMute(),           // returns new muted state (bool); also WB.sound.muted
}
```
Sound sketches: click=woodblock tick; pop=pitch-rising sine blip; stamp=cartoon boing (pitch envelope); sparkle=tiny bell arpeggio; tada=major-chord fanfare ~1.2s with shimmer; undo=descending whoop; clear=soft sweep; firework=noise whoosh+crackle; bubble=filtered sine bloop. Randomize pitch ±10% per play so repeats feel alive. Handle iOS: resume context inside a user-gesture call path.

### WB.stamps API (stamps.js — Agent C)

Stamps are **emoji rendered via canvas fillText** — crisp, colorful, zero assets. Add a subtle drop shadow, and a white rounded-star "sticker" backing behind each? NO backing — just emoji + shadow, cleaner.

```js
WB.stamps = {
  list: [ {id, emoji, name} ],          // 12 stamps: ⭐ ❤️ 🌈 🦋 🌸 🚀 🐱 🦖 ☀️ 🦄 🍦 ⚽
  draw(ctx, id, x, y, size, rotation),  // size = target height px (~40–120); centered at x,y; slight rotation
  backgrounds: [ {id, emoji, name} ],   // see list below
  drawBackground(ctx, id, w, h),        // paints full scene, gradient-based, NO emoji in backgrounds — painterly canvas art
}
```

**Backgrounds** (each a genuinely beautiful painted scene using gradients/shapes — this is craft, take your time):
- `paper` 📄 soft warm white w/ faint grain dots (default)
- `night` 🌙 deep navy→indigo sky, glowing moon, scattered stars (neon/sparkle brushes pop here)
- `meadow` 🌄 sunny sky, rolling green hills, distant fluffy clouds
- `ocean` 🌊 teal→deep blue underwater light rays + rising bubble dots
- `space` 🪐 near-black w/ nebula color clouds (magenta/cyan wisps) + starfield
- `sunset` 🌅 orange→pink→violet bands, silhouette hills, sun disc
- `chalkboard` 🖤 dark slate green-black w/ subtle chalk dust texture

Draw at given w,h (CSS pixels; ctx already DPR-scaled by engine). Deterministic randomness (seeded or fixed arrays) so redraws on resize look identical.

## UI (Agent D: style.css + ui.js + main.js)

Layout (landscape-first, must also work portrait):
- **Left rail**: brush buttons (populated from `WB.brushes.list` — emoji + name), then a divider, then stamp buttons (`WB.stamps.list`). Scrollable if overflow (hide scrollbar, add subtle fade cue).
- **Right rail**: color palette (12 chunky swatches: `#FF6B6B #FF9F45 #FFD93D #6BCB77 #4D96FF #9B5DE5 #F15BB5 #8B5A2B #3A2E39 #FFFFFF #9AD0EC #B5E48C`), size picker (3 dots S/M/L), symmetry picker (1✏️ / 2🪞 / 6❄️ / 12🌸 — the magic feature, make it prominent with a "magic mirror" vibe).
- **Top bar**: logo "WonderBrush 🖌️" (decorative), background scene picker (row of emoji chips), then: undo ↩️, clear 🗑️, mute 🔊, save 💾, and the big rainbow **TA-DA! ⭐** button.
- **Center**: `#stage` fills remaining space, white rounded card w/ chunky ink border + playful shadow.

Behaviors (ui.js):
- Populate rails/pickers dynamically from WB lists at init. Selecting a brush sets tool 'brush'; tapping a stamp sets tool 'stamp'. Exactly one selected item per group, animated selection.
- Every button press: `WB.sound.play('click')` (or semantically better sound) + press animation.
- **Clear**: first tap wiggles the button + turns it into ❗️ confirm state for 3s; second tap actually clears (kids fat-finger). Play 'clear'.
- **Save 💾**: get `WB.engine.toDataURL()`; show a modal "frame" with the artwork image displayed (so iPad users can long-press → Save Image), plus a Download button (`<a download="my-wonderbrush-art.png">`) for Chromebooks, plus close ✖️.
- **TA-DA ⭐**: full-screen DOM confetti rain (CSS-animated colored pieces, ~80, staggered, 2.5s, then removed) + `WB.sound.play('tada')` + brief "Amazing!! 🎉" bouncy banner. Also calls `WB.fx.burst` a few times over the canvas.
- Mute toggles 🔊/🔇 via `WB.sound.toggleMute()`.
- First `pointerdown` anywhere: `WB.sound.init()`.
- Landscape <900px & portrait: rails become horizontal scrollable strips (top-bar stays); everything still ≥48px touch targets.
- `main.js`: waits DOMContentLoaded, `WB.engine.init(stage)`, sets defaults (marker, coral, M, symmetry 1, paper bg), then `WB.ui.init()`.

CSS: honor the design language above. Add delight: logo letters gently bob, selected symmetry chip slowly spins, TA-DA button has animated rainbow gradient border. `user-select:none` everywhere, `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation` on all buttons (and `none` on #stage). Prevent pinch-zoom & pull-to-refresh (`overscroll-behavior: none` on body).

## Acceptance checklist (every agent self-verifies)

- No console errors when loaded via a static server AND via file://.
- No top-level cross-module references (only inside functions).
- All coordinates in CSS pixels; only the engine touches DPR.
- Works with only ONE finger logic; extra touches ignored gracefully.
- Nothing blocks: no alert/confirm/prompt.
