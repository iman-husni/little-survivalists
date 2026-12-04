/**
 * explorer.js — renders the currently selected playable character.
 * Uses the official character artwork from the Master Plan design
 * sheet (cropped per character). Guarantees the same look wherever
 * the player appears in the game.
 */

import { h } from '/js/game/core/dom.js';
import { getCharacter } from './characters.js';

/**
 * @param {string} characterId
 * @param {Object} [opts]
 * @param {number} [opts.size] art box size in px
 * @param {boolean} [opts.showName] render name label under the art
 * @param {boolean} [opts.frameless] standalone art: no box, border or
 *        background — the transparent illustration itself (used for
 *        the card-free character selection and map storytelling)
 */
export function explorer(characterId, { size = 150, showName = true, frameless = false } = {}) {
  const c = getCharacter(characterId);
  if (!c) return h('span', { class: 'sr-only' }, 'No character selected');

  const art = h('img', {
    class: `explorer__image ${frameless ? 'explorer__image--free' : ''}`.trim(),
    src: c.image,
    alt: '',
    draggable: 'false',
  });

  const artBox = frameless
    ? art
    : h('span', {
        class: 'explorer__art',
        style: {
          '--explorer-size': `${size}px`,
          '--explorer-border': c.borderColor,
          '--explorer-bg': c.bgColor,
        },
        role: 'img',
        'aria-label': `${c.name}, the explorer`,
      }, art);

  return h('span', { class: 'explorer' },
    artBox,
    showName ? h('span', { class: 'explorer__name' }, c.name) : null
  );
}
