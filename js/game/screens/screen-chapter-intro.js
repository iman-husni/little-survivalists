/**
 * screen-chapter-intro.js — 4. Chapter Introduction
 * Environment stage as the hero background, narrator welcome,
 * "what you'll learn" line, then continue into the first mission.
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
  const ch = getChapter(chapterId);
  if (!ch) {
    // unknown chapter id (stale deep link): fall back to selection
    return h('main', { class: 'screen screen--chapter-intro' },
      topbar({ title: 'Adventure', backTo: 'chapters' }),
      h('p', {}, 'Oops! Let\'s pick another one!'),
      h('button', { class: 'btn btn--primary', onclick: () => go('chapters') }, 'Back to chapters')
    );
  }

  const progress = getState().chapters[ch.id];
  const nextMission = progress ? progress.missions.findIndex((m) => !m) : 0;
  const hasMission = nextMission !== -1;

  emit(Topics.ChapterIntroShown, { chapterId });

  return h('main', {
    class: 'screen screen--chapter-intro',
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
      h('span', { 'aria-hidden': 'true', style: { fontSize: '26px' } }, '💡'),
      h('span', {}, h('strong', {}, 'You will learn: '), ch.learnLine)
    ),

    h('div', { style: { display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: '18px' } },
      explorer(getState().characterId, { size: 110 }),
      h('p', {
        class: 'bubble bubble--echo',
        style: { alignSelf: 'center' },
      }, 'Let\'s go!')
    ),

    h('div', { class: 'screen__actions' },
      hasMission
        ? h('button', {
            class: 'btn btn--primary btn--big',
            onclick: () => go('mission', { chapterId, missionIndex: nextMission }),
          }, `Let's go! ▶`)
        : h('button', {
            class: 'btn btn--primary btn--big',
            onclick: () => go('chapter-complete', { chapterId }),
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
