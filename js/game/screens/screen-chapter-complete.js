/**
 * screen-chapter-complete.js — 6. Chapter Completion
 *
 * Celebration + achievement summary + navigation onward.
 *
 * Badges use the approved Master Plan badge artwork
 * (/assets/img/badges/module-badges.jpg, cropped per module) plus any
 * chapter-specific badge/completion data:
 *   chapter1 (Pekan Ceria)       — Smart Shopper (shopping basket with a star)
 *   chapter2 (Tapak Perkhemahan) — chapter-supplied badge (Safety Scout)
 *   chapter3 (Hutan Rimba)       — chapter-supplied completion data
 *   chapter4 (Dapur Rimba)       — Great Explorer
 * plus the overall "Master Survivalist" badge when all four
 * chapters are completed.
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { getChapter, allChapters } from '/js/game/core/registry.js';
import { getState, completeChapter, getChapterProgress, resetProgress, replayChapterTrail, MASTER_BADGE } from '/js/game/core/state.js';
import { narrator } from '/js/game/components/narrator.js';
import { explorer } from '/js/game/components/explorer.js';
import { topbar } from '/js/game/components/topbar.js';
import { confetti, toast } from '/js/game/components/feedback.js';
import { cheerFor } from '/js/game/components/characters.js';
import { emit, Topics } from '/js/game/core/events.js';

/**
 * Approved badge visuals per chapter (cropped from the badge sheet).
 * Chapters may also define `completion.badgeName` / `completion.message`
 * or their own badge data — the chapter's own name wins when present.
 */
const BADGES = {
  chapter1: { image: '/assets/img/badges/chapter1-badge.png', name: 'Smart Shopper' },
  chapter2: { image: '/assets/img/badges/chapter2-badge.png', name: 'Safety Scout' },
  chapter3: { image: '/assets/img/badges/module-great-explorer.png', name: 'Great Explorer' },
  chapter4: { image: '/assets/img/badges/module-camping-kitchen.png', name: 'Camping Kitchen' },
};

