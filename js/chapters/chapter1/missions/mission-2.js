/**
 * mission-2.js — Pekan Ceria · Mission 2: "Needs or Wants?"
 *
 * Gameplay:
 *   - Draws a shuffled round of 4 items (2 needs + 2 wants from an
 *     expanded pool with theme variety), avoiding exact round repeats.
 *   - ONE spotlight card at a time ("SORT THIS ITEM"). Players can
 *     SWIPE/DRAG LEFT (WANT, gold) or RIGHT (NEED, forest), or tap/drop
 *     onto the WANT / NEED baskets below.
 *   - Short swipes spring back with no penalty; wrong sorts wobble
 *     gently with encouraging retry guidance; right sorts fly off and
 *     advance progress -> confetti + "Good job!" bubble message ->
 *     onComplete() after 4 items.
 *
 * Layout & Styling:
 *   - Anchors inside .screen--mission .stage so the Pekan Ceria
 *     picture acts as the background and gameplay sits IN FRONT of it.
 *   - Styles are injected at runtime under .m2-*.
 */

import { h } from '/js/game/core/dom.js';
import { getState } from '/js/game/core/state.js';
import { explorer } from '/js/game/components/explorer.js';
import * as feedbackComp from '/js/game/components/feedback.js';
import { waterBottleSvg, renderIcon } from './mission-1.js';

/* ------------------------------------------------------------------ */
/* Celebration & item pool data                                       */
/* ------------------------------------------------------------------ */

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

const THEMES = [
  { id: 'adventure', label: '🎒 Day Trip' },
  { id: 'rainy', label: '🌧️ Rainy Day' },
  { id: 'sunny', label: '☀️ Sunny Outing' },
];

const WATER_BOTTLE_ICON = (cls) => waterBottleSvg(cls || 'm2-bottle-svg');

const POOL = {
  need: [
    { id: 'water', label: 'Water bottle', icon: WATER_BOTTLE_ICON, why: 'Water keeps us healthy and strong on a hot day!' },
    { id: 'rice', label: 'Rice', icon: '🍚', why: 'Food gives us energy to play all day!' },
    { id: 'fruit', label: 'Fruit', icon: '🍎', why: 'Fruit keeps our bodies strong and healthy!' },
    { id: 'raincoat', label: 'Raincoat', icon: '🧥', why: 'A raincoat keeps us dry and safe in the rain!' },
    { id: 'bandage', label: 'Plaster', icon: '🩹', why: 'A plaster helps protect a small scrape or cut!' },
    { id: 'bread', label: 'Bread', icon: '🍞', why: 'Bread is a steady food that helps keep us full!' },
  ],
  want: [
    { id: 'toy', label: 'Toy car', icon: '🚗', why: 'Toys are fun, but we can play without them!' },
    { id: 'chocolate', label: 'Chocolate', icon: '🍫', why: 'Chocolate is yummy, but it is a treat, not a need!' },
    { id: 'balloon', label: 'Balloon', icon: '🎈', why: 'A balloon is fun, but we do not need it to stay safe!' },
    { id: 'stickers', label: 'Stickers', icon: '✨', why: 'Stickers are pretty, but they are just for fun!' },
    { id: 'icecream', label: 'Ice cream', icon: '🍦', why: 'Ice cream is a sweet treat, not a daily need!' },
    { id: 'gamepad', label: 'Game pad', icon: '🎮', why: 'Games are fun extras, not something we need!' },
  ],
};

let lastRoundSig = null;

