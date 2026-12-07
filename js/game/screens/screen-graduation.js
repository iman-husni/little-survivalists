/**
 * screen-graduation.js — Grand Scout Graduation & Official Certificate
 *
 * The grand finale: shown automatically once all four chapter badges
 * are earned (reached from the 4th chapter-complete screen), and
 * always accessible via the golden trophy button on the Adventure Map.
 *
 * Certificate card contents:
 *   - the player's avatar + name (from game state),
 *   - total stars + completion date,
 *   - the four earned chapter medals on a horizontal ribbon,
 *   - an animated "CERTIFIED LITTLE SURVIVALIST" stamp with confetti,
 *   - a "Survival Skills Mastered" 4-pill strip.
 *
 * Actions: Save / Print Certificate (window.print() with print-only
 * styling), Back to Adventure Map, Replay Adventure (with a reset
 * confirmation modal). Pure presentation — progress logic stays in
 * state.js and the shared screens.
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { getChapter } from '/js/game/core/registry.js';
import { getState, getChapterProgress, resetProgress } from '/js/game/core/state.js';
import { topbar } from '/js/game/components/topbar.js';
import { explorer } from '/js/game/components/explorer.js';
import { getCharacter } from '/js/game/components/characters.js';
import { confetti } from '/js/game/components/feedback.js';
import { SFX } from '/js/game/sfx.js';

/** Chapter medal artwork + ribbon titles (same data the shared
    chapter-complete screen uses). */
const MEDALS = [
  { id: 'chapter1', title: 'Pekan Ceria', image: '/assets/img/badges/chapter1-badge.png', skill: 'Smart Shopping & Paying' },
  { id: 'chapter2', title: 'Tapak Perkhemahan', image: '/assets/img/badges/chapter2-badge.png', skill: 'Camp Safety & First Aid' },
  { id: 'chapter3', title: 'Hutan Rimba', image: '/assets/img/badges/module-great-explorer.png', skill: 'Forest Exploration' },
  { id: 'chapter4', title: 'Dapur Rimba', image: '/assets/img/badges/module-camping-kitchen.png', skill: 'Safe Outdoor Cooking' },
];

export function renderGraduation() {
  const state = getState();
  const character = getCharacter(state.characterId);
  const playerName = character?.name ?? 'Little Scout';
  const progress = getChapterProgress('chapter1'); // structure shared by all
  const stars = state.stars;
  const allDone = MEDALS.every((m) => getState().chapters[m.id]?.completed);

  // completion date: today, formatted for the certificate
  const today = new Date().toLocaleDateString('en-MY', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

  // celebratory entry: confetti + chime (existing audio feedback)
  if (allDone) {
    confetti(90);
    SFX.playSuccess();
  }

  /* ---- certificate card ---------------------------------------------- */

  const certificate = h('div', { class: 'graduation__certificate', id: 'graduation-certificate' },
    // decorative double border, ribbon top
    h('div', { class: 'graduation__cert-inner' },

      h('p', { class: 'graduation__cert-kicker' }, 'LITTLE SURVIVALISTS · OFFICIAL CERTIFICATE'),
      h('h1', { class: 'graduation__cert-title' }, 'Grand Scout Graduation'),

      // avatar + player name
      h('div', { class: 'graduation__scout' },
        explorer(state.characterId, { size: 88, showName: false }),
        h('div', { class: 'graduation__scout-copy' },
          h('span', { class: 'graduation__cert-line' }, 'This certifies that'),
          h('strong', { class: 'graduation__scout-name' }, playerName),
          h('span', { class: 'graduation__cert-line' },
            'has completed every Little Survivalists adventure and mastered real-life safety skills!')
        )
      ),

      // stars + date
      h('div', { class: 'graduation__cert-stats' },
        h('span', { class: 'graduation__stat-pill' },
          h('span', { 'aria-hidden': 'true' }, '⭐'),
          `${stars} Stars Earned`
        ),
        h('span', { class: 'graduation__stat-pill' },
          h('span', { 'aria-hidden': 'true' }, '📅'),
          `Completed ${today}`
        )
      ),

      // the four earned chapter medals on a horizontal ribbon
      h('div', { class: 'graduation__ribbon' },
        MEDALS.map((m) => {
          const done = !!getState().chapters[m.id]?.completed;
          const ch = getChapter(m.id);
          return h('div', {
            class: `graduation__medal ${done ? '' : 'graduation__medal--locked'}`,
            title: `${m.title} — ${done ? 'earned' : 'not yet earned'}`,
          },
            h('img', {
              class: 'graduation__medal-img',
              src: m.image,
              alt: `${m.title} medal`,
              draggable: 'false',
            }),
            h('span', { class: 'graduation__medal-title' }, ch?.title ?? m.title)
          );
        })
      ),

      // survival skills mastered strip
      h('div', { class: 'graduation__skills' },
        h('p', { class: 'graduation__skills-label' }, 'Survival Skills Mastered'),
        h('div', { class: 'graduation__skill-pills' },
          MEDALS.map((m) => h('span', { class: 'graduation__skill-pill' },
            h('span', { 'aria-hidden': 'true' }, '✅'),
            m.skill))
        )
      ),

      // animated official stamp (bottom-right)
      h('div', { class: 'graduation__stamp', 'aria-hidden': 'true' },
        h('span', { class: 'graduation__stamp-ring' }),
        h('span', { class: 'graduation__stamp-text' },
          h('strong', {}, 'CERTIFIED'), 'LITTLE', 'SURVIVALIST')
      )
    )
  );

  /* ---- reset confirmation modal --------------------------------------- */

  let confirmModal = null;
  function askReset() {
    if (confirmModal) return;
    confirmModal = h('div', {
      class: 'graduation__confirm',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': 'Confirm replay',
      onclick: (e) => { if (e.target === confirmModal) closeConfirm(); },
    },
      h('div', { class: 'graduation__confirm-card' },
        h('h2', { class: 'graduation__confirm-title' }, 'Restart the whole adventure?'),
        h('p', { class: 'graduation__confirm-text' },
          'This resets your stars and medals back to 0 so you can play everything again from the start.'),
        h('div', { class: 'graduation__confirm-actions' },
          h('button', {
            class: 'btn btn--secondary',
            onclick: () => closeConfirm(),
          }, 'Keep my medals'),
          h('button', {
            class: 'btn btn--primary',
            onclick: () => {
              resetProgress();
              toast('Fresh adventure started! 🌱');
              go('menu');
            },
          }, 'Yes, restart 🔄')
        )
      )
    );
    document.body.append(confirmModal);
  }
  function closeConfirm() {
    confirmModal?.remove();
    confirmModal = null;
  }

  /* ---- screen ---------------------------------------------------------- */

  return h('main', { class: 'screen screen--graduation' },
    topbar({ title: 'Grand Scout Graduation', backTo: 'chapters' }),

    h('div', { class: 'graduation__layout' },
      certificate,

      h('div', { class: 'graduation__actions' },
        h('button', {
          class: 'btn btn--primary btn--big',
          onclick: () => window.print(),
        }, '🖨️ Save / Print Certificate'),
        h('button', {
          class: 'btn btn--secondary btn--big',
          onclick: () => go('chapters'),
        }, 'Back to Adventure Map'),
        h('button', {
          class: 'btn btn--secondary',
          onclick: () => askReset(),
        }, 'Replay Adventure 🔄')
      )
    )
  );
}
