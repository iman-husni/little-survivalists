/**
 * mission-1.js — Pekan Ceria · Mission 1: "What's in My Backpack?"
 *
 * Gameplay:
 *   - Picks a random scenario each render (Rain / Sunny / Picnic),
 *     each with 3 essential items, plus 2–3 random distractions.
 *   - Tap a tile or drag it onto the backpack panel to pack it.
 *   - Essentials: item flies into the bag, backpack bounces, tray slot
 *     fills, PACKED stamp seals the tile; all 3 packed -> confetti +
 *     "Good job!" bubble message + fast pop-in of "↺" & "Next Mission ▶".
 *   - "Next Mission ▶" always guides to Mission 2 regardless of star state.
 *   - Players can keep tapping/playing even after earning the star.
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

let routerGo = null;
import('/js/game/core/router.js')
  .then((mod) => {
    if (typeof mod?.go === 'function') routerGo = mod.go;
  })
  .catch(() => {});

function navigateToMission2(onComplete) {
  let calledOnComplete = false;
  if (typeof onComplete === 'function') {
    calledOnComplete = true;
    try {
      onComplete({ chapterId: 'chapter1', missionIndex: 1, nextMissionIndex: 1 });
    } catch (_) {}
  }

  const beforeHref = window.location.href;

  const forceMission2 = () => {
    if (window.location.href !== beforeHref) return;
    if (typeof routerGo === 'function') {
      try {
        routerGo('mission', { chapterId: 'chapter1', missionIndex: 1 });
        return;
      } catch (_) {}
    }
    if (window.location.hash && /missionIndex=\d+/.test(window.location.hash)) {
      window.location.hash = window.location.hash.replace(/missionIndex=\d+/, 'missionIndex=1');
      return;
    }
    if (window.location.hash) {
      const sep = window.location.hash.includes('?') ? '&' : '?';
      window.location.hash = `${window.location.hash}${sep}chapterId=chapter1&missionIndex=1`;
    } else {
      window.location.hash = '#/mission?chapterId=chapter1&missionIndex=1';
    }
  };

  if (!calledOnComplete) {
    forceMission2();
  } else {
    setTimeout(forceMission2, 80);
  }
}

function revealActionsFastPopIn(actionsEl) {
  if (!actionsEl) return;
  actionsEl.style.display = 'inline-flex';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    actionsEl.style.opacity = '1';
    actionsEl.style.transform = 'scale(1)';
    return;
  }
  actionsEl.animate(
    [
      { opacity: 0, transform: 'scale(0.86)' },
      { opacity: 1, transform: 'scale(1)' },
    ],
    {
      duration: 180,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'both',
    }
  );
}

/* ------------------------------------------------------------------ */
/* Custom icon, bag SVG & celebration helpers                         */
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