function pickRound() {
  const theme = THEMES[Math.floor(Math.random() * THEMES.length)];
  for (let attempt = 0; attempt < 8; attempt++) {
    const needs = shuffle([...POOL.need]).slice(0, 2);
    const wants = shuffle([...POOL.want]).slice(0, 2);
    const items = shuffle([...needs, ...wants]);
    const sig = `${theme.id}:${items.map((r) => r.id).join(',')}`;
    if (sig !== lastRoundSig || attempt === 7) {
      lastRoundSig = sig;
      return { theme, items };
    }
  }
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

  const { theme, items: round } = pickRound();
  let index = 0;
  let finished = false;
  let busy = false;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- progress counter --------------------------------------------- */

  const counter = h('span', { class: 'm2-progress__count' }, `1 of ${round.length}`);

  /* --- calmer spotlight card ---------------------------------------- */

  const itemIconSlot = h('div', { class: 'm2-item__medallion', 'aria-hidden': 'true' },
    renderIcon(round[0].icon, 'm2-item__icon')
  );
  const itemLabel = h('span', { class: 'm2-item__label' }, round[0].label);
  const stamp = h('span', { class: 'm2-item__stamp', 'aria-hidden': 'true' }, '');

  const card = h('div', {
    class: 'm2-item',
    role: 'img',
    'aria-label': round[0].label,
  },
    h('span', { class: 'm2-item__tag' }, 'SORT THIS ITEM'),
    stamp,
    itemIconSlot,
    itemLabel,
  );

  /* --- direction indicators + spotlight stage --------------------- */

  const leftArrow = h('span', { class: 'm2-arrow m2-arrow--left', 'aria-hidden': 'true' }, '← WANT');
  const rightArrow = h('span', { class: 'm2-arrow m2-arrow--right', 'aria-hidden': 'true' }, 'NEED →');

  const stage = h('div', { class: 'm2-stage' },
    leftArrow,
    h('div', { class: 'm2-stage__card-slot' }, card),
    rightArrow,
  );

  /* --- WANT & NEED baskets ------------------------------------------ */

  const wantBtn = choicePanel('want', 'WANT', 'Fun extras, not essential right now', '⭐', 'left');
  const needBtn = choicePanel('need', 'NEED', 'Things we need to stay healthy & safe', '🛡️', 'right');

  function choicePanel(kind, title, subtitle, badge, side) {
    return h('button', {
      class: `m2-choice m2-choice--${kind} m2-choice--${side}`,
      type: 'button',
      'aria-label': title,
      onclick: () => busy || sort(kind),
    },
      h('span', { class: 'm2-choice__medallion', 'aria-hidden': 'true' },
        h('span', { class: 'm2-choice__badge' }, badge),
      ),
      h('span', { class: 'm2-choice__copy' },
        h('span', { class: 'm2-choice__title' }, title),
        h('span', { class: 'm2-choice__sub' }, subtitle),
      ),
      h('span', { class: 'm2-choice__chevron', 'aria-hidden': 'true' }, '›'),
    );
  }

  /* --- feedback bubble + adopted character portrait --------------- */

  const feedbackText = h('span', {}, `Is ${round[0].label} a NEED or a WANT for your trip?`);

  const portraitSlot = h('div', { class: 'm2-buddy' },
    explorer(getState().characterId, { showName: false, frameless: true })
  );

  /* --- swipe handling (pointer events, touch + mouse) --------------- */

  const SWIPE_THRESHOLD = 85;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let curX = 0;

  function syncBasketHighlight(dir) {
    wantBtn.classList.toggle('is-targeted', dir === 'want');
    needBtn.classList.toggle('is-targeted', dir === 'need');
  }

  card.addEventListener('pointerdown', (e) => {
    if (busy || finished) return;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    curX = e.clientX;
    card.setPointerCapture(e.pointerId);
    card.classList.add('is-dragging');
  });

  card.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    curX = e.clientX;
    const dx = curX - startX;
    const dy = e.clientY - startY;
    const clampedDx = Math.max(-180, Math.min(180, dx));
    const tilt = Math.max(-9, Math.min(9, dx / 15));

    card.style.transition = 'none';
    card.style.transform = `translate(${clampedDx}px, ${Math.max(-32, Math.min(32, dy / 3))}px) rotate(${tilt}deg)`;

    const dir = dx < -18 ? 'want' : dx > 18 ? 'need' : null;
    card.classList.toggle('leans-want', dir === 'want');
    card.classList.toggle('leans-need', dir === 'need');
    syncBasketHighlight(dir);

    if (dir) {
      stamp.textContent = dir === 'want' ? 'WANT!' : 'NEED!';
      stamp.classList.toggle('is-want', dir === 'want');
      stamp.classList.toggle('is-need', dir === 'need');
      stamp.classList.add('is-visible');
      leftArrow.classList.toggle('is-active', dir === 'want');
      rightArrow.classList.toggle('is-active', dir === 'need');
    } else {
      stamp.classList.remove('is-visible');
      leftArrow.classList.remove('is-active');
      rightArrow.classList.remove('is-active');
    }
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    card.releasePointerCapture?.(e.pointerId);
    card.classList.remove('is-dragging');
    syncBasketHighlight(null);

    const dx = curX - startX;
    card.style.transition = '';
    card.style.transform = '';

    if (Math.abs(dx) < SWIPE_THRESHOLD) {
      springBack();
      return;
    }
    sort(dx < 0 ? 'want' : 'need');
  }

  card.addEventListener('pointerup', endDrag);
  card.addEventListener('pointercancel', endDrag);

  function springBack(withWobble = false) {
    stamp.classList.remove('is-visible');
    leftArrow.classList.remove('is-active');
    rightArrow.classList.remove('is-active');
    syncBasketHighlight(null);
    card.classList.remove('leans-want', 'leans-need');
    card.classList.add('is-springing');
    if (withWobble) card.classList.add('is-wobbling');
    setTimeout(() => card.classList.remove('is-springing', 'is-wobbling'), 460);
  }

  /* --- sorting logic ------------------------------------------------ */

  function sort(kind) {
    if (finished || busy) return;
    const item = round[index];
    if (!item) return;

    const itemKind = item.id && POOL.need.some((n) => n.id === item.id) ? 'need' : 'want';

    if (kind !== itemKind) {
      say('Take another look! Would this help you stay healthy or safe on your trip?');
      springBack(true);
      return;
    }

    busy = true;
    say(item.why);
    flyOff(kind);
  }

  function flyOff(kind) {
    const dir = kind === 'want' ? -1 : 1;
    if (reduceMotion) {
      afterAdvance();
      return;
    }
    card.style.transition = 'transform 380ms ease-in, opacity 380ms ease-in';
    card.style.transform = `translate(${dir * 90}vw, -4dvh) rotate(${dir * 20}deg)`;
    card.style.opacity = '0';
    setTimeout(afterAdvance, 390);
  }

  function afterAdvance() {
    busy = false;
    index += 1;

    if (index >= round.length) {
      finished = true;
      say('Good job! All sorted! 🌟');
      triggerConfetti(60);
      setTimeout(() => onComplete && onComplete(), 1200);
      return;
    }

    const next = round[index];
    itemIconSlot.replaceChildren(renderIcon(next.icon, 'm2-item__icon'));
    itemLabel.textContent = next.label;
    card.setAttribute('aria-label', next.label);
    card.style.transition = '';
    card.style.transform = '';
    card.style.opacity = '';
    stamp.classList.remove('is-visible');
    card.classList.remove('leans-want', 'leans-need');
    card.classList.remove('is-entering');
    void card.offsetWidth;
    card.classList.add('is-entering');

    counter.textContent = `${index + 1} of ${round.length}`;
    say(`Is ${next.label} a NEED or a WANT for your trip?`);
  }

  function say(text) {
    feedbackText.textContent = text;
  }

  /* --- gameplay layered IN FRONT OF screen-mission's stage image --- */

  const root = h('div', { class: 'm2' },
    h('div', { class: 'm2-content' },
      h('div', { class: 'm2-top-bar' },
        h('div', { class: 'm2-top-pills' },
          h('span', { class: 'm2-badge' }, '🏪 Pekan Ceria · Needs or Wants?'),
          h('span', { class: 'm2-theme-pill' }, theme.label),
        ),
        h('div', { class: 'm2-progress', role: 'status' },
          h('span', { class: 'm2-progress__head' }, 'SORTING PROGRESS'),
          counter,
        ),
      ),
      stage,
      h('div', { class: 'm2-choices' },
        wantBtn,
        needBtn,
      ),
      h('div', { class: 'm2-feedback' },
        portraitSlot,
        h('div', { class: 'm2-bubble', role: 'status' }, feedbackText),
      ),
    ),
  );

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
      img.style.filter = 'saturate(0.76)';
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
  --m2-cream: #FFF3D5;
  --m2-ink: #34443B;
  --m2-muted: #526452;
  --m2-forest: #397653;
  --m2-forest-deep: #27583D;
  --m2-gold: #F6C85F;
  --m2-gold-deep: #DDA42E;
  --m2-shadow-card: 0 8px 18px rgb(89 57 28 / 20%);
  --m2-shadow-basket: 0 5px 10px rgb(89 57 28 / 17%);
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

