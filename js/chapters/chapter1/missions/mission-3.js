/**
 * mission-3.js — Pekan Ceria · Mission 3: "The Little Shopper"
 *
 * Gameplay:
 *   - Draws a random stall theme + shuffled round of 3 market items
 *     from a 6-item pool, with randomized prices from [5, 10, 20, 50]
 *     sen each round, avoiding exact round repeats.
 *   - Shows one MARKET ITEM card on the left/center and a shop
 *     pay-machine keypad on the right (0–9, C, ⌫, Pay ✓).
 *   - Strictly price matching (no change or addition math):
 *     * Matching number + Pay -> paid confirmation, bubble feedback,
 *       advance through the 3 items -> confetti + "Good job!" bubble
 *       message -> onComplete().
 *     * Wrong number + Pay -> display wobble, retry hint in bubble,
 *       and auto-clears back to empty ("—") so kids start fresh.
 *
 * Layout & Styling:
 *   - Anchors inside .screen--mission .stage so the Pekan Ceria
 *     picture acts as the background and gameplay sits IN FRONT of it.
 *   - Styles are injected at runtime under .m3-*.
 */

import { h } from '/js/game/core/dom.js';
import { getState } from '/js/game/core/state.js';
import { explorer } from '/js/game/components/explorer.js';
import * as feedbackComp from '/js/game/components/feedback.js';
import { waterBottleSvg, renderIcon } from './mission-1.js';

/* ------------------------------------------------------------------ */
/* Celebration, stall themes & market item data                       */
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

const STALL_THEMES = [
  { id: 'drinks-snacks', label: '🥤 Drink & Snack Stall' },
  { id: 'fruit-buns', label: '🍎 Fruit & Bun Corner' },
  { id: 'morning-market', label: '🧺 Morning Market' },
];

const PRICE_OPTIONS = [5, 10, 20, 50];

const WATER_BOTTLE_ICON = (cls) => waterBottleSvg(cls || 'm3-bottle-svg');

const ITEM_POOL = [
  { id: 'water', label: 'Water bottle', icon: WATER_BOTTLE_ICON, defaultPrice: 10 },
  { id: 'snacks', label: 'Snacks', icon: '🍪', defaultPrice: 20 },
  { id: 'fruit', label: 'Fruit', icon: '🍎', defaultPrice: 5 },
  { id: 'juice', label: 'Juice box', icon: '🧃', defaultPrice: 50 },
  { id: 'buns', label: 'Sweet buns', icon: '🥐', defaultPrice: 10 },
  { id: 'biscuits', label: 'Biscuits', icon: '🍘', defaultPrice: 20 },
];

let lastRoundSig = null;

