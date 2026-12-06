/**
 * mission-3.js — Pekan Ceria · Mission 3: "The Little Shopper"
 *
 * Gameplay:
 *   - Draws a shuffled 3-item round from a 6-item pool priced in sen
 *     (5, 10, 20, 50), avoiding repeating the prior round signature.
 *   - Shows one MARKET ITEM card with price tag on the left and a shop
 *     pay-machine keypad (0–9, C, backspace, Pay ✓) on the right.
 *   - Strictly number matching (no sums or change calculation).
 *   - Wrong/empty pay: display wobbles, clears typed digits on wrong
 *     entry, shows retry hint in bubble, progress unchanged.
 *   - Right pay: paid confirmation, advances through 3 items; after all 3
 *     -> confetti + "Good job!" message + "↺" & "Continue ▶" buttons.
 *
 * Layout & Styling:
 *   - Anchors .m3 directly IN FRONT OF screen-mission's .stage image
 *     (picture = back, .m3-art-overlay = soft veil, .m3-content = front)
 *     without duplicating the Pekan Ceria image or editing
 *     screen-mission.js.
 *   - Adopts the shell's existing character element into the portrait
 *     frame with clear face framing.
 *   - Styles are injected at runtime under .m3-*.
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

function navigateAfterMission3(onComplete) {
  let calledOnComplete = false;
  if (typeof onComplete === 'function') {
    calledOnComplete = true;
    try {
      onComplete({ chapterId: 'chapter1', missionIndex: 2, completed: true });
    } catch (_) {}
  }

  const beforeHref = window.location.href;

  const forceChapterComplete = () => {
    if (window.location.href !== beforeHref) return;
    if (typeof routerGo === 'function') {
      try {
        routerGo('chapter-complete', { chapterId: 'chapter1' });
        return;
      } catch (_) {}
    }
    if (window.location.hash) {
      window.location.hash = '#/chapter-complete?chapterId=chapter1';
    } else {
      window.location.hash = '#/chapter-complete?chapterId=chapter1';
    }
  };

  if (!calledOnComplete) {
    forceChapterComplete();
  } else {
    setTimeout(forceChapterComplete, 80);
  }
}

/* ------------------------------------------------------------------ */
/* Custom icon & celebration helpers                                  */
/* ------------------------------------------------------------------ */

export function waterBottleSvg(className = 'm3-bottle-svg') {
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
    piece.className = 'm3-confetti-piece';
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
/* Shop items & round builder                                         */
/* ------------------------------------------------------------------ */

const WATER_BOTTLE_ICON = (cls) => waterBottleSvg(cls || 'm3-bottle-svg');

const SHOP_POOL = [
  { id: 'water', label: 'Water', icon: WATER_BOTTLE_ICON, disk: '#DCEEFF', price: 10 },
  { id: 'snacks', label: 'Snacks', icon: '🍪', disk: '#FFE8B8', price: 20 },
  { id: 'fruit', label: 'Fruit', icon: '🍎', disk: '#FFE0DC', price: 5 },
  { id: 'juice', label: 'Juice', icon: '🧃', disk: '#FFF2C6', price: 50 },
  { id: 'buns', label: 'Buns', icon: '🥐', disk: '#F7E1C8', price: 10 },
  { id: 'biscuits', label: 'Biscuits', icon: '🥨', disk: '#FFE5BD', price: 20 },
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
    const round = shuffle(SHOP_POOL).slice(0, 3);
    const sig = round.map((item) => item.id).join(',');
    if (sig !== lastRoundSignature || attempt === 5) {
      lastRoundSignature = sig;
      return round;
    }
  }
  return shuffle(SHOP_POOL).slice(0, 3);
}

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */

