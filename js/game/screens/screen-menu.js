/**
 * screen-menu.js — 1. Main Menu
 * Logo, tagline, friendly intro, Play button, and camp scene art.
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { hasCharacter } from '/js/game/core/state.js';
import { emit, Topics } from '/js/game/core/events.js';

export function renderMenu() {
  const returning = hasCharacter();

  return h('main', { class: 'screen screen--menu screen--no-topbar' },
    h('div', { class: 'menu-panel' },
      h('div', { class: 'game-logo' },
        h('span', { class: 'game-logo__crest', role: 'img', 'aria-label': 'Little Survivalists tent logo' }, '🏕️'),
        h('h1', { class: 'game-logo__title' },
          'LITTLE ', h('span', { class: 'accent' }, 'SURVIVALISTS')
        ),
        h('p', { class: 'game-logo__tagline' }, 'Learn. Play. Survive!')
      ),

      h('p', { class: 'menu-intro' },
        returning
          ? 'Welcome back! Ready for more fun?'
          : 'Let\'s learn and play!'
      ),

      h('div', { class: 'menu-actions' },
        h('button', {
          class: 'btn btn--primary btn--big',
          onclick: () => {
            emit(Topics.AppStarted);
            go(returning ? 'chapters' : 'character');
          },
        }, '🚀 ' + (returning ? 'Let\'s play!' : 'Play!')),

        returning
          ? h('button', {
              class: 'btn btn--secondary btn--small',
              onclick: () => go('character'),
            }, 'Change explorer')
          : null
      ),

      h('p', { class: 'menu-footnote' },
        'Play with a grown-up nearby 💛'
      )
    ),

    h('div', { class: 'menu-art' },
      h('img', {
        src: '/assets/img/scout-camp-day.jpg',
        alt: 'Tropical scout camp day scene with tents, campfire, and forest trail',
      })
    )
  );
}