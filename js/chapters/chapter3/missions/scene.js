/**
 * scene.js — shared in-scene overlay plumbing for Hutan Rimba missions.
 *
 * All mission gameplay happens INSIDE the chapter stage frame (the
 * 2.5D scene artwork): missions swap the wallpaper to their own
 * environment image and inject a full-size overlay layer of big
 * tappable pebble targets, so kids interact directly with the scene
 * instead of text quizzes below the map.
 */

import { h } from '/js/game/core/dom.js';
import { go, refresh } from '/js/game/core/router.js';
import { getChapter } from '/js/game/core/registry.js';
import { getChapterProgress } from '/js/game/core/state.js';
import { confetti } from '/js/game/components/feedback.js';
import { SFX } from '/js/game/sfx.js';

/**
 * Run `callback` once `root` has been attached to the document (the
 * mission body is built before the screen mounts).
 * @param {HTMLElement} root
 * @param {() => void} callback
 */
export function whenAttached(root, callback) {
  if (document.contains(root)) {
    callback();
    return;
  }
  const check = () => (document.contains(root) ? callback() : requestAnimationFrame(check));
  requestAnimationFrame(check);
}

/**
 * Locate the chapter stage frame from a mission body, swap its
 * wallpaper to the mission scene, and append a fresh overlay layer
 * for in-scene gameplay.
 * @param {HTMLElement} root mission body node
 * @param {string} imageUrl absolute path to the mission background
 * @returns {{ frame: HTMLElement, overlay: HTMLElement } | null}
 */
export function attachScene(root, imageUrl) {
  const frame = root.closest('.screen--mission')?.querySelector('.stage__frame');
  if (!frame) return null;

  // the wallpaper becomes the interactive play field: drop the
  // decorative image role so overlay buttons stay reachable for
  // assistive tech.
  frame.removeAttribute('role');
  frame.removeAttribute('aria-label');
  if (imageUrl) frame.style.backgroundImage = `url("${imageUrl}")`;

  const overlay = h('div', { class: 'hr-overlay' });
  frame.append(overlay);
  return { frame, overlay };
}

/** Rio's one-line speech bubble pinned to the top of the scene. */
export function sceneSpeech(text) {
  return h('div', { class: 'hr-speech' },
    h('span', { class: 'hr-speech__mascot', role: 'img', 'aria-label': 'Rio the Hornbill' }, '🦜'),
    h('p', { class: 'hr-speech__text' }, text)
  );
}

/** Update the speech bubble text in place; `danger` styles it red. */
export function say(speechEl, text, danger = false) {
  const txt = speechEl?.querySelector('.hr-speech__text');
  txt?.replaceChildren(text);
  txt?.classList.toggle('is-danger', !!danger);
}

/** Short zoom pulse that conveys moving to the next landmark. */
export function pulseScene(frame) {
  frame.classList.remove('is-moving');
  void frame.offsetWidth; // restart the CSS animation
  frame.classList.add('is-moving');
}

/** Friendly "try again" wiggle on a wrong tap target. */
export function wiggle(el) {
  el.classList.remove('is-wrong');
  void el.offsetWidth;
  el.classList.add('is-wrong');
  setTimeout(() => el.classList.remove('is-wrong'), 700);
}

/**
 * Pre-mission storybook intro card, shown over a softly dimmed
 * backdrop before the gameplay begins. Rio the parrot guide tells
 * the mission's story; a big Start Mission button (with a pop
 * sound) dismisses the card and starts the mission.
 *
 * @param {Object} opts
 * @param {string} opts.missionTitle e.g. 'Clean Up the Jungle'
 * @param {string} opts.story the storybook paragraph
 * @param {() => void} opts.onStart called when Start Mission is clicked
 * @returns {HTMLElement} the intro overlay node
 */
export function storyIntro({ missionTitle, story, onStart }) {
  const overlay = h('div', { class: 'hr-intro' },
    h('div', { class: 'hr-intro__card', role: 'dialog', 'aria-label': `${missionTitle} story` },
      h('span', { class: 'hr-intro__mascot', role: 'img', 'aria-label': 'Rio the Hornbill' }, '🦜'),
      h('h2', { class: 'hr-intro__title' }, missionTitle),
      h('p', { class: 'hr-intro__story' }, story),
      h('button', {
        class: 'btn btn--primary btn--big',
        onclick: () => {
          SFX.playPop();
          overlay.remove();
          onStart?.();
        },
      }, 'Start Mission ▶')
    )
  );
  return overlay;
}

