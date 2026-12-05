/**
 * mission-2.js — Pekan Ceria · Mission 2: "Needs or Wants?"
 *
 * Gameplay (swipe card mechanic, from the approved design reference):
 *   - A shuffled round of 4 items (2 needs + 2 wants from an 8+ pool)
 *     is drawn each render, avoiding the exact previous round.
 *   - ONE spotlight card at a time ("SORT THIS ITEM"). The child can
 *     SWIPE/DRAG the card LEFT (WANT, amber) or RIGHT (NEED, green)
 *     with pointer events, or tap the WANT/NEED buttons below.
 *   - While dragging, the card tilts toward the chosen side and a
 *     floating "WANT!" / "NEED!" stamp badge appears on it; side
 *     arrows glow as direction indicators.
 *   - Short swipes spring back to center with no penalty.
 *   - Correct sort: the card flies off in that direction, the item's
 *     short reason shows in the character bubble, progress advances.
 *   - Wrong sort: the card springs back with a gentle wobble and
 *     encouraging retry guidance — progress unchanged.
 *   - All 4 sorted -> celebratory message -> onComplete().
 *
 * Layout: one screen, no vertical scrolling on desktop/landscape —
 * the mission root is a 100dvh flex column; behind it the Pekan Ceria
 * environment renders as a full-bleed blurred backdrop with a warm
 * cream overlay.
 *
 * Styles are injected at runtime, namespaced under .m2-, so the
 * mission stays fully inside its chapter folder.
 */

import { h } from '/js/game/core/dom.js';
import { getState } from '/js/game/core/state.js';
import { explorer } from '/js/game/components/explorer.js';

/* ------------------------------------------------------------------ */
/* Item pool                                                           */
/* ------------------------------------------------------------------ */

const POOL = {
  need: [
    { id: 'water', label: 'Water bottle', icon: '💧', why: 'Water keeps us healthy and strong on a hot day!' },
    { id: 'rice', label: 'Rice', icon: '🍚', why: 'Food gives us energy to play all day!' },
    { id: 'fruit', label: 'Fruit', icon: '🍎', why: 'Fruit keeps our bodies strong and healthy!' },
    { id: 'raincoat', label: 'Raincoat', icon: '🧥', why: 'A raincoat keeps us dry and safe in the rain!' },
  ],
  want: [
    { id: 'toy', label: 'Toy car', icon: '🚗', why: 'Toys are fun, but we can play without them!' },
    { id: 'chocolate', label: 'Chocolate', icon: '🍫', why: 'Chocolate is yummy, but it is a treat, not a need!' },
    { id: 'balloon', label: 'Balloon', icon: '🎈', why: 'A balloon is fun, but we do not need it to stay safe!' },
    { id: 'stickers', label: 'Stickers', icon: '✨', why: 'Stickers are pretty, but they are just for fun!' },
  ],
};

/** Remembers the previous round's signature to avoid exact repeats. */
let lastRoundSig = null;

