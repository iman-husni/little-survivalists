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
          onComplete: () => {
            const result = onMissionComplete(ch.id, index, missionCount);
            // refresh the live shell chrome: topbar star counter and
            // the mission progress dots/checkmarks
            refreshShellChrome();
            return result;
          },
        })
      : missionPaths({
          chapterId: ch.id,
          missionIndex: index,
          missionTitle,
          onComplete: () => {
            const result = onMissionComplete(ch.id, index, missionCount);
            refreshShellChrome();
            // placeholder missions keep the classic auto-advance flow
            if (missionIndex + 1 >= missionCount) {
              setTimeout(() => go('chapter-complete', { chapterId: ch.id }), 900);
            } else {
              setTimeout(() => go('mission', { chapterId: ch.id, missionIndex: index + 1 }), 900);
            }
            return result;
          },
        });

  const screen = h('main', { class: 'screen screen--mission' },
    // flat full-width top bar: all context (back + chapter · mission N/3)
    // and status (avatar + stars) live here — one header, no duplicates
    topbar({
      title: `${ch.icon} ${ch.title} · Mission ${index + 1}/${missionCount}`,
      backTo: 'chapter-intro',
      backParams: { chapterId: ch.id },
    }),

    // single title row: mission title + inline progress dots
    h('header', { class: 'mission-shell__head' },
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

  /** Update the star chip and progress dots after progress changes. */
  function refreshShellChrome() {
    const fresh = getChapterProgress(ch.id);
    const starEl = screen.querySelector('.chip--star__value');
    if (starEl) starEl.textContent = String(getState().stars);
    screen.querySelectorAll('.mission-dots li').forEach((li, i) => {
      li.className = fresh?.missions[i]
        ? 'is-done'
        : i === index ? 'is-current' : '';
    });
  }

  return screen;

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
  // ALWAYS record the mission + star in state (idempotent: replays
  // award nothing extra) so progress dots and the star counter are
  // correct no matter which path finished the mission.
  completeMission(chapterId, missionIndex);

  if (alreadyDone) {
    toast('Replayed! ⭐ (star already earned)');
    return { replayed: true };
  }

  emit(Topics.MissionCompleted, { chapterId, missionIndex });
  confetti(40);
  toast('⭐ Mission complete!');
  return { replayed: false };
}

/**
 * Advance after the completion modal's Continue: next mission, or the
 * chapter badge/medal screen after the final mission. Mirrors the
 * flow Chapters 1 & 2 use (go('chapter-complete')).
 */
function continueAfterComplete(chapterId, missionIndex, missionCount) {
  if (missionIndex + 1 >= missionCount) {
    // last mission done -> chapter badge / medal award screen
    go('chapter-complete', { chapterId });
  } else {
    go('mission', { chapterId, missionIndex: missionIndex + 1 });
  }
}
