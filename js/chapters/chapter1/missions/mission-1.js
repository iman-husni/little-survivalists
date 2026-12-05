/**
 * mission-1.js — Pekan Ceria · Mission 1: "What's in My Backpack?"
 *
 * Gameplay (from the approved design reference, left panel):
 *   - A random scenario is picked each render (Rain / Sunny / Picnic),
 *     each with its own 3 essentials and packing-list badge.
 *   - 2–3 distractions are drawn from a pool; all items are shuffled
 *     into 5–6 tiles.
 *   - Tap a tile, or drag it onto the illustrated "Your backpack"
 *     graphic, to pack it. Essentials: the tile's icon flies and
 *     shrinks INTO the bag, the backpack bounces joyfully, the icon
 *     tucks into the bag's pocket, the checklist row checks, a PACKED
 *     stamp seals the tile; all 3 packed -> onComplete().
 *   - Distractions: gentle tile shake + a nudge-away on the backpack
 *     + retry feedback only — no slot, no check, no completion.
 *
 * Layout: one screen, no vertical scrolling on desktop/landscape —
 * the mission root is a 100dvh flex column; behind it the Pekan Ceria
 * environment renders as a full-bleed blurred backdrop with a warm
 * cream overlay so the artwork stays recognizable and the UI stays
 * readable.
 *
 * The backpack itself is a crisp inline SVG storybook illustration
 * (no external asset exists) with a front pocket and straps.
 *
 * Styles are injected at runtime, namespaced under .m1-, so the
 * mission stays fully inside its chapter folder.
 */

import { h } from '/js/game/core/dom.js';
import { getState } from '/js/game/core/state.js';
import { explorer } from '/js/game/components/explorer.js';

/* ------------------------------------------------------------------ */
/* Scenario data                                                       */
/* ------------------------------------------------------------------ */

/** Scenarios: each defines the 3 essentials for that round. */
const SCENARIOS = [
  {
    id: 'rain',
    tag: '☁️ Rain today!',
    essentials: [
      { id: 'water', label: 'Water bottle', icon: '💧' },
      { id: 'snacks', label: 'Snacks', icon: '🍪' },
      { id: 'umbrella', label: 'Umbrella', icon: '☂️' },
    ],
  },
  {
    id: 'sunny',
    tag: '☀️ Sunny market walk!',
    essentials: [
      { id: 'water', label: 'Water bottle', icon: '💧' },
      { id: 'snacks', label: 'Snacks', icon: '🍪' },
      { id: 'cap', label: 'Sun cap', icon: '🧢' },
    ],
  },
  {
    id: 'picnic',
    tag: '🧺 Picnic at the park!',
    essentials: [
      { id: 'water', label: 'Water bottle', icon: '💧' },
      { id: 'snacks', label: 'Snacks', icon: '🍪' },
      { id: 'fruit', label: 'Fruit', icon: '🍎' },
    ],
  },
];

/** Distraction pool (never packable). */
const DISTRACTIONS = [
  { id: 'dino', label: 'Toy dinosaur', icon: '🦖' },
  { id: 'tv', label: 'Television', icon: '📺' },
  { id: 'controller', label: 'Game controller', icon: '🎮' },
  { id: 'lamp', label: 'Fancy lamp', icon: '💡' },
];

/** Remembers the previous scenario so a rerender picks a different one. */
let lastScenarioId = null;

function pickScenario() {
  const options = SCENARIOS.filter((s) => s.id !== lastScenarioId);
  const pool = options.length ? options : SCENARIOS;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  lastScenarioId = chosen.id;
  return chosen;
}