/** Pick 2 needs + 2 wants, shuffled; avoid repeating the prior round. */
function pickRound() {
  for (let attempt = 0; attempt < 8; attempt++) {
    const needs = shuffle([...POOL.need]).slice(0, 2);
    const wants = shuffle([...POOL.want]).slice(0, 2);
    const round = shuffle([...needs, ...wants]);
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
  let busy = false; // true while a fly-off/spring-back plays

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- header ------------------------------------------------------- */

  const counter = h('span', { class: 'm2-progress__count' }, `1 of ${round.length}`);

  /* --- swipe card ---------------------------------------------------- */

  const itemIcon = h('span', { class: 'm2-item__icon' }, round[0].icon);
  const itemLabel = h('span', { class: 'm2-item__label' }, round[0].label);

  // floating directional stamp badge (hidden until dragged)
  const stamp = h('span', { class: 'm2-item__stamp', 'aria-hidden': 'true' }, '');

  const card = h('div', {
    class: 'm2-item',
    role: 'img',
    'aria-label': round[0].label,
  },
    h('span', { class: 'm2-item__tag' }, 'SORT THIS ITEM'),
    stamp,
    itemIcon,
    itemLabel,
  );

  /* --- direction indicators ------------------------------------------- */

  const leftArrow = h('span', { class: 'm2-arrow m2-arrow--left', 'aria-hidden': 'true' }, '⬅️ WANT');
  const rightArrow = h('span', { class: 'm2-arrow m2-arrow--right', 'aria-hidden': 'true' }, 'NEED ➡️');

  const stage = h('div', { class: 'm2-stage' },
    leftArrow,
    h('div', { class: 'm2-stage__card-slot' }, card),
    rightArrow,
  );

  /* --- tap fallback buttons -------------------------------------------- */

  const wantBtn = choicePanel('want', 'WANT', 'Fun extras, not essential right now', '⭐', 'left');
  const needBtn = choicePanel('need', 'NEED', 'Things we need to stay healthy & safe', '🛡️', 'right');

  function choicePanel(kind, title, subtitle, badge, side) {
    return h('button', {
      class: `m2-choice m2-choice--${kind} m2-choice--${side}`,
      type: 'button',
      'aria-label': title,
      onclick: () => busy || sort(kind),
    },
      h('span', { class: 'm2-choice__badge', 'aria-hidden': 'true' }, badge),
      h('span', { class: 'm2-choice__title' }, title),
      h('span', { class: 'm2-choice__sub' }, subtitle),
    );
  }

  /* --- feedback bubble ------------------------------------------------- */

  const feedbackText = h('span', {}, 'Is this a NEED or a WANT for your trip?');

  /* --- swipe handling (pointer events, touch + mouse) ------------------ */

  const SWIPE_THRESHOLD = 90; // px of horizontal drag before release commits
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let curX = 0;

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
    // clamp so the card cannot be dragged off vertically or too far
    const clampedDx = Math.max(-200, Math.min(200, dx));
    const tilt = Math.max(-10, Math.min(10, dx / 14));

    card.style.transition = 'none';
    card.style.transform = `translate(${clampedDx}px, ${Math.max(-40, Math.min(40, dy / 3))}px) rotate(${tilt}deg)`;

    // directional feedback: tilt glow + stamp badge
    const dir = dx < 0 ? 'want' : dx > 0 ? 'need' : null;
    card.classList.toggle('leans-want', dx < -18);
    card.classList.toggle('leans-need', dx > 18);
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

    const dx = curX - startX;
    card.style.transition = '';
    card.style.transform = '';

    // below threshold: spring back to center, no penalty
    if (Math.abs(dx) < SWIPE_THRESHOLD) {
      springBack();
      return;
    }
    sort(dx < 0 ? 'want' : 'need');
  }

  card.addEventListener('pointerup', endDrag);
  card.addEventListener('pointercancel', endDrag);

  /** Spring the card back to center (also used after wrong answers). */
  function springBack(withWobble = false) {
    stamp.classList.remove('is-visible');
    leftArrow.classList.remove('is-active');
    rightArrow.classList.remove('is-active');
    card.classList.remove('leans-want', 'leans-need');
    card.classList.add('is-springing');
    if (withWobble) card.classList.add('is-wobbling');
    setTimeout(() => card.classList.remove('is-springing', 'is-wobbling'), 480);
  }

  /* --- sorting logic ---------------------------------------------------- */

  function sort(kind) {
    if (finished || busy) return;
    const item = round[index];
    if (!item) return;

    const itemKind = item.id && POOL.need.some((n) => n.id === item.id) ? 'need' : 'want';

    if (kind !== itemKind) {
      // wrong sort: spring back + gentle wobble + retry guidance
      say('Take another look! Would this help you stay healthy or safe on your trip?');
      springBack(true);
      return;
    }

    // correct: fly the card off in the swipe direction
    busy = true;
    say(item.why);
    flyOff(kind);
  }

  /** Fly the card off-screen in the sorted direction, then advance. */
  function flyOff(kind) {
    const dir = kind === 'want' ? -1 : 1;
    if (reduceMotion) {
      afterAdvance();
      return;
    }
    card.style.transition = 'transform 420ms ease-in, opacity 420ms ease-in';
    card.style.transform = `translate(${dir * 110}vw, -6dvh) rotate(${dir * 24}deg)`;
    card.style.opacity = '0';
    setTimeout(afterAdvance, 430);
  }

  function afterAdvance() {
    busy = false;
    index += 1;

    if (index >= round.length) {
      finished = true;
      say('All sorted! Great job! 🌟');
      setTimeout(() => onComplete && onComplete(), 1100);
      return;
    }

    // reset the card for the next item
    const next = round[index];
    itemIcon.textContent = next.icon;
    itemLabel.textContent = next.label;
    card.setAttribute('aria-label', next.label);
    card.style.transition = '';
    card.style.transform = '';
    card.style.opacity = '';
    stamp.classList.remove('is-visible');
    card.classList.remove('leans-want', 'leans-need');
    // re-pop so the new card feels fresh
    card.classList.remove('is-entering');
    void card.offsetWidth;
    card.classList.add('is-entering');

    counter.textContent = `${index + 1} of ${round.length}`;
    say('Is this a NEED or a WANT for your trip?');
  }

  function say(text) {
    feedbackText.textContent = text;
  }

  /* --- screen -------------------------------------------------------------- */

  return h('div', { class: 'm2' },
    // blurred Pekan Ceria backdrop + warm readable overlay
    h('div', { class: 'm2-backdrop', 'aria-hidden': 'true' }),
    h('div', { class: 'm2-veil', 'aria-hidden': 'true' }),

    h('div', { class: 'm2-content' },
      // header: brand tag + title/prompt | sorting progress
      h('div', { class: 'm2-banner' },
        h('div', { class: 'm2-banner__left' },
          h('span', { class: 'm2-tag' }, '🏕️ LITTLE SURVIVALISTS'),
          h('p', { class: 'm2-title' }, 'Needs or Wants?'),
          h('p', { class: 'm2-prompt' }, 'Is this a NEED or a WANT for your trip?'),
        ),
        h('div', { class: 'm2-progress', role: 'status' },
          h('span', { class: 'm2-progress__head' }, 'SORTING PROGRESS'),
          counter,
        ),
      ),
      // scene caption over the market backdrop
      h('div', { class: 'm2-caption' },
        h('span', { class: 'm2-badge' }, '🏪 Pekan Ceria — Neighbourhood market'),
        h('span', { class: 'm2-hint' }, ' Swipe the card, or tap a button!'),
      ),
      // swipe stage with direction indicators
      stage,
      // tap fallback buttons
      h('div', { class: 'm2-choices' },
        wantBtn,
        needBtn,
      ),
      // bottom character feedback bubble
      h('div', { class: 'm2-feedback' },
        h('div', { class: 'm2-buddy', style: { '--explorer-size': '56px' } },
          explorer(getState().characterId, { showName: false, frameless: true })
        ),
        h('div', { class: 'm2-bubble', role: 'status' }, feedbackText),
      ),
    ),
  );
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
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 320px;
}

