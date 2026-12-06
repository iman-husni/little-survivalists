/**
 * mission-2.js — Pekan Ceria · Mission 2: "Needs or Wants?"
 *
 * Gameplay:
 *   - Draws a shuffled 4-item round (2 Needs + 2 Wants) from an 8-item
 *     pool, avoiding repeating the immediately preceding round order.
 *   - Tap/click WANT or NEED, or drag-swipe the spotlight card
 *     LEFT = WANT (amber) / RIGHT = NEED (green).
 *   - Wrong choice: card wobbles/springs back with encouraging retry
 *     guidance; progress stays unchanged.
 *   - Right choice: card animates out, reason shows in the character
 *     bubble, progress advances; after all 4 items -> confetti +
 *     "Good job!" message + "↺" & "Next Mission ▶" buttons -> Mission 3.
 *   - "Next Mission ▶" always guides to Mission 3 regardless of star state.
 *   - Players can keep tapping/playing even after earning the star.
 *
 * Layout & Styling:
 *   - Anchors .m2 directly IN FRONT OF screen-mission's .stage image
 *     (picture = back, .m2-art-overlay = soft veil, .m2-content = front)
 *     without duplicating the Pekan Ceria image or editing
 *     screen-mission.js.
 *   - Adopts the shell's existing character element into the portrait
 *     frame with clear face framing.
 *   - Styles are injected at runtime under .m2-*.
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

function navigateToMission3(onComplete) {
  let calledOnComplete = false;
  if (typeof onComplete === 'function') {
    calledOnComplete = true;
    try {
      onComplete({ chapterId: 'chapter1', missionIndex: 2, nextMissionIndex: 2 });
    } catch (_) {}
  }

  const beforeHref = window.location.href;

  const forceMission3 = () => {
    if (window.location.href !== beforeHref) return;
    if (typeof routerGo === 'function') {
      try {
        routerGo('mission', { chapterId: 'chapter1', missionIndex: 2 });
        return;
      } catch (_) {}
    }
    if (window.location.hash && /missionIndex=\d+/.test(window.location.hash)) {
      window.location.hash = window.location.hash.replace(/missionIndex=\d+/, 'missionIndex=2');
      return;
    }
    if (window.location.hash) {
      const sep = window.location.hash.includes('?') ? '&' : '?';
      window.location.hash = `${window.location.hash}${sep}chapterId=chapter1&missionIndex=2`;
    } else {
      window.location.hash = '#/mission?chapterId=chapter1&missionIndex=2';
    }
  };

  if (!calledOnComplete) {
    forceMission3();
  } else {
    setTimeout(forceMission3, 80);
  }
}

/* ------------------------------------------------------------------ */
/* Custom icon & celebration helpers                                  */
/* ------------------------------------------------------------------ */

