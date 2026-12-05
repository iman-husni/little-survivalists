/**
 * mission-3.js — Pekan Ceria · Mission 3: "The Little Shopper"
 *
 * Gameplay (pay-machine / calculator mechanic, ages 5+):
 *   - A shuffled round of 3 market items (from a 6+ pool, prices
 *     5/10/20/50 sen) is drawn each render, avoiding the exact prior
 *     round.
 *   - The child types the item's price on a shop pay machine:
 *     a digital display (capped to 3 digits), big 0–9 buttons,
 *     a "C" clear button, and a green "Pay ✓" button.
 *   - Pay matches the price -> celebratory stamp/confirmation on the
 *     machine, encouraging feedback, next item; all 3 paid ->
 *     completion message -> onComplete().
 *   - Wrong or empty -> the display wobbles, the typed number stays
 *     adjustable, gentle retry feedback; progress unchanged.
 *
 * Age rule (5+): strictly number/price matching — no addition,
 * no change calculation.
 *
 * Layout: one screen, no vertical scrolling on desktop/landscape —
 * the mission root is a 100dvh flex column; behind it the Pekan Ceria
 * environment renders as a full-bleed blurred backdrop with a warm
 * cream overlay.
 *
 * Styles are injected at runtime, namespaced under .m3-, so the
 * mission stays fully inside its chapter folder.
 */

import { h } from '/js/game/core/dom.js';
import { getState } from '/js/game/core/state.js';
import { explorer } from '/js/game/components/explorer.js';

/* ------------------------------------------------------------------ */
/* Item pool                                                           */
/* ------------------------------------------------------------------ */

const ITEMS_POOL = [
  { id: 'water', label: 'Water', icon: '💧', price: 10 },
  { id: 'snacks', label: 'Snacks', icon: '🍪', price: 20 },
  { id: 'fruit', label: 'Fruit', icon: '🍎', price: 5 },
  { id: 'juice', label: 'Juice', icon: '🧃', price: 50 },
  { id: 'buns', label: 'Buns', icon: '🥯', price: 10 },
  { id: 'biscuits', label: 'Biscuits', icon: '🍬', price: 20 },
];

/** Remembers the previous round's signature to avoid exact repeats. */
let lastRoundSig = null;