/* one-screen, no vertical scroll on desktop/landscape */
@media (min-width: 768px) and (min-height: 560px) {
  .m2 {
    height: 100dvh;
    box-sizing: border-box;
    overflow: hidden;
  }
}

/* full-bleed blurred Pekan Ceria backdrop */
.m2-backdrop {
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
.m2-veil {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg,
    rgba(255, 248, 227, 0.82) 0%,
    rgba(255, 244, 213, 0.78) 55%,
    rgba(255, 248, 227, 0.86) 100%);
  z-index: -1;
}

.m2-content {
  display: flex;
  flex-direction: column;
  gap: clamp(8px, 1.6dvh, 14px);
  flex: 1;
  min-height: 0;
  padding: clamp(4px, 1dvh, 10px);
}

/* header banner */
.m2-banner { display: flex; gap: clamp(10px, 2dvw, 18px); align-items: flex-start; flex-wrap: wrap; }
.m2-banner__left { flex: 1 1 260px; min-width: 220px; display: flex; flex-direction: column; gap: 4px; }
.m2-tag {
  display: inline-flex; align-self: flex-start; align-items: center; gap: 6px;
  padding: 3px 12px; border-radius: 999px;
  background: var(--c-card); border: 2px solid rgba(7, 59, 76, 0.18);
  font-family: var(--font-display); font-weight: 800; font-size: clamp(0.62rem, 1.1dvh + 0.3rem, 0.78rem);
  letter-spacing: 0.08em; color: var(--c-ink-soft);
}
.m2-title { margin: 0; font-family: var(--font-display); font-weight: 800; font-size: clamp(1.05rem, 2.2dvh + 0.4rem, 1.55rem); color: var(--c-text-title); }
.m2-prompt { margin: 0; font-family: var(--font-display); font-weight: 700; font-size: clamp(0.78rem, 1.4dvh + 0.25rem, 1rem); color: var(--c-ink-soft); }

