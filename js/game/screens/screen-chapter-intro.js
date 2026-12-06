/**
 * screen-chapter-intro.js — 4. Chapter Introduction (one-frame layout)
 *
 * Compact layout that fits within 100dvh without scrolling: small
 * stage, tight spacing, and the character + echo prompt + start
 * action arranged in a single row.
 *
 * Route robustness: a direct load of #/chapter-intro (or a reload)
 * with empty route params falls back to chapter1; the start button
 * targets the first unplayed mission (defaulting to missionIndex 0),
 * and the medal action only appears once the chapter is completed.
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { getChapter } from '/js/game/core/registry.js';
import { getState } from '/js/game/core/state.js';
import { stage } from '/js/game/components/stage.js';
import { narrator } from '/js/game/components/narrator.js';
import { explorer } from '/js/game/components/explorer.js';
import { topbar } from '/js/game/components/topbar.js';
import { emit, Topics } from '/js/game/core/events.js';

export function renderChapterIntro({ chapterId } = {}) {
  // safe fallback: stale/empty deep links land on Pekan Ceria
  const ch = getChapter(chapterId) ?? getChapter('chapter1');
  if (!ch) {
    return h('main', { class: 'screen screen--chapter-intro' },
      topbar({ title: 'Adventure', backTo: 'menu' }),
      h('p', {}, 'Oops! Let\'s pick another one!'),
      h('button', { class: 'btn btn--primary', type: 'button', onclick: () => go('chapters') }, 'Back to the map')
    );
  }

  const progress = getState().chapters[ch.id];
  const nextMission = progress ? progress.missions.findIndex((m) => !m) : 0;
  const hasMission = nextMission !== -1;
  const missionIndex = hasMission ? nextMission : 0;

  emit(Topics.ChapterIntroShown, { chapterId: ch.id });

  return h('main', {
    class: 'screen screen--chapter-intro screen--chapter-intro-compact',
    style: { '--chapter-tint': ch.tint },
  },
    topbar({
      title: ch.title,
      backTo: 'chapters',
    }),

    stage(ch.scene, { alt: `${ch.title} environment` }),

    h('h1', { class: 'chapter-intro__title' }, `${ch.icon} ${ch.title}`),

    narrator({
      mascot: ch.narrator,
      name: ch.narratorName,
      text: ch.intro,
    }),

    h('div', { class: 'chapter-intro__learn' },
      h('span', { 'aria-hidden': 'true', style: { fontSize: '22px' } }, '💡'),
      h('span', {}, h('strong', {}, 'You will learn: '), ch.learnLine)
    ),

    // 3-stop mission roadmap: each stop opens its mission directly
    h('div', { class: 'chapter-intro__roadmap', role: 'list', 'aria-label': 'Missions' },
      ch.missions.map((mission, i) => {
        const done = !!progress?.missions[i];
        const isNext = hasMission && i === missionIndex;
        return h('button', {
          class: [
            'roadmap-stop',
            done ? 'roadmap-stop--done' : '',
            isNext ? 'roadmap-stop--next' : '',
          ].filter(Boolean).join(' '),
          type: 'button',
          role: 'listitem',
          'aria-label': `Mission ${i + 1}: ${mission.title}${done ? ' (done)' : ''}`,
          onclick: () => go('mission', { chapterId: ch.id, missionIndex: i }),
        },
          h('span', { class: 'roadmap-stop__num', 'aria-hidden': 'true' },
            done ? '✓' : String(i + 1)
          ),
          h('span', { class: 'roadmap-stop__title' }, mission.title),
          mission.goal
            ? h('span', { class: 'roadmap-stop__goal' }, mission.goal)
            : null,
        );
      })
    ),

    // one row: character + echo prompt + start action, all above the fold
    h('div', { class: 'chapter-intro__cta' },
      explorer(getState().characterId, { size: 84 }),
      h('p', { class: 'bubble bubble--echo chapter-intro__echo' }, 'What should we do?'),
      hasMission
        ? h('button', {
            class: 'btn btn--primary btn--big',
            type: 'button',
            onclick: () => go('mission', { chapterId: ch.id, missionIndex }),
          }, missionIndex === 0 ? 'Start Mission 1 ▶' : `Continue Mission ${missionIndex + 1} ▶`)
        : h('button', {
            class: 'btn btn--primary btn--big',
            type: 'button',
            onclick: () => go('chapter-complete', { chapterId: ch.id }),
          }, 'See your medal 🏅')
    ),

    // Mission picker: replay any completed mission, or jump into the next
    // one. Later, not-yet-reached missions stay locked so progression order
    // is preserved. Uses only shared button styles — no chapter data needed.
    h('div', {
      class: 'chapter-intro__missions',
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '10px',
        width: '100%',
      },
    },
      h('p', {
        style: { margin: 0, fontWeight: 700, color: 'var(--c-text-title)' },
      }, 'Missions'),
      h('div', {
        style: {
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          justifyContent: 'center',
        },
      },
        ch.missions.map((mission, i) => {
          const done = progress ? Boolean(progress.missions[i]) : false;
          const isNext = hasMission && i === nextMission;
          const playable = done || isNext;

          return h('button', {
            class: `btn btn--small ${done ? 'btn--secondary' : 'btn--primary'}`,
            disabled: !playable,
            title: done
              ? 'Replay this mission (star already earned)'
              : isNext
                ? 'Play this mission'
                : 'Finish the earlier missions first',
            onclick: () => go('mission', { chapterId, missionIndex: i }),
          },
            `${i + 1}. ${mission.title ?? `Mission ${i + 1}`}${done ? ' ⭐' : ''}`
          );
        })
      )
    )
  );
}