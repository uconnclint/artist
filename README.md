# WonderBrush 🖌️ — Magic Art Studio

A AAA-quality art creation web game for elementary kids (ages 5–10), built for **iPads and Chromebooks**. No installs, no accounts, no assets to download — pure HTML5 canvas and Web Audio.

## Play it

Any of these work:

- **Double-click `index.html`** — runs straight from disk, even offline.
- **Any static host** — drop the folder on GitHub Pages, Netlify, a school server, etc.
- **Local server** — `python3 -m http.server 8123` in this folder, then open `http://localhost:8123`.

Works best in landscape. Touch, mouse, and stylus all supported.

## The magic ✨

- **10 magic brushes** — marker, rainbow, sparkle (leaves twinkling stars), neon glow, bubbles, galaxy ribbon, crayon, paint splatter, tap-to-launch **fireworks**, and eraser.
- **Kaleidoscope symmetry** (✏️1 / 🪞2 / ❄️6 / 🌸12) — one finger-drag paints instant mandalas. Stamp a butterfly in 🌸12 mode and get a ring of twelve.
- **12 stamps** that pop in with a boing — star, heart, rainbow, butterfly, flower, rocket, cat, dino, sun, unicorn, ice cream, ball.
- **7 painted scenes** — paper, night sky, meadow, ocean, outer space, sunset, chalkboard. Neon and fireworks look incredible on the dark ones.
- **Living canvas** — sparkles keep twinkling after you draw.
- **Sound** — every pop, boing, and fanfare is synthesized live in Web Audio (mute button included, for classrooms).
- **TA-DA! ⭐** — confetti celebration for finished masterpieces.
- **Save 💾** — download on Chromebooks; on iPad, long-press the picture and "Save Image".
- **Undo, two-tap-confirm clear**, and art that survives screen rotation.

## Tech notes

Plain HTML/CSS/JS, no build step, no dependencies (one optional Google Fonts link with graceful fallback). Files:

| File | What it is |
|---|---|
| `index.html` | DOM skeleton and script load order |
| `js/engine.js` | Canvas layers, pointer input, symmetry, undo, save |
| `js/brushes.js` | Brush rendering + particle FX system |
| `js/stamps.js` | Stamps + painted background scenes |
| `js/sound.js` | Web Audio synthesized sound effects |
| `js/ui.js`, `js/main.js`, `css/style.css` | UI, wiring, candy toy-box styling |

See `SPEC.md` for the full architecture contract.