/* sorting progress */
.m2-progress {
  display: flex; flex-direction: column; align-items: flex-end; gap: 2px;
  padding: 6px 14px; border-radius: 14px;
  background: var(--c-card); border: 3px solid rgba(7, 59, 76, 0.16);
  box-shadow: var(--sh-soft);
}
.m2-progress__head {
  font-family: var(--font-display); font-weight: 800; font-size: clamp(0.6rem, 1dvh + 0.2rem, 0.75rem);
  letter-spacing: 0.1em; color: var(--c-ink-soft);
}
.m2-progress__count { font-family: var(--font-display); font-weight: 800; font-size: clamp(1rem, 2dvh + 0.3rem, 1.35rem); color: var(--c-text-title); }

/* scene caption */
.m2-caption { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.m2-badge {
  background: var(--c-card); border: 3px solid var(--c-c1);
  border-radius: 999px; padding: 4px 14px;
  font-family: var(--font-display); font-weight: 700; font-size: clamp(0.7rem, 1.2dvh + 0.25rem, 0.9rem);
  color: var(--c-text-title); box-shadow: var(--sh-soft);
}
.m2-hint { font-style: italic; color: var(--c-ink-soft); font-size: clamp(0.7rem, 1.2dvh + 0.25rem, 0.9rem); font-weight: 600; }

/* swipe stage: card + direction indicators */
.m2-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(8px, 2dvw, 22px);
  flex: 1;
  min-height: 0;
}
.m2-stage__card-slot { position: relative; flex: 0 0 auto; }

/* direction indicator arrows */
.m2-arrow {
  display: flex; align-items: center; justify-content: center;
  padding: 8px 10px;
  border-radius: 14px;
  background: var(--c-card);
  border: 3px solid rgba(7, 59, 76, 0.2);
  font-family: var(--font-display); font-weight: 800;
  font-size: clamp(0.62rem, 1.1dvh + 0.25rem, 0.8rem);
  color: var(--c-ink-soft);
  opacity: 0.7;
  transition: opacity 150ms ease, transform 150ms var(--ease-bounce), box-shadow 150ms ease, border-color 150ms ease;
  user-select: none;
}
.m2-arrow--left { flex-direction: column; gap: 2px; }
.m2-arrow--right { flex-direction: column; gap: 2px; }