function backpackSvg() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 120 140');
  svg.setAttribute('class', 'm1-backpack__svg');
  svg.setAttribute('aria-hidden', 'true');

  svg.innerHTML = `
    <path d="M32 34 C28 18 44 12 52 22 L56 28 C46 24 38 28 40 38 Z" fill="#8a5a2b" stroke="#5d3a17" stroke-width="3" stroke-linejoin="round"/>
    <path d="M88 34 C92 18 76 12 68 22 L64 28 C74 24 82 28 80 38 Z" fill="#8a5a2b" stroke="#5d3a17" stroke-width="3" stroke-linejoin="round"/>
    <rect x="22" y="34" width="76" height="84" rx="26" fill="#e0653a" stroke="#5d3a17" stroke-width="4"/>
    <rect x="30" y="42" width="60" height="30" rx="16" fill="#f08a5f" stroke="none" opacity="0.7"/>
    <path d="M26 62 h68 v18 a10 10 0 0 1 -10 10 h-48 a10 10 0 0 1 -10 -10 Z" fill="#c94f28" stroke="#5d3a17" stroke-width="3"/>
    <rect x="52" y="78" width="16" height="14" rx="3" fill="#ffd166" stroke="#5d3a17" stroke-width="3"/>
    <rect x="57" y="82" width="6" height="6" rx="1.5" fill="#5d3a17"/>
    <path d="M34 96 h52 a8 8 0 0 1 8 8 v6 a8 8 0 0 1 -8 8 h-52 a8 8 0 0 1 -8 -8 v-6 a8 8 0 0 1 8 -8 Z" fill="#f5e6c8" stroke="#5d3a17" stroke-width="3"/>
    <rect x="14" y="72" width="12" height="26" rx="5" fill="#c94f28" stroke="#5d3a17" stroke-width="3"/>
    <path d="M50 30 a10 8 0 0 1 20 0" fill="none" stroke="#5d3a17" stroke-width="6" stroke-linecap="round"/>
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
/* Scenario data                                                        */
/* ------------------------------------------------------------------ */

const WATER_BOTTLE_ICON = (cls) => waterBottleSvg(cls || 'm1-bottle-svg');

const SCENARIOS = [
  {
    id: 'rain',
    tag: '☁️ Rain today!',
    essentials: [
      { id: 'water', label: 'Water bottle', icon: WATER_BOTTLE_ICON, disk: '#DCEEFF' },
      { id: 'snacks', label: 'Snacks', icon: '🍪', disk: '#FFE8B8' },
      { id: 'umbrella', label: 'Umbrella', icon: '☂️', disk: '#E0EAFF' },
    ],
  },
  {
    id: 'sunny',
    tag: '☀️ Sunny market walk!',
    essentials: [
      { id: 'water', label: 'Water bottle', icon: WATER_BOTTLE_ICON, disk: '#DCEEFF' },
      { id: 'snacks', label: 'Snacks', icon: '🍪', disk: '#FFE8B8' },
      { id: 'cap', label: 'Sun cap', icon: '🧢', disk: '#FFF2C6' },
    ],
  },
  {
    id: 'picnic',
    tag: '🧺 Picnic at the park!',
    essentials: [
      { id: 'water', label: 'Water bottle', icon: WATER_BOTTLE_ICON, disk: '#DCEEFF' },
      { id: 'snacks', label: 'Snacks', icon: '🍪', disk: '#FFE8B8' },
      { id: 'fruit', label: 'Fruit', icon: '🍎', disk: '#FFE0DC' },
    ],
  },
];

const DISTRACTIONS = [
  { id: 'dino', label: 'Toy dinosaur', icon: '🦖', disk: '#DDF5E3' },
  { id: 'tv', label: 'Television', icon: '📺', disk: '#E6E8F0' },
  { id: 'controller', label: 'Game controller', icon: '🎮', disk: '#E5E0FF' },
  { id: 'lamp', label: 'Fancy lamp', icon: '💡', disk: '#FFF6CC' },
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
/* Render                                                              */
/* ------------------------------------------------------------------ */

export function render({ onComplete } = {}) {
  ensureStyles();

  const scenario = pickScenario();
  const essentialIds = new Set(scenario.essentials.map((e) => e.id));
  const tiles = shuffle([
    ...scenario.essentials.map((item) => ({ ...item, essential: true })),
    ...pickDistractions().map((item) => ({ ...item, essential: false })),
  ]);

  const packed = new Set();
  let finished = false;
  let popInTimer = null;

  const tileEls = new Map();
  const slotEls = new Map();
  const checkEls = new Map();

  const countBadge = h('span', { class: 'm1-pack__badge' }, `0/${scenario.essentials.length}`);
  const feedbackHeading = h('div', { class: 'm1-bubble__title' }, 'What should we pack?');
  const feedbackText = h('div', { class: 'm1-bubble__body' }, 'Tap an item or drag it into your backpack.');

  const portraitSlot = h('div', { class: 'm1-bubble__portrait' },
    explorer(getState().characterId, { showName: false, frameless: true })
  );

  const replayBtn = h('button', {
    class: 'm1-replay-btn',
    type: 'button',
    'aria-label': 'Replay mission',
    title: 'Replay',
    onclick: () => {
      if (popInTimer) {
        clearTimeout(popInTimer);
        popInTimer = null;
      }
      const parent = root.parentElement;
      const fresh = render({ onComplete });
      if (parent) parent.replaceChild(fresh, root);
    },
  }, '↺');

  const nextMissionBtn = h('button', {
    class: 'm1-next-btn',
    type: 'button',
    'aria-label': 'Go to Mission 2',
    onclick: (e) => {
      e.preventDefault();
      e.stopPropagation();
      navigateToMission2(onComplete);
    },
  }, 'Next Mission ▶');

  const actionsWrap = h('div', {
    class: 'm1-bubble__actions',
    style: { display: 'none' },
  }, replayBtn, nextMissionBtn);

  function say(title, body) {
    feedbackHeading.textContent = title;
    feedbackText.textContent = body;
  }

  function nudgeBag() {
    backpackEl.classList.remove('is-nudging');
    void backpackEl.offsetWidth;
    backpackEl.classList.add('is-nudging');
  }

  function bounceBag() {
    backpackEl.classList.remove('is-bouncing');
    void backpackEl.offsetWidth;
    backpackEl.classList.add('is-bouncing');
  }

  function flyToBag(sourceEl, item) {
    const bagRect = backpackEl.getBoundingClientRect();
    const srcRect = sourceEl.getBoundingClientRect();
    const startX = srcRect.left + srcRect.width / 2;
    const startY = srcRect.top + srcRect.height / 2;
    const endX = bagRect.left + bagRect.width / 2;
    const endY = bagRect.top + bagRect.height * 0.58;

    const ghost = h('div', {
      class: 'm1-flyer',
      style: {
        left: `${startX - 24}px`,
        top: `${startY - 24}px`,
      },
    }, renderIcon(item.icon, 'm1-flyer__icon'));

    document.body.append(ghost);

    const anim = ghost.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${endX - startX}px, ${endY - startY}px) scale(0.25)`, opacity: 0.15 },
      ],
      { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    anim.onfinish = () => ghost.remove();
  }

  function attemptPack(item, sourceEl) {
    if (!essentialIds.has(item.id)) {
      sourceEl.classList.remove('is-shake');
      void sourceEl.offsetWidth;
      sourceEl.classList.add('is-shake');
      nudgeBag();
      say('Not this one!', 'Try again — pick something we need for the trip.');
      return;
    }

    if (packed.has(item.id)) {
      say('Already packed!', `${item.label} is already in your bag.`);
      return;
    }

    packed.add(item.id);
    countBadge.textContent = `${packed.size}/${scenario.essentials.length}`;

    sourceEl.classList.add('is-packed');
    sourceEl.setAttribute('aria-pressed', 'true');

    const slot = slotEls.get(item.id);
    if (slot) {
      slot.classList.add('is-filled');
      slot.replaceChildren(renderIcon(item.icon, 'm1-slot__icon'));
    }

    const check = checkEls.get(item.id);
    if (check) {
      check.textContent = '✓';
      check.classList.add('is-checked');
    }

    flyToBag(sourceEl, item);
    bounceBag();

    if (packed.size === scenario.essentials.length) {
      if (!finished) {
        finished = true;
        say('Good job!', 'All packed! Ready for the next mission! 🎒');
        triggerConfetti(60);
        if (popInTimer) clearTimeout(popInTimer);
        popInTimer = setTimeout(() => {
          popInTimer = null;
          revealActionsFastPopIn(actionsWrap);
        }, 180);
      } else if (actionsWrap.style.display === 'none') {
        revealActionsFastPopIn(actionsWrap);
      }
    } else {
      say('Nice pack!', `${item.label} is packed (${packed.size}/${scenario.essentials.length}).`);
    }
  }

  function makeTile(item) {
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let dragging = false;

    const btn = h('button', {
      class: 'm1-tile',
      type: 'button',
      'aria-pressed': 'false',
      'aria-label': item.label,
    },
      h('div', { class: 'm1-tile__disk', style: { backgroundColor: item.disk } },
        renderIcon(item.icon, 'm1-tile__icon')
      ),
      h('div', { class: 'm1-tile__label' }, item.label),
      h('span', { class: 'm1-tile__stamp', 'aria-hidden': 'true' }, 'PACKED')
    );

    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      dragging = false;
      btn.setPointerCapture(e.pointerId);
    });

    btn.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!dragging && Math.hypot(dx, dy) > 8) {
        dragging = true;
        btn.classList.add('is-dragging');
      }
      if (dragging) {
        btn.style.transform = `translate(${dx}px, ${dy}px) scale(1.04)`;
        const r = packPanel.getBoundingClientRect();
        const over = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        packPanel.classList.toggle('is-drag-over', over);
      }
    });

    const finishPointer = (e, cancelled) => {
      if (e.pointerId !== pointerId) return;
      const wasDragging = dragging;
      const dropX = e.clientX;
      const dropY = e.clientY;

      pointerId = null;
      dragging = false;
      btn.classList.remove('is-dragging');
      btn.style.transform = '';
      packPanel.classList.remove('is-drag-over');

      try {
        btn.releasePointerCapture(e.pointerId);
      } catch (_) {}

      if (cancelled) return;

      if (wasDragging) {
        const r = packPanel.getBoundingClientRect();
        if (dropX >= r.left && dropX <= r.right && dropY >= r.top && dropY <= r.bottom) {
          attemptPack(item, btn);
        }
      } else {
        attemptPack(item, btn);
      }
    };

    btn.addEventListener('pointerup', (e) => finishPointer(e, false));
    btn.addEventListener('pointercancel', (e) => finishPointer(e, true));

    tileEls.set(item.id, btn);
    return btn;
  }

  const gridEl = h('div', { class: 'm1-grid' }, ...tiles.map(makeTile));

  const backpackEl = h('div', { class: 'm1-backpack' }, backpackSvg());
  const backpackStage = h('div', { class: 'm1-pack__disk-wrap' },
    h('div', { class: 'm1-pack__disk', 'aria-hidden': 'true' }),
    backpackEl,
  );

  const slotsEl = h('div', { class: 'm1-slots' },
    ...scenario.essentials.map((item) => {
      const slot = h('div', { class: 'm1-slot', 'aria-hidden': 'true' },
        h('span', { class: 'm1-slot__dot' })
      );
      slotEls.set(item.id, slot);
      return slot;
    })
  );

  const checklistEl = h('ul', { class: 'm1-checklist' },
    ...scenario.essentials.map((item) => {
      const check = h('span', { class: 'm1-check__box', 'aria-hidden': 'true' }, '');
      checkEls.set(item.id, check);
      return h('li', { class: 'm1-check' },
        check,
        h('span', { class: 'm1-check__text' }, item.label)
      );
    })
  );

  const packPanel = h('aside', { class: 'm1-pack', 'aria-label': 'Your backpack' },
    h('div', { class: 'm1-pack__top' },
      h('span', { class: 'm1-pack__title' }, 'Your backpack'),
      countBadge
    ),
    backpackStage,
    slotsEl,
    checklistEl,
    h('div', { class: 'm1-bubble', role: 'status' },
      portraitSlot,
      h('div', { class: 'm1-bubble__copy' },
        feedbackHeading,
        feedbackText,
        actionsWrap
      )
    )
  );

  const contentWrap = h('div', { class: 'm1-content' },
    h('div', { class: 'm1-top-row' },
      h('div', { class: 'm1-list' },
        h('span', { class: 'm1-list__label' }, 'PACK LIST'),
        ...scenario.essentials.map((item, idx) => [
          idx > 0 ? h('span', { class: 'm1-list__sep', 'aria-hidden': 'true' }, '·') : null,
          h('span', { class: 'm1-list__item' }, item.label),
        ]).flat().filter(Boolean)
      ),
      h('span', { class: 'm1-tag' }, scenario.tag)
    ),
    h('div', { class: 'm1-game' }, gridEl, packPanel),
    h('p', { class: 'm1-hint' }, 'Tap an item or drag it into your backpack.')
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

    stageEl.querySelectorAll('img').forEach((img) => {
      if (root.contains(img)) return;
      img.style.position = 'absolute';
      img.style.inset = '0';
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      img.style.filter = 'saturate(0.76) blur(3px)';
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
      if (popInTimer) {
        clearTimeout(popInTimer);
        popInTimer = null;
      }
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
  --m1-feedback: #FFF4D9;
  --m1-ink: #34443B;
  --m1-muted: #526452;
  --m1-forest: #397653;
  --m1-forest-recess: #2A5945;
  --m1-pack-disk: #F5E4B0;
  --m1-gold: #F6C85F;
  --m1-gold-deep: #DDA42E;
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

.m1-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.m1-list {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  background: var(--m1-paper);
  padding: 6px 12px;
  border-radius: 999px;
  box-shadow: 0 6px 14px rgb(52 68 59 / 22%);
  font-size: 12.5px;
  font-weight: 800;
}

.m1-list__label {
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.06em;
  color: var(--m1-muted);
}

.m1-list__sep {
  color: var(--m1-muted);
}

.m1-tag {
  background: var(--m1-gold);
  color: var(--m1-ink);
  font-family: var(--m1-display);
  font-weight: 700;
  font-size: 12.5px;
  padding: 6px 12px;
  border-radius: 999px;
  box-shadow: 0 6px 14px rgb(52 68 59 / 22%);
}

.m1-game {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 14px;
  align-items: center;
  flex: 1;
  min-height: 0;
}

.m1-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  align-content: center;
}

.m1-tile {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 8px;
  border: 2px solid rgba(57, 118, 83, 0.16);
  border-radius: 20px;
  background: var(--m1-paper);
  color: var(--m1-ink);
  font-family: var(--m1-body);
  cursor: pointer;
  touch-action: none;
  user-select: none;
  box-shadow: 0 8px 18px rgb(52 68 59 / 25%);
  transition: transform 140ms ease, box-shadow 140ms ease, opacity 180ms ease;
}

.m1-tile:hover {
  transform: translateY(-2px);
}

.m1-tile.is-dragging {
  z-index: 20;
  box-shadow: 0 14px 24px rgb(52 68 59 / 34%);
}

.m1-tile.is-packed {
  opacity: 0.72;
  background: #F4F9F5;
}

.m1-tile__disk {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.m1-tile__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  font-size: 34px;
  line-height: 1;
}

.m1-tile__icon svg {
  width: 100%;
  height: 100%;
  display: block;
}

.m1-tile__label {
  font-family: var(--m1-display);
  font-weight: 700;
  font-size: 13px;
  text-align: center;
  line-height: 1.15;
}

.m1-tile__stamp {
  display: none;
  position: absolute;
  top: 8px;
  right: 8px;
  background: var(--m1-forest);
  color: #fff;
  font-family: var(--m1-display);
  font-weight: 700;
  font-size: 9.5px;
  letter-spacing: 0.04em;
  padding: 2px 6px;
  border-radius: 999px;
}

.m1-tile.is-packed .m1-tile__stamp {
  display: inline-block;
  animation: m1-stamp 260ms var(--ease-bounce);
}

@keyframes m1-stamp {
  0% { transform: scale(0.4) rotate(-12deg); opacity: 0; }
  100% { transform: scale(1) rotate(-6deg); opacity: 1; }
}

.m1-tile.is-shake {
  animation: m1-shake 360ms ease;
}

@keyframes m1-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-7px); }
  50% { transform: translateX(7px); }
  75% { transform: translateX(-4px); }
}