/**
 * The shared FULL-SCREEN mission-complete view, matching the exact
 * flow used by Chapters 1, 2 & 4:
 *   - a wide cream card (min(860px, 92vw)) with a gold border, laid
 *     out as a full-screen view (not a narrow in-stage overlay)
 *   - top row: chapter mascot (🦜) beside the circular gold-rimmed
 *     88px badge holding the big glowing golden star
 *   - bold mission title, green "⭐ Mission complete!" subtitle,
 *     quoted story reflection, and a "Next:" teaser line
 *   - SIDE-BY-SIDE pill buttons: outlined "↻ Retry Mission" + solid
 *     green "Continue ▶"
 *   - the dark-green bottom star toast popup: "+1 ⭐ Star Earned!"
 *     on first completion or "Replayed! ⭐ (star already earned)" on
 *     replay (auto-dismisses)
 *
 * ALL buttons first persist the mission completion + earned star via
 * onComplete (idempotent on replays). Continue then goes to the next
 * mission — or, after the final mission, the chapter badge screen.
 *
 * @param {Object} opts
 * @param {string} opts.starLabel e.g. 'Jungle Navigator Star earned'
 * @param {string} opts.title bold card title
 * @param {string} opts.story quoted story reflection
 * @param {string} opts.nextTeaser the "Next:" line
 * @param {string} opts.chapterId
 * @param {number} opts.missionIndex
 * @param {() => void} opts.onComplete persists the mission + star
 * @returns {HTMLElement} the full-screen completion view node
 */
export function completionModal({ starLabel, title, story, nextTeaser, chapterId, missionIndex, onComplete }) {
  const ch = getChapter(chapterId);
  const missions = ch?.missions ?? [];
  const isLastMission = missionIndex + 1 >= missions.length;
  const nextMissionTitle = missions[missionIndex + 1]?.title ?? null;
  // was this star already earned on an earlier run?
  const replay = !!getChapterProgress(chapterId)?.missions[missionIndex];

  /** Record the star in state, then continue to the next stop. */
  const continueAndAdvance = () => {
    // ALWAYS persist the mission completion + star (idempotent on
    // replays) before leaving the mission screen
    onComplete?.();
    if (isLastMission) {
      // final mission: the chapter badge / medal award screen
      go('chapter-complete', { chapterId });
    } else {
      go('mission', { chapterId, missionIndex: missionIndex + 1 });
    }
  };

  // dark-green bottom star toast: first clear vs replay
  const starToast = h('div', { class: 'hr-star-toast', role: 'status', 'aria-live': 'polite' },
    replay ? 'Replayed! ⭐ (star already earned)' : '+1 ⭐ Star Earned!'
  );
  // auto-dismiss the toast like the shared toast component
  setTimeout(() => starToast.remove(), 3200);

  // celebration confetti burst — the same shared helper Chapters 1 & 2
  // fire on mission completion (feedback.js confetti)
  confetti(60);

  return h('div', { class: 'hr-full-complete' },
    h('div', { class: 'hr-full-complete__card', role: 'dialog', 'aria-label': 'Mission complete' },
      // top row: parrot mascot beside the gold-rimmed star badge
      h('div', { class: 'hr-complete-card__head' },
        h('span', {
          class: 'hr-complete-card__mascot',
          role: 'img',
          'aria-label': ch?.narratorName ?? 'Guide',
        }, ch?.narrator ?? '🦜'),
        h('span', {
          class: 'hr-complete-card__badge',
          role: 'img',
          'aria-label': starLabel,
        }, '⭐')
      ),

      h('h2', { class: 'hr-done__title' }, title),
      h('p', { class: 'hr-complete-card__subtitle' }, '⭐ Mission complete!'),
      h('p', { class: 'hr-complete-card__story' }, `"${story}"`),
      h('p', { class: 'hr-complete-card__next' },
        h('small', {}, nextTeaser ?? (nextMissionTitle ? `Next: ${nextMissionTitle}!` : 'Next: your chapter badge awaits!'))
      ),

      // SIDE-BY-SIDE pill buttons: outlined Retry + solid green Continue
      h('div', { class: 'hr-complete-card__actions' },
        h('button', {
          class: 'btn btn--secondary btn--big',
          onclick: () => {
            SFX.playPop();
            // keep the star earned from this run before restarting
            onComplete?.();
            refresh({ chapterId, missionIndex });
          },
        }, '↻ Retry Mission'),
        h('button', {
          class: 'btn btn--primary btn--big',
          onclick: () => {
            SFX.playSuccess();
            continueAndAdvance();
          },
          // the chapter's final mission finishes the chapter
        }, isLastMission ? 'Finish 🏆' : 'Continue ▶')
      )
    ),
    // dark-green bottom toast pill under the card's buttons
    starToast
  );
}

