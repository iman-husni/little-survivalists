/**
 * screen-chapter-complete.js — 6. Chapter Completion
 * Celebration + achievement summary + navigation onward.
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { getChapter, allChapters } from '/js/game/core/registry.js';
import { getState, completeChapter, getChapterProgress } from '/js/game/core/state.js';
import { narrator } from '/js/game/components/narrator.js';
import { explorer } from '/js/game/components/explorer.js';
import { topbar } from '/js/game/components/topbar.js';
import { confetti, toast } from '/js/game/components/feedback.js';
import { cheerFor } from '/js/game/components/characters.js';
import { emit, Topics } from '/js/game/core/events.js';

export function renderChapterComplete({ chapterId } = {}) {
  const ch = getChapter(chapterId);
  if (!ch) {
    return h('main', { class: 'screen screen--chapters' },
      topbar({ title: 'Adventure', backTo: 'menu' }),
      h('p', {}, 'That chapter could not be found.'),
      h('button', { class: 'btn btn--primary', onclick: () => go('chapters') }, 'Back to chapters')
    );
  }

  const state = getState();
  const progress = getChapterProgress(chapterId);
  const missionsDone = progress ? progress.missions.filter(Boolean).length : 0;

  // Optional chapter-specific celebration (badge name + message);
  // chapters without one keep the generic completion copy.
  const completion = ch.completion ?? null;

  // Award chapter completion on first visit to this screen.
  completeChapter(chapterId);
  confetti(80);
  emit(Topics.ChapterCompleted, { chapterId });

  // find next chapter for the CTA
  const order = allChapters();
  const idx = order.findIndex((c) => c.id === chapterId);
  const nextChapter = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;

  return h('main', {
    class: 'screen screen--chapter-complete',
    style: { '--chapter-tint': ch.tint },
  },
    topbar({ title: `${ch.title} · Complete!`, backTo: 'chapters' }),

    h('span', {
      class: 'mascot completion-crest',
      role: 'img',
      'aria-label': completion ? completion.badgeName : 'Chapter medal',
    }, '🏅'),

    h('h1', {}, 'You did it!'),
    completion
      ? h('p', { class: 'menu-intro' }, completion.message)
      : h('p', { class: 'menu-intro' },
          `${ch.title} is complete. ${cheerFor(state.characterId)}`
        ),
    completion
      ? h('p', { class: 'completion-badge-name' },
          h('strong', {}, `🏅 ${completion.badgeName} earned!`)
        )
      : null,

    h('div', { class: 'completion-stats' },
      h('div', { class: 'stat' },
        h('span', { class: 'stat__value' }, String(missionsDone)),
        h('span', { class: 'stat__label' }, 'Missions')
      ),
      h('div', { class: 'stat' },
        h('span', { class: 'stat__value' }, String(state.stars)),
        h('span', { class: 'stat__label' }, 'Stars')
      ),
      h('div', { class: 'stat' },
        h('span', { class: 'stat__value' }, String(state.badges.length)),
        h('span', { class: 'stat__label' }, 'Medals')
      )
    ),

    h('div', { class: 'completion-badges' },
      allChapters().map((c) =>
        h('div', {
          class: `badge ${getState().chapters[c.id].completed ? '' : 'badge--locked'}`,
          title: getState().chapters[c.id].completed ? `${c.title} medal` : 'Still locked',
        },
          h('span', { class: 'badge__medal' }, getState().chapters[c.id].completed ? '🏅' : '🔒'),
          h('span', { class: 'badge__label' }, c.title)
        )
      )
    ),

    narrator({
      mascot: ch.narrator,
      name: ch.narratorName,
      text: 'Great job today! A new adventure is waiting!',
    }),

    h('div', { style: { display: 'flex', justifyContent: 'center' } },
      explorer(state.characterId, { size: 110 })
    ),

    h('div', { class: 'screen__actions' },
      nextChapter
        ? h('button', {
            class: 'btn btn--primary btn--big',
            onclick: () => go('chapter-intro', { chapterId: nextChapter.id }),
          }, `Next: ${nextChapter.title} ${nextChapter.icon} ▶`)
        : h('button', {
            class: 'btn btn--primary btn--big',
            onclick: () => {
              toast('You finished them all! 🏆');
              confetti(120);
              setTimeout(() => go('chapters'), 900);
            },
          }, 'You finished them all! 🏆')
      ,
      h('button', {
        class: 'btn btn--big btn--play-again',
        onclick: () => {
          confetti(40);
          go('mission', { chapterId, missionIndex: 0 });
        },
      }, 'Play again! 🔁'),
      h('button', {
        class: 'btn btn--secondary',
        onclick: () => go('chapters'),
      }, 'Back to the map')
    )
  );
}
