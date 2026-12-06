/**
 * mission-1.js — Pekan Ceria · Mission 1: "What's in My Backpack?"
 *
 * Gameplay:
 *   - Picks a random scenario each render (Rain / Sunny / Picnic),
 *     each with 3 essential items, plus 2–3 random distractions.
 *   - Tap a tile or drag it onto the backpack panel to pack it.
 *   - Essentials: item flies into the bag, backpack bounces, tray slot
 *     fills, PACKED stamp seals the tile; all 3 packed -> confetti +
 *     "Good job!" bubble message -> onComplete().
 *   - Distractions: gentle tile shake + backpack nudge + retry message
 *     — no slot fill, no check, no completion.
 *
 * Layout & Styling:
 *   - Anchors .m1 directly IN FRONT OF screen-mission's .stage image
 *     (picture = back, .m1-art-overlay = soft veil, .m1-content = front)
 *     without duplicating the Pekan Ceria image or editing
 *     screen-mission.js.
 *   - Adopts the shell's existing character element into the square
 *     "What should we pack?" portrait frame with clear face framing.
 *   - Styles are injected at runtime under .m1-*.
 */

import { h } from '/js/game/core/dom.js';
import { getState } from '/js/game/core/state.js';
import { explorer } from '/js/game/components/explorer.js';
import * as feedbackComp from '/js/game/components/feedback.js';

/* ------------------------------------------------------------------ */
/* Custom icon & celebration helpers                                  */
/* ------------------------------------------------------------------ */

export function waterBottleSvg(className = 'm1-bottle-svg') {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');

  svg.innerHTML = `
    <rect x="24" y="3" width="16" height="8" rx="2.5"
      fill="#ef4444" stroke="#111111" stroke-width="4" stroke-linejoin="round"/>
    <path d="M25 11 L15 21 L15 26 L49 26 L49 21 L39 11 Z"
      fill="#8fe3ff" stroke="#111111" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="23,21 28,15 32,15 26,21" fill="#ffffff" opacity="0.85"/>
    <rect x="15" y="26" width="34" height="11" rx="3"
      fill="#7dd3fc" stroke="#111111" stroke-width="4" stroke-linejoin="round"/>
    <rect x="15" y="37" width="34" height="7" rx="3"
      fill="#38bdf8" stroke="#111111" stroke-width="4" stroke-linejoin="round"/>
    <rect x="15" y="44" width="34" height="7" rx="3"
      fill="#7dd3fc" stroke="#111111" stroke-width="4" stroke-linejoin="round"/>
    <path d="M15 51 L49 51 L49 57 C49 59.5 47 61 44.5 61 L19.5 61 C17 61 15 59.5 15 57 Z"
      fill="#1ea7fd" stroke="#111111" stroke-width="4" stroke-linejoin="round"/>
    <rect x="33" y="39" width="3.5" height="3.5" fill="#ffffff"/>
    <rect x="33" y="46" width="3.5" height="3.5" fill="#ffffff"/>
    <rect x="33" y="53" width="3.5" height="3.5" fill="#ffffff"/>
  `;
  return svg;
}

export function renderIcon(icon, className) {
  if (typeof icon === 'function') {
    const el = icon(className);
    if (className) el.classList.add(className);
    return el;
  }
  return h('span', { class: className, 'aria-hidden': 'true' }, icon);
}

function triggerConfetti(count = 60) {
  if (typeof feedbackComp?.confetti === 'function') {
    feedbackComp.confetti(count);
    return;
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const colors = ['#F6C85F', '#397653', '#FF7B54', '#5BC0EB', '#FFE8B8'];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'm1-confetti-piece';
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.width = `${6 + Math.random() * 6}px`;
    piece.style.height = `${10 + Math.random() * 8}px`;
    document.body.append(piece);

    const driftX = (Math.random() - 0.5) * 180;
    const fallY = window.innerHeight + 60;
    const rot = (Math.random() - 0.5) * 720;
    const anim = piece.animate(
      [
        { transform: 'translate(0, -20px) rotate(0deg)', opacity: 1 },
        { transform: `translate(${driftX}px, ${fallY}px) rotate(${rot}deg)`, opacity: 0 },
      ],
      {
        duration: 950 + Math.random() * 500,
        delay: Math.random() * 180,
        easing: 'cubic-bezier(0.25, 0.8, 0.4, 1)',
      }
    );
    anim.onfinish = () => piece.remove();
  }
}

