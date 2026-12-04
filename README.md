# 🏕️ LITTLE SURVIVALISTS

An interactive educational adventure game for children (ages 6–10) that teaches
everyday survival skills through missions, exploration and decision-making.

**Status: foundation phase.** The full navigation shell, shared architecture and
all six screens are built and working. Real chapter gameplay missions are **not**
built yet — each mission currently shows a shared interactive placeholder.

---

## Run it

Serve the folder over HTTP (ES modules do not work from `file://`):

```powershell
# Windows (PowerShell is bundled with the project)
powershell -NoProfile -ExecutionPolicy Bypass -File serve.ps1
# then open http://localhost:8612
```

Any static server works (`npx serve`, `python -m http.server`, etc.).

> **Important:** the app must be served from the site root (the folder that
> contains `index.html`) because all internal module imports use root-absolute
> paths (`/js/...`). See "Known limitations".

---

## Project structure

```
little-survivalists/
├── index.html                 # single-page entry point
├── serve.ps1                  # dev static server (PowerShell)
├── css/
│   ├── variables.css          # design tokens (colours, type, radii, motion)
│   ├── base.css               # reset, typography, buttons
│   ├── layout.css             # app shell, top bar, grids, responsive rules
│   ├── components.css         # cards, mascots, bubbles, stage, toast, confetti
│   └── screens.css            # per-screen styles only
├── js/
│   ├── main.js                # bootstrap: imports chapters, registers routes, starts router
│   ├── game/                  # SHARED game code (chapter-independent)
│   │   ├── core/
│   │   │   ├── dom.js         # h() element builder + mount()
│   │   │   ├── events.js      # app-wide event bus (Topics contract)
│   │   │   ├── state.js       # progress state + localStorage persistence + actions
│   │   │   ├── router.js      # hash routes, history API, character guard
│   │   │   └── registry.js    # chapter catalogue (chapters self-register)
│   │   ├── components/        # reusable UI: topbar, stage, narrator, explorer,
│   │   │                      # characters, mission-paths (placeholder), feedback
│   │   └── screens/           # the six screens (menu, character, chapters,
│   │                          # chapter-intro, mission, chapter-complete)
│   └── chapters/              # CHAPTER-SPECIFIC code (independent by design)
│       ├── chapter1/          # The Wild Woods      (theme: being lost outdoors)
│       │   ├── chapter1.js    # definition: scene tokens, narrator, missions list
│       │   ├── environments/  # (future) chapter-specific environment logic
│       │   └── missions/      # (future) real mission modules
│       ├── chapter2/          # Safe & Smart at Home (household safety)
│       ├── chapter3/          # Splashy Water Ways   (water safety)
│       └── chapter4/          # Sunny Peak Expedition (weather & sun)
└── assets/                    # images/icons/audio (currently unused, emoji art)
```

## Architecture in one paragraph

Each screen is a **pure render function** returning a DOM node, registered with
the **router** (`registerRoute`). Screens never mutate game state directly —
they call **state actions** (`selectCharacter`, `completeMission`,
`completeChapter`) which persist to `localStorage` and emit events on the
**event bus**. Chapters self-register their definition (theme, scene colours,
narrator, mission list) into the **registry** at import time, so shared screens
can render any chapter without chapter-specific code. The selected **character**
lives in state and is rendered by the shared `explorer()` component, guaranteeing
visual consistency across all chapters.

## The six screens

1. **Main menu** — logo, tagline, Play / Continue (detects returning player).
2. **Character selection** — Maya 👧🏽 / Leo 👦🏻; choice persists everywhere.
3. **Chapter selection** — four chapter cards with lock state and mission dots.
4. **Chapter intro** — full-width environment stage, narrator mascot with speech
   bubble, "you will learn" line, Start Mission button.
5. **Mission gameplay** — generic mission host; renders the chapter's mission
   module if it has one, otherwise the interactive placeholder.
6. **Chapter completion** — confetti, stats (missions/stars/medals), badge grid,
   next-chapter navigation, linear unlock of the following chapter.

## How to add a real mission (the contract)

Each chapter's `missions` array holds three entries. To implement one, add a
module in `js/chapters/chapterN/missions/` and give the entry a `render`
function following the placeholder contract:

```js
// js/chapters/chapter1/missions/mission-1.js
import { h } from '/js/game/core/dom.js';

export function render({ chapterId, missionIndex, onComplete }) {
  // build interactive UI; call onComplete() when the player finishes
  return h('div', {}, /* ... */);
}
```

Then reference it in `chapter1.js`:

```js
import * as mission1 from './missions/mission-1.js';
// ...
missions: [
  { title: 'The Twisty Trail', render: mission1.render },
  { title: 'Silly Snacks' },      // still placeholder
  { title: 'Find Me Flag' },      // still placeholder
],
```

`onComplete` handles star awarding, progression, toasts and navigation —
mission modules only worry about their own gameplay and feedback.

## Known limitations (current phase)

- **Missions are placeholders.** All 12 missions use the same demo choice UI.
  No chapter-specific gameplay exists yet.
- **Root-absolute imports.** All internal imports use `/js/...` paths. This was
  required for the embedded test browser used during development; it means the
  game must be served from the site root. If you later deploy under a
  sub-path, either add a `<base>` tag or rewrite the import specifiers to
  relative paths (the failure mode of `../`-style relative specifiers was
  specific to the embedded browser, not to normal Chrome/Firefox/Safari).
- **Art is emoji-based.** No image assets yet; `assets/` is empty. The 2.5D
  stage, mascots, characters and props are all styled emoji, which keeps the
  build dependency-free but limits art direction. Swapping in real art later
  only touches `stage.js`, `characters.js` and the chapter definitions.
- **No audio.** `assets/audio/` exists but nothing plays sound yet.
- **No build system.** Plain ES modules, no bundler, no framework. Fine for a
  game this size; a bundler can be added later without restructuring.
- **Progress is per-browser.** `localStorage` only; no accounts or cloud sync.
- **Deep links to chapter screens are not restorable.** `#/chapter-intro`,
  `#/mission` and `#/chapter-complete` need params that live only in history
  state, so a reload from those hashes falls back to the chapter map.
- **Tested in the ILMUcode embedded browser.** Verified: full flow
  (menu → character → chapters → intro → 3 missions → completion → next
  chapter), wrong-answer feedback, locked-chapter toast, reload persistence.
  Not yet tested in other browsers or touch devices.