.m2-confetti-piece {
  position: fixed;
  top: -16px;
  border-radius: 3px;
  pointer-events: none;
  z-index: 9997;
}

.m2-art-overlay {
  position: absolute;
  inset: 0;
  background: rgba(255, 243, 213, 0.38);
  z-index: 1;
  pointer-events: none;
}

.m2-content {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  padding: 12px 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
}

.m2-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.m2-top-pills {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.m2-badge {
  background: var(--m2-paper);
  border: 2px solid var(--m2-forest);
  border-radius: 999px;
  padding: 4px 12px;
  font-family: var(--m2-display);
  font-weight: 600;
  font-size: 12px;
  color: var(--m2-ink);
  box-shadow: var(--m2-shadow-basket);
}

.m2-theme-pill {
  background: var(--m2-cream);
  border: 2px solid rgba(89, 57, 28, 0.22);
  border-radius: 999px;
  padding: 4px 12px;
  font-family: var(--m2-body);
  font-weight: 800;
  font-size: 12px;
  color: var(--m2-ink);
  box-shadow: var(--m2-shadow-basket);
}

.m2-progress {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--m2-paper);
  border: 2px solid rgba(57, 118, 83, 0.24);
  box-shadow: var(--m2-shadow-basket);
}

.m2-progress__head {
  font-family: var(--m2-display);
  font-weight: 600;
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--m2-muted);
}