function pickDistractions() {
  const count = 2 + Math.round(Math.random()); // 2 or 3
  const pool = [...DISTRACTIONS];
  const picked = [];
  while (picked.length < count && pool.length) {
    picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return picked;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ------------------------------------------------------------------ */
/* Inline storybook backpack SVG                                       */
/* ------------------------------------------------------------------ */

function backpackSvg() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 120 140');
  svg.setAttribute('class', 'm1-backpack__svg');
  svg.setAttribute('aria-hidden', 'true');

  svg.innerHTML = `
    <!-- straps behind the body -->
    <path d="M32 34 C28 18 44 12 52 22 L56 28 C46 24 38 28 40 38 Z"
      fill="#8a5a2b" stroke="#5d3a17" stroke-width="3" stroke-linejoin="round"/>
    <path d="M88 34 C92 18 76 12 68 22 L64 28 C74 24 82 28 80 38 Z"
      fill="#8a5a2b" stroke="#5d3a17" stroke-width="3" stroke-linejoin="round"/>
    <!-- main body -->
    <rect x="22" y="34" width="76" height="84" rx="26"
      fill="#e0653a" stroke="#5d3a17" stroke-width="4"/>
    <!-- body highlight -->
    <rect x="30" y="42" width="60" height="30" rx="16"
      fill="#f08a5f" stroke="none" opacity="0.7"/>
    <!-- front flap -->
    <path d="M26 62 h68 v18 a10 10 0 0 1 -10 10 h-48 a10 10 0 0 1 -10 -10 Z"
      fill="#c94f28" stroke="#5d3a17" stroke-width="3"/>
    <!-- buckle -->
    <rect x="52" y="78" width="16" height="14" rx="3"
      fill="#ffd166" stroke="#5d3a17" stroke-width="3"/>
    <rect x="57" y="82" width="6" height="6" rx="1.5" fill="#5d3a17"/>
    <!-- front pocket (packed items tuck in here) -->
    <path d="M34 96 h52 a8 8 0 0 1 8 8 v6 a8 8 0 0 1 -8 8 h-52 a8 8 0 0 1 -8 -8 v-6 a8 8 0 0 1 8 -8 Z"
      fill="#f5e6c8" stroke="#5d3a17" stroke-width="3"/>
    <!-- side pocket -->
    <rect x="14" y="72" width="12" height="26" rx="5"
      fill="#c94f28" stroke="#5d3a17" stroke-width="3"/>
    <!-- top handle -->
    <path d="M50 30 a10 8 0 0 1 20 0"
      fill="none" stroke="#5d3a17" stroke-width="6" stroke-linecap="round"/>
  `;
  return svg;
}

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */

export function render({ onComplete }) {
  ensureStyles();

  // --- round setup: random scenario + random shuffled items ---------
  const scenario = pickScenario();
  const essentialIds = new Set(scenario.essentials.map((e) => e.id));
  const items = shuffle([...scenario.essentials, ...pickDistractions()]);

  const packed = new Set();
  let finished = false;

  /* --- packing list ------------------------------------------------- */

  const checkRows = new Map();

  const listPanel = h('div', { class: 'm1-list', role: 'list', 'aria-label': 'Packing list' },
    h('div', { class: 'm1-list__head' },
      h('span', {}, 'PACKING LIST'),
      h('span', { class: 'm1-list__tag' }, scenario.tag),
    ),
    scenario.essentials.map((item) => {
      const box = h('span', { class: 'm1-check', 'aria-hidden': 'true' });
      const row = h('div', { class: 'm1-list__row', role: 'listitem', 'aria-checked': 'false' },
        box,
        h('span', { class: 'm1-list__icon', 'aria-hidden': 'true' }, item.icon),
        h('span', { class: 'm1-list__label' }, item.label),
      );
      checkRows.set(item.id, { row, box });
      return row;
    }),
  );

  /* --- backpack panel (real illustrated backpack = drop target) ----- */

  const counter = h('span', { class: 'm1-pack__count' }, '0 of 3 packed');

  // the pocket area: packed icons tuck in here
  const pocket = h('div', { class: 'm1-backpack__pocket', 'aria-hidden': 'true' });

  const backpack = h('div', { class: 'm1-backpack' },
    backpackSvg(),
    pocket,
  );

  const feedbackText = h('span', {}, 'What should we pack?');

  const packPanel = h('div', { class: 'm1-pack', role: 'region', 'aria-label': 'Your backpack' },
    h('div', { class: 'm1-pack__head' }, '🎒 Your backpack'),
    counter,
    backpack,
    h('div', { class: 'm1-feedback' },
      h('div', { class: 'm1-buddy', style: { '--explorer-size': '56px' } },
        explorer(getState().characterId, { showName: false, frameless: true })
      ),
      h('div', { class: 'm1-bubble', role: 'status' }, feedbackText),
    ),
  );

  packPanel.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    packPanel.classList.add('is-drop-target');
  });
  packPanel.addEventListener('dragleave', () => packPanel.classList.remove('is-drop-target'));
  packPanel.addEventListener('drop', (e) => {
    e.preventDefault();
    packPanel.classList.remove('is-drop-target');
    const item = items.find((i) => i.id === e.dataTransfer.getData('text/plain'));
    if (item) attemptPack(item);
  });

  /* --- item tiles ---------------------------------------------------- */

  const tileFor = new Map();

  const tiles = items.map((item) => {
    const tile = h('button', {
      class: 'm1-tile',
      type: 'button',
      draggable: 'true',
      'aria-label': item.label,
      onclick: () => attemptPack(item),
      ondragstart: (e) => {
        e.dataTransfer.setData('text/plain', item.id);
        e.dataTransfer.effectAllowed = 'move';
      },
    },
      h('span', { class: 'm1-tile__icon', 'aria-hidden': 'true' }, item.icon),
      h('span', { class: 'm1-tile__label' }, item.label),
      h('span', { class: 'm1-tile__stamp', 'aria-hidden': 'true' }, 'PACKED'),
    );
    tileFor.set(item.id, tile);
    return tile;
  });

  /* --- packing logic -------------------------------------------------- */

  function attemptPack(item) {
    if (finished) return;

    if (!essentialIds.has(item.id)) {
      say("Good try! That's not on our packing list for today. Try another item!");
      shake(tileFor.get(item.id));
      nudgeBackpack();
      return;
    }

    if (packed.has(item.id)) {
      say("It's already in the backpack!");
      return;
    }

    packed.add(item.id);

    // check the list row
    const { row, box } = checkRows.get(item.id);
    row.setAttribute('aria-checked', 'true');
    box.classList.add('is-checked');
    box.textContent = '✓';

    // fly the item icon into the bag, then bounce the backpack
    flyIntoBackpack(item, tileFor.get(item.id));

    // tuck the icon into the bag pocket
    pocket.append(h('span', { class: 'm1-pocket__item' }, item.icon));

    // stamp seal pop on the tile
    const tile = tileFor.get(item.id);
    tile.classList.add('is-packed');
    tile.classList.remove('is-stamping');
    void tile.offsetWidth;
    tile.classList.add('is-stamping');

    counter.textContent = `${packed.size} of 3 packed`;
    say(`Great job! ${item.label} packed!`);

    if (packed.size === scenario.essentials.length) {
      finished = true;
      say('All packed! Let\'s go! 🎒');
      setTimeout(() => onComplete && onComplete(), 1100);
    }
  }

  /** Fly-and-shrink a clone of the tile's icon into the backpack. */
  function flyIntoBackpack(item, tile) {
    if (!tile) return;
    const iconEl = tile.querySelector('.m1-tile__icon');
    const bagEl = backpack;
    if (!iconEl || !bagEl) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      bounceBackpack();
      return;
    }

    const from = iconEl.getBoundingClientRect();
    const to = bagEl.getBoundingClientRect();

    // floating clone that flies from the tile into the bag
    const flyer = h('span', { class: 'm1-flyer', 'aria-hidden': 'true' }, item.icon);
    Object.assign(flyer.style, {
      left: `${from.left + from.width / 2 - 22}px`,
      top: `${from.top + from.height / 2 - 22}px`,
    });
    document.body.append(flyer);

    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height * 0.62 - (from.top + from.height / 2);

    const anim = flyer.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 40}px) scale(1.15)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.25)`, opacity: 0.9, offset: 0.9 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.1)`, opacity: 0 },
      ],
      { duration: 620, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' }
    );
    anim.onfinish = () => {
      flyer.remove();
      bounceBackpack();
    };
  }

  /** Joyful bounce/bump on the backpack graphic. */
  function bounceBackpack() {
    backpack.classList.remove('is-bouncing');
    void backpack.offsetWidth;
    backpack.classList.add('is-bouncing');
  }

  /** Gentle nudge-away when a distraction is rejected. */
  function nudgeBackpack() {
    backpack.classList.remove('is-nudging');
    void backpack.offsetWidth;
    backpack.classList.add('is-nudging');
  }

  function say(text) {
    feedbackText.textContent = text;
  }

  function shake(el) {
    if (!el) return;
    el.classList.remove('is-shaking');
    void el.offsetWidth;
    el.classList.add('is-shaking');
  }

  /* --- screen ----------------------------------------------------------- */

  return h('div', { class: 'm1' },
    // blurred Pekan Ceria backdrop + warm readable overlay
    h('div', { class: 'm1-backdrop', 'aria-hidden': 'true' }),
    h('div', { class: 'm1-veil', 'aria-hidden': 'true' }),

    // mission content (single screen: header+list / play zone / footer)
    h('div', { class: 'm1-content' },
      // top: banner + packing list
      h('div', { class: 'm1-banner' },
        h('div', { class: 'm1-banner__left' },
          h('span', { class: 'm1-tag' }, '🏕️ LITTLE SURVIVALISTS'),
          h('p', { class: 'm1-subtitle' }, "What's in My Backpack?"),
          h('p', { class: 'm1-caption-hint' }, 'Pack what you need for your adventure!'),
          h('span', { class: 'm1-badge' }, '🏪 Pekan Ceria — Neighbourhood market'),
        ),
        listPanel,
      ),
      // main play zone: item tiles | backpack
      h('div', { class: 'm1-game' },
        h('div', { class: 'm1-items' }, tiles),
        packPanel,
      ),
      // footer hint line
      h('p', { class: 'm1-hint' }, '👆 Tap or drag an item to pack it'),
    ),
  );
}