/* ------------------------------------------------------------------ */
/* Scenario data                                                       */
/* ------------------------------------------------------------------ */

const WATER_BOTTLE_ICON = (cls) => waterBottleSvg(cls || 'm1-bottle-svg');

const SCENARIOS = [
  {
    id: 'rain',
    tag: '☁️ Rain today!',
    cue: '☁️ Rain today — pack 3!',
    essentials: [
      { id: 'water', label: 'Water bottle', icon: WATER_BOTTLE_ICON, disk: '#DCEEFF' },
      { id: 'snacks', label: 'Snacks', icon: '🍪', disk: '#FFE8B8' },
      { id: 'umbrella', label: 'Umbrella', icon: '☂️', disk: '#DCE4FF' },
    ],
  },
  {
    id: 'sunny',
    tag: '☀️ Sunny market walk!',
    cue: '☀️ Sunny walk — pack 3!',
    essentials: [
      { id: 'water', label: 'Water bottle', icon: WATER_BOTTLE_ICON, disk: '#DCEEFF' },
      { id: 'snacks', label: 'Snacks', icon: '🍪', disk: '#FFE8B8' },
      { id: 'cap', label: 'Sun cap', icon: '🧢', disk: '#FFF0B3' },
    ],
  },
  {
    id: 'picnic',
    tag: '🧺 Picnic at the park!',
    cue: '🧺 Picnic time — pack 3!',
    essentials: [
      { id: 'water', label: 'Water bottle', icon: WATER_BOTTLE_ICON, disk: '#DCEEFF' },
      { id: 'snacks', label: 'Snacks', icon: '🍪', disk: '#FFE8B8' },
      { id: 'fruit', label: 'Fruit', icon: '🍎', disk: '#FFE0DC' },
    ],
  },
];

const DISTRACTIONS = [
  { id: 'dino', label: 'Toy dinosaur', icon: '🦖', disk: '#DDF3E4' },
  { id: 'tv', label: 'Television', icon: '📺', disk: '#E6E2F8' },
  { id: 'controller', label: 'Controller', icon: '🎮', disk: '#E2ECFA' },
  { id: 'lamp', label: 'Fancy lamp', icon: '💡', disk: '#FFF4C7' },
];

let lastScenarioId = null;

function pickScenario() {
  const options = SCENARIOS.filter((s) => s.id !== lastScenarioId);
  const pool = options.length ? options : SCENARIOS;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  lastScenarioId = chosen.id;
  return chosen;
}