.m2-progress__count {
  font-family: var(--m2-display);
  font-weight: 600;
  font-size: 15px;
  color: var(--m2-ink);
}

/* Spotlight stage */
.m2-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  flex-shrink: 0;
}

.m2-stage__card-slot {
  position: relative;
  flex: 0 0 auto;
}

.m2-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px 10px;
  border-radius: 12px;
  background: rgba(255, 252, 243, 0.92);
  border: 2px solid rgba(57, 118, 83, 0.2);
  font-family: var(--m2-display);
  font-weight: 600;
  font-size: 11px;
  color: var(--m2-ink);
  opacity: 0.78;
  box-shadow: var(--m2-shadow-basket);
  transition: opacity 150ms ease, transform 150ms var(--ease-bounce), box-shadow 150ms ease, border-color 150ms ease;
  user-select: none;
}

.m2-arrow.is-active {
  opacity: 1;
  transform: scale(1.06);
}

.m2-arrow--left.is-active {
  border-color: var(--m2-gold-deep);
  box-shadow: 0 0 12px 3px rgba(246, 200, 95, 0.65);
}

.m2-arrow--right.is-active {
  border-color: var(--m2-forest);
  box-shadow: 0 0 12px 3px rgba(57, 118, 83, 0.55);
}

/* Calmer 216 x 228 paper spotlight card */
.m2-item {
  position: relative;
  width: 216px;
  height: 228px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px 16px 14px;
  border-radius: 28px;
  background: var(--m2-paper);
  border: 2px solid rgba(89, 57, 28, 0.14);
  box-shadow: var(--m2-shadow-card);
  cursor: grab;
  touch-action: none;
  user-select: none;
  transition: transform 260ms var(--ease-bounce), opacity 200ms ease, box-shadow 150ms ease;
  will-change: transform;
}