.m2-arrow.is-active { opacity: 1; transform: scale(1.08); }
.m2-arrow--left.is-active {
  border-color: var(--c-orange);
  box-shadow: 0 0 14px 4px rgba(244, 185, 66, 0.6);
  color: var(--c-orange-deep);
}
.m2-arrow--right.is-active {
  border-color: var(--c-green);
  box-shadow: 0 0 14px 4px rgba(76, 175, 80, 0.6);
  color: var(--c-green-deep);
}

/* the swipeable item card */
.m2-item {
  position: relative;
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  padding: clamp(18px, 3.6dvh, 30px) clamp(28px, 5dvh, 46px) clamp(14px, 2.8dvh, 24px);
  border-radius: 26px;
  background: radial-gradient(circle at 32% 24%, #fffef8, var(--c-card) 80%);
  border: 4px solid rgba(255, 253, 247, 0.95);
  box-shadow: 0 8px 20px rgba(7, 59, 76, 0.2);
  cursor: grab;
  touch-action: none;          /* pointer swipes: touch + mouse */
  user-select: none;
  transition: transform 260ms var(--ease-bounce), opacity 200ms ease, box-shadow 150ms ease;
  will-change: transform;
}
.m2-item.is-dragging { cursor: grabbing; box-shadow: 0 14px 30px rgba(7, 59, 76, 0.3); }
.m2-item.is-springing { transition: transform 300ms var(--ease-bounce); }
.m2-item__tag {
  position: absolute; top: -13px; left: 50%; transform: translateX(-50%);
  background: var(--c-c4); color: var(--c-ink);
  font-family: var(--font-display); font-weight: 800; font-size: clamp(0.55rem, 1dvh + 0.2rem, 0.72rem);
  letter-spacing: 0.08em; padding: 3px 14px; border-radius: 999px;
  border: 2px solid rgba(7, 59, 76, 0.18); white-space: nowrap;
}
.m2-item__icon { font-size: clamp(44px, 9dvh, 64px); line-height: 1; filter: drop-shadow(0 4px 6px rgba(7, 59, 76, 0.25)); pointer-events: none; }
.m2-item__label { font-family: var(--font-display); font-weight: 800; font-size: clamp(1rem, 2dvh + 0.3rem, 1.35rem); color: var(--c-text-title); pointer-events: none; }

/* directional glow on the card while dragging */
.m2-item.leans-want { border-color: var(--c-orange); box-shadow: 0 0 0 5px rgba(244, 185, 66, 0.45), 0 14px 30px rgba(7, 59, 76, 0.3); }
.m2-item.leans-need { border-color: var(--c-green); box-shadow: 0 0 0 5px rgba(76, 175, 80, 0.45), 0 14px 30px rgba(7, 59, 76, 0.3); }

/* floating WANT!/NEED! stamp badge on the card */
.m2-item__stamp {
  position: absolute; top: 6px;
  padding: 3px 10px;
  border-radius: 10px;
  font-family: var(--font-display); font-weight: 800;
  font-size: clamp(0.72rem, 1.4dvh + 0.2rem, 0.95rem);
  letter-spacing: 0.08em;
  border: 3px double;
  transform: rotate(-8deg);
  opacity: 0;
  transition: opacity 120ms ease, transform 120ms var(--ease-bounce);
  pointer-events: none;
}
.m2-item__stamp.is-visible { opacity: 1; }
.m2-item__stamp.is-want {
  left: 8px;
  color: var(--c-orange-deep); border-color: var(--c-orange);
  background: rgba(255, 253, 247, 0.95);
}
.m2-item__stamp.is-need {
  right: 8px;
  color: var(--c-green-deep); border-color: var(--c-green);
  background: rgba(255, 253, 247, 0.95);
}
.m2-item__stamp.is-visible { transform: rotate(-8deg) scale(1.15); }

/* card enter/exit animations */
.m2-item.is-entering { animation: m2-enter 340ms var(--ease-bounce); }
@keyframes m2-enter {
  from { transform: translateY(18px) scale(0.92); opacity: 0; }
  to   { transform: none; opacity: 1; }
}

/* gentle wobble on a wrong answer */
.m2-item.is-wobbling { animation: m2-wobble 460ms ease; }
@keyframes m2-wobble {
  0%, 100% { transform: translateX(0) rotate(0deg); }
  25% { transform: translateX(-9px) rotate(-3deg); }
  50% { transform: translateX(9px) rotate(3deg); }
  75% { transform: translateX(-6px) rotate(-2deg); }
}

/* tap fallback buttons */
.m2-choices { display: flex; gap: clamp(10px, 2dvw, 16px); width: 100%; max-width: 720px; margin: 0 auto; flex-wrap: wrap; justify-content: center; }

.m2-choice {
  flex: 1 1 220px;
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  padding: clamp(10px, 2dvh, 18px) 16px;
  border-radius: 22px;
  cursor: pointer;
  border: 5px solid;
  transition: transform 150ms var(--ease-bounce), box-shadow 150ms ease, filter 150ms ease;
}

.m2-choice--want {
  background: linear-gradient(180deg, #f4b942, var(--c-orange));
  border-color: #b26a00;
  color: #fff;
  box-shadow: 0 8px 18px rgba(244, 185, 66, 0.4);
}
.m2-choice--need {
  background: linear-gradient(180deg, #2f7d4f, var(--c-green-deep));
  border-color: #1d5636;
  color: #fff;
  box-shadow: 0 8px 18px rgba(46, 125, 79, 0.4);
}

.m2-choice:hover { transform: translateY(-4px) scale(1.02); filter: brightness(1.05); }
.m2-choice:active { transform: scale(0.97); }
.m2-choice:focus-visible { outline: 3px solid var(--c-purple); outline-offset: 3px; }

.m2-choice__badge { font-size: clamp(24px, 4.6dvh, 34px); line-height: 1; filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.25)); }
.m2-choice__title { font-family: var(--font-display); font-weight: 800; font-size: clamp(1.05rem, 2.2dvh + 0.3rem, 1.5rem); letter-spacing: 0.04em; }
.m2-choice__sub { font-family: var(--font-display); font-weight: 600; font-size: clamp(0.7rem, 1.2dvh + 0.25rem, 0.9rem); text-align: center; opacity: 0.95; }

/* feedback */
.m2-feedback { display: flex; align-items: center; gap: 10px; }
.m2-buddy { flex-shrink: 0; }
.m2-buddy .explorer__image--free { filter: drop-shadow(0 4px 8px rgba(7, 59, 76, 0.25)); }
.m2-bubble {
  position: relative; flex: 1;
  background: #fff; border: 3px solid rgba(7, 59, 76, 0.15);
  border-radius: 14px; padding: 8px 12px;
  font-size: clamp(0.72rem, 1.3dvh + 0.25rem, 0.92rem); font-weight: 600; color: var(--c-text-body);
  box-shadow: var(--sh-soft);
}
.m2-bubble::before {
  content: ""; position: absolute; left: -10px; top: 50%;
  transform: translateY(-50%) rotate(45deg);
  width: 14px; height: 14px; background: #fff;
  border-left: 3px solid rgba(7, 59, 76, 0.15);
  border-bottom: 3px solid rgba(7, 59, 76, 0.15);
}

/* mobile / portrait: normal flow, scrolling allowed */
@media (max-width: 767px), (max-height: 559px) {
  .m2-backdrop, .m2-veil { position: fixed; }
  .m2-stage { flex-wrap: wrap; }
  .m2-arrow { flex-direction: row; }
  .m2-choices { gap: 10px; }
  .m2-choice { flex: 1 1 140px; padding: 10px; }
  .m2-choice__badge { font-size: 22px; }
  .m2-choice__title { font-size: var(--fs-lg); }
  .m2-choice__sub { font-size: var(--fs-xs); }
}
`;
  document.head.appendChild(style);
}
