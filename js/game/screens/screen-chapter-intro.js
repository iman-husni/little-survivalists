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
        : h('div', { class: 'chapter-intro__replay' },
            h('button', {
              class: 'btn btn--primary btn--big',
              onclick: () => go('chapter-complete', { chapterId }),
            }, 'See your medal 🏅'),
            // all missions earned: free replay, one tap per mission
            h('div', { class: 'chapter-intro__replay-list', 'aria-label': 'Replay missions' },
              h('p', { class: 'chapter-intro__replay-note' }, 'Play any mission again! 🔁'),
              ch.missions.map((m, i) =>
                h('button', {
                  class: 'btn btn--secondary chapter-intro__replay-btn',
                  onclick: () => go('mission', { chapterId, missionIndex: i }),
                }, `${m.title} ${progress?.missions[i] ? '⭐' : ''}`)
              )
            )
          )
    )
  );
}
