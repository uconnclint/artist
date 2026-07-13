# WonderBrush — Art Asset Generation Guide

Everything here replaces the placeholder **emoji** currently used in the game with real, cohesive illustrated artwork. Feed the prompts below to ChatGPT's image generator (GPT‑4o / DALL·E).

There are **40 assets** across 6 groups. Do the **Stamps** group first — those are the child's actual artwork stamped onto the canvas, so they matter most.

---

## How to use this file

1. **Paste the "Master Style" block once** at the start of your ChatGPT session so every image shares one look. Then paste an individual asset prompt for each image.
2. Generate **one asset per message**. Ask for a **square image on a transparent background**. If ChatGPT gives you a filled backdrop anyway, reply: *"Same image, fully transparent background, subject only, no backdrop, no shadow baked into the edges."*
3. **Save each file with the exact filename** listed (lowercase, `.png`) into the folder shown. The filenames match the game's internal IDs, so wiring them in later is a drop‑in.
4. Generate at **1024×1024** for crispness; the game downscales. (The logo wordmark is the one wide asset.)
5. **No text or letters inside any image** unless the asset explicitly says so (only the logo does).

> Note: these assets are **art only**. Swapping them into the running game is a small code change (pointing the brush/stamp/scene lists and the toolbar buttons at `<img>`/background‑image instead of emoji). Ask me to do that wiring once you've generated the set — or a first batch — and I'll update the code and verify it in the browser.

---

## Master Style (paste this once, keep it pinned)

> **Art direction for a premium kids' art game called WonderBrush (ages 5–10), quality bar of Toca Boca / Sago Mini / Duolingo.**
> Style: **soft‑3D "squishy vinyl toy" illustration** — smooth rounded volumes, gentle gradient shading, soft glossy highlights, subtle ambient occlusion, friendly and huggable. Thick chunky forms, no sharp corners. **No hard black outlines**; if any edge definition is needed use a soft darker tone of the object's own color. Optional thin **warm‑white die‑cut "sticker" rim** around the subject so it pops on dark backgrounds. Big, bold, joyful, instantly readable at small sizes.
> Lighting: soft top‑left studio light, one gentle contact shadow directly under the subject (unless the asset says transparent/no shadow).
> Palette (use these, stay candy‑bright and saturated): coral `#FF6B6B`, sunshine yellow `#FFD93D`, mint green `#6BCB77`, sky blue `#4D96FF`, grape purple `#9B5DE5`, bubblegum pink `#F15BB5`, cream `#FFF6E9`, soft ink `#3A2E39`.
> Composition: single subject, **centered**, facing forward, with **generous padding** (subject fills ~70% of the frame). Square 1:1. **Transparent background. No text, no letters, no words, no watermark, no border frame.**

---

## Global technical specs

| Setting | Value |
|---|---|
| Format | PNG, transparent background |
| Source size | 1024×1024 (square) — logo wordmark is the exception |
| Padding | Subject ~70% of frame, centered |
| Text in image | None (except the logo wordmark) |
| Consistency | Same style/palette/lighting across all 40 |

---

## Asset catalog (filenames & placement)

| # | Group | File | Replaces emoji | Priority |
|---|---|---|---|---|
| 1–12 | Stamps | `assets/stamps/<id>.png` | the canvas stamps | ⭐ Highest |
| 13–22 | Brush icons | `assets/brushes/<id>.png` | left‑rail brush buttons | High |
| 23–29 | Scene chips | `assets/scenes/<id>.png` | top‑bar background picker | Medium |
| 30–33 | Symmetry icons | `assets/ui/sym-<n>.png` | right‑rail magic‑mirror picker | Medium |
| 34–39 | Toolbar/modal icons | `assets/ui/<name>.png` | undo/clear/sound/save/download/close | Medium |
| 40 | Logo | `assets/logo/wordmark.png` | header "WonderBrush 🖌️" | Low |

IDs are exact — use them verbatim as filenames.

---

# GROUP 1 — Stamps ⭐ (12) → `assets/stamps/`

These get stamped directly onto the child's canvas at up to ~240px, and appear over **any** background including dark night/space scenes — so give each a **thin warm‑white sticker rim + soft drop shadow** so it always pops. Transparent background around the rim.

**`star.png`** — A plump 5‑point cartoon star, sunshine‑yellow `#FFD93D` with a soft golden gradient and a glossy highlight top‑left, gently rounded points, tiny happy sparkle. Warm‑white sticker rim.

**`heart.png`** — A chubby glossy heart in coral‑to‑bubblegum gradient (`#FF6B6B → #F15BB5`), soft 3D bulge, bright highlight, super friendly. Warm‑white sticker rim.