function pickDistractions() {
  const count = 2 + Math.round(Math.random());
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
    <path d="M32 34 C28 18 44 12 52 22 L56 28 C46 24 38 28 40 38 Z"
      fill="#8a5a2b" stroke="#5d3a17" stroke-width="3" stroke-linejoin="round"/>
    <path d="M88 34 C92 18 76 12 68 22 L64 28 C74 24 82 28 80 38 Z"
      fill="#8a5a2b" stroke="#5d3a17" stroke-width="3" stroke-linejoin="round"/>
    <rect x="22" y="34" width="76" height="84" rx="26"
      fill="#e0653a" stroke="#5d3a17" stroke-width="4"/>
    <rect x="30" y="42" width="60" height="30" rx="16"
      fill="#f08a5f" stroke="none" opacity="0.7"/>
    <path d="M26 62 h68 v18 a10 10 0 0 1 -10 10 h-48 a10 10 0 0 1 -10 -10 Z"
      fill="#c94f28" stroke="#5d3a17" stroke-width="3"/>
    <rect x="52" y="78" width="16" height="14" rx="3"
      fill="#ffd166" stroke="#5d3a17" stroke-width="3"/>
    <rect x="57" y="82" width="6" height="6" rx="1.5" fill="#5d3a17"/>
    <path d="M34 96 h52 a8 8 0 0 1 8 8 v6 a8 8 0 0 1 -8 8 h-52 a8 8 0 0 1 -8 -8 v-6 a8 8 0 0 1 8 -8 Z"
      fill="#f5e6c8" stroke="#5d3a17" stroke-width="3"/>
    <rect x="14" y="72" width="12" height="26" rx="5"
      fill="#c94f28" stroke="#5d3a17" stroke-width="3"/>
    <path d="M50 30 a10 8 0 0 1 20 0"
      fill="none" stroke="#5d3a17" stroke-width="6" stroke-linecap="round"/>
  `;
  return svg;
}

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */

export function render({ onComplete } = {}) {
  ensureStyles();

  const scenario = pickScenario();
  const essentialIds = new Set(scenario.essentials.map((e) => e.id));
  const items = shuffle([...scenario.essentials, ...pickDistractions()]);

  const packed = new Set();
  let finished = false;
  let draggedItemId = null;

  /* --- checklist rows ----------------------------------------------- */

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
        renderIcon(item.icon, 'm1-list__icon'),
        h('span', { class: 'm1-list__label' }, item.label),
      );
      checkRows.set(item.id, { row, box });
      return row;
    }),
  );

  /* --- backpack panel (drop target + slots + character bubble) ----- */

  const counter = h('span', { class: 'm1-pack__count' }, `0 of ${scenario.essentials.length} packed`);
  const pocket = h('div', { class: 'm1-backpack__pocket', 'aria-hidden': 'true' });

  const backpack = h('div', { class: 'm1-backpack' },
    backpackSvg(),
    pocket,
  );

  const backpackStage = h('div', { class: 'm1-pack__disk-wrap' },
    h('div', { class: 'm1-pack__disk', 'aria-hidden': 'true' }),
    backpack,
  );

  const slotEls = Array.from({ length: scenario.essentials.length }, (_, idx) =>
    h('div', {
      class: 'm1-tray__slot',
      'aria-label': `Packed item slot ${idx + 1}`,
    })
  );

  const tray = h('div', { class: 'm1-tray', role: 'list', 'aria-label': 'Packed items tray' },
    slotEls,
  );

  const feedbackHeading = h('div', { class: 'm1-bubble__title' }, 'What should we pack?');
  const feedbackText = h('div', { class: 'm1-bubble__body' }, `${scenario.cue} Tap or drag items into the bag.`);

  const portraitSlot = h('div', { class: 'm1-bubble__portrait' },
    explorer(getState().characterId, { showName: false, frameless: true })
  );

  const packPanel = h('aside', { class: 'm1-pack', role: 'region', 'aria-label': 'Your backpack' },
    h('div', { class: 'm1-pack__top' },
      h('span', { class: 'm1-pack__head' }, 'Your backpack'),
      counter,
    ),
    backpackStage,
    tray,
    h('div', { class: 'm1-bubble', role: 'status' },
      portraitSlot,
      h('div', { class: 'm1-bubble__copy' },
        feedbackHeading,
        feedbackText,
      ),
    ),
  );

  packPanel.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    packPanel.classList.add('is-drop-target');
  });
  packPanel.addEventListener('dragleave', () => packPanel.classList.remove('is-drop-target'));
  packPanel.addEventListener('drop', (e) => {
    e.preventDefault();
    packPanel.classList.remove('is-drop-target');
    const id = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || draggedItemId;
    draggedItemId = null;
    const item = items.find((i) => i.id === id);
    if (item) attemptPack(item);
  });

  /* --- item tiles --------------------------------------------------- */

  const tileFor = new Map();

  const tiles = items.map((item) => {
    const tile = h('button', {
      class: 'm1-tile',
      type: 'button',
      draggable: 'true',
      'aria-label': item.label,
      style: { backgroundColor: item.disk || '#FFF9EC' },
      onclick: () => attemptPack(item),
      ondragstart: (e) => {
        draggedItemId = item.id;
        if (e.dataTransfer) {
          e.dataTransfer.setData('text/plain', item.id);
          e.dataTransfer.effectAllowed = 'move';
        }
      },
      ondragend: () => {
        draggedItemId = null;
        packPanel.classList.remove('is-drop-target');
      },
    },
      h('span', {
        class: 'm1-tile__disk',
        style: { backgroundColor: item.disk || '#FFF0C4' },
        'aria-hidden': 'true',
      },
        renderIcon(item.icon, 'm1-tile__icon'),
      ),
      h('span', { class: 'm1-tile__label' }, item.label),
      h('span', { class: 'm1-tile__stamp', 'aria-hidden': 'true' }, 'PACKED'),
    );
    tileFor.set(item.id, tile);
    return tile;
  });

  /* --- packing logic ------------------------------------------------ */

  function attemptPack(item) {
    if (finished) return;

    if (!essentialIds.has(item.id)) {
      say('Not this one!', `Good try! ${item.label} isn't on our packing list for today. Try another item!`);
      shake(tileFor.get(item.id));
      nudgeBackpack();
      return;
    }

    if (packed.has(item.id)) {
      say('Already packed!', "It's already in the backpack!");
      return;
    }

    const slotIndex = packed.size;
    packed.add(item.id);

    const { row, box } = checkRows.get(item.id);
    row.setAttribute('aria-checked', 'true');
    box.classList.add('is-checked');
    box.textContent = '✓';

    if (slotEls[slotIndex]) {
      slotEls[slotIndex].classList.add('is-filled');
      slotEls[slotIndex].append(renderIcon(item.icon, 'm1-tray__icon'));
    }

    const tile = tileFor.get(item.id);
    flyIntoBackpack(item, tile);
    pocket.append(renderIcon(item.icon, 'm1-pocket__item'));

    tile.classList.add('is-packed');
    tile.classList.remove('is-stamping');
    void tile.offsetWidth;
    tile.classList.add('is-stamping');

    counter.textContent = `${packed.size} of ${scenario.essentials.length} packed`;
    say('Great job!', `${item.label} packed!`);

    if (packed.size === scenario.essentials.length) {
      finished = true;
      say('Good job!', "All packed! Let's go! 🎒");
      triggerConfetti(60);
      setTimeout(() => onComplete && onComplete(), 1200);
    }
  }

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

    const flyer = h('span', { class: 'm1-flyer', 'aria-hidden': 'true' },
      renderIcon(item.icon, 'm1-flyer__icon')
    );
    Object.assign(flyer.style, {
      left: `${from.left + from.width / 2 - 22}px`,
      top: `${from.top + from.height / 2 - 22}px`,
    });
    document.body.append(flyer);

    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height * 0.58 - (from.top + from.height / 2);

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

  function bounceBackpack() {
    backpack.classList.remove('is-bouncing');
    void backpack.offsetWidth;
    backpack.classList.add('is-bouncing');
  }

  function nudgeBackpack() {
    backpack.classList.remove('is-nudging');
    void backpack.offsetWidth;
    backpack.classList.add('is-nudging');
  }

  function say(title, body) {
    feedbackHeading.textContent = title;
    feedbackText.textContent = body;
  }

  function shake(el) {
    if (!el) return;
    el.classList.remove('is-shaking');
    void el.offsetWidth;
    el.classList.add('is-shaking');
  }

  /* --- gameplay layered IN FRONT OF screen-mission's stage image --- */

  const contentWrap = h('div', { class: 'm1-content' },
    h('div', { class: 'm1-top-row' },
      h('div', { class: 'm1-cue-pill', role: 'status' }, scenario.cue),
      listPanel,
    ),
    h('div', { class: 'm1-game' },
      h('div', { class: 'm1-items', role: 'group', 'aria-label': 'Items to pack' }, tiles),
      packPanel,
    ),
    h('p', { class: 'm1-hint' }, '👆 Tap or drag an item to pack it'),
  );

  const root = h('div', { class: 'm1' }, contentWrap);

  let hostStage = null;
  let adoptedExplorer = null;
  let originalExplorerParent = null;
  let originalExplorerNextSibling = null;

  function adoptShellCharacter(screen) {
    if (!screen || adoptedExplorer) return;
    const shellExplorer = Array.from(screen.querySelectorAll('.explorer')).find(
      (el) => !portraitSlot.contains(el)
    );
    if (!shellExplorer) return;

    const wrapperDiv = shellExplorer.parentElement;
    adoptedExplorer = shellExplorer;
    originalExplorerParent = shellExplorer.parentElement;
    originalExplorerNextSibling = shellExplorer.nextSibling;

    portraitSlot.replaceChildren(shellExplorer);

    if (wrapperDiv && wrapperDiv !== screen && wrapperDiv.children.length === 0) {
      wrapperDiv.style.display = 'none';
    }
  }

  function restoreShellCharacter() {
    if (!adoptedExplorer || !originalExplorerParent) return;
    if (originalExplorerParent.style.display === 'none') {
      originalExplorerParent.style.display = '';
    }
    if (originalExplorerNextSibling && originalExplorerNextSibling.parentElement === originalExplorerParent) {
      originalExplorerParent.insertBefore(adoptedExplorer, originalExplorerNextSibling);
    } else {
      originalExplorerParent.append(adoptedExplorer);
    }
    adoptedExplorer = null;
  }

  function applyStageOverlay(stageEl) {
    if (!stageEl) return;
    if (getComputedStyle(stageEl).position === 'static') {
      stageEl.style.position = 'relative';
    }
    stageEl.style.overflow = 'hidden';

    const neededHeight = Math.max(stageEl.clientHeight, contentWrap.scrollHeight + 16);
    stageEl.style.minHeight = `${neededHeight}px`;

    stageEl.querySelectorAll('img').forEach((img) => {
      if (root.contains(img)) return;
      img.style.position = 'absolute';
      img.style.inset = '0';
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      img.style.filter = 'saturate(0.76)';
      img.style.display = 'block';
      img.style.zIndex = '0';
    });

    let overlay = stageEl.querySelector('.m1-art-overlay');
    if (!overlay) {
      overlay = h('div', { class: 'm1-art-overlay', 'aria-hidden': 'true' });
      stageEl.insertBefore(overlay, root);
    }
  }

  function mountInFrontOfStage() {
    if (!root.isConnected) return;
    const screen = root.closest('.screen--mission');
    const stageEl = screen?.querySelector('.stage');
    if (!stageEl) return;

    adoptShellCharacter(screen);

    if (root.parentElement !== stageEl) {
      hostStage = stageEl;
      stageEl.append(root);
    }

    applyStageOverlay(stageEl);
  }

  const observer = new MutationObserver(() => {
    if (!root.isConnected && (!hostStage || !hostStage.isConnected)) {
      restoreShellCharacter();
      observer.disconnect();
      window.removeEventListener('resize', mountInFrontOfStage);
      return;
    }
    mountInFrontOfStage();
  });

  observer.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', mountInFrontOfStage);
  requestAnimationFrame(mountInFrontOfStage);

  return root;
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
  --m1-paper: #FFFCF3;
  --m1-tile: #FFF9EC;
  --m1-feedback: #FFF4D9;
  --m1-ink: #34443B;
  --m1-muted: #526452;
  --m1-forest: #397653;
  --m1-forest-recess: #2A5945;
  --m1-slot-fill: #34654E;
  --m1-slot-dash: #A6BC98;
  --m1-pack-disk: #F5E4B0;
  --m1-gold: #F6C85F;
  --m1-display: "Fredoka", sans-serif;
  --m1-body: "Nunito", sans-serif;

  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  background: transparent;
  color: var(--m1-ink);
  font-family: var(--m1-body);
}