/* ------------------------------------------------------------------ */
/* Runtime-injected mission styles (namespaced .m1-)                   */
/* ------------------------------------------------------------------ */

function ensureStyles() {
  if (document.getElementById('pc-mission1-styles')) return;
  const style = document.createElement('style');
  style.id = 'pc-mission1-styles';
  style.textContent = `
.m1 {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 320px;
}

/* one-screen, no vertical scroll on desktop/landscape */
@media (min-width: 768px) and (min-height: 560px) {
  .m1 {
    height: 100dvh;
    box-sizing: border-box;
    overflow: hidden;
  }
}

/* full-bleed blurred Pekan Ceria backdrop */
.m1-backdrop {
  position: absolute;
  inset: 0;
  background-image: url("/assets/img/environments/pekan-ceria.jpg");
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  filter: blur(6px);
  transform: scale(1.06);
  z-index: -2;
}

/* warm translucent veil: artwork stays recognizable, text stays crisp */
.m1-veil {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg,
    rgba(255, 248, 227, 0.82) 0%,
    rgba(255, 244, 213, 0.78) 55%,
    rgba(255, 248, 227, 0.86) 100%);
  z-index: -1;
}

/* content column on top of the backdrop */
.m1-content {
  display: flex;
  flex-direction: column;
  gap: clamp(8px, 1.6dvh, 16px);
  flex: 1;
  min-height: 0;
  padding: clamp(4px, 1dvh, 10px);
}

/* mission banner */
.m1-banner { display: flex; gap: clamp(10px, 2dvw, 18px); align-items: stretch; flex-wrap: wrap; }
.m1-banner__left {
  flex: 1 1 240px; min-width: 200px;
  display: flex; flex-direction: column; gap: 4px; justify-content: center;
}
.m1-tag {
  display: inline-flex; align-self: flex-start; align-items: center; gap: 6px;
  padding: 3px 12px; border-radius: 999px;
  background: var(--c-card); border: 2px solid rgba(7, 59, 76, 0.18);
  font-family: var(--font-display); font-weight: 800; font-size: clamp(0.62rem, 1.1dvh + 0.3rem, 0.78rem);
  letter-spacing: 0.08em; color: var(--c-ink-soft);
}
.m1-subtitle { margin: 0; font-family: var(--font-display); font-weight: 800; font-size: clamp(1.05rem, 2.2dvh + 0.4rem, 1.55rem); color: var(--c-text-title); }
.m1-caption-hint { margin: 0; font-family: var(--font-display); font-weight: 700; font-size: clamp(0.78rem, 1.4dvh + 0.25rem, 1rem); color: var(--c-ink-soft); }
.m1-badge {
  align-self: flex-start;
  background: var(--c-card); border: 3px solid var(--c-c1);
  border-radius: 999px; padding: 4px 14px;
  font-family: var(--font-display); font-weight: 700; font-size: clamp(0.7rem, 1.2dvh + 0.25rem, 0.9rem);
  color: var(--c-text-title); box-shadow: var(--sh-soft);
}

/* packing list */
.m1-list {
  flex: 1 1 280px; max-width: 380px;
  background: var(--c-card); border-radius: 18px;
  border: 3px solid rgba(7, 59, 76, 0.16);
  box-shadow: var(--sh-card); overflow: hidden;
}
.m1-list__head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  background: var(--c-green); color: #fff;
  font-family: var(--font-display); font-weight: 800;
  letter-spacing: 0.08em; font-size: clamp(0.66rem, 1.2dvh + 0.2rem, 0.85rem);
  padding: 6px 14px;
}
.m1-list__tag {
  background: rgba(255, 255, 255, 0.22);
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-radius: 999px; padding: 2px 10px;
  font-size: clamp(0.6rem, 1dvh + 0.2rem, 0.75rem); letter-spacing: 0.02em;
  white-space: nowrap;
}
.m1-list__row { display: flex; align-items: center; gap: 10px; padding: clamp(5px, 1dvh, 9px) 14px; border-top: 2px dashed rgba(7, 59, 76, 0.12); }
.m1-check {
  width: clamp(22px, 3.6dvh, 26px); height: clamp(22px, 3.6dvh, 26px);
  border-radius: 8px; flex-shrink: 0;
  border: 3px solid rgba(7, 59, 76, 0.3); background: #fff;
  display: flex; align-items: center; justify-content: center;
  font-size: 15px; color: #fff;
}
.m1-check.is-checked { background: var(--c-green); border-color: var(--c-green-deep); }
.m1-list__icon { font-size: clamp(18px, 3dvh, 22px); }
.m1-list__label { font-family: var(--font-display); font-weight: 700; color: var(--c-text-title); font-size: clamp(0.8rem, 1.4dvh + 0.25rem, 1rem); }

/* game area */
.m1-game {
  display: flex; gap: clamp(10px, 2dvw, 18px);
  flex-wrap: wrap; align-items: flex-start;
  flex: 1; min-height: 0;
}
.m1-items {
  flex: 2 1 380px; min-height: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(clamp(88px, 14dvh, 104px), 1fr));
  gap: clamp(8px, 1.4dvh, 12px);
  align-content: start;
}

/* item tiles */
.m1-tile {
  position: relative;
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  padding: clamp(8px, 1.6dvh, 14px) 6px clamp(7px, 1.4dvh, 12px);
  border-radius: 20px;
  background: radial-gradient(circle at 32% 24%, #fffef8, var(--c-card) 80%);
  border: 4px solid rgba(255, 253, 247, 0.95);
  box-shadow: 0 6px 14px rgba(7, 59, 76, 0.22);
  cursor: grab;
  transition: transform 150ms var(--ease-bounce), box-shadow 150ms ease, opacity 200ms ease;
}
.m1-tile:hover { transform: translateY(-4px) scale(1.04); box-shadow: 0 10px 20px rgba(7, 59, 76, 0.28); }
.m1-tile:active { transform: scale(0.97); }
.m1-tile:focus-visible { outline: 3px solid var(--c-purple); outline-offset: 2px; }
.m1-tile__icon { font-size: clamp(34px, 7dvh, 46px); line-height: 1; filter: drop-shadow(0 3px 4px rgba(7, 59, 76, 0.25)); }
.m1-tile__label { font-family: var(--font-display); font-weight: 700; font-size: clamp(0.7rem, 1.2dvh + 0.25rem, 0.9rem); color: var(--c-text-title); text-align: center; line-height: 1.15; }

/* PACKED stamp seal */
.m1-tile__stamp {
  display: none; position: absolute; top: 4px; right: 4px;
  padding: 2px 8px;
  border: 3px double var(--c-red);
  border-radius: 8px;
  background: rgba(255, 253, 247, 0.95);
  color: var(--c-red);
  font-family: var(--font-display); font-weight: 800;
  font-size: clamp(0.5rem, 0.9dvh + 0.2rem, 0.64rem);
  letter-spacing: 0.08em;
  transform: rotate(12deg);
}
.m1-tile.is-packed { opacity: 0.62; }
.m1-tile.is-packed .m1-tile__stamp { display: block; }

/* stamp pop: bouncy scale + rotation */
.m1-tile.is-stamping { animation: m1-stamp 520ms var(--ease-bounce); }
@keyframes m1-stamp {
  0%   { transform: scale(1) rotate(0deg); }
  30%  { transform: scale(1.14) rotate(-3deg); }
  55%  { transform: scale(0.94) rotate(2deg); }
  75%  { transform: scale(1.05) rotate(-1deg); }
  100% { transform: scale(1) rotate(0deg); }
}
.m1-tile.is-stamping .m1-tile__stamp { animation: m1-stamp-seal 520ms var(--ease-bounce); }
@keyframes m1-stamp-seal {
  0%   { transform: scale(0.3) rotate(-18deg); opacity: 0; }
  40%  { transform: scale(1.3) rotate(10deg); opacity: 1; }
  70%  { transform: scale(0.92) rotate(14deg); }
  100% { transform: scale(1) rotate(12deg); }
}

.m1-tile.is-shaking { animation: m1-shake 420ms ease; }
@keyframes m1-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-6px) rotate(-2deg); }
  50% { transform: translateX(6px) rotate(2deg); }
  75% { transform: translateX(-4px); }
}

/* backpack panel */
.m1-pack {
  flex: 1 1 240px; max-width: 340px;
  display: flex; flex-direction: column; gap: clamp(6px, 1.2dvh, 10px);
  padding: clamp(10px, 1.8dvh, 16px); border-radius: 22px;
  background: linear-gradient(180deg, #e4f5e4, var(--c-c1-soft));
  border: 4px solid var(--c-green);
  box-shadow: var(--sh-card);
  transition: transform 150ms ease, box-shadow 150ms ease;
}
.m1-pack.is-drop-target {
  transform: scale(1.02);
  box-shadow: 0 0 0 6px rgba(255, 244, 179, 0.6), var(--sh-pop);
}
.m1-pack__head { font-family: var(--font-display); font-weight: 800; font-size: clamp(1rem, 2dvh + 0.3rem, 1.35rem); color: var(--c-green-deep); }
.m1-pack__count { font-family: var(--font-display); font-weight: 700; color: var(--c-ink-soft); font-size: clamp(0.75rem, 1.3dvh + 0.25rem, 0.95rem); }

/* the illustrated backpack graphic (inline SVG) */
.m1-backpack {
  position: relative;
  width: clamp(120px, 22dvh, 170px);
  margin: 0 auto;
  transition: transform 150ms var(--ease-bounce);
}
.m1-backpack__svg { width: 100%; height: auto; display: block; filter: drop-shadow(0 6px 10px rgba(7, 59, 76, 0.28)); }

/* packed icons tuck into the bag's front pocket */
.m1-backpack__pocket {
  position: absolute;
  left: 50%; transform: translateX(-50%);
  bottom: 12%;
  display: flex; gap: 2px;
  padding: 3px 8px;
  border-radius: 10px;
  background: rgba(245, 230, 200, 0.35);
}
.m1-pocket__item {
  font-size: clamp(18px, 3.6dvh, 26px);
  line-height: 1;
  animation: m1-pop 340ms var(--ease-bounce);
}

/* joyful bounce when an item lands in the bag */
.m1-backpack.is-bouncing { animation: m1-bag-bounce 560ms var(--ease-bounce); }
@keyframes m1-bag-bounce {
  0%   { transform: translateY(0) scale(1); }
  25%  { transform: translateY(-9px) scale(1.08, 0.94); }
  45%  { transform: translateY(2px) scale(0.96, 1.05); }
  65%  { transform: translateY(-4px) scale(1.03, 0.98); }
  100% { transform: translateY(0) scale(1); }
}

/* gentle nudge-away when a distraction is rejected */
.m1-backpack.is-nudging { animation: m1-bag-nudge 460ms ease; }
@keyframes m1-bag-nudge {
  0%, 100% { transform: translateX(0) rotate(0deg); }
  30% { transform: translateX(-8px) rotate(-4deg); }
  60% { transform: translateX(6px) rotate(3deg); }
}

/* floating clone that flies into the bag */
.m1-flyer {
  position: fixed;
  width: 44px; height: 44px;
  display: flex; align-items: center; justify-content: center;
  font-size: 34px;
  z-index: 9999;
  pointer-events: none;
  filter: drop-shadow(0 4px 8px rgba(7, 59, 76, 0.3));
}

/* character feedback bubble (inside the backpack panel) */
.m1-feedback { display: flex; align-items: center; gap: 10px; margin-top: auto; padding-top: 6px; }
.m1-buddy { flex-shrink: 0; }
.m1-buddy .explorer__image--free { filter: drop-shadow(0 4px 8px rgba(7, 59, 76, 0.25)); }
.m1-bubble {
  position: relative; flex: 1;
  background: #fff; border: 3px solid rgba(7, 59, 76, 0.15);
  border-radius: 14px; padding: 8px 12px;
  font-size: clamp(0.72rem, 1.3dvh + 0.25rem, 0.92rem); font-weight: 600; color: var(--c-text-body);
  box-shadow: var(--sh-soft);
}
.m1-bubble::before {
  content: ""; position: absolute; left: -10px; top: 50%;
  transform: translateY(-50%) rotate(45deg);
  width: 14px; height: 14px; background: #fff;
  border-left: 3px solid rgba(7, 59, 76, 0.15);
  border-bottom: 3px solid rgba(7, 59, 76, 0.15);
}

/* footer hint */
.m1-hint {
  margin: 0; text-align: center;
  font-style: italic; color: var(--c-ink-soft);
  font-size: clamp(0.7rem, 1.2dvh + 0.25rem, 0.9rem); font-weight: 600;
}

/* mobile / portrait: normal flow, scrolling allowed */
@media (max-width: 767px), (max-height: 559px) {
  .m1-backdrop, .m1-veil { position: fixed; }
  .m1-items { grid-template-columns: repeat(2, 1fr); }
  .m1-list { max-width: none; flex-basis: 100%; }
  .m1-game { flex-direction: column; }
  .m1-pack { max-width: none; }
  .m1-backpack { width: 140px; }
}
`;
  document.head.appendChild(style);
}