.m1-flyer {
  position: fixed;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 9998;
}

.m1-flyer__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  font-size: 38px;
  line-height: 1;
}

.m1-flyer__icon svg {
  width: 100%;
  height: 100%;
  display: block;
}

/* Right column: Your backpack */
.m1-pack {
  background: var(--m1-forest);
  color: #fff;
  border-radius: 24px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  box-shadow: 0 10px 22px rgb(52 68 59 / 30%);
  transition: transform 140ms ease, box-shadow 140ms ease;
}

.m1-pack.is-drag-over {
  transform: scale(1.02);
  box-shadow: 0 0 0 3px var(--m1-gold), 0 12px 24px rgb(52 68 59 / 36%);
}

.m1-pack__top {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.m1-pack__title {
  font-family: var(--m1-display);
  font-weight: 700;
  font-size: 15px;
}

.m1-pack__badge {
  background: var(--m1-gold);
  color: var(--m1-ink);
  font-family: var(--m1-display);
  font-weight: 700;
  font-size: 12px;
  padding: 2px 9px;
  border-radius: 999px;
}

.m1-pack__disk-wrap {
  position: relative;
  width: 112px;
  height: 112px;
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
  width: 78px;
  transition: transform 150ms var(--ease-bounce);
}

.m1-backpack__svg {
  width: 100%;
  height: auto;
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

.m1-slots {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
}

.m1-slot {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: rgba(255, 252, 243, 0.16);
  border: 1.5px dashed rgba(255, 255, 255, 0.38);
  display: flex;
  align-items: center;
  justify-content: center;
}

.m1-slot.is-filled {
  background: var(--m1-paper);
  border-style: solid;
  border-color: var(--m1-gold);
}

.m1-slot__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.45);
}