.m1-content {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
}

.m1-art-overlay {
  position: absolute;
  inset: 0;
  background: rgba(255, 243, 213, 0.38);
  z-index: 1;
  pointer-events: none;
}

.m1-confetti-piece {
  position: fixed;
  top: -16px;
  border-radius: 3px;
  pointer-events: none;
  z-index: 9997;
}

/* Top cue + checklist row */
.m1-top-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.m1-cue-pill {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 6px 15px;
  border-radius: 999px;
  background: var(--m1-paper);
  border: 2px solid rgba(57, 118, 83, 0.28);
  box-shadow: 0 6px 14px rgb(52 68 59 / 24%);
  font-family: var(--m1-body);
  font-weight: 900;
  font-size: 14px;
  color: var(--m1-ink);
}

/* Packing list */
.m1-list {
  flex: 0 1 330px;
  min-width: 230px;
  background: var(--m1-paper);
  border-radius: 20px;
  border: 2px solid rgba(57, 118, 83, 0.24);
  box-shadow: 0 8px 18px rgb(52 68 59 / 24%);
  overflow: hidden;
}

.m1-list__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: var(--m1-forest);
  color: #fff;
  font-family: var(--m1-display);
  font-weight: 600;
  letter-spacing: 0.06em;
  font-size: 13px;
  padding: 6px 14px;
}

