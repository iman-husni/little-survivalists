/**
 * screen-chapters.js — 3. Adventure Selection (world map)
 *
 * The approved master world map IS the selection interface: each of
 * the four locations is a soft landmark marker over its spot on the
 * illustration. Tapping an unlocked location goes straight to that
 * chapter's introduction. Unlock order and progression logic are
 * unchanged (state.js).
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { getState } from '/js/game/core/state.js';
import { allChapters } from '/js/game/core/registry.js';
import { topbar } from '/js/game/components/topbar.js';
import { toast } from '/js/game/components/feedback.js';
import { MAP_POINTS } from '/js/game/components/map-routes.js';

export function renderChapters() {
  const progress = getState().chapters;
  const chapters = allChapters();

  // the next playable destination (first unlocked, not completed)
  const nextPlay = chapters.find(
    (ch) => progress[ch.id]?.unlocked && !progress[ch.id]?.completed
  )?.id ?? null;

  return h('main', { class: 'screen screen--chapters' },
    topbar({ title: 'Adventure Map', backTo: 'menu' }),

    h('h1', { class: 'map-select__heading' }, 'Where shall we go?'),

    h('div', { class: 'world-map map-select' },
      h('div', {
        class: 'map-frame',
        style: { backgroundImage: 'url("/assets/img/master-world-map.jpg")' },
        role: 'img',
        'aria-label': 'Adventure map with Pekan Ceria, Tapak Perkhemahan, Hutan Rimba and Dapur Rimba',
      },
        chapters.map((ch) => {
          const spot = MAP_POINTS[ch.id] ?? { x: 390, y: 218 };
          const p = progress[ch.id];
          const unlocked = p?.unlocked ?? false;
          const done = p?.completed ?? false;
          const isNext = ch.id === nextPlay;

          return h('button', {
            class: [
              'map-spot',
              isNext ? 'map-spot--next' : '',
              done ? 'map-spot--done' : '',
              unlocked ? '' : 'map-spot--locked',
            ].filter(Boolean).join(' '),
            style: {
              left: (spot.x / 779) * 100 + '%',
              top: (spot.y / 435) * 100 + '%',
            },
            'aria-label': `${ch.title}: ${done ? 'completed' : unlocked ? 'let\'s go' : 'locked'}`,
            onclick: () => {
              if (!unlocked) {
                toast('Finish the last adventure first! 🔒');
                return;
              }
              go('chapter-intro', { chapterId: ch.id });
            },
          },
            // soft rounded landmark: big circular icon bubble
            h('span', { class: 'map-spot__bubble', 'aria-hidden': 'true' },
              h('span', { class: 'map-spot__label' }, ch.icon)
            ),
            // crisp friendly name tag, shown on hover/focus only
            h('span', { class: 'map-spot__name' }, ch.title),
            done
              ? h('span', { class: 'map-spot__medal', title: 'Adventure complete!' }, '🏅')
              : null,
            unlocked
              ? null
              : h('span', { class: 'map-spot__lock', title: 'Locked' }, '🔒')
          );
        })
      )
    )
  );
}