export function render({ onComplete } = {}) {
  ensureStyles();

  const round = pickRound();
  let currentIndex = 0;
  let typedDigits = '';
  let completedCelebrated = false;
  let advancing = false;

  const stepBadge = h('span', { class: 'm3-step-badge' }, `1 of ${round.length}`);

  const itemDisk = h('div', {
    class: 'm3-item-card__disk',
    style: { backgroundColor: round[0].disk },
  }, renderIcon(round[0].icon, 'm3-item-card__icon'));
  const itemLabel = h('div', { class: 'm3-item-card__label' }, round[0].label);
  const itemPriceTag = h('div', { class: 'm3-item-card__price' }, `${round[0].price} sen`);

  const itemCard = h('div', {
    class: 'm3-item-card',
    role: 'group',
    'aria-label': `Market item: ${round[0].label}, ${round[0].price} sen`,
  },
    h('div', { class: 'm3-item-card__tag' }, 'MARKET ITEM'),
    itemDisk,
    itemLabel,
    itemPriceTag,
  );

  const displayValue = h('span', { class: 'm3-machine__value' }, '—');
  const displayUnit = h('span', { class: 'm3-machine__unit' }, 'sen');
  const paidStamp = h('span', { class: 'm3-machine__stamp', 'aria-hidden': 'true' }, 'PAID ✓');

  const displayBox = h('div', {
    class: 'm3-machine__display',
    role: 'status',
    'aria-live': 'polite',
  },
    h('span', { class: 'm3-machine__prefix' }, 'PAY'),
    displayValue,
    displayUnit,
    paidStamp,
  );

  const feedbackHeading = h('div', { class: 'm3-bubble__title' }, 'Match the price tag!');
  const feedbackText = h('div', { class: 'm3-bubble__body' }, 'Type the matching number on the pay machine, then tap Pay ✓.');

  const portraitSlot = h('div', { class: 'm3-bubble__portrait' },
    explorer(getState().characterId, { showName: false, frameless: true })
  );

  const replayBtn = h('button', {
    class: 'm3-replay-btn',
    type: 'button',
    'aria-label': 'Replay mission',
    title: 'Replay',
    onclick: () => {
      const parent = root.parentElement;
      const fresh = render({ onComplete });
      if (parent) parent.replaceChild(fresh, root);
    },
  }, '↺');

  const nextBtn = h('button', {
    class: 'm3-next-btn',
    type: 'button',
    'aria-label': 'Continue',
    onclick: (e) => {
      e.preventDefault();
      e.stopPropagation();
      navigateAfterMission3(onComplete);
    },
  }, 'Continue ▶');

  const actionsWrap = h('div', {
    class: 'm3-bubble__actions',
    style: { display: 'none' },
  }, replayBtn, nextBtn);

  function say(title, body) {
    feedbackHeading.textContent = title;
    feedbackText.textContent = body;
  }

  function syncDisplay() {
    displayValue.textContent = typedDigits.length ? typedDigits : '—';
  }

  function appendDigit(digit) {
    if (advancing || typedDigits.length >= 3) return;
    if (typedDigits === '' && digit === '0') return;
    typedDigits += digit;
    paidStamp.classList.remove('is-visible');
    syncDisplay();
  }

  function clearDigits() {
    if (advancing) return;
    typedDigits = '';
    paidStamp.classList.remove('is-visible');
    syncDisplay();
  }

  function backspaceDigit() {
    if (advancing) return;
    typedDigits = typedDigits.slice(0, -1);
    paidStamp.classList.remove('is-visible');
    syncDisplay();
  }

  function syncItemCard(item) {
    itemDisk.style.backgroundColor = item.disk;
    itemDisk.replaceChildren(renderIcon(item.icon, 'm3-item-card__icon'));
    itemLabel.textContent = item.label;
    itemPriceTag.textContent = `${item.price} sen`;
    itemCard.setAttribute('aria-label', `Market item: ${item.label}, ${item.price} sen`);
    typedDigits = '';
    paidStamp.classList.remove('is-visible');
    syncDisplay();
  }

  function triggerCompletion() {
    if (completedCelebrated) return;
    completedCelebrated = true;
    stepBadge.textContent = `${round.length} of ${round.length}`;
    typedDigits = '';
    syncDisplay();
    paidStamp.classList.remove('is-visible');
    say('Good job!', 'All paid! You are a super shopper! 🏆');
    triggerConfetti(60);
    actionsWrap.style.display = 'inline-flex';
  }

  function handlePay() {
    if (advancing) return;

    if (currentIndex >= round.length) {
      triggerCompletion();
      return;
    }

    if (!typedDigits.length) {
      displayBox.classList.remove('is-wobble');
      void displayBox.offsetWidth;
      displayBox.classList.add('is-wobble');
      say('Type a price first!', 'Look at the price tag and tap the matching numbers.');
      return;
    }

    const currentItem = round[currentIndex];
    const enteredNumber = Number(typedDigits);

    if (enteredNumber !== currentItem.price) {
      typedDigits = '';
      syncDisplay();
      displayBox.classList.remove('is-wobble');
      void displayBox.offsetWidth;
      displayBox.classList.add('is-wobble');
      say('Good try!', 'Look at the price tag and type the matching number.');
      return;
    }

    advancing = true;
    paidStamp.classList.remove('is-visible');
    void paidStamp.offsetWidth;
    paidStamp.classList.add('is-visible');
    say('Great shopping!', `Yes! ${currentItem.label} costs ${currentItem.price} sen.`);

    setTimeout(() => {
      currentIndex += 1;
      advancing = false;
      if (currentIndex >= round.length) {
        triggerCompletion();
        return;
      }
      stepBadge.textContent = `${currentIndex + 1} of ${round.length}`;
      syncItemCard(round[currentIndex]);
      itemCard.classList.remove('is-enter');
      void itemCard.offsetWidth;
      itemCard.classList.add('is-enter');
    }, 520);
  }

  /* --- pay-machine keypad ----------------------------------------- */

  const digitKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) =>
    h('button', {
      class: 'm3-key',
      type: 'button',
      'aria-label': `Digit ${d}`,
      onclick: () => appendDigit(d),
    }, d)
  );

  const clearKey = h('button', {
    class: 'm3-key m3-key--clear',
    type: 'button',
    'aria-label': 'Clear',
    onclick: clearDigits,
  }, 'C');

  const zeroKey = h('button', {
    class: 'm3-key',
    type: 'button',
    'aria-label': 'Digit 0',
    onclick: () => appendDigit('0'),
  }, '0');

  const backKey = h('button', {
    class: 'm3-key m3-key--back',
    type: 'button',
    'aria-label': 'Backspace',
    onclick: backspaceDigit,
  }, '⌫');

  const payBtn = h('button', {
    class: 'm3-pay-btn',
    type: 'button',
    onclick: handlePay,
  }, 'Pay ✓');

  const machinePanel = h('aside', {
    class: 'm3-machine',
    role: 'region',
    'aria-label': 'Shop pay machine',
  },
    h('div', { class: 'm3-machine__top' },
      h('span', { class: 'm3-machine__head' }, 'PAY MACHINE'),
      h('span', { class: 'm3-machine__note' }, 'Match price'),
    ),
    displayBox,
    h('div', { class: 'm3-keypad', role: 'group', 'aria-label': 'Number pad' },
      ...digitKeys,
      clearKey,
      zeroKey,
      backKey,
    ),
    payBtn,
  );

  const contentWrap = h('div', { class: 'm3-content' },
    h('div', { class: 'm3-top' },
      h('div', { class: 'm3-title-group' },
        h('span', { class: 'm3-kicker' }, 'LITTLE SURVIVALISTS'),
        h('h2', { class: 'm3-title' }, 'The Little Shopper'),
        h('p', { class: 'm3-prompt' }, 'Pick the matching number for the price tag!'),
      ),
      h('div', { class: 'm3-badges' },
        h('span', { class: 'm3-pill-badge' }, 'PEKAN CERIA · Pay machine'),
        stepBadge,
      ),
    ),
    h('div', { class: 'm3-stage-grid' },
      itemCard,
      machinePanel,
    ),
    h('div', { class: 'm3-bubble', role: 'status' },
      portraitSlot,
      h('div', { class: 'm3-bubble__copy' },
        feedbackHeading,
        feedbackText,
        actionsWrap,
      ),
    ),
  );

  const root = h('div', { class: 'm3' }, contentWrap);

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

    let overlay = stageEl.querySelector('.m3-art-overlay');
    if (!overlay) {
      overlay = h('div', { class: 'm3-art-overlay', 'aria-hidden': 'true' });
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
/* Runtime-injected mission styles (namespaced .m3-)                   */
/* ------------------------------------------------------------------ */

function ensureStyles() {
  if (document.getElementById('pc-mission3-styles')) return;
  const style = document.createElement('style');
  style.id = 'pc-mission3-styles';
  style.textContent = `
.m3 {
  --m3-paper: #FFFCF3;
  --m3-feedback: #FFF4D9;
  --m3-ink: #34443B;
  --m3-muted: #526452;
  --m3-forest: #397653;
  --m3-forest-recess: #2A5945;
  --m3-gold: #F6C85F;
  --m3-gold-deep: #DDA42E;
  --m3-display: "Fredoka", sans-serif;
  --m3-body: "Nunito", sans-serif;

  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  background: transparent;
  color: var(--m3-ink);
  font-family: var(--m3-body);
}

.m3-content {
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

.m3-art-overlay {
  position: absolute;
  inset: 0;
  background: rgba(255, 243, 213, 0.38);
  z-index: 1;
  pointer-events: none;
}

.m3-confetti-piece {
  position: fixed;
  top: -16px;
  border-radius: 3px;
  pointer-events: none;
  z-index: 9997;
}

.m3-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.m3-title-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
  background: rgba(255, 252, 243, 0.92);
  padding: 8px 14px;
  border-radius: 18px;
  border: 2px solid rgba(57, 118, 83, 0.22);
  box-shadow: 0 6px 14px rgb(52 68 59 / 20%);
}

.m3-kicker {
  font-size: 10.5px;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: var(--m3-forest);
}

.m3-title {
  margin: 0;
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: clamp(18px, 2.2vw, 24px);
  line-height: 1.1;
  color: var(--m3-ink);
}

.m3-prompt {
  margin: 0;
  font-size: 12.5px;
  font-weight: 800;
  color: var(--m3-muted);
}

.m3-badges {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.m3-pill-badge {
  background: var(--m3-paper);
  border: 2px solid rgba(57, 118, 83, 0.24);
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 11.5px;
  font-weight: 900;
  color: var(--m3-ink);
  box-shadow: 0 4px 10px rgb(52 68 59 / 18%);
}

.m3-step-badge {
  background: var(--m3-forest);
  color: #fff;
  border-radius: 999px;
  padding: 5px 11px;
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 12px;
  box-shadow: 0 4px 10px rgb(52 68 59 / 22%);
}

.m3-stage-grid {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  flex-wrap: wrap;
}

.m3-item-card {
  width: clamp(175px, 24vw, 220px);
  padding: 14px;
  border-radius: 24px;
  background: var(--m3-paper);
  border: 2.5px solid rgba(57, 118, 83, 0.25);
  box-shadow: 0 10px 22px rgb(52 68 59 / 26%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.m3-item-card.is-enter {
  animation: m3-enter 260ms var(--ease-bounce);
}

@keyframes m3-enter {
  0% { transform: scale(0.92); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.m3-item-card__tag {
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: var(--m3-muted);
}

.m3-item-card__disk {
  width: 78px;
  height: 78px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.m3-item-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  font-size: 44px;
  line-height: 1;
}

.m3-item-card__icon svg {
  width: 100%;
  height: 100%;
  display: block;
}

.m3-item-card__label {
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 16px;
  color: var(--m3-ink);
}

.m3-item-card__price {
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--m3-gold);
  border: 2px dashed var(--m3-gold-deep);
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 15px;
  color: var(--m3-ink);
}

/* Pay machine */
.m3-machine {
  width: clamp(220px, 28vw, 260px);
  padding: 12px;
  border-radius: 24px;
  background: var(--m3-forest);
  color: #fff;
  box-shadow: 0 10px 22px rgb(52 68 59 / 30%);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.m3-machine__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.m3-machine__head {
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 14px;
  letter-spacing: 0.04em;
}

.m3-machine__note {
  font-size: 11px;
  font-weight: 800;
  color: #F5E4B0;
}

.m3-machine__display {
  position: relative;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  padding: 7px 11px;
  border-radius: 14px;
  background: #1C352B;
  border: 2px solid rgba(255, 255, 255, 0.16);
}

.m3-machine__display.is-wobble {
  animation: m3-wobble 400ms ease;
}

@keyframes m3-wobble {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-7px); }
  50% { transform: translateX(7px); }
  75% { transform: translateX(-4px); }
}

.m3-machine__prefix {
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.06em;
  color: #A8C7B8;
}

.m3-machine__value {
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 20px;
  color: #FFE89E;
  line-height: 1;
}

.m3-machine__unit {
  font-size: 12px;
  font-weight: 800;
  color: #E5F2EC;
}

.m3-machine__stamp {
  position: absolute;
  right: 8px;
  top: -9px;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--m3-gold);
  color: var(--m3-ink);
  border: 2px solid var(--m3-gold-deep);
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 10px;
  opacity: 0;
  pointer-events: none;
}

.m3-machine__stamp.is-visible {
  animation: m3-stamp-pop 520ms var(--ease-bounce);
}

@keyframes m3-stamp-pop {
  0% { opacity: 0; transform: scale(0.5); }
  45% { opacity: 1; transform: scale(1.12); }
  100% { opacity: 0; transform: scale(1) translateY(-6px); }
}

.m3-keypad {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.m3-key {
  height: 34px;
  border-radius: 12px;
  border: 2px solid rgba(255, 255, 255, 0.25);
  background: var(--m3-paper);
  color: var(--m3-ink);
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  transition: transform 100ms ease, filter 100ms ease;
}

.m3-key:hover {
  filter: brightness(0.97);
}

.m3-key:active {
  transform: scale(0.95);
}

.m3-key--clear {
  background: #FFE5DD;
  color: #9A2E14;
}

.m3-key--back {
  background: #FFF2C6;
  color: var(--m3-ink);
}

.m3-pay-btn {
  width: 100%;
  padding: 8px 12px;
  border-radius: 14px;
  border: 2.5px solid var(--m3-gold-deep);
  background: var(--m3-gold);
  color: var(--m3-ink);
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 15px;
  cursor: pointer;
  box-shadow: 0 4px 0 var(--m3-gold-deep);
  transition: transform 110ms ease, filter 110ms ease;
}

.m3-pay-btn:hover {
  filter: brightness(1.03);
}

.m3-pay-btn:active {
  transform: translateY(2px);
}

/* Character bubble */
.m3-bubble {
  width: 100%;
  border-radius: 18px;
  background: var(--m3-feedback);
  color: var(--m3-ink);
  padding: 9px 12px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 10px;
  box-shadow: 0 6px 14px rgb(52 68 59 / 22%);
}

.m3-bubble__portrait {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  overflow: hidden;
  flex-shrink: 0;
  background: #F5E4B0;
  position: relative;
}

.m3-bubble__portrait .explorer,
.m3-bubble__portrait .explorer__art,
.m3-bubble__portrait .explorer_art {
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

.m3-bubble__portrait .explorer__image,
.m3-bubble__portrait .explorer_image,
.m3-bubble__portrait .explorer__image--free,
.m3-bubble__portrait img {
  width: 150%;
  height: auto;
  max-width: none;
  max-height: none;
  object-fit: cover;
  object-position: 50% 8%;
  display: block;
}

.m3-bubble__copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.m3-bubble__title {
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 14px;
  line-height: 1.1;
  color: var(--m3-ink);
}

.m3-bubble__body {
  font-size: 12px;
  font-weight: 800;
  line-height: 1.25;
  color: var(--m3-muted);
}

.m3-bubble__actions {
  position: relative;
  z-index: 5;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
  pointer-events: auto;
}

.m3-replay-btn {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 2px solid rgba(57, 118, 83, 0.32);
  background: var(--m3-paper);
  color: var(--m3-ink);
  font-family: var(--m3-display);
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

.m3-replay-btn:hover {
  filter: brightness(0.97);
}

.m3-replay-btn:active {
  transform: scale(0.94);
}

.m3-next-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  padding: 5px 11px;
  border-radius: 999px;
  border: 2px solid var(--m3-gold-deep);
  background: var(--m3-gold);
  color: var(--m3-ink);
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 11.5px;
  line-height: 1.1;
  cursor: pointer;
  pointer-events: auto;
  box-shadow: 0 3px 0 var(--m3-gold-deep);
  transition: transform 110ms ease, filter 110ms ease;
}

.m3-next-btn:hover {
  filter: brightness(1.04);
}

.m3-next-btn:active {
  transform: translateY(2px);
}
`;
  document.head.appendChild(style);
}