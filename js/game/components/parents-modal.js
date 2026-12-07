/**
 * parents-modal.js — "Parents" Insights & Controls modal.
 *
 * Opened from the shared topbar's Parents pill. Purely presentational:
 * reads game state (never mutates it) except for the two-step Reset
 * All Progress, which delegates to the existing resetProgress() action.
 *
 * Self-contained: builds its own DOM layer, removes every listener it
 * adds on close (Escape key + backdrop click), so no duplicate
 * listeners or console errors can occur.
 */

import { h } from '/js/game/core/dom.js';
import { getState, getChapterProgress, resetProgress } from '/js/game/core/state.js';
import { getCharacter } from '/js/game/components/characters.js';
import { toast } from '/js/game/components/feedback.js';
import { go } from '/js/game/core/router.js';

/** Real-world life-skill track per chapter, shown as progress bars. */
const SKILL_TRACKS = [
  { chapterId: 'chapter1', label: 'Smart Spending & Public Safety', icon: '🛒' },
  { chapterId: 'chapter2', label: 'First Aid & Campfire Safety', icon: '⛺' },
  { chapterId: 'chapter3', label: 'Wilderness Navigation & Hazards', icon: '🌿' },
  { chapterId: 'chapter4', label: 'Safe Outdoor Cooking & Hygiene', icon: '🍲' },
];

/** Progress (0–100) of one chapter, from its completed missions. */
function chapterProgress(chapterId) {
  const p = getChapterProgress(chapterId);
  if (!p?.missions?.length) return 0;
  const done = p.missions.filter(Boolean).length;
  return Math.round((done / p.missions.length) * 100);
}

let openLayer = null;
let escHandler = null;

/** Close the modal, cleaning up all listeners it added. */
function close() {
  if (escHandler) {
    document.removeEventListener('keydown', escHandler);
    escHandler = null;
  }
  openLayer?.remove();
  openLayer = null;
}

/** Two-step reset confirmation: swaps the footer into "are you sure?" state. */
function confirmReset(layer) {
  const footer = layer.querySelector('.parents-modal__footer');
  if (!footer) return;
  footer.replaceChildren(
    h('p', { class: 'parents-modal__warn' },
      'Are you sure? This resets all stars and badges to 0.'),
    h('div', { class: 'parents-modal__confirm-row' },
      h('button', {
        class: 'btn btn--secondary',
        type: 'button',
        onclick: () => close(),
      }, 'Cancel'),
      h('button', {
        class: 'btn btn--primary',
        type: 'button',
        onclick: () => {
          resetProgress();
          close();
          toast('All progress reset. Fresh adventure! 🌱');
          go('menu');
        },
      }, 'Yes, Reset')
    )
  );
}

/**
 * Open the Parents Insights & Controls modal.
 * Safe to call repeatedly — any previously open instance is closed first.
 */
export function openParentsModal() {
  close(); // never two instances at once

  const state = getState();
  const character = getCharacter(state.characterId);
  const badges = state.badges?.length ?? 0;

  openLayer = h('div', {
    class: 'parents-modal',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': 'Parents insights and controls',
    onclick: (e) => { if (e.target === openLayer) close(); },
  },
    h('div', { class: 'parents-modal__card' },
      h('header', { class: 'parents-modal__head' },
        h('h2', { class: 'parents-modal__title' }, '🛡️ Parents'),
        h('button', {
          class: 'parents-modal__close',
          type: 'button',
          'aria-label': 'Close parents panel',
          onclick: () => close(),
        }, '✕')
      ),

      h('div', { class: 'parents-modal__body' },
        // 1. player summary
        h('section', { class: 'parents-modal__section' },
          h('h3', { class: 'parents-modal__section-title' }, 'Player Summary'),
          h('div', { class: 'parents-modal__summary' },
            h('span', { class: 'parents-modal__summary-item' },
              h('span', { 'aria-hidden': 'true' }, character?.art ?? '🧒'),
              character?.name ?? 'Little Scout'),
            h('span', { class: 'parents-modal__summary-item' },
              h('span', { 'aria-hidden': 'true' }, '⭐'),
              `${state.stars} Stars`),
            h('span', { class: 'parents-modal__summary-item' },
              h('span', { 'aria-hidden': 'true' }, '🏅'),
              `${badges} / 4 Badges`)
          )
        ),

        // 2. life-skill progress bars (real state-derived values)
        h('section', { class: 'parents-modal__section' },
          h('h3', { class: 'parents-modal__section-title' }, 'Real-World Life Skills'),
          ...SKILL_TRACKS.map((track) => {
            const pct = chapterProgress(track.chapterId);
            return h('div', { class: 'parents-modal__skill' },
              h('span', { class: 'parents-modal__skill-label' },
                h('span', { 'aria-hidden': 'true' }, track.icon),
                track.label),
              h('div', { class: 'parents-modal__skill-track' },
                h('div', {
                  class: 'parents-modal__skill-fill',
                  style: { width: `${pct}%` },
                })),
              h('span', { class: 'parents-modal__skill-pct' }, `${pct}%`)
            );
          })
        )
      ),

      // 3. two-step reset
      h('footer', { class: 'parents-modal__footer' },
        h('button', {
          class: 'btn btn--primary parents-modal__reset',
          type: 'button',
          onclick: () => confirmReset(openLayer),
        }, 'Reset All Progress')
      )
    )
  );

  document.body.append(openLayer);

  // Escape closes — the one listener this module adds, removed on close
  escHandler = (e) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', escHandler);
}