.m2-item.is-dragging {
  cursor: grabbing;
  box-shadow: 0 12px 24px rgb(89 57 28 / 26%);
}

.m2-item.is-springing {
  transition: transform 300ms var(--ease-bounce);
}

.m2-item__tag {
  position: absolute;
  top: -11px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--m2-cream);
  color: var(--m2-ink);
  font-family: var(--m2-display);
  font-weight: 600;
  font-size: 10px;
  letter-spacing: 0.08em;
  padding: 3px 11px;
  border-radius: 999px;
  border: 2px solid rgba(89, 57, 28, 0.18);
  box-shadow: var(--m2-shadow-basket);
  white-space: nowrap;
}

/* Calmer 124px medallion */
.m2-item__medallion {
  width: 124px;
  height: 124px;
  border-radius: 999px;
  background: var(--m2-cream);
  border: 2.5px solid rgba(89, 57, 28, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  pointer-events: none;
}

.m2-item__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 66px;
  height: 66px;
  font-size: 62px;
  line-height: 1;
  pointer-events: none;
}

.m2-item__icon svg {
  width: 100%;
  height: 100%;
  display: block;
}

/* Calmer 24px Fredoka label */
.m2-item__label {
  font-family: var(--m2-display);
  font-weight: 600;
  font-size: 24px;
  line-height: 1.08;
  color: var(--m2-ink);
  text-align: center;
  pointer-events: none;
}

.m2-item.leans-want {
  border-color: var(--m2-gold-deep);
  box-shadow: 0 0 0 4px rgba(246, 200, 95, 0.55), var(--m2-shadow-card);
}

.m2-item.leans-need {
  border-color: var(--m2-forest);
  box-shadow: 0 0 0 4px rgba(57, 118, 83, 0.45), var(--m2-shadow-card);
}

.m2-item__stamp {
  position: absolute;
  top: 10px;
  padding: 3px 8px;
  border-radius: 8px;
  font-family: var(--m2-display);
  font-weight: 600;
  font-size: 12px;
  letter-spacing: 0.08em;
  border: 2.5px double;
  transform: rotate(-8deg);
  opacity: 0;
  transition: opacity 120ms ease, transform 120ms var(--ease-bounce);
  pointer-events: none;
  z-index: 3;
}

.m2-item__stamp.is-visible {
  opacity: 1;
  transform: rotate(-8deg) scale(1.1);
}

.m2-item__stamp.is-want {
  left: 10px;
  color: var(--m2-ink);
  border-color: var(--m2-gold-deep);
  background: var(--m2-gold);
}

.m2-item__stamp.is-need {
  right: 10px;
  color: var(--m2-cream);
  border-color: var(--m2-forest-deep);
  background: var(--m2-forest);
}

.m2-item.is-entering {
  animation: m2-enter 320ms var(--ease-bounce);
}

@keyframes m2-enter {
  from { transform: translateY(14px) scale(0.94); opacity: 0; }
  to   { transform: none; opacity: 1; }
}

.m2-item.is-wobbling {
  animation: m2-wobble 440ms ease;
}

@keyframes m2-wobble {
  0%, 100% { transform: translateX(0) rotate(0deg); }
  25% { transform: translateX(-8px) rotate(-2.5deg); }
  50% { transform: translateX(8px) rotate(2.5deg); }
  75% { transform: translateX(-5px) rotate(-1.5deg); }
}

/* Side-by-side calm baskets */
.m2-choices {
  display: flex;
  gap: 16px;
  width: 100%;
  max-width: 960px;
  margin-left: auto;
  margin-right: auto;
  justify-content: center;
  flex-shrink: 0;
}

.m2-choice {
  flex: 1 1 0;
  max-width: 472px;
  height: 82px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 14px 8px 10px;
  border-radius: 22px;
  cursor: pointer;
  border: 2px solid rgba(89, 57, 28, 0.16);
  box-shadow: var(--m2-shadow-basket);
  text-align: left;
  transition: transform 150ms var(--ease-bounce), box-shadow 150ms ease, filter 150ms ease;
}

