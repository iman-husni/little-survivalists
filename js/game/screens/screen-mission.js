/**
 * screen-mission.js — 5. Mission Gameplay (shell)
 *
 * Generic mission host: resolves the current mission from state,
 * renders the chapter scene + shell chrome, and delegates the
 * interactive body to the chapter's mission module.
 *
 * At this scaffolding stage chapters do not ship real missions yet,
 * so the shared placeholder (mission-paths.js) is used. The lookup
 * order is:
 *   1. ch.missions[i].render  — real mission module (future)
 *   2. shared placeholder     — current behaviour
 */

import { h } from '/js/game/core/dom.js';
import { go, refresh } from '/js/game/core/router.js';
import { getChapter } from '/js/game/core/registry.js';
import { getState, completeMission, getChapterProgress } from '/js/game/core/state.js';
import { stage } from '/js/game/components/stage.js';
import { explorer } from '/js/game/components/explorer.js';
import { topbar } from '/js/game/components/topbar.js';
import { missionPaths } from '/js/game/components/mission-paths.js';
import { toast, confetti } from '/js/game/components/feedback.js';
import { emit, Topics } from '/js/game/core/events.js';

export function renderMission({ chapterId, missionIndex } = {}) {
  // safe fallback: direct/reloaded #/mission with empty route params
  // lands on Mission 1 of Pekan Ceria instead of the error screen
  const ch = getChapter(chapterId) ?? getChapter('chapter1');
  if (!ch) return fallbackScreen();

  const missionCount = ch.missions.length;
  let index = Number.isInteger(missionIndex) ? missionIndex : 0;
  if (index < 0 || index >= missionCount) {
    index = 0;
  }

  const progress = getChapterProgress(ch.id);

  // Already completed missions can be replayed freely (no re-award).
  const mission = ch.missions[index] ?? {};
  const missionTitle = mission.title ?? `Mystery Mission ${index + 1}`;

  const body =
    typeof mission.render === 'function'
      ? mission.render({
          chapterId: ch.id,
          missionIndex: index,
          onComplete: () => onMissionComplete(ch.id, index, missionCount),
        })
      : missionPaths({
          chapterId: ch.id,
          missionIndex: index,
          missionTitle,
          onComplete: () => onMissionComplete(ch.id, index, missionCount),
        });

  return h('main', { class: 'screen screen--mission' },
    // cohesive top bar: context left (back + chapter/mission indicator),
    // character/star status right — identical across all chapters
    topbar({
      title: `${ch.icon} ${ch.title} · Mission ${index + 1}/${missionCount}`,
      backTo: 'chapter-intro',
      backParams: { chapterId: ch.id },
    }),

    // mission title row: clear hierarchy below the bar, never colliding
    // with it or squeezing the environment stage
    h('header', { class: 'mission-shell__head' },
      h('span', { class: 'mission-shell__eyebrow' },
        `${ch.title} · Mission ${index + 1} of ${missionCount}`),
      h('h1', { class: 'mission-shell__title' }, missionTitle),
      h('ul', { class: 'mission-dots', 'aria-label': 'Mission progress' },
        ch.missions.map((_, i) =>
          h('li', {
            class: progress?.missions[i] ? 'is-done' : i === index ? 'is-current' : '',
          })
        )
      )
    ),

    h('div', { style: { width: '100%' } },
      stage(ch.scene, { alt: `${ch.title} environment` })
    ),

    h('div', {
      style: { display: 'flex', justifyContent: 'center', marginTop: '-30px', zIndex: '2', position: 'relative' },
    },
      explorer(getState().characterId, { size: 96, showName: false })
    ),

    body
  );

  function fallbackScreen() {
    return h('main', { class: 'screen screen--mission' },
      topbar({ title: 'Mission', backTo: 'chapters' }),
      h('p', {}, 'Oops! Let\'s pick another one!'),
      h('button', { class: 'btn btn--primary', type: 'button', onclick: () => go('chapters') }, 'Back to the map')
    );
  }
}

function onMissionComplete(chapterId, missionIndex, missionCount) {
  const alreadyDone = getChapterProgress(chapterId)?.missions[missionIndex];
  completeMission(chapterId, missionIndex);

  if (alreadyDone) {
    toast('Replayed! ⭐ (star already earned)');
    go('chapter-intro', { chapterId });
    return;
  }

  emit(Topics.MissionCompleted, { chapterId, missionIndex });
  confetti(40);
  toast('⭐ Mission complete!');

  if (missionIndex + 1 >= missionCount) {
    // last mission done -> chapter completion flow
    setTimeout(() => go('chapter-complete', { chapterId }), 900);
  } else {
    // unlock/continue to the next mission
    setTimeout(() => go('mission', { chapterId, missionIndex: missionIndex + 1 }), 900);
  }
}
