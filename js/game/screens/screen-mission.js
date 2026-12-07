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
import { go } from '/js/game/core/router.js';
import { getChapter } from '/js/game/core/registry.js';
import { getState, completeMission, getChapterProgress } from '/js/game/core/state.js';
import { stage } from '/js/game/components/stage.js';
import { explorer } from '/js/game/components/explorer.js';
import { topbar } from '/js/game/components/topbar.js';
import { missionPaths } from '/js/game/components/mission-paths.js';
import { confetti } from '/js/game/components/feedback.js';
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

  // Chapter 3 hides the bottom scout explorer row during gameplay (the
  // in-scene gameplay handles the scout's presence itself); the topbar
  // avatar chip is unaffected.
  // Chapter 4 missions own their visuals end-to-end: their bodies render
  // full illustrations inline, so the shared environment stage would only
  // duplicate art and eat vertical space. For those, the shell skips the
  // stage and tucks the explorer character alongside the mission body
  // (left side) over the background picture with the white overlay.
  const isChapter3 = ch.id === 'chapter3';
  const isChapter4 = ch.id === 'chapter4';

  const screen = h('main', {
    class: `screen screen--mission ${isChapter3 ? 'screen--mission--no-scout' : ''}`.trim(),
  },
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

    isChapter4
      ? // chapter 4: no environment stage — the background picture with
        // white overlay sits behind the explorer (left) + mission body
        h('div', { class: 'mission-shell__side' },
          h('div', { class: 'mission-shell__explorer' },
            explorer(getState().characterId, { size: 96, showName: false })
          ),
          h('div', { class: 'mission-shell__body' }, body),
        )
      : [
          h('div', { style: { width: '100%' } },
            stage(ch.scene, { alt: `${ch.title} environment` })
          ),

          // bottom scout explorer row — hidden for Chapter 3 via CSS
          h('div', { class: 'mission-shell__scout-row' },
            explorer(getState().characterId, { size: 96, showName: false })
          ),

          body,
        ]
  );

  /** Update the star chip and progress dots after progress changes. */
  function refreshShellChrome() {
    const fresh = getChapterProgress(ch.id);
    const starEl = wrapper.querySelector('.chip--star__value');
    if (starEl) starEl.textContent = String(getState().stars);
    wrapper.querySelectorAll('.mission-dots li').forEach((li, i) => {
      li.className = fresh?.missions[i]
        ? 'is-done'
        : i === index ? 'is-current' : '';
    });
  }

  // The top bar renders OUTSIDE the .screen column: .screen's entry
  // animation creates a containing block for fixed-position children
  // (transform in keyframes + fill-mode both), which would otherwise
  // trap the bar's left/right insets inside the 1180px max-width
  // column and leave side gaps on wide viewports. As a sibling it
  // anchors to the viewport, truly edge-to-edge on every screen.
  const wrapper = h('div', { class: 'mission-screen' },
    topbar({
      title: `${ch.icon} ${ch.title} · Mission ${index + 1}/${missionCount}`,
      backTo: 'chapter-intro',
      backParams: { chapterId: ch.id },
      className: 'topbar--full',
    }),
    screen,
  );

  return wrapper;

  function fallbackScreen() {
    // same sibling structure: topbar outside the animated .screen column
    return h('div', { class: 'mission-screen' },
      topbar({ title: 'Mission', backTo: 'chapters', className: 'topbar--full' }),
      h('main', { class: 'screen screen--mission' },
        h('p', {}, 'Oops! Let\'s pick another one!'),
        h('button', { class: 'btn btn--primary', type: 'button', onclick: () => go('chapters') }, 'Back to the map')
      )
    );
  }
}

function onMissionComplete(chapterId, missionIndex, missionCount) {
  const alreadyDone = getChapterProgress(chapterId)?.missions[missionIndex];
  // ALWAYS record the mission + star in state (idempotent: replays
  // award nothing extra) so progress dots and the star counter are
  // correct no matter which path finished the mission. The star
  // toast itself lives on the standardized completion card.
  completeMission(chapterId, missionIndex);

  if (alreadyDone) {
    return { replayed: true };
  }

  emit(Topics.MissionCompleted, { chapterId, missionIndex });
  confetti(40);
  return { replayed: false };
}