.m2-choice--need {
  background: var(--m2-forest);
  color: var(--m2-cream);
}

.m2-choice--want {
  background: var(--m2-gold);
  color: var(--m2-ink);
}

.m2-choice:hover,
.m2-choice.is-targeted {
  transform: translateY(-2px);
  filter: brightness(1.04);
}

.m2-choice:active {
  transform: scale(0.98);
}

.m2-choice:focus-visible {
  outline: 3px solid var(--m2-forest-deep);
  outline-offset: 2px;
}

.m2-choice__medallion {
  width: 64px;
  height: 62px;
  border-radius: 16px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.m2-choice--need .m2-choice__medallion {
  background: rgba(255, 243, 213, 0.18);
}

.m2-choice--want .m2-choice__medallion {
  background: rgba(255, 252, 243, 0.52);
}

.m2-choice__badge {
  font-size: 30px;
  line-height: 1;
}

.m2-choice__copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.m2-choice__title {
  font-family: var(--m2-display);
  font-weight: 600;
  font-size: 25px;
  line-height: 1.05;
  letter-spacing: 0.02em;
}

.m2-choice__sub {
  font-family: var(--m2-body);
  font-weight: 700;
  font-size: 13.5px;
  line-height: 1.15;
  opacity: 0.94;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.m2-choice__chevron {
  font-family: var(--m2-display);
  font-weight: 600;
  font-size: 24px;
  line-height: 1;
  flex-shrink: 0;
  opacity: 0.85;
}

/* Compact feedback bubble + adopted character portrait */
.m2-feedback {
  width: 100%;
  max-width: 960px;
  margin-left: auto;
  margin-right: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  box-sizing: border-box;
  flex-shrink: 0;
}

.m2-buddy {
  width: 46px;
  height: 46px;
  border-radius: 13px;
  overflow: hidden;
  flex-shrink: 0;
  background: var(--m2-cream);
  border: 2px solid rgba(57, 118, 83, 0.24);
  box-shadow: var(--m2-shadow-basket);
}

.m2-buddy .explorer,
.m2-buddy .explorer__art,
.m2-buddy .explorer_art {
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

.m2-buddy .explorer__image,
.m2-buddy .explorer_image,
.m2-buddy .explorer__image--free,
.m2-buddy img {
  width: 150%;
  height: auto;
  max-width: none;
  max-height: none;
  object-fit: cover;
  object-position: 50% 8%;
  display: block;
}

.m2-bubble {
  position: relative;
  flex: 1;
  min-height: 42px;
  display: flex;
  align-items: center;
  background: var(--m2-paper);
  border: 2px solid rgba(57, 118, 83, 0.22);
  border-radius: 16px;
  padding: 8px 14px;
  font-family: var(--m2-body);
  font-size: 14px;
  font-weight: 800;
  color: var(--m2-ink);
  box-shadow: var(--m2-shadow-basket);
}

@media (max-width: 768px) {
  .m2-content {
    padding: 10px 12px;
    justify-content: flex-start;
    overflow-y: auto;
  }

  .m2-choices {
    flex-direction: column;
    gap: 8px;
  }

  .m2-choice {
    max-width: 100%;
    height: 68px;
  }

  .m2-choice__medallion {
    width: 48px;
    height: 48px;
  }

  .m2-choice__badge {
    font-size: 24px;
  }

  .m2-choice__title {
    font-size: 20px;
  }

  .m2-choice__sub {
    font-size: 12.5px;
    white-space: normal;
  }
}

@media (max-width: 520px) {
  .m2-item {
    width: 184px;
    height: 196px;
  }

  .m2-item__medallion {
    width: 98px;
    height: 98px;
  }

  .m2-item__icon {
    width: 52px;
    height: 52px;
    font-size: 48px;
  }

  .m2-item__label {
    font-size: 20px;
  }

  .m2-arrow {
    display: none;
  }
}
`;
  document.head.appendChild(style);
}