/**
 * Unified drag-and-drop for in-scene items (mouse, touch, pen).
 *
 * `item` follows the pointer via a floating "ghost" clone; on release
 * the zone under the pointer receives the drop. Drags are tracked on
 * `window` (both Pointer Events and classic mouse events) so the drag
 * survives the pointer leaving the item and works with synthetic
 * events from automation or assistive tools. A release over no valid
 * zone calls onDrop with null = gentle snap-back home.
 *
 * @param {Object} opts
 * @param {HTMLElement} opts.item draggable element
 * @param {() => HTMLElement[]} opts.dropzones live list of drop targets
 * @param {HTMLElement} [opts.overlay] scene overlay to attach the floating ghost to
 * @param {(item: HTMLElement, zone: HTMLElement | null) => void} opts.onDrop
 *        called with the zone under the pointer (or null = snap back)
 */
export function makeDraggable({ item, dropzones, overlay, onDrop }) {
  item.classList.add('hr-draggable');
  let ghost = null;
  let startX = 0;
  let startY = 0;
  let active = false;

  function zoneUnder(e) {
    if (ghost) ghost.style.pointerEvents = 'none';
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.hr-bin, .hr-animal');
    if (ghost) ghost.style.pointerEvents = '';
    return hit;
  }

  function highlightZones(e) {
    const hit = zoneUnder(e);
    dropzones().forEach((z) => z.classList.toggle('is-hover', z === hit));
  }

  function move(e) {
    if (!active) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!ghost && Math.hypot(dx, dy) > 6) {
      // lift the item: hide the original, show a floating clone at the pointer
      item.classList.add('is-dragging');
      ghost = item.cloneNode(true);
      ghost.classList.add('hr-ghost');
      ghost.classList.remove('is-dragging');
      ghost.style.width = `${item.offsetWidth}px`;
      (overlay ?? document.body).append(ghost);
    }
    if (ghost) {
      const rect = (overlay ?? document.body).getBoundingClientRect();
      ghost.style.left = `${e.clientX - rect.left - item.offsetWidth / 2}px`;
      ghost.style.top = `${e.clientY - rect.top - item.offsetHeight / 2}px`;
      highlightZones(e);
    }
  }

  function end(e) {
    if (!active) return;
    active = false;
    const hit = ghost ? zoneUnder(e) : null;
    item.classList.remove('is-dragging');
    ghost?.remove();
    ghost = null;
    dropzones().forEach((z) => z.classList.remove('is-hover'));
    onDrop(item, hit && dropzones().includes(hit) ? hit : null);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    window.removeEventListener('mousemove', move);
    window.removeEventListener('mouseup', end);
    window.removeEventListener('touchmove', touchWrapper);
    window.removeEventListener('touchend', touchEndWrapper);
    window.removeEventListener('touchcancel', touchEndWrapper);
  }

  function start(e) {
    if (e.button !== 0) return;
    active = true;
    startX = e.clientX;
    startY = e.clientY;
    // track the drag globally: the pointer travels far outside the
    // item once lifted, and synthetic/AI-driven drags may bypass
    // pointer capture entirely
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    window.addEventListener('touchmove', touchWrapper, { passive: false });
    window.addEventListener('touchend', touchEndWrapper);
    window.addEventListener('touchcancel', touchEndWrapper);
  }

  /** Unwrap Touch events into the shared pointer-style handlers. */
  function touchWrapper(e) {
    const t = e.touches[0];
    if (!t) return;
    e.clientX = t.clientX;
    e.clientY = t.clientY;
    if (e.cancelable) e.preventDefault(); // stop page scroll during drag
    move(e);
  }

  function touchEndWrapper(e) {
    const t = e.changedTouches?.[0];
    if (t) { e.clientX = t.clientX; e.clientY = t.clientY; }
    end(e);
  }

  item.addEventListener('pointerdown', start);
  item.addEventListener('mousedown', start);
  item.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (t) start({ button: 0, clientX: t.clientX, clientY: t.clientY });
  }, { passive: true });
}
