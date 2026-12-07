# 🏕️ Little Survivalists

**Screen time that builds real-world habits for kids, and peace of mind for parents.**

*Little Survivalists* is an interactive, storybook-styled educational web adventure designed for children (ages 6–12) to practice everyday safety, smart decision-making, and practical life skills through calm, hands-on mini-games—with gentle feedback and zero harsh fail screens.

Built for the **YTL AI Labs Hackathon** using **ILMUcode**.

---

## 🌟 Why Little Survivalists?

Busy parents often juggle work and daily responsibilities, leaving fewer face-to-face moments to coach kids on practical everyday life skills. *Little Survivalists* transforms solo tablet/computer time into safe, self-guided learning across 4 familiar Malaysian-inspired environments—guided by friendly animal mentors and reinforced by real-world challenges kids can try at home with their parents.

---

## 🗺️ Adventure Chapters (4 Worlds, 12 Interactive Missions)

### 🛒 Chapter 1: Pekan Ceria (Shopping & Smart Choices)
*Narrator: **Milo the Shop Cat** 🐱*
1. **What's in My Backpack?** — Tap-or-drag packing mini-game teaching kids to pick 3 essential items over distractions with animated packing feedback.
2. **Needs or Wants?** — Shelf-sorting challenge distinguishing everyday necessities from impulse wants.
3. **The Little Shopper** — Interactive checkout and coin-matching purchase activity.

### ⛺ Chapter 2: Tapak Perkhemahan (Campsite Safety Scouts)
*Narrator: **Kiki the Camp Raccoon** 🦝*
1. **Camp Safety Detectives** — Spot 4 hidden campsite hazards and resolve each via tactile mini-games: *Hold-to-Douse* campfire safety, timing-bar tent peg hammering, 2-step axe sheathing & crate storage, and scrub-and-rinse hygiene.
2. **Safe Camping Adventures** — 3 reflex and safety scenarios: navigating a *Stormy Trail* without slipping into puddles, *Freeze & Step Back* wildlife encounter hold-mechanic, and blowing the 3-blast *S.T.O.P. Whistle*.
3. **My Safety Team (Emergency Aid & Gear Check)** — 3 sequential scout tasks: assembling a first-aid kit in proper order (*Clean Water → Antiseptic → Plaster*), cooling campfire ashes from 85°C down to 20°C (*Cold-Out Ashes*), and securing 3 lashing knots on packed gear.

### 🌿 Chapter 3: Hutan Rimba (Rainforest & Wildlife)
*Narrator: **Rio the Hornbill** 🦜*
1. **Clean Up the Jungle** — Eco-sorting drag-and-drop game separating recyclables, food waste, and general litter.
2. **The Jungle Trail Adventure** — Binoculars zoom navigation across 5 branching forest trail forks (avoiding hornets, rapids, and landslides to reach the waterfall safely).
3. **Who Lives in Hutan Rimba?** — Malaysian wildlife discovery featuring Tapir, Sunbear, and Harimau feeding activities, a Wildlife Diet Quiz, and collectible polaroid snapshots.

### 🍲 Chapter 4: Dapur Rimba (Outdoor Kitchen & Hygiene)
*Narrator: **Momo the Kitchen Monkey** 🐒*
1. **Catch Fish and Gather Sandwich Ingredients** — Interactive fishing and ingredient-gathering card adventure.
2. **Clean and Prepare Ingredients** — Step-by-step handwashing hygiene (*dirty → soapy → wet → clean*) and safe food prep.
3. **Prepare the Camping Meal** — Drag-and-drop sandwich stacking mini-game to assemble a nutritious outdoor meal.

---

## ✨ Key Features

- **🧭 Custom Scout Avatars & Guided Journey:** Choose between **Pengakap** or **Pandu Puteri** scouts, follow the S.T.O.P. safety intro from *Rumah Kita*, and watch animated SVG footstep trails unlock across the island map.
- **🛡️ Parent Insights & Controls (`Parents` Modal):** Accessible from the topbar on any screen—displays player stats, 4 dynamically calculated life-skill mastery bars, and a 2-step **Reset All Progress** control.
- **📖 Interactive Scout Field Guide:** A filterable storybook handbook on the Adventure Map containing 8 illustrated survival rules (2 per chapter) that unlock as missions are completed, each paired with a **"Real-Life Practice"** challenge for kids to try at home.
- **💡 Dwell-Aware Gentle Hint System:** Automatically detects a 12-second pause on any mission screen and highlights the next interactive target with a soft golden pulse (`reduced-motion` aware) so kids never get stuck.
- **🔊 Zero-Dependency Synthesized Audio:** Real-time Web Audio API sound effects (pops, chimes, campfire sizzle, thunder, whistle, rope cinch, and celebration fanfare) with an instant topbar mute toggle.
- **🏆 Printable Grand Scout Graduation Certificate:** Awards a personalized certificate upon earning all 4 chapter badges, complete with a medal ribbon, skills strip, and print-ready layout (`window.print()`).

---

## 📁 Project Structure

```text
little-survivalists/
├── index.html                  # Single-page entry point (#app mount, ES modules)
├── serve.ps1                   # Local PowerShell static dev server
├── css/
│   ├── variables.css           # Storybook color palette, typography & spacing tokens
│   ├── base.css                # Reset & 3D pill button system
│   ├── layout.css              # Fixed 72px topbar & responsive 100dvh screen shell
│   ├── components.css          # Mascots, speech bubbles, map frame, toasts & confetti
│   ├── screens.css             # Menu, character pick, map, chapters & graduation print CSS
│   └── features.css            # Parents modal, Scout Field Guide & idle-hint pulse styles
├── js/
│   ├── main.js                 # App bootstrap & route registration
│   ├── game/
│   │   ├── core/               # dom.js, events.js, registry.js, router.js, state.js
│   │   ├── components/         # topbar, characters, map-routes, parents-modal, field-guide
│   │   ├── screens/            # 8 screen controllers (menu → graduation)
│   │   ├── idle-hint.js        # 12-second dwell-aware gentle hint helper
│   │   └── sfx.js              # Web Audio API synthesized sound engine
│   └── chapters/
│       ├── chapter1/           # Pekan Ceria (3 missions)
│       ├── chapter2/           # Tapak Perkhemahan (3 missions + chapter2.css)
│       ├── chapter3/           # Hutan Rimba (3 missions + shared scene helpers)
│       └── chapter4/           # Dapur Rimba (3 missions + shared layout)
└── assets/img/                 # ~85 custom storybook illustrations, characters, badges & scenes
