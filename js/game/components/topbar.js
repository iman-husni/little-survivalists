/**
 * topbar.js — shared in-game top bar: back button, title, star count.
 * Used by every screen except the main menu.
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { totalStars } from '/js/game/core/state.js';
import { getCharacter } from '/js/game/components/characters.js';
import { openParentsModal } from '/js/game/components/parents-modal.js';
import { SFX } from '/js/game/sfx.js';

/**
 * @param {Object} opts
 * @param {string} opts.title
 * @param {string|null} [opts.backTo] route id for the back button
 * @param {Object} [opts.backParams] route params forwarded with the back navigation
 * @param {boolean} [opts.showCharacter] show mini avatar chip
 * @param {string} [opts.className] optional extra class(es) for the topbar
 */
export function topbar({
  title,
  backTo = null,
  backParams = null,
  showCharacter = true,
  className = '',
}) {
  const state = (window.__lsGetState?.()) ?? null;
  const character = showCharacter && state ? getCharacter(state.characterId) : null;
  const barClass = ['topbar', className].filter(Boolean).join(' ');

  return h('header', { class: barClass },
    backTo
      ? h('button', {
          class: 'btn btn--secondary btn--icon',
          title: 'Go back',
          'aria-label': 'Go back',
          onclick: () => go(backTo, backParams ?? {}),
        }, '←')
      : null,
    h('span', { class: 'topbar__title' }, title),
    h('span', { class: 'topbar__spacer' }),
    h('div', { class: 'topbar__chips' },
      character
        ? h('span', { class: 'chip', title: `Playing as ${character.name}` },
            h('span', { 'aria-hidden': 'true' }, character.art),
            h('span', { class: 'sr-only' }, `Playing as ${character.name}`)
          )
        : null,
      h('span', { class: 'chip chip--star', title: 'Stars earned' },
        h('span', { 'aria-hidden': 'true' }, '⭐'),
        h('span', { class: 'chip--star__value' }, String(totalStars())),
        h('span', { class: 'sr-only' }, 'stars earned')
      ),
      // mute toggle for the synthesized game sounds
      h('button', {
        class: 'btn btn--icon topbar__mute',
        type: 'button',
        title: SFX.isMuted() ? 'Unmute sounds' : 'Mute sounds',
        'aria-label': 'Toggle sound',
        'aria-pressed': String(SFX.isMuted()),
        onclick: (e) => {
          const nowMuted = SFX.toggleMute();
          e.currentTarget.replaceChildren(nowMuted ? '🔇' : '🔊');
          e.currentTarget.title = nowMuted ? 'Unmute sounds' : 'Mute sounds';
          if (!nowMuted) SFX.playPop();
        },
      }, SFX.isMuted() ? '🔇' : '🔊'),
      // Parents insights & controls (only once a character exists)
      state?.characterId
        ? h('button', {
            class: 'btn btn--secondary topbar__parents',
            type: 'button',
            title: 'Parents insights & controls',
            'aria-label': 'Open parents insights and controls',
            onclick: () => openParentsModal(),
          }, '🛡️ Parents')
        : null
    )
  );
}