.m1-list__tag {
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 999px;
  padding: 2px 10px;
  font-family: var(--m1-body);
  font-weight: 800;
  font-size: 12px;
  letter-spacing: 0;
  white-space: nowrap;
}

.m1-list__row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 14px;
  border-top: 1.5px dashed rgba(57, 118, 83, 0.16);
}

.m1-check {
  width: 20px;
  height: 20px;
  border-radius: 7px;
  flex-shrink: 0;
  border: 2px solid rgba(57, 118, 83, 0.35);
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 900;
  color: #fff;
}

.m1-check.is-checked {
  background: var(--m1-forest);
  border-color: var(--m1-forest-recess);
}

.m1-list__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  font-size: 18px;
  line-height: 1;
  flex-shrink: 0;
}

.m1-list__icon svg {
  width: 100%;
  height: 100%;
  display: block;
}

.m1-list__label {
  font-family: var(--m1-display);
  font-weight: 600;
  font-size: 15px;
  color: var(--m1-ink);
}

/* Main play layout: single-line container with compact square tiles + backpack panel */
.m1-game {
  display: flex;
  flex-wrap: nowrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  width: 100%;
}

.m1-items {
  flex: 1 1 0;
  min-width: 0;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 10px;
  align-items: center;
}

/* Compact square-ish cute item tiles */
.m1-tile {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  aspect-ratio: 1 / 1.05;
  max-height: 154px;
  min-width: 0;
  padding: 12px 8px 10px;
  border-radius: 22px;
  border: 2px solid rgba(57, 118, 83, 0.2);
  box-shadow: 0 8px 18px rgb(52 68 59 / 26%);
  cursor: grab;
  overflow: hidden;
  box-sizing: border-box;
  transition: transform 150ms var(--ease-bounce), box-shadow 150ms ease, opacity 200ms ease;
}