**`rainbow.png`** — A cheerful arched rainbow with 5–6 chunky candy bands (coral, sunshine, mint, sky, grape), rounded ends, two small fluffy cream clouds at its feet. Soft 3D, glossy. Warm‑white sticker rim.

**`butterfly.png`** — A cute symmetrical butterfly, top‑down, wings in sky‑blue and bubblegum‑pink with soft gradient patterns and little dots, tiny smiling body, gentle antennae. Soft 3D vinyl. Warm‑white sticker rim.

**`flower.png`** — A happy 6‑petal daisy‑style flower, petals bubblegum‑pink `#F15BB5`, round sunshine‑yellow center with a tiny smile, two small mint leaves. Glossy soft‑3D. Warm‑white sticker rim. (internal id: `blossom`) — **save as `blossom.png`**

**`rocket.png`** — An adorable stubby cartoon rocket ship pointing up‑right, cream body with coral fins and nose cone, round porthole window (sky‑blue glass), a puff of soft flame/cloud at the base. Soft 3D. Warm‑white sticker rim.

**`cat.png`** — A cute round‑faced kitten, front‑facing, soft grey‑and‑cream fur, big friendly eyes, tiny pink nose, gentle smile, little triangle ears. Squishy vinyl‑toy look. Warm‑white sticker rim.

**`dino.png`** — A chubby friendly cartoon T‑rex, mint‑green `#6BCB77`, standing, tiny arms, rounded back plates, big happy eyes, little smile (not scary). Soft 3D. Warm‑white sticker rim.

**`sun.png`** — A beaming smiling sun, sunshine‑yellow core with a warm orange gradient, chunky rounded rays, rosy cheeks, cheerful face. Glossy soft‑3D. Warm‑white sticker rim.

**`unicorn.png`** — A magical baby unicorn head, cream/white, pastel rainbow mane (pink, sky, mint, grape), a glossy golden spiral horn, big sparkly eyes, tiny smile. Soft 3D, extra sparkle. Warm‑white sticker rim.

**`icecream.png`** — A happy ice‑cream cone with two scoops (bubblegum‑pink + mint), a cherry on top, waffle cone in warm tan, tiny drip, cute face on the top scoop. Soft 3D. Warm‑white sticker rim. (id: `icecream`)

**`ball.png`** — A bouncy classic soccer ball, clean white with soft ink‑grey pentagons, gentle 3D sphere shading and a glossy highlight. Warm‑white sticker rim.

---

# GROUP 2 — Brush icons (10) → `assets/brushes/`

Small round‑ish button icons (shown ~48–92px). Each should read instantly as *what the brush does*. Keep them as little glossy soft‑3D objects, centered, transparent background, soft contact shadow. A short candy‑colored **paint swipe/stroke** beneath or beside the tool helps communicate "this is a brush."

**`marker.png`** — A chunky rounded marker pen tilted diagonally, cream barrel with a coral cap and soft‑ink tip, drawing a smooth coral paint swipe. Reliable, classic.

**`rainbow.png`** — A marker/brush drawing a glossy multi‑color rainbow swipe (coral→sunshine→mint→sky→grape), the stroke itself is the hero. Playful.

**`sparkle.png`** — A magic wand or brush tip surrounded by twinkling 4‑point stars in sunshine‑yellow and white, with a soft glittery pink‑purple stroke. Sparkly and magical.

**`neon.png`** — A brush drawing a glowing electric‑bright stroke (bubblegum‑pink or sky‑blue) with a luminous halo/glow, on the tool's own transparent bg. Looks like it lights up.

**`bubbles.png`** — A cluster of translucent soap bubbles with white rim highlights and a small specular dot, drifting from a brush tip. Light and airy, sky‑blue tints.

**`galaxy.png`** — A brush painting a deep violet‑to‑cyan cosmic ribbon speckled with tiny white stars. Dreamy space swirl.

**`crayon.png`** — A classic chunky wax crayon tilted diagonally, coral wrapper, waxy tip, drawing a slightly textured coral scribble. Cozy and tactile.

**`splatter.png`** — A painty splat/burst of multi‑color dots and blobs (mint, sky, coral, sunshine) radiating from a center, energetic Jackson‑Pollock feel. Fun and messy.

**`firework.png`** — A bright exploding firework burst — radial streaks and sparks in gold, pink, and sky‑blue against transparency, with a little rocket trail. Celebratory.

**`eraser.png`** — A cute chunky soft‑3D eraser (rounded pink/white block) gently wiping away a faint grey scribble. Clean and friendly.

