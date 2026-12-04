/**
 * feedback.js — toast messages and a confetti burst.
 * Purely presentational helpers usable from any screen.
 */

import { h, clear } from '/js/game/core/dom.js';

let toastEl = null;
let toastTimer = null;

/** Show a short toast message at the bottom of the screen. */
export function toast(message, duration = 2200) {
  if (!toastEl) {
    toastEl = h('div', { class: 'toast', role: 'status' });
    document.body.append(toastEl);
  }
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), duration);
}

const CONFETTI_COLORS = ['#ff9800', '#4caf50', '#26c6da', '#ffd166', '#8e6ff7', '#ef5350'];

/** Burst confetti across the viewport for a celebration. */
export function confetti(pieceCount = 60) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  const layer = h('div', { class: 'confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < pieceCount; i++) {
    const left = Math.random() * 100;
    const delay = Math.random() * 0.6;
    const duration = 1.6 + Math.random() * 1.4;
    layer.append(
      h('i', {
        style: {
          left: `${left}vw`,
          background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          animationDuration: `${duration}s`,
          animationDelay: `${delay}s`,
        },
      })
    );
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), (pieceCount ? 3200 : 0));
  return layer;
}

/** Remove any live toast/confetti (used on route change cleanup). */
export function clearFeedback() {
  toastEl?.classList.remove('is-visible');
  document.querySelectorAll('.confetti').forEach((el) => el.remove());
  return null;
}

export { clear as _clear }; // re-export for symmetry with dom.js