.m1-tile:hover {
  transform: translateY(-4px);
  box-shadow: 0 11px 22px rgb(52 68 59 / 32%);
}

.m1-tile:active {
  transform: scale(0.97);
}

.m1-tile:focus-visible {
  outline: 3px solid var(--m1-forest);
  outline-offset: 2px;
}

.m1-tile__disk {
  width: 100%;
  flex: 1 1 auto;
  min-height: 54px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  filter: brightness(0.96);
}

.m1-tile__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  font-size: 36px;
  line-height: 1;
}

.m1-tile__icon svg {
  width: 100%;
  height: 100%;
  display: block;
}

.m1-tile__label {
  font-family: var(--m1-display);
  font-weight: 600;
  font-size: 13.5px;
  line-height: 1.1;
  color: var(--m1-ink);
  text-align: center;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* PACKED stamp seal */
.m1-tile__stamp {
  display: none;
  position: absolute;
  top: 7px;
  right: 7px;
  padding: 2px 6px;
  border: 2.5px solid #c94f28;
  border-radius: 8px;
  background: rgba(255, 252, 243, 0.96);
  color: #c94f28;
  font-family: var(--m1-display);
  font-weight: 600;
  font-size: 10.5px;
  letter-spacing: 0.06em;
  transform: rotate(12deg);
}

.m1-tile.is-packed {
  opacity: 0.68;
}

.m1-tile.is-packed .m1-tile__stamp {
  display: block;
}

.m1-tile.is-stamping {
  animation: m1-stamp 520ms var(--ease-bounce);
}

@keyframes m1-stamp {
  0%   { transform: scale(1) rotate(0deg); }
  30%  { transform: scale(1.12) rotate(-3deg); }
  55%  { transform: scale(0.95) rotate(2deg); }
  75%  { transform: scale(1.04) rotate(-1deg); }
  100% { transform: scale(1) rotate(0deg); }
}

.m1-tile.is-stamping .m1-tile__stamp {
  animation: m1-stamp-seal 520ms var(--ease-bounce);
}

@keyframes m1-stamp-seal {
  0%   { transform: scale(0.3) rotate(-18deg); opacity: 0; }
  40%  { transform: scale(1.25) rotate(10deg); opacity: 1; }
  70%  { transform: scale(0.92) rotate(14deg); }
  100% { transform: scale(1) rotate(12deg); }
}

.m1-tile.is-shaking {
  animation: m1-shake 420ms ease;
}

@keyframes m1-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-6px) rotate(-2deg); }
  50% { transform: translateX(6px) rotate(2deg); }
  75% { transform: translateX(-4px); }
}