---

# GROUP 3 — Scene chips (7) → `assets/scenes/`

Small **square rounded‑tile thumbnails** that preview each background scene (shown ~48px in the top bar). These CAN have a filled background (they represent a scene), rounded‑square 1:1, soft‑3D miniature‑diorama look, no text. Match the in‑game scene.

**`paper.png`** — A clean warm‑cream sheet of drawing paper tile with a faint dotted texture and a tiny folded corner. Soft and simple.

**`night.png`** — A deep navy‑to‑indigo night sky tile with a glowing cream crescent/full moon and a few soft twinkling stars.

**`meadow.png`** — A sunny tile: bright sky‑blue top, rolling mint‑green hills, one fluffy cream cloud. Cheerful.

**`ocean.png`** — An underwater tile: teal‑to‑deep‑blue gradient, a few rising bubbles and soft diagonal light rays.

**`space.png`** — A cosmic tile: near‑black with magenta/cyan nebula wisps, a scatter of stars, one little ringed planet.

**`sunset.png`** — A warm tile: horizontal orange→pink→violet gradient sky, a glowing low sun, dark silhouette hills.

**`chalkboard.png`** — A dark slate‑green chalkboard tile with a faint chalk‑dust texture and a soft wiped smudge. (id: `chalkboard`)

---

# GROUP 4 — Symmetry / "Magic Mirror" icons (4) → `assets/ui/`

The game's signature feature: paint mirrored/kaleidoscopic. Icons ~66px, glossy soft‑3D, transparent bg, candy palette. Should feel *magical*.

**`sym-1.png`** — A single friendly paintbrush or one small dot/stroke — meaning "normal, one of me." Simple, grape‑purple accent.

**`sym-2.png`** — Two mirrored shapes facing each other across a soft vertical mirror line (a sparkly hand‑mirror motif) — "mirror / double." Bubblegum‑pink + sky.

**`sym-6.png`** — A pretty 6‑fold snowflake / mandala made of candy‑colored petals radiating from a center — "six‑way magic." Sky‑blue + white, sparkly.

**`sym-12.png`** — A lush 12‑fold flower mandala, many rounded rainbow petals in a full radial bloom — "twelve‑way super magic." Maximal and dazzling.

---

# GROUP 5 — Toolbar & modal icons (6) → `assets/ui/`

Chunky glossy soft‑3D **button icons**, ~50px, transparent bg, centered, candy palette, no text. Friendly and obvious to a 6‑year‑old.

**`undo.png`** — A bold rounded curved "undo" arrow looping counter‑clockwise, sky‑blue `#4D96FF`, glossy. Means "go back."

**`clear.png`** — A cute chunky trash can / bin with a rounded lid, mint‑green body, a tiny lift on the lid. Means "start over." (Friendly, not alarming.)

**`sound-on.png`** — A rounded speaker with two happy sound waves, sunshine‑yellow, glossy. Means "sound is on."

**`sound-off.png`** — The same rounded speaker but with a soft coral "no" slash and no waves. Means "muted." (Keep it visually paired with `sound-on`.)

**`save.png`** — A cute save icon: either a chunky floppy disk or a framed picture with a down‑arrow, grape‑purple + cream, glossy. Means "keep my art."

**`download.png`** — A rounded down‑arrow landing into a tray/box, mint‑green, glossy. Means "download."

**`close.png`** — A soft rounded "X" in a friendly circle, coral, glossy. Means "close."

---

# GROUP 6 — Logo (1) → `assets/logo/`

**`wordmark.png`** — **The one asset WITH text.** A playful, bouncy, rounded custom wordmark reading **"WonderBrush"** in a chunky friendly rounded typeface, each letter candy‑colored (alternating coral, sunshine, mint, sky, grape, bubblegum) with soft‑3D bevel and a warm‑white outline. A cute glossy paintbrush with a coral‑paint tip sits as the dot/flourish at the end, mid‑swipe. **Wide/landscape image (about 4:1, e.g. 2048×512), transparent background, no backdrop.** Joyful, premium, storybook‑app feel.

---

## Suggested generation order

1. **Group 1 — Stamps** (the visible artwork; biggest quality payoff)
2. **Group 2 — Brush icons**
3. **Group 3 — Scene chips**
4. **Groups 4 & 5 — UI + symmetry icons** (do these together; they share the button style)
5. **Group 6 — Logo**

After a batch is generated and dropped into the `assets/` folders, ping me and I'll wire them into the game (replacing the emoji rendering) and verify it live in the browser.