.m1-slot__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  font-size: 22px;
  line-height: 1;
}

.m1-slot__icon svg {
  width: 100%;
  height: 100%;
  display: block;
}

.m1-checklist {
  list-style: none;
  margin: 0;
  padding: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.m1-check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 800;
  color: #fff;
}

.m1-check__box {
  width: 16px;
  height: 16px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.18);
  border: 1.5px solid rgba(255, 255, 255, 0.55);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 900;
  color: var(--m1-ink);
  flex-shrink: 0;
}

.m1-check__box.is-checked {
  background: var(--m1-gold);
  border-color: var(--m1-gold);
}

.m1-bubble {
  width: 100%;
  border-radius: 18px;
  background: var(--m1-feedback);
  color: var(--m1-ink);
  padding: 8px 10px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 6px 14px rgb(52 68 59 / 24%);
}

.m1-bubble__portrait {
  width: 52px;
  height: 52px;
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
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.m1-bubble__title {
  font-family: var(--m1-display);
  font-weight: 700;
  font-size: 13px;
  line-height: 1.1;
  color: var(--m1-ink);
}

.m1-bubble__body {
  font-size: 11.5px;
  font-weight: 800;
  line-height: 1.25;
  color: var(--m1-muted);
}

.m1-bubble__actions {
  position: relative;
  z-index: 5;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
  pointer-events: auto;
  transform-origin: left center;
}

.m1-replay-btn {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  border: 2px solid rgba(57, 118, 83, 0.32);
  background: var(--m1-paper);
  color: var(--m1-ink);
  font-family: var(--m1-display);
  font-weight: 700;
  font-size: 16px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
  transition: transform 110ms ease, filter 110ms ease;
}

.m1-replay-btn:hover {
  filter: brightness(0.97);
}

.m1-replay-btn:active {
  transform: scale(0.94);
}

.m1-next-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 34px;
  flex-shrink: 0;
  padding: 7px 14px;
  border-radius: 999px;
  border: 2px solid var(--m1-gold-deep);
  background: var(--m1-gold);
  color: var(--m1-ink);
  font-family: var(--m1-display);
  font-weight: 700;
  font-size: 13px;
  line-height: 1.1;
  cursor: pointer;
  pointer-events: auto;
  box-shadow: 0 3px 0 var(--m1-gold-deep);
  transition: transform 110ms ease, filter 110ms ease;
}

.m1-next-btn:hover {
  filter: brightness(1.04);
}

.m1-next-btn:active {
  transform: translateY(2px);
}

.m1-hint {
  margin: 0;
  font-size: 12px;
  font-weight: 800;
  color: var(--m1-ink);
  background: rgba(255, 252, 243, 0.85);
  align-self: flex-start;
  padding: 5px 12px;
  border-radius: 999px;
  box-shadow: 0 4px 12px rgb(52 68 59 / 18%);
}

@media (max-width: 720px) {
  .m1-game {
    grid-template-columns: 1fr;
  }

  .m1-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
`;
  document.head.appendChild(style);
}