const MASTER_BADGE_IMAGE = '/assets/img/badges/master-survivalist.png';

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

  // Award chapter completion on first visit to this screen
  // (also awards Master Survivalist when all four chapters are done).
  completeChapter(chapterId);
  confetti(80);
  emit(Topics.ChapterCompleted, { chapterId });

  const fresh = getState();
  const allDone = ['chapter1', 'chapter2', 'chapter3', 'chapter4']
    .every((id) => fresh.chapters[id]?.completed);
  const earnedMaster = fresh.badges.includes(MASTER_BADGE);

  // the badge for this chapter: the chapter's own completion data wins
  // (badgeName/message, e.g. chapter2's "Safety Scout Badge"); otherwise
  // the approved Master Plan badge name + cropped artwork
  const badge = BADGES[ch.id] ?? null;
  const badgeName = ch.completion?.badgeName ?? badge?.name ?? null;
  const badgeImage = ch.badge?.src ?? badge?.image ?? null;
  const completionMessage = ch.completion?.message ?? null;

  // find next chapter for the CTA
  const order = allChapters();
  const idx = order.findIndex((c) => c.id === chapterId);
  const nextChapter = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;

  return h('main', {
    class: 'screen screen--chapter-complete',
    style: { '--chapter-tint': ch.tint },
  },
    topbar({ title: `${ch.title} · Complete!`, backTo: 'chapters' }),

    h('div', { class: 'completion-layout' },
      h('div', { class: 'completion-col completion-col--left' },
        // the earned chapter badge: approved artwork in a styled frame
        badgeImage
          ? h('div', { class: 'completion-crest' },
              h('img', {
                class: 'completion-crest__img',
                src: badgeImage,
                alt: `${badgeName ?? 'Chapter'} badge`,
                draggable: 'false',
              })
            )
          : h('span', {
              class: 'mascot completion-crest',
              role: 'img',
              'aria-label': badgeName ?? 'Chapter medal',
            }, '🏅'),

        h('h1', {}, 'You did it!'),
        completionMessage
          ? h('p', { class: 'menu-intro' }, completionMessage)
          : h('p', { class: 'menu-intro' },
              `${ch.title} is complete. ${cheerFor(state.characterId)}`
            ),
        badgeName
          ? h('p', { class: 'completion-badge-name' },
              h('strong', {}, `${badgeName} earned!`)
            )
          : null,

        h('div', { class: 'completion-stats' },
          h('div', { class: 'stat' },
            h('span', { class: 'stat__value' }, String(missionsDone)),
            h('span', { class: 'stat__label' }, 'Missions')
          ),
          h('div', { class: 'stat' },
            h('span', { class: 'stat__value' }, String(fresh.stars)),
            h('span', { class: 'stat__label' }, 'Stars')
          ),
          h('div', { class: 'stat' },
            h('span', { class: 'stat__value' }, String(fresh.badges.length)),
            h('span', { class: 'stat__label' }, 'Medals')
          )
        ),

        narrator({
          mascot: ch.narrator,
          name: ch.narratorName,
          text: 'Great job today! A new adventure is waiting!',
        }),

        h('div', { style: { display: 'flex', justifyContent: 'center' } },
          explorer(fresh.characterId, { size: 96 })
        )
      ),

      h('div', { class: 'completion-col completion-col--right' },
        // all four module badges on a tactile wooden board
        h('div', { class: 'completion-badges completion-badges--wood-board' },
          allChapters().map((c) => {
            const b = BADGES[c.id];
            const name = c.completion?.badgeName ?? b?.name ?? c.title;
            const image = c.badge?.src ?? b?.image ?? null;
            const done = !!fresh.chapters[c.id]?.completed;
            return h('div', {
              class: `badge ${done ? '' : 'badge--locked'}`,
              title: `${name} — ${done ? 'earned' : 'still to earn'}`,
            },
              image
                ? h('img', {
                    class: 'badge__medal-img',
                    src: image,
                    alt: done ? `${name} badge earned` : `${name} badge, not yet earned`,
                    draggable: 'false',
                  })
                : h('span', { class: 'badge__medal' }, done ? '🏅' : '🔒'),
              h('span', { class: 'badge__label' }, name)
            );
          })
        ),

        // overall Master Survivalist badge (all chapters completed)
        allDone || earnedMaster
          ? h('div', { class: 'completion-master' },
              h('img', {
                class: 'completion-master__img',
                src: MASTER_BADGE_IMAGE,
                alt: 'Master Survivalist badge — all chapters completed',
                draggable: 'false',
              }),
              h('p', { class: 'completion-master__label' },
                h('strong', {}, 'Master Survivalist!'), ' All chapters completed!'
              )
            )
          : null,

        h('div', { class: 'screen__actions' },
          nextChapter
            ? h('button', {
                class: 'btn btn--primary btn--big',
                // NEVER jump into the next chapter directly: go to the
                // world map and set the just-completed marker so the
                // golden firefly trail animates along the sandy road
                // to the next chapter's pin, which pops open unlocked
                onclick: () => {
                  replayChapterTrail(chapterId);
                  go('chapters');
                },
              }, `Next: ${nextChapter.title} ${nextChapter.icon} ▶`)
            : allDone || earnedMaster
              ? h('button', {
                  class: 'btn btn--primary btn--big',
                  // grand finale: all 4 badges earned → the graduation
                  // certificate screen
                  onclick: () => go('graduation'),
                }, 'See Grand Award 🎓')
              : h('button', {
                  class: 'btn btn--primary btn--big',
                  onclick: () => {
                    toast('You finished them all! 🏆');
                    confetti(120);
                    setTimeout(() => go('chapters'), 900);
                  },
                }, 'You finished them all! 🏆'),

          allDone || earnedMaster
            ? h('button', {
                class: 'btn btn--secondary',
                onclick: () => {
                  resetProgress();
                  toast('Fresh adventure started! 🌱');
                  go('menu');
                },
              }, 'Play new adventure 🔄')
            : null,

          h('button', {
            class: 'btn btn--big btn--play-again',
            onclick: () => {
              confetti(40);
              go('mission', { chapterId, missionIndex: 0 });
            },
          }, 'Play again! 🔁'),

          h('button', {
            class: 'btn btn--secondary',
            // the state's justCompletedChapter marker makes the world
            // map play the golden travel-trail animation
            onclick: () => go('chapters'),
          }, 'Back to the map')
        )
      )
    )
  );
}