/* Right backpack panel */
.m1-pack {
  flex: 0 0 280px;
  width: 280px;
  max-width: 100%;
  border-radius: 28px;
  background: var(--m1-forest);
  color: #fff;
  padding: 14px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  box-shadow: 0 10px 22px rgb(52 68 59 / 32%);
  transition: transform 150ms ease, box-shadow 150ms ease;
}

.m1-pack.is-drop-target {
  box-shadow: 0 0 0 5px rgba(246, 200, 95, 0.78);
}

.m1-pack__top {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.m1-pack__head {
  font-family: var(--m1-display);
  font-weight: 600;
  font-size: 20px;
}

.m1-pack__count {
  font-family: var(--m1-body);
  font-weight: 900;
  font-size: 12px;
  color: var(--m1-pack-disk);
  background: var(--m1-forest-recess);
  padding: 4px 10px;
  border-radius: 999px;
}

/* Backpack over warm disk */
.m1-pack__disk-wrap {
  position: relative;
  width: 164px;
  height: 164px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.m1-pack__disk {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: var(--m1-pack-disk);
}

.m1-backpack {
  position: relative;
  z-index: 2;
  width: 102px;
  transition: transform 150ms var(--ease-bounce);
}

.m1-backpack__svg {
  width: 100%;
  height: auto;
  display: block;
}

.m1-backpack__pocket {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  bottom: 12%;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 2px 6px;
  border-radius: 10px;
  background: rgba(245, 230, 200, 0.45);
}

.m1-pocket__item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  font-size: 16px;
  line-height: 1;
}

.m1-pocket__item svg {
  width: 100%;
  height: 100%;
  display: block;
}

.m1-backpack.is-bouncing {
  animation: m1-bag-bounce 560ms var(--ease-bounce);
}

@keyframes m1-bag-bounce {
  0%   { transform: translateY(0) scale(1); }
  25%  { transform: translateY(-9px) scale(1.08, 0.94); }
  45%  { transform: translateY(2px) scale(0.96, 1.05); }
  65%  { transform: translateY(-4px) scale(1.03, 0.98); }
  100% { transform: translateY(0) scale(1); }
}

.m1-backpack.is-nudging {
  animation: m1-bag-nudge 460ms ease;
}

@keyframes m1-bag-nudge {
  0%, 100% { transform: translateX(0) rotate(0deg); }
  30% { transform: translateX(-8px) rotate(-4deg); }
  60% { transform: translateX(6px) rotate(3deg); }
}

/* Recessed packed-item slots tray */
.m1-tray {
  width: 100%;
  min-height: 62px;
  border-radius: 18px;
  background: var(--m1-forest-recess);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  box-sizing: border-box;
}

.m1-tray__slot {
  flex: 1;
  height: 40px;
  border-radius: 13px;
  background: var(--m1-slot-fill);
  border: 1.5px dashed var(--m1-slot-dash);
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
}

.m1-tray__slot.is-filled {
  border-style: solid;
  border-color: var(--m1-gold);
  background: var(--m1-paper);
}

.m1-tray__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  font-size: 22px;
  line-height: 1;
}

