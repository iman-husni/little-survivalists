/**
 * screen-character.js — 2. Character Selection
 *
 * Card-free layout: Pengakap and Pandu Puteri stand as large,
 * standalone transparent illustrations against the game background.
 * Tapping a character picks them (gentle bounce + glow); the choice
 * persists in state and is reused everywhere.
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { selectCharacter, getState } from '/js/game/core/state.js';
import { CHARACTERS } from '/js/game/components/characters.js';
import { explorer } from '/js/game/components/explorer.js';
import { topbar } from '/js/game/components/topbar.js';
import { toast } from '/js/game/components/feedback.js';

export function renderCharacter({ reason } = {}) {
  const currentId = getState().characterId;

  return h('main', { class: 'screen screen--character' },
    topbar({
      title: 'Choose Your Explorer',
      backTo: 'menu',
      showCharacter: false,
    }),

    h('h1', {}, 'Who\'s going with you?'),

    h('div', { class: 'character-stage', role: 'group', 'aria-label': 'Choose your explorer' },
      CHARACTERS.map((c) =>
        h('button', {
          class: `character-pick ${currentId === c.id ? 'is-selected' : ''}`.trim(),
          'aria-pressed': String(currentId === c.id),
          'aria-label': `Choose ${c.name}`,
          onclick: () => pick(c.id),
        },
          h('span', { class: 'character-pick__aura', 'aria-hidden': 'true' }),
          explorer(c.id, { size: 300, showName: false, frameless: true }),
          h('span', { class: 'character-pick__name' }, c.name)
        )
      )
    )
  );

  function pick(id) {
    const changed = currentId !== id;
    selectCharacter(id);
    if (changed) toast(`Let\'s go, ${CHARACTERS.find((c) => c.id === id).name}!`);
    // brief pause so the selection bounce is visible before travelling
    setTimeout(() => go('map-intro'), 700);
  }
}