export function waterBottleSvg(className = 'm2-bottle-svg') {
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

function renderIcon(icon, className) {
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
    piece.className = 'm2-confetti-piece';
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
/* Item pool & round builder                                          */
/* ------------------------------------------------------------------ */

const WATER_BOTTLE_ICON = (cls) => waterBottleSvg(cls || 'm2-bottle-svg');

const NEEDS_POOL = [
  { id: 'water', label: 'Water bottle', icon: WATER_BOTTLE_ICON, disk: '#DCEEFF', category: 'need', reason: 'Water keeps our body cool and healthy!' },
  { id: 'rice', label: 'Rice', icon: '🍚', disk: '#FFF3D1', category: 'need', reason: 'Healthy food gives us energy to explore!' },
  { id: 'fruit', label: 'Fruit', icon: '🍎', disk: '#FFE0DC', category: 'need', reason: 'Fresh fruit helps keep us strong and healthy!' },
  { id: 'raincoat', label: 'Raincoat', icon: '🧥', disk: '#DCE4FF', category: 'need', reason: 'A raincoat helps keep us dry and safe!' },
];

const WANTS_POOL = [
  { id: 'toy', label: 'Toy car', icon: '🚗', disk: '#FFE8B8', category: 'want', reason: 'A toy is fun to play with, not a must-have need.' },
  { id: 'chocolate', label: 'Chocolate', icon: '🍫', disk: '#F7E1C8', category: 'want', reason: 'Chocolate is a sweet treat, not a basic need.' },
  { id: 'balloon', label: 'Balloon', icon: '🎈', disk: '#FFDCE5', category: 'want', reason: 'A balloon is a fun extra, not essential right now.' },
  { id: 'stickers', label: 'Stickers', icon: '✨', disk: '#FFF4C7', category: 'want', reason: 'Stickers are fun extras, not needed to stay safe!' },
];

let lastRoundSignature = '';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickRound() {
  for (let attempt = 0; attempt < 6; attempt++) {
    const chosenNeeds = shuffle(NEEDS_POOL).slice(0, 2);
    const chosenWants = shuffle(WANTS_POOL).slice(0, 2);
    const round = shuffle([...chosenNeeds, ...chosenWants]);
    const sig = round.map((item) => item.id).join(',');
    if (sig !== lastRoundSignature || attempt === 5) {
      lastRoundSignature = sig;
      return round;
    }
  }
  return shuffle([...NEEDS_POOL.slice(0, 2), ...WANTS_POOL.slice(0, 2)]);
}

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */

export function render({ onComplete } = {}) {
  ensureStyles();

  const round = pickRound();
  let currentIndex = 0;
  let completedCelebrated = false;
  let transitioning = false;

  const progressText = h('span', { class: 'm2-progress__badge' }, `1 of ${round.length}`);
  const progressFill = h('span', {
    class: 'm2-progress__fill',
    style: { width: `${(1 / round.length) * 100}%` },
  });

  const stampBadge = h('span', { class: 'm2-card__stamp', 'aria-hidden': 'true' }, '');
  const cardDisk = h('div', {
    class: 'm2-card__disk',
    style: { backgroundColor: round[0].disk },
  }, renderIcon(round[0].icon, 'm2-card__icon'));
  const cardLabel = h('div', { class: 'm2-card__label' }, round[0].label);

  const spotlightCard = h('div', {
    class: 'm2-card',
    role: 'group',
    'aria-label': `Sort item: ${round[0].label}`,
  },
    h('div', { class: 'm2-card__tag' }, 'SORT THIS ITEM'),
    stampBadge,
    cardDisk,
    cardLabel,
  );

  const wantArrow = h('span', { class: 'm2-dir-pill m2-dir-pill--want', 'aria-hidden': 'true' }, '⬅️ WANT');
  const needArrow = h('span', { class: 'm2-dir-pill m2-dir-pill--need', 'aria-hidden': 'true' }, 'NEED ➡️');

  const feedbackHeading = h('div', { class: 'm2-bubble__title' }, 'Is this a NEED or a WANT?');
  const feedbackText = h('div', { class: 'm2-bubble__body' }, 'Tap a choice below or swipe the card left for WANT or right for NEED.');

  const portraitSlot = h('div', { class: 'm2-bubble__portrait' },
    explorer(getState().characterId, { showName: false, frameless: true })
  );

  const replayBtn = h('button', {
    class: 'm2-replay-btn',
    type: 'button',
    'aria-label': 'Replay mission',
    title: 'Replay',
    onclick: () => {
      const parent = root.parentElement;
      const fresh = render({ onComplete });
      if (parent) parent.replaceChild(fresh, root);
    },
  }, '↺');

  const nextMissionBtn = h('button', {
    class: 'm2-next-btn',
    type: 'button',
    'aria-label': 'Go to Mission 3',
    onclick: (e) => {
      e.preventDefault();
      e.stopPropagation();
      navigateToMission3(onComplete);
    },
  }, 'Next Mission ▶');

  const actionsWrap = h('div', {
    class: 'm2-bubble__actions',
    style: { display: 'none' },
  }, replayBtn, nextMissionBtn);

  function say(title, body) {
    feedbackHeading.textContent = title;
    feedbackText.textContent = body;
  }

  function resetCardPose() {
    spotlightCard.style.transform = 'translateX(0px) rotate(0deg)';
    spotlightCard.style.opacity = '1';
    spotlightCard.classList.remove('is-tilt-want', 'is-tilt-need', 'is-wobble');
    stampBadge.textContent = '';
    stampBadge.className = 'm2-card__stamp';
    wantArrow.classList.remove('is-active');
    needArrow.classList.remove('is-active');
  }

  function updateProgressUI() {
    const shownCount = Math.min(currentIndex + 1, round.length);
    progressText.textContent = `${shownCount} of ${round.length}`;
    progressFill.style.width = `${(shownCount / round.length) * 100}%`;
  }

  function syncCardContent(item) {
    cardDisk.style.backgroundColor = item.disk;
    cardDisk.replaceChildren(renderIcon(item.icon, 'm2-card__icon'));
    cardLabel.textContent = item.label;
    spotlightCard.setAttribute('aria-label', `Sort item: ${item.label}`);
    resetCardPose();
  }

  function triggerCompletion() {
    resetCardPose();
    progressText.textContent = `${round.length} of ${round.length}`;
    progressFill.style.width = '100%';
    actionsWrap.style.display = 'inline-flex';
    if (!completedCelebrated) {
      completedCelebrated = true;
      say('Good job!', 'All sorted! Ready for the next mission! 🌟');
      triggerConfetti(60);
    }
  }

  function handleChoice(chosenCategory) {
    if (transitioning) return;

    if (currentIndex >= round.length) {
      triggerCompletion();
      return;
    }

    const item = round[currentIndex];
    if (item.category !== chosenCategory) {
      resetCardPose();
      void spotlightCard.offsetWidth;
      spotlightCard.classList.add('is-wobble');
      say('Take another look!', 'Would this help you stay healthy or safe on your trip?');
      return;
    }

    transitioning = true;
    const isLastItem = currentIndex === round.length - 1;
    const flyX = chosenCategory === 'want' ? -240 : 240;
    const flyRot = chosenCategory === 'want' ? -18 : 18;
    say('Great job!', item.reason);

    const finishAdvance = () => {
      currentIndex += 1;
      if (currentIndex >= round.length) {
        transitioning = false;
        triggerCompletion();
        return;
      }
      updateProgressUI();
      syncCardContent(round[currentIndex]);
      spotlightCard.classList.remove('is-enter');
      void spotlightCard.offsetWidth;
      spotlightCard.classList.add('is-enter');
      transitioning = false;
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishAdvance();
      return;
    }

    const anim = spotlightCard.animate(
      [
        { transform: spotlightCard.style.transform || 'translateX(0px) rotate(0deg)', opacity: 1 },
        { transform: `translate(${flyX}px, -18px) rotate(${flyRot}deg)`, opacity: isLastItem ? 1 : 0 },
      ],
      { duration: 320, easing: 'cubic-bezier(0.25, 0.8, 0.4, 1)' }
    );
    anim.onfinish = finishAdvance;
  }

  /* --- pointer drag-swipe on spotlight card ----------------------- */

  let activePointerId = null;
  let startX = 0;
  let currentDx = 0;

  spotlightCard.addEventListener('pointerdown', (e) => {
    if (transitioning) return;
    activePointerId = e.pointerId;
    startX = e.clientX;
    currentDx = 0;
    spotlightCard.setPointerCapture(e.pointerId);
  });

  spotlightCard.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointerId || transitioning) return;
    currentDx = e.clientX - startX;
    const rot = Math.max(-14, Math.min(14, currentDx * 0.08));
    spotlightCard.style.transform = `translateX(${currentDx}px) rotate(${rot}deg)`;

    wantArrow.classList.toggle('is-active', currentDx < -24);
    needArrow.classList.toggle('is-active', currentDx > 24);

    spotlightCard.classList.toggle('is-tilt-want', currentDx < -24);
    spotlightCard.classList.toggle('is-tilt-need', currentDx > 24);

    if (currentDx < -36) {
      stampBadge.textContent = 'WANT!';
      stampBadge.className = 'm2-card__stamp is-want';
    } else if (currentDx > 36) {
      stampBadge.textContent = 'NEED!';
      stampBadge.className = 'm2-card__stamp is-need';
    } else {
      stampBadge.textContent = '';
      stampBadge.className = 'm2-card__stamp';
    }
  });

  function endPointerDrag(e) {
    if (e.pointerId !== activePointerId) return;
    const dx = currentDx;
    activePointerId = null;
    currentDx = 0;

    try {
      if (spotlightCard.hasPointerCapture(e.pointerId)) {
        spotlightCard.releasePointerCapture(e.pointerId);
      }
    } catch (_) {}

    wantArrow.classList.remove('is-active');
    needArrow.classList.remove('is-active');
    stampBadge.textContent = '';
    stampBadge.className = 'm2-card__stamp';

    if (!transitioning && Math.abs(dx) >= 90) {
      handleChoice(dx < 0 ? 'want' : 'need');
      return;
    }

    resetCardPose();
  }

  spotlightCard.addEventListener('pointerup', endPointerDrag);
  spotlightCard.addEventListener('pointercancel', endPointerDrag);

  /* --- choice buttons & layout ------------------------------------ */

  const wantBtn = h('button', {
    class: 'm2-choice m2-choice--want',
    type: 'button',
    onclick: () => handleChoice('want'),
  },
    h('span', { class: 'm2-choice__icon', 'aria-hidden': 'true' }, '⭐'),
    h('span', { class: 'm2-choice__title' }, 'WANTS'),
    h('span', { class: 'm2-choice__sub' }, 'Fun extras, not essential right now'),
  );

  const needBtn = h('button', {
    class: 'm2-choice m2-choice--need',
    type: 'button',
    onclick: () => handleChoice('need'),
  },
    h('span', { class: 'm2-choice__icon', 'aria-hidden': 'true' }, '🛡️'),
    h('span', { class: 'm2-choice__title' }, 'NEEDS'),
    h('span', { class: 'm2-choice__sub' }, 'Things we need to stay healthy & safe'),
  );

  const contentWrap = h('div', { class: 'm2-content' },
    h('div', { class: 'm2-top' },
      h('div', { class: 'm2-title-group' },
        h('span', { class: 'm2-kicker' }, 'LITTLE SURVIVALISTS'),
        h('h2', { class: 'm2-title' }, 'Needs or Wants?'),
        h('p', { class: 'm2-prompt' }, 'Is this a NEED or a WANT for your trip?'),
      ),
      h('div', { class: 'm2-progress', role: 'status', 'aria-label': 'Sorting progress' },
        h('div', { class: 'm2-progress__top' },
          h('span', { class: 'm2-progress__label' }, 'SORTING PROGRESS'),
          progressText,
        ),
        h('div', { class: 'm2-progress__track' }, progressFill),
      ),
    ),
    h('div', { class: 'm2-stage-area' },
      wantArrow,
      spotlightCard,
      needArrow,
    ),
    h('div', { class: 'm2-choices' },
      wantBtn,
      needBtn,
    ),
    h('div', { class: 'm2-bubble', role: 'status' },
      portraitSlot,
      h('div', { class: 'm2-bubble__copy' },
        feedbackHeading,
        feedbackText,
        actionsWrap,
      ),
    ),
  );

  const root = h('div', { class: 'm2' }, contentWrap);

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
    stageEl.style.overflow = 'visible';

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

    let overlay = stageEl.querySelector('.m2-art-overlay');
    if (!overlay) {
      overlay = h('div', { class: 'm2-art-overlay', 'aria-hidden': 'true' });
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
/* Runtime-injected mission styles (namespaced .m2-)                   */
/* ------------------------------------------------------------------ */

function ensureStyles() {
  if (document.getElementById('pc-mission2-styles')) return;
  const style = document.createElement('style');
  style.id = 'pc-mission2-styles';
  style.textContent = `
.m2 {
  --m2-paper: #FFFCF3;
  --m2-feedback: #FFF4D9;
  --m2-ink: #34443B;
  --m2-muted: #526452;
  --m2-forest: #397653;
  --m2-forest-recess: #2A5945;
  --m2-gold: #F6C85F;
  --m2-gold-deep: #DDA42E;
  --m2-display: "Fredoka", sans-serif;
  --m2-body: "Nunito", sans-serif;

  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  background: transparent;
  color: var(--m2-ink);
  font-family: var(--m2-body);
}

.m2-content {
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

.m2-art-overlay {
  position: absolute;
  inset: 0;
  background: rgba(255, 243, 213, 0.38);
  z-index: 1;
  pointer-events: none;
}

.m2-confetti-piece {
  position: fixed;
  top: -16px;
  border-radius: 3px;
  pointer-events: none;
  z-index: 9997;
}

.m2-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.m2-title-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
  background: rgba(255, 252, 243, 0.92);
  padding: 8px 14px;
  border-radius: 18px;
  border: 2px solid rgba(57, 118, 83, 0.22);
  box-shadow: 0 6px 14px rgb(52 68 59 / 20%);
}

.m2-kicker {
  font-size: 10.5px;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: var(--m2-forest);
}

.m2-title {
  margin: 0;
  font-family: var(--m2-display);
  font-weight: 700;
  font-size: clamp(18px, 2.2vw, 24px);
  line-height: 1.1;
  color: var(--m2-ink);
}

.m2-prompt {
  margin: 0;
  font-size: 12.5px;
  font-weight: 800;
  color: var(--m2-muted);
}

.m2-progress {
  min-width: 170px;
  background: var(--m2-paper);
  border-radius: 18px;
  padding: 8px 12px;
  border: 2px solid rgba(57, 118, 83, 0.24);
  box-shadow: 0 6px 14px rgb(52 68 59 / 20%);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.m2-progress__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.m2-progress__label {
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.06em;
  color: var(--m2-muted);
}

.m2-progress__badge {
  font-family: var(--m2-display);
  font-weight: 700;
  font-size: 12px;
  color: #fff;
  background: var(--m2-forest);
  padding: 2px 8px;
  border-radius: 999px;
}

.m2-progress__track {
  width: 100%;
  height: 8px;
  border-radius: 999px;
  background: rgba(57, 118, 83, 0.16);
  overflow: hidden;
}

.m2-progress__fill {
  display: block;
  height: 100%;
  background: var(--m2-forest);
  border-radius: 999px;
  transition: width 220ms ease;
}

/* Spotlight area */
.m2-stage-area {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.m2-dir-pill {
  padding: 6px 12px;
  border-radius: 999px;
  font-family: var(--m2-display);
  font-weight: 700;
  font-size: 12px;
  background: rgba(255, 252, 243, 0.88);
  border: 2px solid rgba(52, 68, 59, 0.18);
  color: var(--m2-ink);
  transition: transform 140ms ease, box-shadow 140ms ease, background 140ms ease;
}

.m2-dir-pill--want.is-active {
  background: var(--m2-gold);
  border-color: var(--m2-gold-deep);
  transform: scale(1.08);
  box-shadow: 0 6px 14px rgb(52 68 59 / 25%);
}

.m2-dir-pill--need.is-active {
  background: var(--m2-forest);
  border-color: var(--m2-forest-recess);
  color: #fff;
  transform: scale(1.08);
  box-shadow: 0 6px 14px rgb(52 68 59 / 25%);
}

.m2-card {
  position: relative;
  width: clamp(165px, 24vw, 215px);
  padding: 12px 14px 14px;
  border-radius: 24px;
  background: var(--m2-paper);
  border: 2.5px solid rgba(57, 118, 83, 0.25);
  box-shadow: 0 10px 22px rgb(52 68 59 / 28%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  touch-action: none;
  cursor: grab;
  user-select: none;
  transition: border-color 140ms ease, box-shadow 140ms ease;
}

.m2-card:active {
  cursor: grabbing;
}

.m2-card.is-tilt-want {
  border-color: var(--m2-gold-deep);
  box-shadow: 0 0 0 4px rgba(246, 200, 95, 0.45);
}

.m2-card.is-tilt-need {
  border-color: var(--m2-forest);
  box-shadow: 0 0 0 4px rgba(57, 118, 83, 0.35);
}

.m2-card__tag {
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: var(--m2-muted);
}

.m2-card__stamp {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 2px 7px;
  border-radius: 8px;
  font-family: var(--m2-display);
  font-weight: 700;
  font-size: 11px;
  opacity: 0;
  pointer-events: none;
}

.m2-card__stamp.is-want {
  opacity: 1;
  background: var(--m2-gold);
  color: var(--m2-ink);
  border: 2px solid var(--m2-gold-deep);
  transform: rotate(-10deg);
}

.m2-card__stamp.is-need {
  opacity: 1;
  background: var(--m2-forest);
  color: #fff;
  border: 2px solid var(--m2-forest-recess);
  transform: rotate(10deg);
}

.m2-card__disk {
  width: 78px;
  height: 78px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.m2-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  font-size: 44px;
  line-height: 1;
}

.m2-card__icon svg {
  width: 100%;
  height: 100%;
  display: block;
}

.m2-card__label {
  font-family: var(--m2-display);
  font-weight: 700;
  font-size: 16px;
  color: var(--m2-ink);
  text-align: center;
}

.m2-card.is-wobble {
  animation: m2-wobble 420ms ease;
}

@keyframes m2-wobble {
  0%, 100% { transform: translateX(0) rotate(0deg); }
  25% { transform: translateX(-8px) rotate(-3deg); }
  50% { transform: translateX(8px) rotate(3deg); }
  75% { transform: translateX(-5px) rotate(-1deg); }
}

.m2-card.is-enter {
  animation: m2-enter 260ms var(--ease-bounce);
}

@keyframes m2-enter {
  0% { transform: scale(0.9); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

/* Choices */
.m2-choices {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  width: 100%;
}

.m2-choice {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 10px 12px;
  border-radius: 20px;
  cursor: pointer;
  transition: transform 120ms ease, filter 120ms ease;
}

.m2-choice:hover {
  transform: translateY(-2px);
  filter: brightness(1.03);
}

.m2-choice:active {
  transform: translateY(1px);
}

.m2-choice--want {
  background: var(--m2-gold);
  border: 2.5px solid var(--m2-gold-deep);
  color: var(--m2-ink);
  box-shadow: 0 5px 0 var(--m2-gold-deep);
}

.m2-choice--need {
  background: var(--m2-forest);
  border: 2.5px solid var(--m2-forest-recess);
  color: #fff;
  box-shadow: 0 5px 0 var(--m2-forest-recess);
}

.m2-choice__icon {
  font-size: 20px;
  line-height: 1;
}

.m2-choice__title {
  font-family: var(--m2-display);
  font-weight: 700;
  font-size: 16px;
  line-height: 1.1;
}

.m2-choice__sub {
  font-size: 11.5px;
  font-weight: 800;
  opacity: 0.9;
  text-align: center;
}

.m2-choice--want .m2-choice__sub {
  color: var(--m2-muted);
}

.m2-choice--need .m2-choice__sub {
  color: rgba(255, 255, 255, 0.9);
}

/* Character bubble */
.m2-bubble {
  width: 100%;
  border-radius: 18px;
  background: var(--m2-feedback);
  color: var(--m2-ink);
  padding: 9px 12px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 10px;
  box-shadow: 0 6px 14px rgb(52 68 59 / 22%);
}

.m2-bubble__portrait {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  overflow: hidden;
  flex-shrink: 0;
  background: #F5E4B0;
  position: relative;
}

.m2-bubble__portrait .explorer,
.m2-bubble__portrait .explorer__art,
.m2-bubble__portrait .explorer_art {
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

.m2-bubble__portrait .explorer__image,
.m2-bubble__portrait .explorer_image,
.m2-bubble__portrait .explorer__image--free,
.m2-bubble__portrait img {
  width: 150%;
  height: auto;
  max-width: none;
  max-height: none;
  object-fit: cover;
  object-position: 50% 8%;
  display: block;
}

.m2-bubble__copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.m2-bubble__title {
  font-family: var(--m2-display);
  font-weight: 700;
  font-size: 14px;
  line-height: 1.1;
  color: var(--m2-ink);
}

.m2-bubble__body {
  font-size: 12px;
  font-weight: 800;
  line-height: 1.25;
  color: var(--m2-muted);
}

.m2-bubble__actions {
  position: relative;
  z-index: 5;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
  pointer-events: auto;
}

.m2-replay-btn {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 2px solid rgba(57, 118, 83, 0.32);
  background: var(--m2-paper);
  color: var(--m2-ink);
  font-family: var(--m2-display);
  font-weight: 700;
  font-size: 14px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
  transition: transform 110ms ease, filter 110ms ease;
}

.m2-replay-btn:hover {
  filter: brightness(0.97);
}

.m2-replay-btn:active {
  transform: scale(0.94);
}

.m2-next-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  padding: 5px 11px;
  border-radius: 999px;
  border: 2px solid var(--m2-gold-deep);
  background: var(--m2-gold);
  color: var(--m2-ink);
  font-family: var(--m2-display);
  font-weight: 700;
  font-size: 11.5px;
  line-height: 1.1;
  cursor: pointer;
  pointer-events: auto;
  box-shadow: 0 3px 0 var(--m2-gold-deep);
  transition: transform 110ms ease, filter 110ms ease;
}

.m2-next-btn:hover {
  filter: brightness(1.04);
}

.m2-next-btn:active {
  transform: translateY(2px);
}

@media (max-width: 640px) {
  .m2-dir-pill {
    display: none;
  }

  .m2-choices {
    grid-template-columns: 1fr;
  }
}
`;
  document.head.appendChild(style);
}