.m1-tray__icon svg {
  width: 100%;
  height: 100%;
  display: block;
}

/* Character bubble inside backpack panel — square frame, face framed clearly */
.m1-bubble {
  width: 100%;
  border-radius: 18px;
  background: var(--m1-feedback);
  color: var(--m1-ink);
  padding: 9px 11px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 9px;
}

.m1-bubble__portrait {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  overflow: hidden;
  flex-shrink: 0;
  background: var(--m1-pack-disk);
  position: relative;
}

.m1-bubble__portrait .explorer,
.m1-bubble__portrait .explorer__art,
.m1-bubble__portrait .explorer_art {
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  border-radius: 0;
  border: 0;
  box-shadow: none;
  background: transparent;
  display: block;
}

.m1-bubble__portrait .explorer__image,
.m1-bubble__portrait .explorer_image,
.m1-bubble__portrait .explorer__image--free,
.m1-bubble__portrait img {
  width: 150%;
  height: auto;
  max-width: none;
  max-height: none;
  object-fit: cover;
  object-position: 50% 8%;
  display: block;
}

.m1-bubble__copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.m1-bubble__title {
  font-family: var(--m1-display);
  font-weight: 600;
  font-size: 14px;
  line-height: 1.1;
  color: var(--m1-ink);
}

.m1-bubble__body {
  font-family: var(--m1-body);
  font-weight: 800;
  font-size: 12px;
  line-height: 1.25;
  color: var(--m1-muted);
}

.m1-hint {
  margin: 0;
  display: inline-block;
  align-self: center;
  padding: 5px 14px;
  border-radius: 999px;
  background: rgba(255, 252, 243, 0.92);
  box-shadow: 0 4px 12px rgb(52 68 59 / 20%);
  font-family: var(--m1-body);
  font-weight: 800;
  font-size: 12px;
  color: var(--m1-ink);
}

.m1-flyer {
  position: fixed;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34px;
  z-index: 9999;
  pointer-events: none;
}

.m1-flyer__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
}

.m1-flyer__icon svg {
  width: 100%;
  height: 100%;
  display: block;
}

@media (max-width: 900px) {
  .m1-game {
    flex-wrap: wrap;
    align-items: flex-end;
  }

  .m1-items {
    flex: 1 1 100%;
    grid-auto-flow: row;
    grid-template-columns: repeat(auto-fit, minmax(126px, 1fr));
  }
}

@media (max-width: 760px) {
  .m1 {
    position: relative;
    inset: auto;
    height: auto;
    margin-top: 8px;
  }

  .m1-pack {
    flex: 1 1 100%;
    width: 100%;
  }

  .m1-items {
    grid-template-columns: repeat(2, 1fr);
  }
}
`;
  document.head.appendChild(style);
}