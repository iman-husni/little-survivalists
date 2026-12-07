/**
 * main.js — application bootstrap.
 *
 * 1. import all chapter definitions (they self-register)
 * 2. register screen routes
 * 3. start the router
 */

import { registerRoute, initRouter, go } from '/js/game/core/router.js';
import { on, emit, Topics } from '/js/game/core/events.js';
import { getState, resetProgress, replayChapterTrail } from '/js/game/core/state.js';
import { clearFeedback } from '/js/game/components/feedback.js';

// expose read-only state for shared components (topbar avatar)
window.__lsGetState = getState;
// debug/test hook: replay the world-map travel trail for a chapter
window.__lsReplayChapterTrail = replayChapterTrail;

/* ---- chapters (order = unlock order) ---- */
import '/js/chapters/chapter1/chapter1.js';
import '/js/chapters/chapter2/chapter2.js';
import '/js/chapters/chapter3/chapter3.js';
import '/js/chapters/chapter4/chapter4.js';

/* ---- screens ---- */
import { renderMenu } from '/js/game/screens/screen-menu.js';
import { renderCharacter } from '/js/game/screens/screen-character.js';
import { renderChapters } from '/js/game/screens/screen-chapters.js';
import { renderChapterIntro } from '/js/game/screens/screen-chapter-intro.js';
import { renderMission } from '/js/game/screens/screen-mission.js';
import { renderChapterComplete } from '/js/game/screens/screen-chapter-complete.js';
import { renderMapIntro } from '/js/game/screens/screen-map-intro.js';
import { renderGraduation } from '/js/game/screens/screen-graduation.js';
import { initIdleHint } from '/js/game/idle-hint.js';

registerRoute('menu', renderMenu);
registerRoute('character', renderCharacter);
registerRoute('map-intro', renderMapIntro);
registerRoute('chapters', renderChapters);
registerRoute('chapter-intro', renderChapterIntro);
registerRoute('mission', renderMission);
registerRoute('chapter-complete', renderChapterComplete);
registerRoute('graduation', renderGraduation);

/* ---- global behaviours ---- */

// clear transient feedback (toast/confetti) whenever the screen changes
on(Topics.ScreenChanged, () => clearFeedback());

// keyboard shortcut for testers/grown-ups: R resets progress
window.addEventListener('keydown', (e) => {
  if (e.shiftKey && (e.key === 'R' || e.key === 'r') && e.altKey) {
    resetProgress();
    go('menu');
  }
});

// debug shortcut for testers: Shift+T replays the map travel trail
// for the first not-yet-completed chapter's PREDECESSOR (or chapter3)
window.addEventListener('keydown', (e) => {
  if (e.shiftKey && (e.key === 'T' || e.key === 't') && !e.altKey) {
    const state = getState();
    const order = ['chapter1', 'chapter2', 'chapter3'];
    // pick the latest completed chapter with a successor, else chapter3
    const lastDone = order.filter((id) => state.chapters[id]?.completed).pop();
    const target = lastDone ?? 'chapter1';
    replayChapterTrail(target);
    go('chapters');
  }
});

initRouter();

// gentle dwell hint on mission screens (12s idle pulse)
initIdleHint();