function pickRound() {
  for (let attempt = 0; attempt < 8; attempt++) {
    const stall = STALL_THEMES[Math.floor(Math.random() * STALL_THEMES.length)];
    const shuffledPrices = shuffle([...PRICE_OPTIONS]);
    const items = shuffle([...ITEM_POOL]).slice(0, 3).map((item, idx) => ({
      ...item,
      price: shuffledPrices[idx] ?? item.defaultPrice,
    }));
    const sig = `${stall.id}:${items.map((item) => `${item.id}:${item.price}`).join(',')}`;
    if (sig !== lastRoundSig || attempt === 7) {
      lastRoundSig = sig;
      return { stall, items };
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

  const { stall, items: round } = pickRound();
  let index = 0;
  let typed = '';
  let finished = false;
  let busy = false;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- progress counter --------------------------------------------- */

  const counter = h('span', { class: 'm3-progress__count' }, `1 of ${round.length}`);

  /* --- market item card --------------------------------------------- */

  const itemIconSlot = h('div', { class: 'm3-item__medallion', 'aria-hidden': 'true' },
    renderIcon(round[0].icon, 'm3-item__icon')
  );
  const itemLabel = h('span', { class: 'm3-item__label' }, round[0].label);
  const itemPrice = h('span', { class: 'm3-item__price' }, `${round[0].price} sen`);
  const paidBadge = h('span', { class: 'm3-item__paid', 'aria-hidden': 'true' }, 'PAID ✓');

  const itemCard = h('div', {
    class: 'm3-item',
    role: 'region',
    'aria-label': `${round[0].label} — ${round[0].price} sen`,
  },
    h('span', { class: 'm3-item__tag' }, 'MARKET ITEM'),
    paidBadge,
    itemIconSlot,
    itemLabel,
    itemPrice,
  );

  /* --- pay-machine keypad ------------------------------------------- */

  const screenValue = h('span', { class: 'm3-display__num' }, '—');
  const screenUnit = h('span', { class: 'm3-display__unit' }, 'sen');

  const displayBox = h('div', {
    class: 'm3-display',
    role: 'status',
    'aria-live': 'polite',
    'aria-label': 'Entered amount',
  },
    h('span', { class: 'm3-display__label' }, 'PAY'),
    screenValue,
    screenUnit,
  );

  function syncDisplay() {
    screenValue.textContent = typed || '—';
  }

  function appendDigit(digit) {
    if (finished || busy) return;
    if (typed.length >= 3) return;
    if (typed === '0' && digit === '0') return;
    typed = typed === '0' ? digit : `${typed}${digit}`;
    syncDisplay();
  }

  function clearInput() {
    if (finished || busy) return;
    typed = '';
    syncDisplay();
  }

  function backspaceInput() {
    if (finished || busy) return;
    typed = typed.slice(0, -1);
    syncDisplay();
  }

  function wobbleDisplay() {
    displayBox.classList.remove('is-wobbling');
    void displayBox.offsetWidth;
    displayBox.classList.add('is-wobbling');
  }

  function submitPayment() {
    if (finished || busy) return;
    const current = round[index];
    if (!current) return;

    if (!typed) {
      say(`Type ${current.price} on the pay machine, then press Pay!`);
      wobbleDisplay();
      return;
    }

    const enteredNum = Number(typed);
    if (enteredNum !== current.price) {
      say('Good try! Look at the price tag and type the matching number.');
      wobbleDisplay();
      typed = '';
      syncDisplay();
      return;
    }

    busy = true;
    paidBadge.classList.add('is-visible');
    itemCard.classList.add('is-paid');
    say(`Good job! ${current.label} costs ${current.price} sen.`);

    const advanceDelay = reduceMotion ? 250 : 750;
    setTimeout(() => {
      paidBadge.classList.remove('is-visible');
      itemCard.classList.remove('is-paid');
      typed = '';
      syncDisplay();
      index += 1;

      if (index >= round.length) {
        finished = true;
        say('Good job! All paid! Let’s head home! 🛒');
        triggerConfetti(60);
        setTimeout(() => onComplete && onComplete(), 1200);
        return;
      }

      const next = round[index];
      itemIconSlot.replaceChildren(renderIcon(next.icon, 'm3-item__icon'));
      itemLabel.textContent = next.label;
      itemPrice.textContent = `${next.price} sen`;
      itemCard.setAttribute('aria-label', `${next.label} — ${next.price} sen`);
      itemCard.classList.remove('is-entering');
      void itemCard.offsetWidth;
      itemCard.classList.add('is-entering');

      counter.textContent = `${index + 1} of ${round.length}`;
      say(`Type ${next.price} sen to pay for ${next.label}!`);
      busy = false;
    }, advanceDelay);
  }

  const digitKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map((key) => {
    const isClear = key === 'C';
    const isBack = key === '⌫';
    const cls = isClear
      ? 'm3-key m3-key--fn'
      : isBack
        ? 'm3-key m3-key--fn'
        : 'm3-key';

    return h('button', {
      class: cls,
      type: 'button',
      'aria-label': isClear ? 'Clear' : isBack ? 'Backspace' : `Digit ${key}`,
      onclick: () => {
        if (isClear) clearInput();
        else if (isBack) backspaceInput();
        else appendDigit(key);
      },
    }, key);
  });

  const payBtn = h('button', {
    class: 'm3-pay-btn',
    type: 'button',
    onclick: submitPayment,
  }, 'Pay ✓');

  const keypadPanel = h('aside', {
    class: 'm3-machine',
    role: 'region',
    'aria-label': 'Shop pay machine',
  },
    h('div', { class: 'm3-machine__top' },
      h('span', { class: 'm3-machine__title' }, 'Pay Machine'),
      h('span', { class: 'm3-machine__hint' }, 'Match the price tag'),
    ),
    displayBox,
    h('div', { class: 'm3-keypad', role: 'group', 'aria-label': 'Number keypad' }, digitKeys),
    payBtn,
  );

  /* --- feedback bubble + adopted character portrait --------------- */

  const feedbackText = h('span', {}, `Type ${round[0].price} sen to pay for ${round[0].label}!`);

  const portraitSlot = h('div', { class: 'm3-buddy' },
    explorer(getState().characterId, { showName: false, frameless: true })
  );

  function say(text) {
    feedbackText.textContent = text;
  }

  /* --- gameplay layered IN FRONT OF screen-mission's stage image --- */

  const root = h('div', { class: 'm3' },
    h('div', { class: 'm3-content' },
      h('div', { class: 'm3-top-bar' },
        h('div', { class: 'm3-top-pills' },
          h('span', { class: 'm3-badge' }, '🏪 Pekan Ceria · Pay machine'),
          h('span', { class: 'm3-stall-pill' }, stall.label),
        ),
        h('div', { class: 'm3-progress', role: 'status' },
          h('span', { class: 'm3-progress__head' }, 'ITEM PROGRESS'),
          counter,
        ),
      ),
      h('div', { class: 'm3-main' },
        itemCard,
        keypadPanel,
      ),
      h('div', { class: 'm3-feedback' },
        portraitSlot,
        h('div', { class: 'm3-bubble', role: 'status' }, feedbackText),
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
  --m3-cream: #FFF3D5;
  --m3-ink: #34443B;
  --m3-muted: #526452;
  --m3-forest: #397653;
  --m3-forest-deep: #27583D;
  --m3-gold: #F6C85F;
  --m3-gold-deep: #DDA42E;
  --m3-shadow-card: 0 8px 18px rgb(89 57 28 / 20%);
  --m3-shadow-panel: 0 6px 14px rgb(52 68 59 / 22%);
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

.m3-confetti-piece {
  position: fixed;
  top: -16px;
  border-radius: 3px;
  pointer-events: none;
  z-index: 9997;
}

.m3-art-overlay {
  position: absolute;
  inset: 0;
  background: rgba(255, 243, 213, 0.38);
  z-index: 1;
  pointer-events: none;
}

.m3-content {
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

.m3-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.m3-top-pills {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.m3-badge {
  background: var(--m3-paper);
  border: 2px solid var(--m3-forest);
  border-radius: 999px;
  padding: 4px 12px;
  font-family: var(--m3-display);
  font-weight: 600;
  font-size: 12px;
  color: var(--m3-ink);
  box-shadow: var(--m3-shadow-panel);
}

.m3-stall-pill {
  background: var(--m3-cream);
  border: 2px solid rgba(89, 57, 28, 0.22);
  border-radius: 999px;
  padding: 4px 12px;
  font-family: var(--m3-body);
  font-weight: 800;
  font-size: 12px;
  color: var(--m3-ink);
  box-shadow: var(--m3-shadow-panel);
}

.m3-progress {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--m3-paper);
  border: 2px solid rgba(57, 118, 83, 0.24);
  box-shadow: var(--m3-shadow-panel);
}

.m3-progress__head {
  font-family: var(--m3-display);
  font-weight: 600;
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--m3-muted);
}

.m3-progress__count {
  font-family: var(--m3-display);
  font-weight: 600;
  font-size: 15px;
  color: var(--m3-ink);
}

/* Main play area: item card + pay machine */
.m3-main {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 22px;
  width: 100%;
  max-width: 920px;
  margin: 0 auto;
  flex-shrink: 0;
}

/* Market item card */
.m3-item {
  position: relative;
  width: 228px;
  height: 268px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 22px 16px 16px;
  border-radius: 28px;
  background: var(--m3-paper);
  border: 2px solid rgba(89, 57, 28, 0.16);
  box-shadow: var(--m3-shadow-card);
  transition: transform 240ms var(--ease-bounce), border-color 180ms ease;
}

.m3-item.is-paid {
  border-color: var(--m3-forest);
  transform: scale(1.03);
}

.m3-item.is-entering {
  animation: m3-enter 300ms var(--ease-bounce);
}

@keyframes m3-enter {
  from { transform: translateY(12px) scale(0.95); opacity: 0; }
  to   { transform: none; opacity: 1; }
}

.m3-item__tag {
  position: absolute;
  top: -11px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--m3-cream);
  color: var(--m3-ink);
  font-family: var(--m3-display);
  font-weight: 600;
  font-size: 10px;
  letter-spacing: 0.08em;
  padding: 3px 11px;
  border-radius: 999px;
  border: 2px solid rgba(89, 57, 28, 0.18);
  white-space: nowrap;
}

.m3-item__paid {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 3px 8px;
  border-radius: 8px;
  background: var(--m3-forest);
  color: var(--m3-cream);
  font-family: var(--m3-display);
  font-weight: 600;
  font-size: 11px;
  opacity: 0;
  transform: scale(0.8);
  transition: opacity 150ms ease, transform 150ms var(--ease-bounce);
}

.m3-item__paid.is-visible {
  opacity: 1;
  transform: scale(1);
}

.m3-item__medallion {
  width: 114px;
  height: 114px;
  border-radius: 999px;
  background: var(--m3-cream);
  border: 2.5px solid rgba(89, 57, 28, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.m3-item__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 60px;
  height: 60px;
  font-size: 56px;
  line-height: 1;
}

.m3-item__icon svg {
  width: 100%;
  height: 100%;
  display: block;
}

.m3-item__label {
  font-family: var(--m3-display);
  font-weight: 600;
  font-size: 21px;
  line-height: 1.1;
  color: var(--m3-ink);
  text-align: center;
}

.m3-item__price {
  padding: 4px 14px;
  border-radius: 999px;
  background: var(--m3-gold);
  border: 2px dashed rgba(89, 57, 28, 0.35);
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 20px;
  color: var(--m3-ink);
}

/* Pay-machine calculator panel */
.m3-machine {
  width: 264px;
  box-sizing: border-box;
  border-radius: 26px;
  background: var(--m3-forest);
  color: var(--m3-cream);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  box-shadow: var(--m3-shadow-card);
  border: 2px solid rgba(39, 88, 61, 0.5);
}

.m3-machine__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.m3-machine__title {
  font-family: var(--m3-display);
  font-weight: 600;
  font-size: 16px;
}

.m3-machine__hint {
  font-family: var(--m3-body);
  font-weight: 800;
  font-size: 11px;
  color: var(--m3-cream);
  opacity: 0.9;
}

.m3-display {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 12px;
  border-radius: 14px;
  background: #20342A;
  color: #FFF4D2;
  border: 2px solid rgba(255, 243, 213, 0.22);
}

.m3-display__label {
  font-family: var(--m3-display);
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--m3-gold);
}

.m3-display__num {
  flex: 1;
  text-align: right;
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 24px;
  line-height: 1;
}

.m3-display__unit {
  font-family: var(--m3-body);
  font-weight: 800;
  font-size: 13px;
  color: rgba(255, 244, 210, 0.85);
}

.m3-display.is-wobbling {
  animation: m3-wobble 400ms ease;
}

@keyframes m3-wobble {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-7px); }
  50% { transform: translateX(7px); }
  75% { transform: translateX(-4px); }
}

.m3-keypad {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.m3-key {
  height: 36px;
  border-radius: 11px;
  border: 2px solid rgba(89, 57, 28, 0.2);
  background: var(--m3-paper);
  color: var(--m3-ink);
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 16px;
  cursor: pointer;
  box-shadow: 0 3px 0 rgba(39, 88, 61, 0.45);
  transition: transform 110ms ease, filter 110ms ease;
}

.m3-key--fn {
  background: var(--m3-cream);
  color: var(--m3-muted);
  font-size: 14px;
}

.m3-key:hover {
  filter: brightness(1.03);
}

.m3-key:active {
  transform: translateY(2px);
}

.m3-pay-btn {
  height: 40px;
  border-radius: 14px;
  border: 2px solid var(--m3-gold-deep);
  background: var(--m3-gold);
  color: var(--m3-ink);
  font-family: var(--m3-display);
  font-weight: 700;
  font-size: 17px;
  cursor: pointer;
  box-shadow: 0 4px 0 var(--m3-gold-deep);
  transition: transform 120ms ease, filter 120ms ease;
}

.m3-pay-btn:hover {
  filter: brightness(1.04);
}

.m3-pay-btn:active {
  transform: translateY(2px);
}

/* Compact feedback bubble + adopted character portrait */
.m3-feedback {
  width: 100%;
  max-width: 920px;
  margin-left: auto;
  margin-right: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  box-sizing: border-box;
  flex-shrink: 0;
}

.m3-buddy {
  width: 46px;
  height: 46px;
  border-radius: 13px;
  overflow: hidden;
  flex-shrink: 0;
  background: var(--m3-cream);
  border: 2px solid rgba(57, 118, 83, 0.24);
  box-shadow: var(--m3-shadow-panel);
}

.m3-buddy .explorer,
.m3-buddy .explorer__art,
.m3-buddy .explorer_art {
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

.m3-buddy .explorer__image,
.m3-buddy .explorer_image,
.m3-buddy .explorer__image--free,
.m3-buddy img {
  width: 150%;
  height: auto;
  max-width: none;
  max-height: none;
  object-fit: cover;
  object-position: 50% 8%;
  display: block;
}

.m3-bubble {
  position: relative;
  flex: 1;
  min-height: 42px;
  display: flex;
  align-items: center;
  background: var(--m3-paper);
  border: 2px solid rgba(57, 118, 83, 0.22);
  border-radius: 16px;
  padding: 8px 14px;
  font-family: var(--m3-body);
  font-size: 14px;
  font-weight: 800;
  color: var(--m3-ink);
  box-shadow: var(--m3-shadow-panel);
}

@media (max-width: 768px) {
  .m3-content {
    padding: 10px 12px;
    justify-content: flex-start;
    overflow-y: auto;
  }

  .m3-main {
    flex-direction: column;
    gap: 12px;
  }

  .m3-item {
    width: 196px;
    height: 214px;
    padding-top: 18px;
  }

  .m3-item__medallion {
    width: 88px;
    height: 88px;
  }

  .m3-item__icon {
    width: 48px;
    height: 48px;
    font-size: 44px;
  }

  .m3-machine {
    width: 100%;
    max-width: 320px;
  }
}
`;
  document.head.appendChild(style);
}