function pickRound() {
  for (let attempt = 0; attempt < 8; attempt++) {
    const round = shuffle(ITEMS_POOL).slice(0, 3);
    const sig = round.map((r) => r.id).join(',');
    if (sig !== lastRoundSig || attempt === 7) {
      lastRoundSig = sig;
      return round;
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

export function render({ onComplete }) {
  ensureStyles();

  const round = pickRound();
  let index = 0;
  let finished = false;
  let busy = false;

  const MAX_DIGITS = 3;

  /* --- header ------------------------------------------------------- */

  const stepText = h('span', { class: 'm3-progress__count' }, `1 of ${round.length}`);

  /* --- market item card ---------------------------------------------- */

  const itemIcon = h('span', { class: 'm3-item__icon' }, round[0].icon);
  const itemLabel = h('span', { class: 'm3-item__label' }, round[0].label);
  const itemPrice = h('span', { class: 'm3-item__price' }, `${round[0].price} sen`);

  const itemCard = h('div', {
    class: 'm3-item',
    role: 'img',
    'aria-label': `${round[0].label}, ${round[0].price} sen`,
  },
    h('span', { class: 'm3-item__tag' }, 'MARKET ITEM'),
    itemIcon,
    itemLabel,
    itemPrice,
  );

  /* --- pay machine (display + keypad) ---------------------------------- */

  // digital display: "---" when empty, typed digits + "sen" otherwise
  const displayText = h('span', { class: 'm3-display__digits' }, '—');
  let typed = '';

  const display = h('div', { class: 'm3-display', role: 'status', 'aria-live': 'polite' },
    h('span', { class: 'm3-display__label' }, 'PAY'),
    displayText,
    h('span', { class: 'm3-display__unit' }, 'sen'),
  );

  function renderDisplay() {
    displayText.textContent = typed.length ? typed : '—';
  }

  function pressDigit(d) {
    if (finished || busy) return;
    if (typed.length >= MAX_DIGITS) return;   // cap: no huge numbers
    // avoid leading zeros ("05")
    if (typed === '' && d === '0') return;
    typed += d;
    renderDisplay();
  }

  function clearTyped() {
    if (finished || busy) return;
    typed = '';
    renderDisplay();
  }

  const keypad = h('div', { class: 'm3-keypad', role: 'group', 'aria-label': 'Pay machine keypad' },
    ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) =>
      h('button', {
        class: 'm3-key m3-key--digit',
        type: 'button',
        'aria-label': `${d}`,
        onclick: () => pressDigit(d),
      }, d)
    ),
    h('button', {
      class: 'm3-key m3-key--clear',
      type: 'button',
      'aria-label': 'Clear',
      onclick: () => clearTyped(),
    }, 'C'),
    h('button', {
      class: 'm3-key m3-key--digit',
      type: 'button',
      'aria-label': '0',
      onclick: () => pressDigit('0'),
    }, '0'),
    h('button', {
      class: 'm3-key m3-key--back',
      type: 'button',
      'aria-label': 'Backspace',
      onclick: () => {
        if (finished || busy) return;
        typed = typed.slice(0, -1);
        renderDisplay();
      },
    }, '⌫'),
  );

  // the pay machine panel
  const payMachine = h('div', { class: 'm3-machine' },
    h('div', { class: 'm3-machine__head' }, '🧾 Pay machine'),
    display,
    keypad,
    h('button', {
      class: 'm3-pay',
      type: 'button',
      'aria-label': 'Pay',
      onclick: () => pay(),
    }, 'Pay ✓'),
    h('p', { class: 'm3-machine__note' }, 'Type the price on the tag, then press Pay!'),
  );

  /* --- feedback bubble -------------------------------------------------- */

  const feedbackText = h('span', {}, 'Pick the matching price for the item!');

  /* --- pay logic --------------------------------------------------------- */

  function pay() {
    if (finished || busy) return;
    const item = round[index];
    if (!item) return;

    const value = typed.length ? parseInt(typed, 10) : null;

    if (value === null || value !== item.price) {
      // wrong or empty: wobble the display, clear the typed entry so the
      // child gets a fresh blank keypad for their next try, retry message.
      // Progress unchanged; no advance; no onComplete().
      say('Good try! Look at the price tag and type the matching number.');
      wobble(display);
      typed = '';
      renderDisplay();
      return;
    }

    // correct: celebratory stamp, then advance
    busy = true;
    payMachine.classList.add('is-paid');
    say(`Yes! ${item.label} costs ${item.price} sen. Great shopping! 🌟`);

    setTimeout(() => {
      payMachine.classList.remove('is-paid');
      busy = false;
      typed = '';
      renderDisplay();
      index += 1;

      if (index >= round.length) {
        finished = true;
        say('All paid! You are a super shopper! 🏆');
        setTimeout(() => onComplete && onComplete(), 1100);
        return;
      }

      const next = round[index];
      itemIcon.textContent = next.icon;
      itemLabel.textContent = next.label;
      itemPrice.textContent = `${next.price} sen`;
      itemCard.setAttribute('aria-label', `${next.label}, ${next.price} sen`);
      stepText.textContent = `${index + 1} of ${round.length}`;
      say('Pick the matching price for the item!');
    }, 1400);
  }

  function say(text) {
    feedbackText.textContent = text;
  }

  function wobble(el) {
    if (!el) return;
    el.classList.remove('is-wobbling');
    void el.offsetWidth;
    el.classList.add('is-wobbling');
  }

  /* --- screen -------------------------------------------------------------- */

  return h('div', { class: 'm3' },
    // blurred Pekan Ceria backdrop + warm readable overlay
    h('div', { class: 'm3-backdrop', 'aria-hidden': 'true' }),
    h('div', { class: 'm3-veil', 'aria-hidden': 'true' }),

    h('div', { class: 'm3-content' },
      // header: brand tag + title/instruction | pill badge + step counter
      h('div', { class: 'm3-banner' },
        h('div', { class: 'm3-banner__left' },
          h('span', { class: 'm3-tag' }, '🏕️ LITTLE SURVIVALISTS'),
          h('p', { class: 'm3-title' }, 'The Little Shopper'),
          h('p', { class: 'm3-prompt' }, 'Type the price and pay for the item!'),
        ),
        h('div', { class: 'm3-progress', role: 'status' },
          h('span', { class: 'm3-progress__pill' }, '🏪 PEKAN CERIA · Pay machine'),
          h('span', { class: 'm3-progress__count' }, stepText),
        ),
      ),
      // game area: market item | pay machine
      h('div', { class: 'm3-game' },
        itemCard,
        payMachine,
      ),
      // bottom character feedback bubble
      h('div', { class: 'm3-feedback' },
        h('div', { class: 'm3-buddy', style: { '--explorer-size': '56px' } },
          explorer(getState().characterId, { showName: false, frameless: true })
        ),
        h('div', { class: 'm3-bubble', role: 'status' }, feedbackText),
      ),
    ),
  );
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
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 320px;
}

/* one-screen, no vertical scroll on desktop/landscape */
@media (min-width: 768px) and (min-height: 560px) {
  .m3 {
    height: 100dvh;
    box-sizing: border-box;
    overflow: hidden;
  }
}

/* full-bleed blurred Pekan Ceria backdrop */
.m3-backdrop {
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

/* warm translucent veil */
.m3-veil {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg,
    rgba(255, 248, 227, 0.82) 0%,
    rgba(255, 244, 213, 0.78) 55%,
    rgba(255, 248, 227, 0.86) 100%);
  z-index: -1;
}

.m3-content {
  display: flex;
  flex-direction: column;
  gap: clamp(8px, 1.6dvh, 14px);
  flex: 1;
  min-height: 0;
  padding: clamp(4px, 1dvh, 10px);
}

/* header banner */
.m3-banner { display: flex; gap: clamp(10px, 2dvw, 18px); align-items: flex-start; flex-wrap: wrap; }
.m3-banner__left { flex: 1 1 260px; min-width: 220px; display: flex; flex-direction: column; gap: 4px; }
.m3-tag {
  display: inline-flex; align-self: flex-start; align-items: center; gap: 6px;
  padding: 3px 12px; border-radius: 999px;
  background: var(--c-card); border: 2px solid rgba(7, 59, 76, 0.18);
  font-family: var(--font-display); font-weight: 800; font-size: clamp(0.62rem, 1.1dvh + 0.3rem, 0.78rem);
  letter-spacing: 0.08em; color: var(--c-ink-soft);
}
.m3-title { margin: 0; font-family: var(--font-display); font-weight: 800; font-size: clamp(1.05rem, 2.2dvh + 0.4rem, 1.55rem); color: var(--c-text-title); }
.m3-prompt { margin: 0; font-family: var(--font-display); font-weight: 700; font-size: clamp(0.78rem, 1.4dvh + 0.25rem, 1rem); color: var(--c-ink-soft); }

/* progress block */
.m3-progress { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
.m3-progress__pill {
  background: var(--c-card); border: 3px solid var(--c-c1);
  border-radius: 999px; padding: 4px 14px;
  font-family: var(--font-display); font-weight: 800; font-size: clamp(0.6rem, 1dvh + 0.2rem, 0.75rem);
  letter-spacing: 0.06em; color: var(--c-text-title); box-shadow: var(--sh-soft);
}
.m3-progress__count {
  font-family: var(--font-display); font-weight: 800; font-size: clamp(0.95rem, 1.8dvh + 0.25rem, 1.25rem);
  color: var(--c-ink-soft);
}

/* game area */
.m3-game {
  display: flex; gap: clamp(12px, 2.4dvw, 24px);
  flex-wrap: wrap; align-items: stretch; justify-content: center;
  flex: 1; min-height: 0;
}

/* market item card */
.m3-item {
  position: relative;
  flex: 1 1 240px; max-width: 340px;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  padding: clamp(22px, 4.4dvh, 34px) clamp(26px, 5dvh, 40px) clamp(18px, 3.6dvh, 28px);
  border-radius: 26px;
  background: radial-gradient(circle at 32% 24%, #fffef8, var(--c-card) 80%);
  border: 4px solid rgba(255, 253, 247, 0.95);
  box-shadow: 0 8px 20px rgba(7, 59, 76, 0.2);
}
.m3-item__tag {
  position: absolute; top: -13px; left: 50%; transform: translateX(-50%);
  background: var(--c-c4); color: var(--c-ink);
  font-family: var(--font-display); font-weight: 800; font-size: clamp(0.55rem, 1dvh + 0.2rem, 0.72rem);
  letter-spacing: 0.08em; padding: 3px 14px; border-radius: 999px;
  border: 2px solid rgba(7, 59, 76, 0.18); white-space: nowrap;
}
.m3-item__icon { font-size: clamp(44px, 9dvh, 62px); line-height: 1; filter: drop-shadow(0 4px 6px rgba(7, 59, 76, 0.25)); }
.m3-item__label { font-family: var(--font-display); font-weight: 800; font-size: clamp(1.05rem, 2.2dvh + 0.3rem, 1.5rem); color: var(--c-text-title); }
.m3-item__price {
  font-family: var(--font-display); font-weight: 800; font-size: clamp(1.35rem, 3dvh + 0.4rem, 2rem);
  color: var(--c-green-deep);
  background: var(--c-c1-soft);
  border: 3px dashed var(--c-green);
  border-radius: 14px;
  padding: 4px 20px;
}

/* pay machine */
.m3-machine {
  flex: 1 1 260px; max-width: 360px;
  display: flex; flex-direction: column; gap: clamp(6px, 1.2dvh, 10px);
  padding: clamp(10px, 1.8dvh, 16px);
  border-radius: 24px;
  background: linear-gradient(180deg, #2f7d4f, var(--c-green-deep));
  border: 4px solid #1d5636;
  box-shadow: 0 8px 18px rgba(46, 125, 79, 0.4);
}
.m3-machine__head {
  font-family: var(--font-display); font-weight: 800; font-size: clamp(1rem, 2dvh + 0.3rem, 1.3rem);
  letter-spacing: 0.05em; color: #fff;
}

/* digital display */
.m3-display {
  display: flex; align-items: baseline; justify-content: flex-end; gap: 8px;
  background: #1f2d24;
  border: 4px solid #16351f;
  border-radius: 14px;
  padding: 8px 14px;
  box-shadow: inset 0 3px 8px rgba(0, 0, 0, 0.45);
}
.m3-display__label {
  font-family: var(--font-display); font-weight: 800;
  font-size: clamp(0.6rem, 1dvh + 0.2rem, 0.75rem);
  letter-spacing: 0.14em; color: #7ddc94;
}
.m3-display__digits {
  margin-left: auto;
  font-family: 'Courier New', monospace;
  font-weight: 700;
  font-size: clamp(1.5rem, 3.4dvh + 0.4rem, 2.2rem);
  color: #b8ffd0;
  text-shadow: 0 0 8px rgba(125, 220, 148, 0.8);
  letter-spacing: 0.12em;
}
.m3-display__unit {
  font-family: var(--font-display); font-weight: 700;
  font-size: clamp(0.8rem, 1.4dvh + 0.25rem, 1rem);
  color: #7ddc94;
}

.m3-display.is-wobbling { animation: m3-wobble 460ms ease; }
@keyframes m3-wobble {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-7px) rotate(-1deg); }
  50% { transform: translateX(7px) rotate(1deg); }
  75% { transform: translateX(-5px); }
}

/* keypad */
.m3-keypad {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: clamp(5px, 1dvh, 8px);
}
.m3-key {
  display: flex; align-items: center; justify-content: center;
  min-height: clamp(38px, 6.6dvh, 52px);
  border-radius: 14px;
  font-family: var(--font-display); font-weight: 800;
  font-size: clamp(1.15rem, 2.4dvh + 0.3rem, 1.6rem);
  cursor: pointer;
  background: radial-gradient(circle at 32% 26%, #ffe9a8, #f4b942 78%);
  border: 3px solid #b26a00;
  color: #5c3a00;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.28);
  transition: transform 130ms var(--ease-bounce), filter 130ms ease;
}
.m3-key:hover { transform: translateY(-2px) scale(1.03); filter: brightness(1.05); }
.m3-key:active { transform: scale(0.94); }
.m3-key:focus-visible { outline: 3px solid var(--c-purple); outline-offset: 2px; }
.m3-key--clear, .m3-key--back {
  background: radial-gradient(circle at 32% 26%, #ffc9b8, #ef7d5a 78%);
  border-color: #a3401f;
  color: #5c1f0d;
  font-size: clamp(1rem, 2dvh + 0.25rem, 1.4rem);
}

/* pay button */
.m3-pay {
  min-height: clamp(44px, 7.6dvh, 60px);
  border-radius: 18px;
  background: linear-gradient(180deg, #ffd166, var(--c-orange));
  border: 4px solid #b26a00;
  color: #fff;
  font-family: var(--font-display); font-weight: 800;
  font-size: clamp(1.15rem, 2.6dvh + 0.35rem, 1.7rem);
  letter-spacing: 0.04em;
  cursor: pointer;
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.3);
  text-shadow: 0 2px 3px rgba(0, 0, 0, 0.25);
  transition: transform 150ms var(--ease-bounce), filter 150ms ease;
}
.m3-pay:hover { transform: translateY(-3px) scale(1.01); filter: brightness(1.06); }
.m3-pay:active { transform: scale(0.97); }
.m3-pay:focus-visible { outline: 3px solid var(--c-purple); outline-offset: 2px; }

.m3-machine__note {
  margin: 0; text-align: center;
  font-family: var(--font-display); font-weight: 600; font-size: clamp(0.68rem, 1.2dvh + 0.2rem, 0.85rem);
  color: rgba(255, 255, 255, 0.95);
}

/* celebratory paid state: stamp pulse on the whole machine */
.m3-machine.is-paid { animation: m3-paid 700ms var(--ease-bounce); }
@keyframes m3-paid {
  0%   { transform: scale(1); }
  30%  { transform: scale(1.06) rotate(-1.5deg); box-shadow: 0 0 0 10px rgba(255, 244, 179, 0.7), 0 8px 18px rgba(46, 125, 79, 0.4); }
  55%  { transform: scale(0.98) rotate(1deg); }
  75%  { transform: scale(1.02); }
  100% { transform: scale(1); }
}
.m3-machine.is-paid .m3-display__digits { color: #d4ffe2; text-shadow: 0 0 14px rgba(182, 255, 210, 1); }

/* feedback */
.m3-feedback { display: flex; align-items: center; gap: 10px; }
.m3-buddy { flex-shrink: 0; }
.m3-buddy .explorer__image--free { filter: drop-shadow(0 4px 8px rgba(7, 59, 76, 0.25)); }
.m3-bubble {
  position: relative; flex: 1;
  background: #fff; border: 3px solid rgba(7, 59, 76, 0.15);
  border-radius: 14px; padding: 8px 12px;
  font-size: clamp(0.72rem, 1.3dvh + 0.25rem, 0.92rem); font-weight: 600; color: var(--c-text-body);
  box-shadow: var(--sh-soft);
}
.m3-bubble::before {
  content: ""; position: absolute; left: -10px; top: 50%;
  transform: translateY(-50%) rotate(45deg);
  width: 14px; height: 14px; background: #fff;
  border-left: 3px solid rgba(7, 59, 76, 0.15);
  border-bottom: 3px solid rgba(7, 59, 76, 0.15);
}

/* mobile / portrait: normal flow, scrolling allowed */
@media (max-width: 767px), (max-height: 559px) {
  .m3-backdrop, .m3-veil { position: fixed; }
  .m3-game { flex-direction: column; align-items: center; }
  .m3-item, .m3-machine { max-width: none; flex-basis: 100%; }
  .m3-item__icon { font-size: 44px; }
}
`;
  document.head.appendChild(style);
}
